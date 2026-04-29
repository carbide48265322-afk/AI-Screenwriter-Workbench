#!/usr/bin/env python3
"""
Test database connectivity and basic operations.
"""

import asyncio
import asyncpg
from uuid import uuid4

async def test_database():
    """Test database connection and basic operations."""
    try:
        # Connect to database
        conn = await asyncpg.connect(
            host='localhost',
            port=5432,
            user='postgres',
            password='postgres',
            database='screenwriter'
        )

        print("✅ Connected to database successfully!")

        # Test basic query
        result = await conn.fetchval('SELECT version()')
        print(f"📊 PostgreSQL version: {result}")

        # Test UUID generation
        uuid_result = await conn.fetchval('SELECT uuid_generate_v4()')
        print(f"🔑 Generated UUID: {uuid_result}")

        # Test table existence
        tables = await conn.fetch("""
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = 'public'
            ORDER BY table_name
        """)

        print(f"📋 Found {len(tables)} tables:")
        for table in tables:
            print(f"   - {table['table_name']}")

        # Test ENUM types
        types = await conn.fetch("""
            SELECT t.typname
            FROM pg_type t
            WHERE t.typname IN ('node_type', 'ai_status', 'resource_type')
        """)

        print(f"🎯 Found {len(types)} custom types:")
        for type_row in types:
            print(f"   - {type_row['typname']}")

        await conn.close()
        print("✅ Database test completed successfully!")
        return True

    except Exception as e:
        print(f"❌ Database test failed: {e}")
        return False

if __name__ == "__main__":
    success = asyncio.run(test_database())
    exit(0 if success else 1)