from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, delete, func
from sqlalchemy.orm import selectinload
from uuid import UUID
from typing import List, Optional, Dict, Any

from app.modules.project.model import Project, Node, NodeResource, NodeType, AiTaskLog, TaskStatus
from app.modules.project.schema import (
    ProjectCreate, ProjectUpdate, NodeCreate, NodeUpdate, NodeTree,
    CanvasState, ResourceResponse
)
from app.modules.user.model import User
import structlog

logger = structlog.get_logger()


class ProjectService:
    """Service class for project operations."""

    def __init__(self, db: AsyncSession):
        self.db = db

    # Project operations
    async def create_project(self, project_data: ProjectCreate, owner_id: UUID) -> Project:
        """Create a new project."""
        db_project = Project(
            title=project_data.title,
            description=project_data.description,
            status=project_data.status,
            owner_id=owner_id
        )

        self.db.add(db_project)
        await self.db.commit()
        await self.db.refresh(db_project)

        return db_project

    async def get_project(self, project_id: UUID, user_id: UUID) -> Optional[Project]:
        """Get project by ID, ensuring user owns it."""
        result = await self.db.execute(
            select(Project)
            .where(Project.id == project_id, Project.owner_id == user_id)
        )
        return result.scalar_one_or_none()

    async def get_user_projects(self, user_id: UUID, skip: int = 0, limit: int = 100) -> List[Project]:
        """Get all projects for a user."""
        result = await self.db.execute(
            select(Project)
            .where(Project.owner_id == user_id)
            .order_by(Project.created_at.desc())
            .offset(skip)
            .limit(limit)
        )
        return result.scalars().all()

    async def update_project(self, project_id: UUID, project_data: ProjectUpdate, user_id: UUID) -> Optional[Project]:
        """Update project."""
        project = await self.get_project(project_id, user_id)
        if not project:
            return None

        update_data = project_data.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(project, field, value)

        self.db.add(project)
        await self.db.commit()
        await self.db.refresh(project)

        return project

    async def delete_project(self, project_id: UUID, user_id: UUID) -> bool:
        """Delete project."""
        project = await self.get_project(project_id, user_id)
        if not project:
            return False

        await self.db.delete(project)
        await self.db.commit()

        return True

    # Node operations
    async def create_node(self, project_id: UUID, node_data: NodeCreate, user_id: UUID) -> Optional[Node]:
        """Create a new node."""
        # Verify project exists and user owns it
        project = await self.get_project(project_id, user_id)
        if not project:
            return None

        db_node = Node(
            project_id=project_id,
            parent_id=node_data.parent_id,
            type=node_data.type,
            title=node_data.title,
            sort_order=node_data.sort_order,
            content=node_data.content,
            meta=node_data.meta,
            version=node_data.version
        )

        self.db.add(db_node)
        await self.db.commit()
        await self.db.refresh(db_node)

        return db_node

    async def get_project_nodes_tree(self, project_id: UUID, user_id: UUID) -> List[NodeTree]:
        """Get all nodes for a project as a tree structure."""
        # Verify project exists and user owns it
        project = await self.get_project(project_id, user_id)
        if not project:
            return []

        # Get all nodes for the project
        result = await self.db.execute(
            select(Node)
            .where(Node.project_id == project_id)
            .options(selectinload(Node.children), selectinload(Node.resources))
        )
        nodes = result.scalars().all()

        # Build tree structure
        node_map = {node.id: node for node in nodes}
        root_nodes = []

        for node in nodes:
            if node.parent_id is None:
                root_nodes.append(self._node_to_tree(node, node_map))

        return root_nodes

    async def update_node(self, project_id: UUID, node_id: UUID, node_data: NodeUpdate, user_id: UUID) -> Optional[Node]:
        """Update node with optimistic locking."""
        # Verify project exists and user owns it
        project = await self.get_project(project_id, user_id)
        if not project:
            return None

        # Get node with version check
        result = await self.db.execute(
            select(Node)
            .where(
                Node.id == node_id,
                Node.project_id == project_id
            )
        )
        node = result.scalar_one_or_none()

        if not node:
            return None

        # Check version for optimistic locking
        if node.version != node_data.version:
            raise ValueError("Node version mismatch - concurrent modification detected")

        # Update node
        update_data = node_data.dict(exclude_unset=True, exclude={'version'})
        for field, value in update_data.items():
            setattr(node, field, value)

        # Increment version
        node.version += 1

        self.db.add(node)
        await self.db.commit()
        await self.db.refresh(node)

        return node

    async def delete_node(self, project_id: UUID, node_id: UUID, user_id: UUID) -> bool:
        """Delete node and its children."""
        # Verify project exists and user owns it
        project = await self.get_project(project_id, user_id)
        if not project:
            return False

        # Delete node (cascade will handle children)
        result = await self.db.execute(
            delete(Node)
            .where(
                Node.id == node_id,
                Node.project_id == project_id
            )
        )

        await self.db.commit()

        return result.rowcount > 0

    def _node_to_tree(self, node: Node, node_map: dict) -> NodeTree:
        """Convert Node model to NodeTree schema."""
        return NodeTree(
            id=node.id,
            project_id=node.project_id,
            parent_id=node.parent_id,
            type=node.type,
            title=node.title,
            sort_order=node.sort_order,
            content=node.content,
            meta=node.meta,
            version=node.version,
            ai_status=node.ai_status,
            created_at=node.created_at,
            updated_at=node.updated_at,
            children=[self._node_to_tree(child, node_map) for child in node.children],
            resources=[resource.resource_id for resource in node.resources]
        )

    async def get_project_dashboard(self, project_id: UUID, user_id: UUID) -> Optional[Dict[str, Any]]:
        """Get project dashboard with aggregated data."""
        project = await self.get_project(project_id, user_id)
        if not project:
            return None

        result = await self.db.execute(
            select(Node)
            .where(Node.project_id == project_id)
            .options(selectinload(Node.children))
        )
        nodes = result.scalars().all()

        characters = [n for n in nodes if n.type == NodeType.CHARACTER]
        scenes = [n for n in nodes if n.type == NodeType.SCENE]
        story_nodes = [n for n in nodes if n.type not in [NodeType.CHARACTER, NodeType.SCENE]]

        task_result = await self.db.execute(
            select(AiTaskLog)
            .where(AiTaskLog.project_id == project_id)
            .order_by(AiTaskLog.created_at.desc())
            .limit(10)
        )
        recent_tasks = task_result.scalars().all()

        running_tasks = sum(1 for t in recent_tasks if t.task_status == TaskStatus.RUNNING)
        pending_tasks = sum(1 for t in recent_tasks if t.task_status == TaskStatus.PENDING)

        return {
            "project": {
                "id": str(project.id),
                "title": project.title,
                "status": project.status,
                "created_at": project.created_at.isoformat(),
                "updated_at": project.updated_at.isoformat()
            },
            "user": {
                "id": str(user_id)
            },
            "canvas_state": project.canvas_state,
            "node_tree": [self._node_to_tree(n, {n.id: n for n in nodes}) for n in story_nodes if n.parent_id is None],
            "resource_pool": {
                "characters": [
                    {"id": str(n.id), "title": n.title, "content": n.content}
                    for n in characters
                ],
                "scenes": [
                    {"id": str(n.id), "title": n.title, "content": n.content}
                    for n in scenes
                ]
            },
            "ai_tasks": {
                "running": running_tasks,
                "pending": pending_tasks
            },
            "stats": {
                "total_nodes": len(nodes),
                "story_nodes": len(story_nodes),
                "characters": len(characters),
                "scenes": len(scenes)
            }
        }

    async def get_canvas_state(self, project_id: UUID, user_id: UUID) -> Optional[Dict[str, Any]]:
        """Get canvas state for a project."""
        project = await self.get_project(project_id, user_id)
        if not project:
            return None
        return project.canvas_state

    async def update_canvas_state(self, project_id: UUID, canvas_state: CanvasState, user_id: UUID) -> bool:
        """Update canvas state for a project."""
        project = await self.get_project(project_id, user_id)
        if not project:
            return False

        project.canvas_state = canvas_state.model_dump()
        self.db.add(project)
        await self.db.commit()
        return True

    async def get_node_by_id(self, node_id: UUID, user_id: UUID) -> Optional[Node]:
        """Get a single node by ID, verifying user access."""
        result = await self.db.execute(
            select(Node)
            .where(Node.id == node_id)
            .options(selectinload(Node.project))
        )
        node = result.scalar_one_or_none()

        if not node:
            return None

        if node.project.owner_id != user_id:
            return None

        return node

    async def move_node(
        self,
        node_id: UUID,
        new_parent_id: Optional[UUID],
        new_sort_order: Optional[int],
        user_id: UUID
    ) -> bool:
        """Move a node to a new parent or change sort order."""
        node = await self.get_node_by_id(node_id, user_id)
        if not node:
            return False

        if new_parent_id is not None:
            new_parent = await self.get_node_by_id(new_parent_id, user_id)
            if not new_parent:
                return False
            if new_parent.project_id != node.project_id:
                return False
            node.parent_id = new_parent_id

        if new_sort_order is not None:
            node.sort_order = new_sort_order

        self.db.add(node)
        await self.db.commit()
        return True

    async def batch_move_nodes(self, moves: List[dict], user_id: UUID) -> int:
        """Batch move multiple nodes."""
        moved_count = 0
        for move in moves:
            node_id = UUID(move.get("node_id"))
            new_parent_id = move.get("new_parent_id")
            new_sort_order = move.get("new_sort_order")

            if new_parent_id:
                new_parent_id = UUID(new_parent_id)

            moved = await self.move_node(node_id, new_parent_id, new_sort_order, user_id)
            if moved:
                moved_count += 1

        return moved_count

    async def associate_resource(
        self,
        node_id: UUID,
        resource_id: UUID,
        resource_type: str,
        user_id: UUID
    ) -> Optional[NodeResource]:
        """Associate a resource with a node."""
        node = await self.get_node_by_id(node_id, user_id)
        if not node:
            return None

        resource = await self.get_node_by_id(resource_id, user_id)
        if not resource:
            return None

        if resource.type not in [NodeType.CHARACTER, NodeType.SCENE]:
            return None

        existing = await self.db.execute(
            select(NodeResource).where(
                NodeResource.node_id == node_id,
                NodeResource.resource_id == resource_id
            )
        )
        if existing.scalar_one_or_none():
            return None

        association = NodeResource(
            node_id=node_id,
            resource_id=resource_id,
            resource_type=resource_type
        )
        self.db.add(association)
        await self.db.commit()
        await self.db.refresh(association)
        return association

    async def get_node_resources(self, node_id: UUID, user_id: UUID) -> List[ResourceResponse]:
        """Get all resources associated with a node."""
        node = await self.get_node_by_id(node_id, user_id)
        if not node:
            return []

        result = await self.db.execute(
            select(NodeResource)
            .where(NodeResource.node_id == node_id)
            .options(selectinload(NodeResource.resource))
        )
        associations = result.scalars().all()

        resources = []
        for assoc in associations:
            if assoc.resource:
                resources.append(ResourceResponse(
                    id=assoc.resource.id,
                    type=assoc.resource_type,
                    content=assoc.resource.content,
                    created_at=assoc.created_at
                ))
        return resources

    async def disassociate_resource(self, node_id: UUID, resource_id: UUID, user_id: UUID) -> bool:
        """Remove a resource association from a node."""
        node = await self.get_node_by_id(node_id, user_id)
        if not node:
            return False

        result = await self.db.execute(
            delete(NodeResource).where(
                NodeResource.node_id == node_id,
                NodeResource.resource_id == resource_id
            )
        )
        await self.db.commit()
        return result.rowcount > 0