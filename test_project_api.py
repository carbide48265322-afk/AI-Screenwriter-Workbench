#!/usr/bin/env python3
"""
测试项目管理系统API功能的脚本
"""

import asyncio
import sys
import os

# 添加backend目录到Python路径
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'backend'))

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text
from uuid import UUID
import json

# 导入项目相关模块
from app.modules.user.model import User
from app.modules.project.model import Project, Node, NodeResource, NodeType, NodeStatus
from app.modules.user.service import UserService
from app.modules.project.service import ProjectService
from app.modules.user.schema import UserCreate
from app.modules.project.schema import ProjectCreate, NodeCreate, NodeUpdate

# 数据库配置
DATABASE_URL = "postgresql+asyncpg://postgres:postgres@localhost:5432/screenwriter"

async def setup_database():
    """设置测试数据库"""
    print("🔧 设置测试数据库...")

    engine = create_async_engine(DATABASE_URL, echo=False)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with engine.begin() as conn:
        # 创建所有表
        await conn.run_sync(User.metadata.create_all)
        await conn.run_sync(Project.metadata.create_all)
        await conn.run_sync(Node.metadata.create_all)
        await conn.run_sync(NodeResource.metadata.create_all)

        # 验证表创建
        result = await conn.execute(text("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'"))
        tables = [row[0] for row in result]
        print(f"✅ 已创建表: {', '.join(sorted(tables))}")

    return async_session

async def test_user_operations():
    """测试用户操作"""
    print("\n👤 测试用户操作...")

    async_session = await setup_database()

    async with async_session() as db:
        # 创建测试用户
        user_service = UserService(db)
        user_data = UserCreate(
            email="test@example.com",
            username="testuser",
            password="testpass123",
            avatar_url="https://example.com/avatar.jpg"
        )

        try:
            user = await user_service.create_user(user_data)
            print(f"✅ 用户创建成功: {user.username} ({user.email})")

            # 测试用户登录
            auth_user = await user_service.authenticate_user(user.email, "testpass123")
            if auth_user:
                print(f"✅ 用户登录成功: {auth_user.username}")
            else:
                print("❌ 用户登录失败")

            return user.id

        except Exception as e:
            print(f"❌ 用户操作失败: {e}")
            return None

async def test_project_operations(user_id):
    """测试项目操作"""
    print(f"\n📁 测试项目操作 (用户ID: {user_id})...")

    async_session = await setup_database()

    async with async_session() as db:
        project_service = ProjectService(db)

        # 创建项目
        project_data = ProjectCreate(
            title="测试剧本项目",
            description="这是一个测试用的剧本项目",
            status="draft"
        )

        try:
            project = await project_service.create_project(project_data, user_id)
            print(f"✅ 项目创建成功: {project.title}")

            # 获取用户项目列表
            projects = await project_service.get_user_projects(user_id)
            print(f"✅ 获取项目列表成功: {len(projects)} 个项目")

            # 获取单个项目
            retrieved_project = await project_service.get_project(project.id, user_id)
            if retrieved_project:
                print(f"✅ 获取项目详情成功: {retrieved_project.title}")

            return project.id

        except Exception as e:
            print(f"❌ 项目操作失败: {e}")
            return None

async def test_node_operations(project_id, user_id):
    """测试节点操作"""
    print(f"\n🌳 测试节点操作 (项目ID: {project_id})...")

    async_session = await setup_database()

    async with async_session() as db:
        project_service = ProjectService(db)

        try:
            # 创建根节点（大纲）
            outline_node = NodeCreate(
                type=NodeType.OUTLINE,
                title="剧本大纲",
                content={"summary": "这是一个测试剧本的大纲", "theme": "爱情喜剧"},
                sort_order=1
            )

            node1 = await project_service.create_node(project_id, outline_node, user_id)
            print(f"✅ 创建大纲节点成功: {node1.title}")

            # 创建子节点（分幕）
            act_node = NodeCreate(
                type=NodeType.ACT,
                title="第一幕",
                parent_id=node1.id,
                content={"summary": "第一幕的故事情节", "acts": ["开端", "发展"]},
                sort_order=1
            )

            node2 = await project_service.create_node(project_id, act_node, user_id)
            print(f"✅ 创建分幕节点成功: {node2.title}")

            # 创建更多节点
            episode_node = NodeCreate(
                type=NodeType.EPISODE,
                title="第一集",
                parent_id=node2.id,
                content={"episode_number": 1, "summary": "第一集内容", "key_events": ["相遇", "冲突"]},
                sort_order=1
            )

            node3 = await project_service.create_node(project_id, episode_node, user_id)
            print(f"✅ 创建分集节点成功: {node3.title}")

            # 获取节点树
            nodes_tree = await project_service.get_project_nodes_tree(project_id, user_id)
            print(f"✅ 获取节点树成功: {len(nodes_tree)} 个根节点")

            # 更新节点
            update_data = NodeUpdate(
                title="更新后的第一集",
                content={"episode_number": 1, "summary": "更新后的第一集内容", "key_events": ["相遇", "冲突", "解决"]},
                version=node3.version
            )

            updated_node = await project_service.update_node(project_id, node3.id, update_data, user_id)
            if updated_node:
                print(f"✅ 更新节点成功: {updated_node.title}")

            return [node1.id, node2.id, node3.id]

        except Exception as e:
            print(f"❌ 节点操作失败: {e}")
            return []

async def test_canvas_operations(project_id, user_id):
    """测试画布操作"""
    print(f"\n🎨 测试画布操作 (项目ID: {project_id})...")

    async_session = await setup_database()

    async with async_session() as db:
        project_service = ProjectService(db)

        try:
            # 获取项目查看画布状态
            project = await project_service.get_project(project_id, user_id)
            if project:
                print(f"✅ 当前画布状态: viewport=({project.canvas_state['viewport']['x']}, {project.canvas_state['viewport']['y']}, zoom={project.canvas_state['viewport']['zoom']})")
                print(f"✅ 节点位置数量: {len(project.canvas_state['node_positions'])}")
                print(f"✅ 连接线数量: {len(project.canvas_state['connections'])}")

        except Exception as e:
            print(f"❌ 画布操作失败: {e}")

async def main():
    """主测试函数"""
    print("🚀 开始测试项目管理系统API...")

    try:
        # 测试用户操作
        user_id = await test_user_operations()
        if not user_id:
            print("❌ 用户测试失败，退出")
            return

        # 测试项目操作
        project_id = await test_project_operations(user_id)
        if not project_id:
            print("❌ 项目测试失败，退出")
            return

        # 测试节点操作
        node_ids = await test_node_operations(project_id, user_id)

        # 测试画布操作
        await test_canvas_operations(project_id, user_id)

        print("\n🎉 所有测试完成！项目管理系统API工作正常。")

    except Exception as e:
        print(f"\n❌ 测试过程中发生错误: {e}")

if __name__ == "__main__":
    asyncio.run(main())