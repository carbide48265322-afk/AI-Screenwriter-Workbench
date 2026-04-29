#!/usr/bin/env python3
"""
简单的HTTP测试脚本
"""

import urllib.request
import urllib.parse
import json

def test_health_check():
    """测试健康检查端点"""
    print("🏥 测试健康检查端点...")

    try:
        with urllib.request.urlopen('http://localhost:8000/api/health', timeout=10) as response:
            if response.status == 200:
                data = json.loads(response.read().decode())
                print(f"✅ 健康检查成功: {data}")
                return True
            else:
                print(f"❌ 健康检查失败: {response.status}")
                return False
    except Exception as e:
        print(f"❌ 健康检查异常: {e}")
        return False

def test_user_registration():
    """测试用户注册端点"""
    print("\n👤 测试用户注册端点...")

    try:
        user_data = {
            "email": "testuser@example.com",
            "username": "testuser",
            "password": "12345678",
            "avatar_url": "https://example.com/avatar.jpg"
        }

        data = json.dumps(user_data).encode()
        req = urllib.request.Request(
            'http://localhost:8000/api/v1/users/register',
            data=data,
            headers={'Content-Type': 'application/json'}
        )

        with urllib.request.urlopen(req, timeout=10) as response:
            if response.status == 201:
                result = json.loads(response.read().decode())
                print(f"✅ 用户注册成功: {result['username']} ({result['email']})")
                return result['id']
            else:
                print(f"❌ 用户注册失败: {response.status}")
                return None
    except Exception as e:
        print(f"❌ 用户注册异常: {e}")
        return None

def test_user_login():
    """测试用户登录端点"""
    print("\n🔐 测试用户登录端点...")

    try:
        # 登录使用表单数据
        login_data = urllib.parse.urlencode({
            "email": "testuser@example.com",
            "password": "12345678"
        }).encode()

        req = urllib.request.Request(
            'http://localhost:8000/api/v1/users/login',
            data=login_data,
            headers={'Content-Type': 'application/x-www-form-urlencoded'}
        )

        with urllib.request.urlopen(req, timeout=10) as response:
            if response.status == 200:
                result = json.loads(response.read().decode())
                print(f"✅ 用户登录成功: 获取到访问令牌")
                return result['access_token']
            else:
                print(f"❌ 用户登录失败: {response.status}")
                return None
    except Exception as e:
        print(f"❌ 用户登录异常: {e}")
        return None

def test_project_creation(token):
    """测试项目创建端点"""
    print("\n📁 测试项目创建端点...")

    try:
        headers = {
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {token}'
        }
        project_data = {
            "title": "测试剧本项目",
            "description": "这是一个通过API测试创建的剧本项目",
            "status": "draft"
        }

        data = json.dumps(project_data).encode()
        req = urllib.request.Request(
            'http://localhost:8000/api/v1/projects',
            data=data,
            headers=headers
        )

        with urllib.request.urlopen(req, timeout=10) as response:
            if response.status == 201:
                result = json.loads(response.read().decode())
                print(f"✅ 项目创建成功: {result['title']} (ID: {result['id']})")
                return result['id']
            else:
                print(f"❌ 项目创建失败: {response.status}")
                return None
    except Exception as e:
        print(f"❌ 项目创建异常: {e}")
        return None

def main():
    """主测试函数"""
    print("🚀 开始HTTP API测试...")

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
        print("❌ 项目创建失败")
        return

    print("\n🎉 API测试完成！项目管理系统API工作正常。")

if __name__ == "__main__":
    main()