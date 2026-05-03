from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from uuid import UUID
from typing import Optional
import json
import structlog

from app.db.session import get_db
from app.core.auth import get_current_active_user
from app.modules.user.model import User
from app.modules.project.model import AiTaskLog
from app.modules.ai.orchestrator import AIOrchestrator

logger = structlog.get_logger()

router = APIRouter()


@router.post("/generate")
async def generate_content(
    request: Request,
    node_id: str,
    action: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Generate content using AI.

    Supports two execution modes:
    - SSE streaming for polish and translate_prompt actions
    - Celery async for generate_children action
    """
    try:
        node_uuid = UUID(node_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid node_id format")

    if action == "generate_children":
        child_type = request.query_params.get("child_type", "episode")
        try:
            count = int(request.query_params.get("count", "3"))
        except ValueError:
            count = 3

        orchestrator = AIOrchestrator(db)
        result = await orchestrator.generate_children(
            node_id=node_uuid,
            child_type=child_type,
            count=count,
            user_id=current_user.id
        )

        if "error" in result:
            raise HTTPException(status_code=404, detail=result["error"])

        return result

    elif action in ["polish", "translate_prompt"]:
        return StreamingResponse(
            _stream_generation(db, node_uuid, action, current_user.id),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "X-Accel-Buffering": "no"
            }
        )

    else:
        raise HTTPException(
            status_code=400,
            detail=f"Unknown action: {action}"
        )


async def _stream_generation(
    db: AsyncSession,
    node_id: UUID,
    action: str,
    user_id: UUID
):
    """Stream AI generation results as SSE events."""
    orchestrator = AIOrchestrator(db)

    if action == "polish":
        generator = orchestrator.polish_text(node_id, user_id)
    elif action == "translate_prompt":
        generator = orchestrator.translate_prompt(node_id, user_id)
    else:
        yield f"data: {json.dumps({'type': 'error', 'message': 'Unknown action'})}\n\n"
        return

    try:
        async for event in generator:
            yield f"data: {json.dumps(event, ensure_ascii=False)}\n\n"
    except Exception as e:
        logger.error("stream_generation_error", error=str(e))
        yield f"data: {json.dumps({'type': 'error', 'message': str(e)})}\n\n"


@router.get("/tasks/{task_id}")
async def get_task_status(
    task_id: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Get AI task status and result."""
    try:
        task_uuid = UUID(task_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid task_id format")

    orchestrator = AIOrchestrator(db)
    result = await orchestrator.get_task_status(task_uuid, current_user.id)

    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")

    return result


@router.get("/tasks")
async def get_project_tasks(
    project_id: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
    limit: int = 20
):
    """Get all AI tasks for a project."""
    try:
        project_uuid = UUID(project_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid project_id format")

    orchestrator = AIOrchestrator(db)
    tasks = await orchestrator.get_project_tasks(
        project_id=project_uuid,
        user_id=current_user.id,
        limit=limit
    )

    return {"tasks": tasks}
