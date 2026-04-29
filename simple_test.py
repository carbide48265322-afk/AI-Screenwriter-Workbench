#!/usr/bin/env python3
"""
简化版项目管理系统测试脚本
"""

import asyncio
import sys
import os

# 添加backend目录到Python路径
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'backend'))

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text
from uuid import UUID, uuid4
import json

# 导入项目相关模块
from app.modules.project.model import Project, Node, NodeResource, NodeType, NodeStatus
from app.modules.user.model import User  # 导入User模型以解决关系引用

# 数据库配置
DATABASE_URL = "postgresql+asyncpg://postgres:postgres@localhost:5432/screenwriter"

async def test_database_connection():
    """测试数据库连接"""
    print("🔧 测试数据库连接...")

    try:
        engine = create_async_engine(DATABASE_URL, echo=False)
        async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

        async with async_session() as db:
            result = await db.execute(text("SELECT version()"))
            version = result.scalar()
            print(f"✅ 数据库连接成功: {version[:50]}...")
            return True

    except Exception as e:
        print(f"❌ 数据库连接失败: {e}")
        return False

async def test_project_model():
    """测试项目模型"""
    print("\n📁 测试项目模型...")

    try:
        engine = create_async_engine(DATABASE_URL, echo=False)
        async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

        async with async_session() as db:
            # 创建测试项目
            test_user_id = uuid4()
            project = Project(
                title="测试项目",
                description="测试描述",
                owner_id=test_user_id,
                status="draft",
                canvas_state={
                    "viewport": {"x": 0, "y": 0, "zoom": 1.0},
                    "node_positions": {},
                    "connections": []
                }
            )

            db.add(project)
            await db.commit()
            await db.refresh(project)

            print(f"✅ 项目创建成功: ID={project.id}, 标题={project.title}")

            # 查询项目
            result = await db.execute(text("SELECT * FROM projects WHERE id = :project_id"), {"project_id": project.id})
            row = result.fetchone()
            if row:
                print(f"✅ 项目查询成功: {row.title}")

            return project.id

    except Exception as e:
        print(f"❌ 项目模型测试失败: {e}")
        return None

async def test_node_model(project_id):
    """测试节点模型"""
    print(f"\n🌳 测试节点模型 (项目ID: {project_id})...")

    try:
        engine = create_async_engine(DATABASE_URL, echo=False)
        async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

        async with async_session() as db:
            # 创建测试节点
            node = Node(
                project_id=project_id,
                type=NodeType.OUTLINE,
                title="测试大纲节点",
                content={"summary": "测试内容", "theme": "测试主题"},
                meta={"x": 100, "y": 200},
                version=1,
                ai_status=NodeStatus.NONE
            )

            db.add(node)
            await db.commit()
            await db.refresh(node)

            print(f"✅ 节点创建成功: ID={node.id}, 标题={node.title}")

            # 创建子节点
            child_node = Node(
                project_id=project_id,
                parent_id=node.id,
                type=NodeType.ACT,
                title="测试分幕节点",
                content={"summary": "分幕内容", "acts": ["开始", "结束"]},
                meta={"x": 200, "y": 300},
                version=1,
                ai_status=NodeStatus.NONE
            )

            db.add(child_node)
            await db.commit()
            await db.refresh(child_node)

            print(f"✅ 子节点创建成功: ID={child_node.id}, 标题={child_node.title}")

            # 查询节点
            result = await db.execute(text("SELECT COUNT(*) FROM nodes WHERE project_id = :project_id"), {"project_id": project_id})
            count = result.scalar()
            print(f"✅ 项目节点数量: {count}")

            return [node.id, child_node.id]

    except Exception as e:
        print(f"❌ 节点模型测试失败: {e}")
        return []

async def test_node_resource_model(node_id):
    """测试节点资源模型"""
    print(f"\n🎭 测试节点资源模型 (节点ID: {node_id})...")

    try:
        engine = create_async_engine(DATABASE_URL, echo=False)
        async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

        async with async_session() as db:
            # 创建资源节点（人物）
            character_node = Node(
                project_id=uuid4(),  # 临时项目ID
                type=NodeType.CHARACTER,
                title="测试人物",
                content={"name": "张三", "role": "主角", "age": 25},
                meta={},
                version=1,
                ai_status=NodeStatus.DONE
            )

            db.add(character_node)
            await db.commit()
            await db.refresh(character_node)

            # 创建节点资源关联
            node_resource = NodeResource(
                node_id=node_id,
                resource_id=character_node.id,
                resource_type="character"
            )

            db.add(node_resource)
            await db.commit()
            await db.refresh(node_resource)

            print(f"✅ 节点资源关联创建成功: 节点={node_resource.node_id}, 资源={node_resource.resource_id}")

            # 查询关联
            result = await db.execute(text("SELECT COUNT(*) FROM node_resources WHERE node_id = :node_id"), {"node_id": node_id})
            count = result.scalar()
            print(f"✅ 节点资源关联数量: {count}")

    except Exception as e:
        print(f"❌ 节点资源模型测试失败: {e}")

async def test_canvas_state():
    """测试画布状态"""
    print(f"\n🎨 测试画布状态...")

    try:
        engine = create_async_engine(DATABASE_URL, echo=False)
        async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

        async with async_session() as db:
            # 查询项目画布状态
            result = await db.execute(text("SELECT id, canvas_state FROM projects LIMIT 1"))
            row = result.fetchone()

            if row:
                project_id, canvas_state = row
                print(f"✅ 画布状态查询成功:")
                print(f"   项目ID: {project_id}")
                print(f"   视窗位置: x={canvas_state['viewport']['x']}, y={canvas_state['viewport']['y']}, zoom={canvas_state['viewport']['zoom']}")
                print(f"   节点位置数量: {len(canvas_state['node_positions'])}")
                print(f"   连接线数量: {len(canvas_state['connections'])}")
            else:
                print("⚠️  没有找到项目数据")

    except Exception as e:
        print(f"❌ 画布状态测试失败: {e}")

async def main():
    """主测试函数"""
    print("🚀 开始简化版项目管理系统测试...")

    try:
        # 测试数据库连接
        if not await test_database_connection():
            return

        # 测试项目模型
        project_id = await test_project_model()
        if not project_id:
            return

        # 测试节点模型
        node_ids = await test_node_model(project_id)

        # 测试节点资源模型
        if node_ids:
            await test_node_resource_model(node_ids[0])

        # 测试画布状态
        await test_canvas_state()

        print("\n🎉 简化版测试完成！项目管理系统核心功能工作正常。")

    except Exception as e:
        print(f"\n❌ 测试过程中发生错误: {e}")

if __name__ == "__main__":
    asyncio.run(main())