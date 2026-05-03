#!/usr/bin/env python3
"""Initialize database tables."""

import asyncio
import asyncpg

async def recreate_tables():
    """Recreate database tables."""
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
        
        # Drop existing tables
        print("Dropping existing tables...")
        await conn.execute('DROP TABLE IF EXISTS ai_task_logs')
        await conn.execute('DROP TABLE IF EXISTS node_resources')
        await conn.execute('DROP TABLE IF EXISTS nodes')
        await conn.execute('DROP TABLE IF EXISTS projects')
        await conn.execute('DROP TABLE IF EXISTS users')
        
        # Drop existing types
        print("Dropping existing types...")
        await conn.execute('DROP TYPE IF EXISTS node_type CASCADE')
        await conn.execute('DROP TYPE IF EXISTS ai_status CASCADE')
        await conn.execute('DROP TYPE IF EXISTS resource_type CASCADE')
        await conn.execute('DROP TYPE IF EXISTS task_type CASCADE')
        await conn.execute('DROP TYPE IF EXISTS task_status CASCADE')

        print("Creating types...")
        await conn.execute("""
            CREATE TYPE node_type AS ENUM ('outline', 'act', 'episode', 'script', 'shot', 'character', 'scene');
            CREATE TYPE ai_status AS ENUM ('none', 'pending', 'generating', 'done', 'failed');
            CREATE TYPE resource_type AS ENUM ('character', 'scene');
            CREATE TYPE task_type AS ENUM ('generate_children', 'polish', 'translate_prompt');
            CREATE TYPE task_status AS ENUM ('pending', 'running', 'success', 'failed');
        """)

        print("Creating users table...")
        await conn.execute('''
            CREATE TABLE users (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                email VARCHAR(255) UNIQUE NOT NULL,
                username VARCHAR(100) NOT NULL,
                hashed_password VARCHAR(255) NOT NULL,
                avatar_url VARCHAR(500),
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            )
        ''')

        print("Creating projects table...")
        await conn.execute('''
            CREATE TABLE projects (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                owner_id UUID REFERENCES users(id) ON DELETE CASCADE,
                title VARCHAR(200) NOT NULL,
                description TEXT,
                canvas_state JSON DEFAULT '{"viewport": {"x": 0, "y": 0, "zoom": 1.0}, "node_positions": {}, "connections": []}',
                status VARCHAR(20) DEFAULT 'draft',
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            )
        ''')

        print("Creating nodes table...")
        await conn.execute('''
            CREATE TABLE nodes (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
                parent_id UUID REFERENCES nodes(id) ON DELETE CASCADE,
                type node_type NOT NULL,
                title VARCHAR(300),
                sort_order INTEGER DEFAULT 0,
                content JSON NOT NULL DEFAULT '{}',
                meta JSON DEFAULT '{}',
                version INTEGER DEFAULT 1,
                ai_status ai_status DEFAULT 'none',
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            )
        ''')

        print("Creating node_resources table...")
        await conn.execute('''
            CREATE TABLE node_resources (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                node_id UUID REFERENCES nodes(id) ON DELETE CASCADE,
                resource_id UUID REFERENCES nodes(id) ON DELETE CASCADE,
                resource_type resource_type NOT NULL,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                UNIQUE(node_id, resource_id)
            )
        ''')

        print("Creating ai_task_logs table...")
        await conn.execute('''
            CREATE TABLE ai_task_logs (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
                node_id UUID REFERENCES nodes(id) ON DELETE SET NULL,
                task_type task_type NOT NULL,
                task_status task_status NOT NULL,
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
        await conn.execute('CREATE INDEX idx_users_email ON users(email)')
        await conn.execute('CREATE INDEX idx_projects_owner ON projects(owner_id)')
        await conn.execute('CREATE INDEX idx_nodes_project ON nodes(project_id)')
        await conn.execute('CREATE INDEX idx_nodes_parent ON nodes(parent_id)')
        await conn.execute('CREATE INDEX idx_nodes_type ON nodes(type)')
        await conn.execute('CREATE INDEX idx_ai_tasks_project ON ai_task_logs(project_id)')

        await conn.close()
        print("✅ Database tables created successfully!")
        return True

    except Exception as e:
        print(f"❌ Error creating tables: {e}")
        return False

if __name__ == "__main__":
    success = asyncio.run(recreate_tables())
    import sys
    sys.exit(0 if success else 1)
