from typing import Dict, Any, List, Optional
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.modules.project.model import Node, Project, NodeType, NodeResource
import structlog

logger = structlog.get_logger()


class ContextBuilder:
    """Build context for AI generation based on node relationships."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def build_context(self, node_id: UUID, action: str) -> Dict[str, Any]:
        """Build complete context for AI generation.

        Args:
            node_id: The target node ID.
            action: The AI action type (generate_children, polish, translate_prompt).

        Returns:
            Context dictionary with all relevant information.
        """
        node = await self._get_node_with_project(node_id)
        if not node:
            return {}

        project = await self._get_project(node.project_id)
        canvas_state = project.canvas_state if project else {}

        context = {
            "current_node": self._node_to_dict(node),
            "parent_chain": await self._get_parent_chain(node),
            "referenced_nodes": await self._get_referenced_nodes(node_id, canvas_state),
            "sibling_nodes": await self._get_sibling_nodes(node),
            "resources": await self._get_associated_resources(node_id),
        }

        logger.info("context_built",
                   node_id=str(node_id),
                   action=action,
                   has_references=len(context["referenced_nodes"]) > 0,
                   has_siblings=len(context["sibling_nodes"]) > 0)

        return context

    async def _get_node_with_project(self, node_id: UUID) -> Optional[Node]:
        """Get node with project loaded."""
        result = await self.db.execute(
            select(Node)
            .where(Node.id == node_id)
            .options(selectinload(Node.project))
        )
        return result.scalar_one_or_none()

    async def _get_project(self, project_id: UUID) -> Optional[Project]:
        """Get project by ID."""
        result = await self.db.execute(
            select(Project).where(Project.id == project_id)
        )
        return result.scalar_one_or_none()

    def _node_to_dict(self, node: Node) -> Dict[str, Any]:
        """Convert node to dictionary for context."""
        return {
            "id": str(node.id),
            "type": node.type.value if hasattr(node.type, 'value') else node.type,
            "title": node.title,
            "content": node.content or {},
            "sort_order": node.sort_order,
            "parent_id": str(node.parent_id) if node.parent_id else None,
        }

    async def _get_parent_chain(self, node: Node) -> List[Dict[str, Any]]:
        """Get all ancestor nodes (from current to root)."""
        chain = []
        current = node

        while current.parent_id:
            result = await self.db.execute(
                select(Node).where(Node.id == current.parent_id)
            )
            parent = result.scalar_one_or_none()
            if not parent:
                break
            chain.insert(0, self._node_to_dict(parent))
            current = parent

        return chain

    async def _get_referenced_nodes(
        self,
        node_id: UUID,
        canvas_state: Dict[str, Any]
    ) -> List[Dict[str, Any]]:
        """Get nodes referenced via connections (incoming edges).

        Args:
            node_id: The target node ID.
            canvas_state: The canvas state containing connections.

        Returns:
            List of referenced nodes.
        """
        connections = canvas_state.get("connections", [])
        node_id_str = str(node_id)

        incoming_sources = [
            conn["source"]
            for conn in connections
            if conn.get("target") == node_id_str
        ]

        if not incoming_sources:
            return []

        referenced = []
        for source_id in incoming_sources:
            try:
                source_uuid = UUID(source_id)
                result = await self.db.execute(
                    select(Node).where(Node.id == source_uuid)
                )
                node = result.scalar_one_or_none()
                if node:
                    referenced.append(self._node_to_dict(node))
            except (ValueError, Exception) as e:
                logger.warning("invalid_node_id_in_connection",
                            source_id=source_id,
                            error=str(e))

        return referenced

    async def _get_sibling_nodes(self, node: Node) -> List[Dict[str, Any]]:
        """Get sibling nodes (same parent, same level)."""
        if not node.parent_id:
            return []

        result = await self.db.execute(
            select(Node).where(
                Node.parent_id == node.parent_id,
                Node.id != node.id
            )
        )
        siblings = result.scalars().all()

        return [self._node_to_dict(sibling) for sibling in siblings]

    async def _get_associated_resources(self, node_id: UUID) -> Dict[str, List[Dict[str, Any]]]:
        """Get all resources (characters and scenes) associated with the node."""
        result = await self.db.execute(
            select(NodeResource)
            .where(NodeResource.node_id == node_id)
            .options(selectinload(NodeResource.resource))
        )
        associations = result.scalars().all()

        characters = []
        scenes = []

        for assoc in associations:
            if assoc.resource:
                resource_dict = {
                    "id": str(assoc.resource.id),
                    "name": assoc.resource.title,
                    "type": assoc.resource_type,
                    "content": assoc.resource.content or {}
                }

                if assoc.resource.type == NodeType.CHARACTER:
                    characters.append(resource_dict)
                elif assoc.resource.type == NodeType.SCENE:
                    scenes.append(resource_dict)

        return {
            "characters": characters,
            "scenes": scenes
        }

    def get_template_name(self, node_type: str, action: str, child_type: Optional[str] = None) -> str:
        """Get the appropriate template name based on node type and action.

        Args:
            node_type: The current node type.
            action: The AI action type.
            child_type: The child type for generate_children action.

        Returns:
            Template name string.
        """
        if action == "generate_children":
            if child_type:
                return f"{node_type}_to_{child_type}"
            type_mapping = {
                NodeType.OUTLINE.value: "act",
                NodeType.ACT.value: "episode",
                NodeType.EPISODE.value: "script",
                NodeType.SCRIPT.value: "shot",
            }
            child_type = type_mapping.get(node_type, "child")
            return f"{node_type}_to_{child_type}"

        elif action == "polish":
            if node_type == NodeType.SCRIPT.value or node_type == "script":
                return "script_polish"
            elif node_type == NodeType.SHOT.value or node_type == "shot":
                return "shot_polish"
            return "script_polish"

        elif action == "translate_prompt":
            return "shot_to_prompt"

        return "default"
