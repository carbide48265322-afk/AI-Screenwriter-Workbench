#!/usr/bin/env python3
"""
Simple script to initialize database without Docker build issues.
This script connects to the running PostgreSQL container and creates the tables.
"""

import asyncio
import asyncpg
import sys

async def create_tables():
    """Create database tables using raw SQL."""
    try:
        # Connect to database
        conn = await asyncpg.connect(
            host='localhost',
            port=5432,
            user='postgres',
            password='postgres',
            database='screenwriter'
        )

        print("Connected to database successfully!")

        # Create users table
        await conn.execute('''
            CREATE TABLE IF NOT EXISTS users (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                email VARCHAR(255) UNIQUE NOT NULL,
                username VARCHAR(100) NOT NULL,
                hashed_password VARCHAR(255) NOT NULL,
                avatar_url VARCHAR(500),
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            )
        ''')

        # Create projects table
        await conn.execute('''
            CREATE TABLE IF NOT EXISTS projects (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                owner_id UUID REFERENCES users(id) ON DELETE CASCADE,
                title VARCHAR(200) NOT NULL,
                description TEXT,
                canvas_state JSONB DEFAULT '{}',
                status VARCHAR(20) DEFAULT 'draft',
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            )
        ''')

        # Create nodes table - safely handle ENUM types
        await conn.execute('''
            DO $$
            BEGIN
                IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'node_type') THEN
                    CREATE TYPE node_type AS ENUM ('outline', 'act', 'episode', 'script', 'shot', 'character', 'scene');
                END IF;
                IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ai_status') THEN
                    CREATE TYPE ai_status AS ENUM ('none', 'pending', 'generating', 'done', 'failed');
                END IF;
            END
            $$;
        ''')

        await conn.execute('''
            CREATE TABLE IF NOT EXISTS nodes (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
                parent_id UUID REFERENCES nodes(id) ON DELETE CASCADE,
                type node_type NOT NULL,
                title VARCHAR(300),
                sort_order INTEGER DEFAULT 0,
                content JSONB NOT NULL DEFAULT '{}',
                meta JSONB DEFAULT '{}',
                version INTEGER DEFAULT 1,
                ai_status ai_status DEFAULT 'none',
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            )
        ''')

        # Create node_resources table
        await conn.execute('''
            DO $$
            BEGIN
                IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'resource_type') THEN
                    CREATE TYPE resource_type AS ENUM ('character', 'scene');
                END IF;
            END
            $$;
        ''')

        await conn.execute('''
            CREATE TABLE IF NOT EXISTS node_resources (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                node_id UUID REFERENCES nodes(id) ON DELETE CASCADE,
                resource_id UUID REFERENCES nodes(id) ON DELETE CASCADE,
                resource_type resource_type NOT NULL,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                UNIQUE(node_id, resource_id)
            )
        ''')

        # Create ai_task_logs table
        await conn.execute('''
            CREATE TABLE IF NOT EXISTS ai_task_logs (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
                node_id UUID REFERENCES nodes(id) ON DELETE CASCADE,
                task_type VARCHAR(30) NOT NULL,
                task_status VARCHAR(20) NOT NULL,
                celery_task_id VARCHAR(255),
                input_summary TEXT,
                error_message TEXT,
                duration_ms INTEGER,
                request_id VARCHAR(50),
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                finished_at TIMESTAMP WITH TIME ZONE
            )
        ''')

        # Create indexes
        await conn.execute('CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)')
        await conn.execute('CREATE INDEX IF NOT EXISTS idx_projects_owner ON projects(owner_id)')
        await conn.execute('CREATE INDEX IF NOT EXISTS idx_nodes_project ON nodes(project_id)')
        await conn.execute('CREATE INDEX IF NOT EXISTS idx_nodes_parent ON nodes(parent_id)')
        await conn.execute('CREATE INDEX IF NOT EXISTS idx_nodes_type ON nodes(type)')
        await conn.execute('CREATE INDEX IF NOT EXISTS idx_ai_tasks_project ON ai_task_logs(project_id)')

        await conn.close()
        print("✅ Database tables created successfully!")
        return True

    except Exception as e:
        print(f"❌ Error creating tables: {e}")
        return False

if __name__ == "__main__":
    success = asyncio.run(create_tables())
    sys.exit(0 if success else 1)
