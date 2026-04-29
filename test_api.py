#!/usr/bin/env python3
"""
Test FastAPI backend endpoints.
"""

import requests
import json

def test_health_endpoint():
    """Test the health check endpoint."""
    try:
        response = requests.get('http://localhost:8000/api/health')
        print(f"🔍 Health check status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Health check response: {data}")
            return True
        else:
            print(f"❌ Health check failed: {response.text}")
            return False
    except Exception as e:
        print(f"❌ Health check error: {e}")
        return False

def test_frontend_proxy():
    """Test frontend proxy to backend."""
    try:
        response = requests.get('http://localhost:5173/api/health', timeout=5)
        print(f"🌐 Frontend proxy status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Frontend proxy response: {data}")
            return True
        else:
            print(f"❌ Frontend proxy failed: {response.text}")
            return False
    except Exception as e:
        print(f"❌ Frontend proxy error: {e}")
        return False

if __name__ == "__main__":
    print("🧪 Testing FastAPI backend...")

    # Test direct backend access
    backend_ok = test_health_endpoint()

    # Test frontend proxy (if frontend is running)
    proxy_ok = test_frontend_proxy()

    if backend_ok and proxy_ok:
        print("✅ All API tests passed!")
    elif backend_ok:
        print("⚠️  Backend OK, but frontend proxy failed (frontend may not be running)")
    else:
        print("❌ API tests failed")

    exit(0 if backend_ok else 1)