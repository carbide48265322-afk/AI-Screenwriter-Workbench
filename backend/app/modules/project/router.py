from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional
from uuid import UUID

from app.db.session import get_db
from app.modules.project.schema import (
    ProjectCreate, ProjectResponse, ProjectUpdate,
    NodeCreate, NodeResponse, NodeUpdate, NodeTree,
    CanvasUpdate, BulkNodeCreate, BulkNodeUpdate,
    ResourceResponse, ConnectionCreate, ConnectionUpdate
)
from app.modules.project.service import ProjectService
from app.core.auth import get_current_active_user
from app.modules.user.model import User
import structlog

logger = structlog.get_logger()
router = APIRouter()


# Project endpoints
@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
async def create_project(
    project_data: ProjectCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Create a new project."""
    try:
        project_service = ProjectService(db)
        project = await project_service.create_project(project_data, current_user.id)
        logger.info("project_created", project_id=str(project.id), user_id=str(current_user.id))
        return project
    except Exception as e:
        logger.error("project_creation_failed", error=str(e), user_id=str(current_user.id))
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Project creation failed"
        )


@router.get("", response_model=List[ProjectResponse])
async def list_projects(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """List user's projects."""
    try:
        project_service = ProjectService(db)
        projects = await project_service.get_user_projects(current_user.id, skip, limit)
        return projects
    except Exception as e:
        logger.error("project_list_failed", error=str(e), user_id=str(current_user.id))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve projects"
        )


@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(
    project_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Get project details."""
    try:
        project_service = ProjectService(db)
        project = await project_service.get_project(project_id, current_user.id)
        if not project:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found"
            )
        return project
    except HTTPException:
        raise
    except Exception as e:
        logger.error("project_retrieve_failed", error=str(e), project_id=str(project_id))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve project"
        )


@router.put("/{project_id}", response_model=ProjectResponse)
async def update_project(
    project_id: UUID,
    project_data: ProjectUpdate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Update project."""
    try:
        project_service = ProjectService(db)
        project = await project_service.update_project(project_id, project_data, current_user.id)
        if not project:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found"
            )
        logger.info("project_updated", project_id=str(project_id), user_id=str(current_user.id))
        return project
    except HTTPException:
        raise
    except Exception as e:
        logger.error("project_update_failed", error=str(e), project_id=str(project_id))
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Project update failed"
        )


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete project."""
    try:
        project_service = ProjectService(db)
        deleted = await project_service.delete_project(project_id, current_user.id)
        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found"
            )
        logger.info("project_deleted", project_id=str(project_id), user_id=str(current_user.id))
    except HTTPException:
        raise
    except Exception as e:
        logger.error("project_deletion_failed", error=str(e), project_id=str(project_id))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Project deletion failed"
        )


# Node endpoints
@router.post("/{project_id}/nodes", response_model=NodeResponse, status_code=status.HTTP_201_CREATED)
async def create_node(
    project_id: UUID,
    node_data: NodeCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Create a new node."""
    try:
        project_service = ProjectService(db)
        node = await project_service.create_node(project_id, node_data, current_user.id)
        if not node:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found"
            )
        logger.info("node_created", node_id=str(node.id), project_id=str(project_id))
        return node
    except HTTPException:
        raise
    except Exception as e:
        logger.error("node_creation_failed", error=str(e), project_id=str(project_id))
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Node creation failed"
        )


@router.get("/{project_id}/nodes", response_model=List[NodeTree])
async def get_project_nodes(
    project_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Get project nodes as tree structure."""
    try:
        project_service = ProjectService(db)
        nodes = await project_service.get_project_nodes_tree(project_id, current_user.id)
        return nodes
    except Exception as e:
        logger.error("nodes_retrieve_failed", error=str(e), project_id=str(project_id))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve nodes"
        )


@router.put("/{project_id}/nodes/{node_id}", response_model=NodeResponse)
async def update_node(
    project_id: UUID,
    node_id: UUID,
    node_data: NodeUpdate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Update node."""
    try:
        project_service = ProjectService(db)
        node = await project_service.update_node(project_id, node_id, node_data, current_user.id)
        if not node:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Node not found"
            )
        logger.info("node_updated", node_id=str(node_id), project_id=str(project_id))
        return node
    except HTTPException:
        raise
    except Exception as e:
        logger.error("node_update_failed", error=str(e), node_id=str(node_id))
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Node update failed"
        )


@router.delete("/{project_id}/nodes/{node_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_node(
    project_id: UUID,
    node_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete node and its children."""
    try:
        project_service = ProjectService(db)
        deleted = await project_service.delete_node(project_id, node_id, current_user.id)
        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Node not found"
            )
        logger.info("node_deleted", node_id=str(node_id), project_id=str(project_id))
    except HTTPException:
        raise
    except Exception as e:
        logger.error("node_deletion_failed", error=str(e), node_id=str(node_id))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Node deletion failed"
        )