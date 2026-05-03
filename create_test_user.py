#!/usr/bin/env python3
"""
创建测试用户脚本
"""

import asyncio
from uuid import UUID
from datetime import datetime
import sys

# 添加路径
sys.path.insert(0, '/Users/fangyan/Desktop/AI-Screenwriter-Workbench/backend')

from app.db.session import get_db
from app.modules.user.schema import UserCreate
from app.modules.user.service import UserService
from app.core.auth import get_password_hash


async def create_test_user():
    """创建测试用户"""
    async for db in get_db():
        try:
            # 检查用户是否已存在
            service = UserService(db)
            existing_user = await service.get_user_by_email("test@example.com")
            
            if existing_user:
                print("✅ 测试用户已存在！")
                print(f"📧 邮箱: test@example.com")
                print(f"🔐 密码: 12345678")
                print(f"👤 用户名: 测试用户")
                return
            
            # 创建新用户
            user_data = UserCreate(
                email="test@example.com",
                username="测试用户",
                password="12345678"
            )
            
            user = await service.create_user(user_data)
            
            print("✅ 测试用户创建成功！")
            print(f"🆔 用户ID: {user.id}")
            print(f"📧 邮箱: {user.email}")
            print(f"👤 用户名: {user.username}")
            print(f"🔐 密码: 12345678")
            return
            
        except Exception as e:
            print(f"❌ 错误: {e}")
            return


if __name__ == "__main__":
    asyncio.run(create_test_user())
