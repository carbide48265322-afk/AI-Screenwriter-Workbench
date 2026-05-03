#!/usr/bin/env python3
"""Test API endpoints."""
import requests
import json

BASE_URL = "http://localhost:8000"

def test_login():
    print("1. 登录...")
    resp = requests.post(
        f"{BASE_URL}/api/v1/users/login",
        data={"email": "test@example.com", "password": "12345678"}
    )
    print(f"登录状态: {resp.status_code}")
    print(f"响应: {resp.text}")
    if resp.status_code == 200:
        data = resp.json()
        return data.get("access_token")
    return None

def test_create_project(token):
    print("\n2. 创建项目...")
    if not token:
        print("没有 token")
        return
    resp = requests.post(
        f"{BASE_URL}/api/v1/projects",
        headers={"Authorization": f"Bearer {token}"},
        json={"title": "我的第一个剧本", "description": "一个关于编剧的故事"}
    )
    print(f"创建项目状态: {resp.status_code}")
    print(f"响应: {resp.text}")

def test_get_projects(token):
    print("\n3. 获取项目列表...")
    if not token:
        print("没有 token")
        return
    resp = requests.get(
        f"{BASE_URL}/api/v1/projects",
        headers={"Authorization": f"Bearer {token}"}
    )
    print(f"获取项目状态: {resp.status_code}")
    print(f"响应: {resp.text}")

if __name__ == "__main__":
    token = test_login()
    test_create_project(token)
    test_get_projects(token)
