# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AI编剧工作台 (AI Screenwriter Workbench) is a canvas-based AI-assisted screenwriting tool that helps short drama/comic creators transform inspiration into structured shooting scripts through a "seven-layer funnel" model (outline → acts → episodes → script → shots).

**Core Features:**
- Infinite canvas with drag-and-drop node system
- AI-powered content generation and translation
- Resource pool management (characters & scenes)
- Project export in multiple formats (JSON/PDF/Excel)
- Real-time collaboration via WebSocket

**Tech Stack:**
- **Frontend:** React 19, Zustand, React Flow, TanStack Query, TypeScript
- **Backend:** FastAPI, SQLAlchemy 2.0, PostgreSQL, Redis, Celery
- **AI:** Modular provider system (OpenAI/Aliyun/Mock)
- **Infrastructure:** Docker Compose, Nginx, JWT authentication

## Common Development Commands

### Environment Setup
```bash
# First-time setup - initialize database schema
docker compose up -d db redis
docker compose run --rm backend alembic upgrade head

# Start all services
docker compose up -d

# Frontend development (in frontend/ directory)
pnpm install
pnpm dev

# View logs
docker compose logs -f
docker compose logs -f backend celery_worker
```

### Database Management
```bash
# Generate migration after model changes
docker compose exec backend alembic revision --autogenerate -m "description"

# Apply migrations
docker compose exec backend alembic upgrade head

# Connect to database
docker compose exec db psql -U postgres screenwriter
```

### Testing & Validation
```bash
# Backend tests (pytest)
docker compose exec backend pytest tests/ -v

# Type checking (frontend)
cd frontend && pnpm tsc --noEmit

# Linting (frontend)
cd frontend && pnpm lint

# Health check
curl http://localhost:8000/api/health
```

### Production Deployment
```bash
# Build frontend for production
cd frontend && pnpm build

# Deploy with production compose file
docker compose -f production.docker-compose.yml up -d

# Database backup
pg_dump -h rds-host -U user screenwriter_prod > backup.sql
```

## Code Architecture

### Backend Structure
```
backend/app/
├── modules/              # Business modules
│   ├── user/            # Authentication & user management
│   ├── project/         # Canvas & node tree CRUD
│   ├── ai/              # AI orchestration layer
│   │   ├── prompts/      # Jinja2 prompt templates
│   │   └── providers/    # AI provider implementations
│   └── export/          # File export functionality
├── core/               # Cross-cutting concerns
│   ├── auth.py         # JWT utilities
│   ├── exceptions.py   # Custom exceptions
│   └── middleware.py   # Request/response middleware
└── tasks/             # Celery async tasks
    ├── celery_worker.py
    ├── generate_tasks.py
    └── export_tasks.py
```

### Frontend Structure
```
frontend/src/
├── views/Editor/       # Main canvas editor
│   ├── Canvas/         # React Flow implementation
│   ├── Sidebar/        # Resource pool & outline tree
│   ├── Panel/          # Node property editors
│   └── Toolbar/        # AI & export controls
├── store/             # Zustand state management
│   ├── projectStore.ts # Canvas state with debounced save
│   ├── aiStore.ts      # AI task states
│   └── historyStore.ts # Undo/redo with Immer patches
├── hooks/             # Custom React hooks
│   ├── useCanvas.ts   # Canvas operations
│   ├── useAI.ts       # AI task management
│   └── useWebSocket.ts# Real-time communication
└── services/          # API layer
    ├── apiClient.ts   # Axios with interceptors
    ├── canvasAdapter.ts # Data transformation
    └── nodeService.ts # Node CRUD operations
```

### Key Data Models

**Node Tree Structure:**
- Self-referencing tree stored in single `nodes` table
- `parent_id` establishes hierarchy, `NULL` for root nodes
- `type` enum: outline/act/episode/script/shot/character/scene
- `content` JSONB varies by node type
- `version` for optimistic locking
- `ai_status` tracks generation progress

**Canvas State:**
- Stored in `projects.canvas_state` JSONB
- Contains viewport, node_positions, and connections
- Connections represent cross-hierarchy references (plot devices)

**AI Task Flow:**
1. Frontend submits task → creates `ai_task_logs` record
2. Celery worker processes → updates status via WebSocket
3. Results written to nodes → frontend replaces placeholder
4. Fallback to polling if WebSocket unavailable

## Critical Implementation Details

### 1. Optimistic Updates & Offline Support
- UI updates immediately on user action (local-first)
- Debounced API calls (300-1000ms depending on operation)
- Offline queue for network failures
- Version conflicts (409) trigger auto-refresh

### 2. AI Stream Handling
- WebSocket for real-time progress
- Buffer mechanism prevents text flickering during streaming
- Pure text rendering during stream, full Markdown on completion
- Automatic fallback to polling if WebSocket fails

### 3. Canvas Performance
- React Flow virtualization for large node sets
- Batch position updates for parent-child drag operations
- Immer patches for efficient undo/redo (differential storage)
- RequestAnimationFrame throttling during drag operations

### 4. Security Patterns
- JWT dual-token system (24h access + 7d refresh)
- Environment variable isolation (.env.local not committed)
- Mock AI provider prevents accidental API key usage
- Input validation via Pydantic schemas
- CORS restricted to frontend domains

### 5. Error Handling
- Structured error codes (400xx/401xx/403xx/409xx/500xx)
- Request ID tracing across API → Celery → AI pipeline
- Error boundaries prevent UI crashes
- Graceful AI service degradation

## Key Files to Understand

### Backend Core
- `backend/app/config.py` - Environment configuration with AI provider safety
- `backend/app/modules/ai/orchestrator.py` - AI task coordination
- `backend/app/modules/project/model.py` - Node tree data model
- `backend/app/tasks/generate_tasks.py` - Async AI generation logic

### Frontend Core
- `frontend/src/store/projectStore.ts` - Canvas state management
- `frontend/src/services/canvasAdapter.ts` - Backend ↔ React Flow data mapping
- `frontend/src/hooks/useAI.ts` - AI task lifecycle management
- `frontend/src/views/Editor/Canvas/CanvasContainer.tsx` - Main canvas component

### Infrastructure
- `docker-compose.yml` - Development environment setup
- `production.docker-compose.yml` - Production deployment
- `nginx.conf` - Reverse proxy with WebSocket support
- `.env.example` - Environment variable template

## Development Workflow

1. **Setup**: Follow the 5-step environment initialization in 开发环境搭建指南.md
2. **Schema Changes**: Always use Alembic migrations, never manual SQL
3. **Type Safety**: Maintain 1:1 alignment between backend Pydantic models and frontend TypeScript types
4. **Testing**: Verify WebSocket connectivity and AI task completion flow
5. **Deployment**: Use production.docker-compose.yml with RDS/Redis cloud services

## Common Pitfalls

- **UUID Handling**: Always treat UUIDs as strings, never convert to numbers
- **Time Zones**: Backend returns UTC, frontend displays local time
- **WebSocket URLs**: Use environment variables for Docker vs production
- **Blob Downloads**: Must set `responseType: 'blob'` for file exports
- **Canvas Positions**: Parent drag requires recursive child position updates
- **AI Buffering**: Implement sentence-level buffering for smooth streaming

This project follows a modular monolith architecture with clear separation between canvas management, AI orchestration, and export functionality. The infinite canvas is the central UX paradigm, with all features designed around node-based storytelling workflows.