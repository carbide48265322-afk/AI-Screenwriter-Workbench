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


# Dashboard endpoint
@router.get("/{project_id}/dashboard")
async def get_project_dashboard(
    project_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Get project dashboard with aggregated data."""
    try:
        project_service = ProjectService(db)
        dashboard = await project_service.get_project_dashboard(project_id, current_user.id)
        if not dashboard:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found"
            )
        return dashboard
    except HTTPException:
        raise
    except Exception as e:
        logger.error("dashboard_retrieve_failed", error=str(e), project_id=str(project_id))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve dashboard"
        )


# Canvas endpoints
@router.get("/{project_id}/canvas")
async def get_canvas_state(
    project_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Get canvas state for a project."""
    try:
        project_service = ProjectService(db)
        canvas_state = await project_service.get_canvas_state(project_id, current_user.id)
        if canvas_state is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found"
            )
        return canvas_state
    except HTTPException:
        raise
    except Exception as e:
        logger.error("canvas_state_retrieve_failed", error=str(e), project_id=str(project_id))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve canvas state"
        )


@router.put("/{project_id}/canvas")
async def update_canvas_state(
    project_id: UUID,
    canvas_data: CanvasUpdate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Update canvas state for a project."""
    try:
        project_service = ProjectService(db)
        updated = await project_service.update_canvas_state(
            project_id, canvas_data.canvas_state, current_user.id
        )
        if not updated:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found"
            )
        logger.info("canvas_state_updated", project_id=str(project_id), user_id=str(current_user.id))
        return {"status": "success", "message": "Canvas state updated"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error("canvas_state_update_failed", error=str(e), project_id=str(project_id))
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Canvas state update failed"
        )


# Single node endpoint
@router.get("/nodes/{node_id}", response_model=NodeResponse)
async def get_single_node(
    node_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Get a single node by ID."""
    try:
        project_service = ProjectService(db)
        node = await project_service.get_node_by_id(node_id, current_user.id)
        if not node:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Node not found"
            )
        return node
    except HTTPException:
        raise
    except Exception as e:
        logger.error("node_retrieve_failed", error=str(e), node_id=str(node_id))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve node"
        )


# Node move endpoints
@router.patch("/nodes/{node_id}/move")
async def move_node(
    node_id: UUID,
    new_parent_id: Optional[UUID] = None,
    new_sort_order: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Move a node to a new parent or change sort order."""
    try:
        project_service = ProjectService(db)
        moved = await project_service.move_node(node_id, new_parent_id, new_sort_order, current_user.id)
        if not moved:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Node not found"
            )
        logger.info("node_moved", node_id=str(node_id), user_id=str(current_user.id))
        return {"status": "success", "message": "Node moved"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error("node_move_failed", error=str(e), node_id=str(node_id))
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Node move failed"
        )


@router.patch("/nodes/batch-move")
async def batch_move_nodes(
    moves: List[dict],
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Batch move multiple nodes."""
    try:
        project_service = ProjectService(db)
        moved_count = await project_service.batch_move_nodes(moves, current_user.id)
        logger.info("nodes_batch_moved", count=moved_count, user_id=str(current_user.id))
        return {"status": "success", "moved_count": moved_count}
    except Exception as e:
        logger.error("batch_move_failed", error=str(e))
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Batch move failed"
        )


# Resource association endpoints
@router.post("/nodes/{node_id}/resources", status_code=status.HTTP_201_CREATED)
async def associate_resource(
    node_id: UUID,
    resource_id: UUID,
    resource_type: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Associate a resource (character/scene) with a node."""
    try:
        project_service = ProjectService(db)
        association = await project_service.associate_resource(
            node_id, resource_id, resource_type, current_user.id
        )
        if not association:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Node or resource not found"
            )
        logger.info("resource_associated", node_id=str(node_id), resource_id=str(resource_id))
        return {"status": "success", "message": "Resource associated"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error("resource_association_failed", error=str(e), node_id=str(node_id))
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Resource association failed"
        )


@router.get("/nodes/{node_id}/resources", response_model=List[ResourceResponse])
async def get_node_resources(
    node_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Get all resources associated with a node."""
    try:
        project_service = ProjectService(db)
        resources = await project_service.get_node_resources(node_id, current_user.id)
        return resources
    except Exception as e:
        logger.error("resources_retrieve_failed", error=str(e), node_id=str(node_id))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve resources"
        )


@router.delete("/nodes/{node_id}/resources/{resource_id}", status_code=status.HTTP_204_NO_CONTENT)
async def disassociate_resource(
    node_id: UUID,
    resource_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Remove a resource association from a node."""
    try:
        project_service = ProjectService(db)
        disassociated = await project_service.disassociate_resource(
            node_id, resource_id, current_user.id
        )
        if not disassociated:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Association not found"
            )
        logger.info("resource_disassociated", node_id=str(node_id), resource_id=str(resource_id))
    except HTTPException:
        raise
    except Exception as e:
        logger.error("resource_disassociation_failed", error=str(e), node_id=str(node_id))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Resource disassociation failed"
        )