#!/usr/bin/env python3
"""
测试API端点的脚本
"""

import requests
import json
import time
import subprocess
import sys
import os

def start_backend():
    """启动后端服务"""
    print("🚀 启动后端服务...")

    # 设置环境变量
    env = os.environ.copy()
    env.update({
        'DATABASE_URL': 'postgresql+asyncpg://postgres:postgres@localhost:5432/screenwriter',
        'REDIS_URL': 'redis://localhost:6379/0',
        'SECRET_KEY': 'test-key-for-testing',
        'AI_PROVIDER': 'mock',
        'ENVIRONMENT': 'development',
        'DEBUG': 'true',
        'PYTHONPATH': os.path.join(os.path.dirname(__file__), 'backend')
    })

    # 启动后端进程
    process = subprocess.Popen([
        'uv', 'run', '--with', 'fastapi', '--with', 'uvicorn', '--with', 'sqlalchemy',
        '--with', 'asyncpg', '--with', 'pydantic', '--with', 'pydantic[email]',
        '--with', 'passlib', '--with', 'python-jose', '--with', 'pydantic-settings',
        '--with', 'structlog', '--with', 'bcrypt', '--with', 'python-multipart',
        'uvicorn', 'app.main:app', '--host', '0.0.0.0', '--port', '8000', '--reload'
    ], cwd=os.path.join(os.path.dirname(__file__), 'backend'), env=env)

    # 等待服务启动
    time.sleep(5)
    return process

def test_health_check():
    """测试健康检查端点"""
    print("\n🏥 测试健康检查端点...")

    try:
        response = requests.get('http://localhost:8000/api/health', timeout=10)
        if response.status_code == 200:
            data = response.json()
            print(f"✅ 健康检查成功: {data}")
            return True
        else:
            print(f"❌ 健康检查失败: {response.status_code} - {response.text}")
            return False
    except Exception as e:
        print(f"❌ 健康检查异常: {e}")
        return False

def test_user_registration():
    """测试用户注册端点"""
    print("\n👤 测试用户注册端点...")

    try:
        user_data = {
            "email": "test@example.com",
            "username": "testuser",
            "password": "testpass123",
            "avatar_url": "https://example.com/avatar.jpg"
        }

        response = requests.post('http://localhost:8000/api/v1/users/register', json=user_data, timeout=10)

        if response.status_code == 201:
            data = response.json()
            print(f"✅ 用户注册成功: {data['username']} ({data['email']})")
            return data['id']
        else:
            print(f"❌ 用户注册失败: {response.status_code} - {response.text}")
            return None
    except Exception as e:
        print(f"❌ 用户注册异常: {e}")
        return None

def test_user_login():
    """测试用户登录端点"""
    print("\n🔐 测试用户登录端点...")

    try:
        login_data = {
            "email": "test@example.com",
            "password": "testpass123"
        }

        # 注意：登录端点使用表单数据
        response = requests.post(
            'http://localhost:8000/api/v1/users/login',
            data=login_data,
            timeout=10
        )

        if response.status_code == 200:
            data = response.json()
            print(f"✅ 用户登录成功: 获取到访问令牌")
            return data['access_token']
        else:
            print(f"❌ 用户登录失败: {response.status_code} - {response.text}")
            return None
    except Exception as e:
        print(f"❌ 用户登录异常: {e}")
        return None

def test_project_creation(token):
    """测试项目创建端点"""
    print("\n📁 测试项目创建端点...")

    try:
        headers = {'Authorization': f'Bearer {token}'}
        project_data = {
            "title": "测试剧本项目",
            "description": "这是一个通过API测试创建的剧本项目",
            "status": "draft"
        }

        response = requests.post(
            'http://localhost:8000/api/v1/projects',
            json=project_data,
            headers=headers,
            timeout=10
        )

        if response.status_code == 201:
            data = response.json()
            print(f"✅ 项目创建成功: {data['title']} (ID: {data['id']})")
            return data['id']
        else:
            print(f"❌ 项目创建失败: {response.status_code} - {response.text}")
            return None
    except Exception as e:
        print(f"❌ 项目创建异常: {e}")
        return None

def test_project_listing(token):
    """测试项目列表端点"""
    print("\n📋 测试项目列表端点...")

    try:
        headers = {'Authorization': f'Bearer {token}'}

        response = requests.get(
            'http://localhost:8000/api/v1/projects',
            headers=headers,
            timeout=10
        )

        if response.status_code == 200:
            data = response.json()
            print(f"✅ 项目列表获取成功: {len(data)} 个项目")
            for project in data:
                print(f"   - {project['title']} (状态: {project['status']})")
            return True
        else:
            print(f"❌ 项目列表获取失败: {response.status_code} - {response.text}")
            return False
    except Exception as e:
        print(f"❌ 项目列表获取异常: {e}")
        return False

def test_node_creation(token, project_id):
    """测试节点创建端点"""
    print(f"\n🌳 测试节点创建端点 (项目ID: {project_id})...")

    try:
        headers = {'Authorization': f'Bearer {token}'}
        node_data = {
            "type": "outline",
            "title": "测试大纲节点",
            "content": {
                "summary": "这是一个测试大纲",
                "theme": "爱情喜剧"
            },
            "sort_order": 1
        }

        response = requests.post(
            f'http://localhost:8000/api/v1/projects/{project_id}/nodes',
            json=node_data,
            headers=headers,
            timeout=10
        )

        if response.status_code == 201:
            data = response.json()
            print(f"✅ 节点创建成功: {data['title']} (ID: {data['id']})")
            return data['id']
        else:
            print(f"❌ 节点创建失败: {response.status_code} - {response.text}")
            return None
    except Exception as e:
        print(f"❌ 节点创建异常: {e}")
        return None

def main():
    """主测试函数"""
    print("🚀 开始API端点测试...")

    backend_process = None

    try:
        # 启动后端服务
        backend_process = start_backend()

        # 等待服务完全启动
        print("⏳ 等待后端服务启动...")
        time.sleep(10)

        # 测试健康检查
        if not test_health_check():
            print("❌ 健康检查失败，退出测试")
            return

        # 测试用户注册
        user_id = test_user_registration()
        if not user_id:
            print("❌ 用户注册失败，退出测试")
            return

        # 测试用户登录
        token = test_user_login()
        if not token:
            print("❌ 用户登录失败，退出测试")
            return

        # 测试项目创建
        project_id = test_project_creation(token)
        if not project_id:
            print("❌ 项目创建失败，退出测试")
            return

        # 测试项目列表
        if not test_project_listing(token):
            print("❌ 项目列表获取失败")

        # 测试节点创建
        node_id = test_node_creation(token, project_id)
        if not node_id:
            print("❌ 节点创建失败")

        print("\n🎉 API端点测试完成！")

    except Exception as e:
        print(f"\n❌ 测试过程中发生错误: {e}")

    finally:
        # 清理：停止后端进程
        if backend_process:
            print("\n🛑 停止后端服务...")
            backend_process.terminate()
            backend_process.wait()

if __name__ == "__main__":
    main()