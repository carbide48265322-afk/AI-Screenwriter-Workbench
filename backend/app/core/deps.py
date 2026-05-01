from typing import Optional, Dict, Any, List
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.db.session import get_db
from app.modules.project.model import Node, Project
from app.modules.user.model import User
from app.core.exceptions import NotFoundError, PermissionDeniedError


async def get_project_context(
    db: AsyncSession,
    project_id: UUID,
    user_id: UUID
) -> Project:
    result = await db.execute(
        select(Project)
        .where(Project.id == project_id, Project.owner_id == user_id)
    )
    project = result.scalar_one_or_none()
    if not project:
        raise NotFoundError("项目不存在")
    return project


async def get_node_with_context(
    db: AsyncSession,
    node_id: UUID,
    user_id: UUID
) -> Dict[str, Any]:
    result = await db.execute(
        select(Node)
        .where(Node.id == node_id)
        .options(
            selectinload(Node.project),
            selectinload(Node.parent),
            selectinload(Node.children)
        )
    )
    node = result.scalar_one_or_none()
    if not node:
        raise NotFoundError("节点不存在")
    
    if node.project.owner_id != user_id:
        raise PermissionDeniedError("无权访问此节点")
    
    parent_chain = await _get_parent_chain(db, node)
    siblings = await _get_siblings(db, node)
    
    return {
        "node": node,
        "parent_chain": parent_chain,
        "siblings": siblings
    }


async def _get_parent_chain(db: AsyncSession, node: Node) -> List[Node]:
    chain = []
    current = node.parent
    while current:
        chain.append(current)
        result = await db.execute(
            select(Node).where(Node.id == current.id)
        )
        current = result.scalar_one_or_none()
        if current:
            current = current.parent
    return list(reversed(chain))


async def _get_siblings(db: AsyncSession, node: Node) -> List[Node]:
    if not node.parent_id:
        result = await db.execute(
            select(Node)
            .where(
                Node.project_id == node.project_id,
                Node.parent_id.is_(None)
            )
            .order_by(Node.sort_order)
        )
    else:
        result = await db.execute(
            select(Node)
            .where(Node.parent_id == node.parent_id)
            .order_by(Node.sort_order)
        )
    return list(result.scalars().all())


async def get_project_resources(
    db: AsyncSession,
    project_id: UUID
) -> Dict[str, List[Node]]:
    from app.modules.project.model import NodeType
    
    result = await db.execute(
        select(Node)
        .where(
            Node.project_id == project_id,
            Node.type.in_([NodeType.CHARACTER, NodeType.SCENE])
        )
    )
    nodes = result.scalars().all()
    
    characters = [n for n in nodes if n.type == NodeType.CHARACTER]
    scenes = [n for n in nodes if n.type == NodeType.SCENE]
    
    return {
        "characters": characters,
        "scenes": scenes
    }
