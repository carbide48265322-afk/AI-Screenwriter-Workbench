from typing import Dict, Any, Optional, AsyncGenerator, Generator
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.ai.context_builder import ContextBuilder
from app.modules.ai.template_engine import render_prompt
from app.modules.ai.providers import get_provider, BaseAIProvider
from app.modules.project.model import Node, AiTaskLog, TaskType, TaskStatus, NodeStatus
from sqlalchemy import select, update
from sqlalchemy.orm import selectinload
import structlog

logger = structlog.get_logger()


class AIOrchestrator:
    """Orchestrator for AI generation tasks."""

    def __init__(self, db: AsyncSession):
        self.db = db
        self.context_builder = ContextBuilder(db)
        self.provider: BaseAIProvider = get_provider()

    async def polish_text(
        self,
        node_id: UUID,
        user_id: UUID
    ) -> AsyncGenerator[Dict[str, Any], None]:
        """Polish text content with streaming response.

        Args:
            node_id: The node to polish.
            user_id: The user requesting the polish.

        Yields:
            Progress and completion events.
        """
        yield {"type": "progress", "message": "正在构建上下文..."}

        context = await self.context_builder.build_context(node_id, "polish")
        if not context.get("current_node"):
            yield {"type": "error", "message": "节点不存在"}
            return

        node_type = context["current_node"]["type"]
        template_name = self.context_builder.get_template_name(node_type, "polish")

        yield {"type": "progress", "message": "正在生成内容..."}

        prompt = render_prompt(template_name, context)

        result_text = ""
        for chunk in self.provider.generate_stream(prompt):
            result_text += chunk
            yield {"type": "chunk", "content": chunk}

        await self._update_node_content(node_id, result_text)

        yield {
            "type": "complete",
            "node_id": str(node_id),
            "content": result_text
        }

    async def translate_prompt(
        self,
        node_id: UUID,
        user_id: UUID
    ) -> AsyncGenerator[Dict[str, Any], None]:
        """Translate shot description to English prompt with streaming.

        Args:
            node_id: The shot node to translate.
            user_id: The user requesting the translation.

        Yields:
            Progress and completion events.
        """
        yield {"type": "progress", "message": "正在构建上下文..."}

        context = await self.context_builder.build_context(node_id, "translate_prompt")
        if not context.get("current_node"):
            yield {"type": "error", "message": "节点不存在"}
            return

        template_name = "shot_to_prompt"

        yield {"type": "progress", "message": "正在翻译为英文提示词..."}

        prompt = render_prompt(template_name, context)

        result_text = ""
        for chunk in self.provider.generate_stream(prompt):
            result_text += chunk
            yield {"type": "chunk", "content": chunk}

        await self._update_node_prompt(node_id, result_text)

        yield {
            "type": "complete",
            "node_id": str(node_id),
            "content": result_text
        }

    async def generate_children(
        self,
        node_id: UUID,
        child_type: str,
        count: int,
        user_id: UUID
    ) -> Dict[str, Any]:
        """Generate child nodes (async via Celery, returns task info).

        This method creates the task record and queues it for async processing.

        Args:
            node_id: The parent node.
            child_type: Type of child nodes to generate.
            count: Number of child nodes to generate.
            user_id: The user requesting the generation.

        Returns:
            Task information with task_id for tracking.
        """
        node = await self.context_builder._get_node_with_project(node_id)
        if not node:
            return {"error": "节点不存在"}

        task_log = AiTaskLog(
            project_id=node.project_id,
            node_id=node_id,
            task_type=TaskType.GENERATE_CHILDREN,
            task_status=TaskStatus.PENDING,
            input_summary=f"Generate {count} {child_type} nodes"
        )

        self.db.add(task_log)
        await self.db.commit()
        await self.db.refresh(task_log)

        from app.modules.ai.tasks.generate_tasks import generate_children_task
        celery_task = generate_children_task.delay(
            task_id=str(task_log.id),
            node_id=str(node_id),
            child_type=child_type,
            count=count
        )

        task_log.celery_task_id = celery_task.id
        self.db.add(task_log)
        await self.db.commit()

        return {
            "status": "pending",
            "task_id": str(task_log.id),
            "celery_task_id": celery_task.id
        }

    async def _update_node_content(self, node_id: UUID, content: str) -> None:
        """Update node content."""
        result = await self.db.execute(
            select(Node).where(Node.id == node_id)
        )
        node = result.scalar_one_or_none()
        if node:
            if isinstance(node.content, dict):
                node.content["text"] = content
            else:
                node.content = {"text": content}
            node.ai_status = NodeStatus.DONE
            self.db.add(node)
            await self.db.commit()

    async def _update_node_prompt(self, node_id: UUID, prompt: str) -> None:
        """Update node's English prompt field."""
        result = await self.db.execute(
            select(Node).where(Node.id == node_id)
        )
        node = result.scalar_one_or_none()
        if node:
            if isinstance(node.content, dict):
                node.content["english_prompt"] = prompt
            else:
                node.content = {"english_prompt": prompt}
            node.ai_status = NodeStatus.DONE
            self.db.add(node)
            await self.db.commit()

    async def get_task_status(self, task_id: UUID, user_id: UUID) -> Optional[Dict[str, Any]]:
        """Get task status.

        Args:
            task_id: The task log ID.
            user_id: The user requesting the status.

        Returns:
            Task status information.
        """
        result = await self.db.execute(
            select(AiTaskLog)
            .where(AiTaskLog.id == task_id)
            .options(selectinload(AiTaskLog.project))
        )
        task = result.scalar_one_or_none()

        if not task:
            return None

        if task.project.owner_id != user_id:
            return None

        return {
            "task_id": str(task.id),
            "task_type": task.task_type.value if hasattr(task.task_type, 'value') else task.task_type,
            "task_status": task.task_status.value if hasattr(task.task_status, 'value') else task.task_status,
            "celery_task_id": task.celery_task_id,
            "node_id": str(task.node_id) if task.node_id else None,
            "error_message": task.error_message,
            "created_at": task.created_at.isoformat() if task.created_at else None,
            "finished_at": task.finished_at.isoformat() if task.finished_at else None,
        }

    async def get_project_tasks(
        self,
        project_id: UUID,
        user_id: UUID,
        limit: int = 20
    ) -> list:
        """Get tasks for a project.

        Args:
            project_id: The project ID.
            user_id: The user requesting the tasks.
            limit: Maximum number of tasks to return.

        Returns:
            List of task information.
        """
        result = await self.db.execute(
            select(AiTaskLog)
            .where(AiTaskLog.project_id == project_id)
            .order_by(AiTaskLog.created_at.desc())
            .limit(limit)
        )
        tasks = result.scalars().all()

        return [
            {
                "task_id": str(task.id),
                "task_type": task.task_type.value if hasattr(task.task_type, 'value') else task.task_type,
                "task_status": task.task_status.value if hasattr(task.task_status, 'value') else task.task_status,
                "node_id": str(task.node_id) if task.node_id else None,
                "error_message": task.error_message,
                "created_at": task.created_at.isoformat() if task.created_at else None,
                "finished_at": task.finished_at.isoformat() if task.finished_at else None,
            }
            for task in tasks
        ]
