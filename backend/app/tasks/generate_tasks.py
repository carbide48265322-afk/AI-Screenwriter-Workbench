from celery import shared_task
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker, Session
from uuid import UUID
import json
import structlog

from app.config import settings
from app.modules.project.model import Node, Project, AiTaskLog, TaskType, TaskStatus, NodeStatus, NodeType
from app.modules.ai.providers import get_provider
import app.modules.ai.template_engine as template_engine
import asyncio
from typing import Optional

logger = structlog.get_logger()

engine = create_engine(settings.DATABASE_URL.replace("+asyncpg", "").replace("postgresql+asyncpg", "postgresql"))
SessionLocal = sessionmaker(bind=engine)


def get_sync_provider():
    """Get AI provider instance."""
    return get_provider()


def sync_build_context(node_id: str, action: str) -> dict:
    """Synchronous version of context building for Celery."""
    with SessionLocal() as db:
        result = db.execute(
            select(Node)
            .where(Node.id == UUID(node_id))
        )
        node = result.scalar_one_or_none()

        if not node:
            return {}

        project = db.execute(
            select(Project).where(Project.id == node.project_id)
        ).scalar_one_or_none()

        canvas_state = project.canvas_state if project else {}

        context = {
            "current_node": {
                "id": str(node.id),
                "type": node.type.value if hasattr(node.type, 'value') else node.type,
                "title": node.title,
                "content": node.content or {},
                "sort_order": node.sort_order,
                "parent_id": str(node.parent_id) if node.parent_id else None,
            },
            "parent_chain": [],
            "referenced_nodes": [],
            "sibling_nodes": [],
            "resources": {"characters": [], "scenes": []},
        }

        current = node
        while current.parent_id:
            parent_result = db.execute(
                select(Node).where(Node.id == current.parent_id)
            )
            parent = parent_result.scalar_one_or_none()
            if not parent:
                break
            context["parent_chain"].insert(0, {
                "id": str(parent.id),
                "type": parent.type.value if hasattr(parent.type, 'value') else parent.type,
                "title": parent.title,
                "content": parent.content or {},
            })
            current = parent

        connections = canvas_state.get("connections", [])
        incoming_sources = [
            conn["source"]
            for conn in connections
            if conn.get("target") == node_id
        ]
        for source_id in incoming_sources:
            try:
                source_result = db.execute(
                    select(Node).where(Node.id == UUID(source_id))
                )
                source_node = source_result.scalar_one_or_none()
                if source_node:
                    context["referenced_nodes"].append({
                        "id": str(source_node.id),
                        "type": source_node.type.value if hasattr(source_node.type, 'value') else source_node.type,
                        "title": source_node.title,
                        "content": source_node.content or {},
                    })
            except (ValueError, Exception):
                pass

        return context


def get_template_name(node_type: str, action: str, child_type: Optional[str] = None) -> str:
    """Get template name for given action."""
    if action == "generate_children":
        type_mapping = {
            "outline": "outline_to_act",
            "act": "act_to_episode",
            "episode": "episode_to_script",
            "script": "script_to_shot",
        }
        if child_type:
            return f"{node_type}_to_{child_type}"
        return type_mapping.get(node_type, "default")
    elif action == "polish":
        if node_type in ["script", "script"]:
            return "script_polish"
        elif node_type == "shot":
            return "shot_polish"
        return "script_polish"
    elif action == "translate_prompt":
        return "shot_to_prompt"
    return "default"


def parse_generated_content(content: str, child_type: str) -> list:
    """Parse AI generated content into structured node data.

    This is a simple parser that extracts structure from generated text.
    In production, you might want to use structured output (JSON) from AI.
    """
    nodes = []
    lines = content.strip().split('\n')

    current_title = ""
    current_content = {}

    for line in lines:
        line = line.strip()
        if not line:
            continue

        if line.startswith('第') and ('幕' in line or '集' in line or '章' in line):
            if current_title:
                nodes.append({
                    "title": current_title,
                    "content": current_content
                })

            current_title = line
            current_content = {"summary": ""}
            if '幕' in line:
                current_content["summary"] = line
            elif '集' in line:
                import re
                match = re.search(r'第(\d+)集', line)
                if match:
                    current_content["episode_number"] = int(match.group(1))
                current_content["summary"] = line

        elif line.startswith('【') and '】' in line:
            current_content["description"] = line

        elif ':' in line and len(line) < 100:
            parts = line.split(':', 1)
            if parts[0].strip() in ["镜头", "Shot", "shot"]:
                current_content["shot_number"] = len(nodes) + 1
                current_content["description"] = parts[1].strip()
            elif parts[0].strip() in ["描述", "Description"]:
                current_content["description"] = parts[1].strip()

        elif current_content:
            if "summary" in current_content and current_content["summary"]:
                current_content["summary"] += "\n" + line
            elif "description" in current_content:
                current_content["description"] += "\n" + line

    if current_title:
        nodes.append({
            "title": current_title,
            "content": current_content
        })

    if not nodes:
        nodes.append({
            "title": f"Generated {child_type}",
            "content": {"summary": content}
        })

    return nodes


@shared_task(bind=True, name="generate_children_task")
def generate_children_task(
    self,
    task_id: str,
    node_id: str,
    child_type: str,
    count: int
):
    """Generate child nodes for a given parent node.

    This task is queued by the orchestrator and executed asynchronously.
    """
    try:
        logger.info(
            "generate_children_started",
            celery_task_id=self.request.id,
            task_id=task_id,
            node_id=node_id,
            child_type=child_type,
            count=count
        )

        with SessionLocal() as db:
            task_log = db.execute(
                select(AiTaskLog).where(AiTaskLog.id == UUID(task_id))
            ).scalar_one_or_none()

            if task_log:
                task_log.task_status = TaskStatus.RUNNING
                task_log.celery_task_id = self.request.id
                db.commit()

            context = sync_build_context(node_id, "generate_children")

            if not context.get("current_node"):
                raise ValueError(f"Node {node_id} not found")

            node_type = context["current_node"]["type"]
            template_name = get_template_name(node_type, "generate_children", child_type)

            prompt = template_engine.render_prompt(template_name, context, count=count)

            provider = get_sync_provider()
            generated_content = provider.generate(prompt)

            logger.info("ai_generation_completed", content_length=len(generated_content))

            parsed_nodes = parse_generated_content(generated_content, child_type)

            result_node_ids = []
            parent_node = db.execute(
                select(Node).where(Node.id == UUID(node_id))
            ).scalar_one_or_none()

            if not parent_node:
                raise ValueError(f"Parent node {node_id} not found")

            type_mapping = {
                "act": NodeType.ACT,
                "episode": NodeType.EPISODE,
                "script": NodeType.SCRIPT,
                "shot": NodeType.SHOT,
            }
            new_node_type = type_mapping.get(child_type, NodeType.SCRIPT)

            existing_children = db.execute(
                select(Node).where(Node.parent_id == parent_node.id)
            ).scalars().all()
            start_order = len(existing_children)

            for i, node_data in enumerate(parsed_nodes[:count]):
                new_node = Node(
                    project_id=parent_node.project_id,
                    parent_id=parent_node.id,
                    type=new_node_type,
                    title=node_data.get("title", f"Generated {child_type} {i + 1}"),
                    content=node_data.get("content", {}),
                    sort_order=start_order + i,
                    version=1,
                    ai_status=NodeStatus.DONE
                )
                db.add(new_node)
                db.flush()
                result_node_ids.append(str(new_node.id))

            db.commit()

            if task_log:
                task_log.task_status = TaskStatus.SUCCESS
                task_log.result_node_ids = result_node_ids
                task_log.input_summary = json.dumps({
                    "node_id": node_id,
                    "child_type": child_type,
                    "count": count,
                    "generated_count": len(result_node_ids)
                })
                db.commit()

        logger.info(
            "generate_children_completed",
            celery_task_id=self.request.id,
            task_id=task_id,
            generated_count=len(result_node_ids)
        )

        return {
            "status": "completed",
            "task_id": task_id,
            "generated_node_ids": result_node_ids
        }

    except Exception as e:
        logger.error(
            "generate_children_failed",
            celery_task_id=self.request.id,
            task_id=task_id,
            error=str(e),
            exc_info=True
        )

        try:
            with SessionLocal() as db:
                task_log = db.execute(
                    select(AiTaskLog).where(AiTaskLog.id == UUID(task_id))
                ).scalar_one_or_none()

                if task_log:
                    task_log.task_status = TaskStatus.FAILED
                    task_log.error_message = str(e)
                    db.commit()
        except Exception:
            pass

        raise self.retry(exc=e, countdown=60, max_retries=3)


@shared_task(bind=True, name="polish_content_task")
def polish_content_task(
    self,
    task_id: str,
    node_id: str
):
    """Polish node content using AI.

    This is an alternative to SSE streaming for longer content.
    """
    try:
        logger.info(
            "polish_content_started",
            celery_task_id=self.request.id,
            task_id=task_id,
            node_id=node_id
        )

        with SessionLocal() as db:
            context = sync_build_context(node_id, "polish")

            if not context.get("current_node"):
                raise ValueError(f"Node {node_id} not found")

            node_type = context["current_node"]["type"]
            template_name = get_template_name(node_type, "polish")

            prompt = template_engine.render_prompt(template_name, context)

            provider = get_sync_provider()
            polished_content = provider.generate(prompt)

            node = db.execute(
                select(Node).where(Node.id == UUID(node_id))
            ).scalar_one_or_none()

            if node:
                if isinstance(node.content, dict):
                    node.content["text"] = polished_content
                else:
                    node.content = {"text": polished_content}
                node.ai_status = NodeStatus.DONE
                db.commit()

            task_log = db.execute(
                select(AiTaskLog).where(AiTaskLog.id == UUID(task_id))
            ).scalar_one_or_none()

            if task_log:
                task_log.task_status = TaskStatus.SUCCESS
                db.commit()

        logger.info(
            "polish_content_completed",
            celery_task_id=self.request.id,
            task_id=task_id,
            node_id=node_id
        )

        return {
            "status": "completed",
            "task_id": task_id,
            "node_id": node_id,
            "polished_content": polished_content
        }

    except Exception as e:
        logger.error(
            "polish_content_failed",
            celery_task_id=self.request.id,
            task_id=task_id,
            error=str(e),
            exc_info=True
        )

        try:
            with SessionLocal() as db:
                task_log = db.execute(
                    select(AiTaskLog).where(AiTaskLog.id == UUID(task_id))
                ).scalar_one_or_none()

                if task_log:
                    task_log.task_status = TaskStatus.FAILED
                    task_log.error_message = str(e)
                    db.commit()
        except Exception:
            pass

        raise self.retry(exc=e, countdown=60, max_retries=3)
