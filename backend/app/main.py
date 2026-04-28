from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
import structlog

from app.config import settings
from app.core.middleware import setup_middleware
from app.modules.user.router import router as user_router
from app.modules.project.router import router as project_router
from app.modules.ai.router import router as ai_router
from app.modules.export.router import router as export_router

# Configure structured logging
structlog.configure(
    processors=[
        structlog.contextvars.merge_contextvars,
        structlog.processors.add_log_level,
        structlog.processors.StackInfoRenderer(),
        structlog.dev.ConsoleRenderer()
    ],
    wrapper_class=structlog.BoundLogger,
    logger_factory=structlog.PrintLoggerFactory(),
    cache_logger_on_first_use=False,
)

logger = structlog.get_logger()

app = FastAPI(
    title="AI编剧工作台",
    description="基于无限画布的AI辅助编剧工具",
    version="0.1.0",
    docs_url="/docs" if settings.ENVIRONMENT == "development" else None,
    redoc_url="/redoc" if settings.ENVIRONMENT == "development" else None,
)

# Setup middleware
setup_middleware(app)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_HOSTS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Trusted host middleware
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=settings.ALLOWED_HOSTS,
)

# Include routers
app.include_router(user_router, prefix="/api/v1/users", tags=["users"])
app.include_router(project_router, prefix="/api/v1/projects", tags=["projects"])
app.include_router(ai_router, prefix="/api/v1/ai", tags=["ai"])
app.include_router(export_router, prefix="/api/v1/export", tags=["export"])


@app.get("/api/health")
def health_check():
    """健康检查接口，用于验证前后端通路"""
    logger.info("health_check_called")
    return {"status": "ok", "message": "后端服务已启动"}


@app.get("/")
async def root():
    return {"message": "AI编剧工作台API服务已启动"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)