from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, delete
from sqlalchemy.orm import selectinload
from uuid import UUID
from typing import List, Optional

from app.modules.project.model import Project, Node, NodeResource
from app.modules.project.schema import ProjectCreate, ProjectUpdate, NodeCreate, NodeUpdate, NodeTree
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
        # This is a simplified conversion - in a real implementation,
        # you'd want to properly convert the content based on node type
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