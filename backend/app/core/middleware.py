import time
import uuid
from typing import Callable

from fastapi import FastAPI, Request, Response
from fastapi.responses import JSONResponse
import structlog

logger = structlog.get_logger()


def setup_middleware(app: FastAPI) -> None:
    """Setup application middleware."""

    @app.middleware("http")
    async def add_request_id(request: Request, call_next: Callable) -> Response:
        """Add unique request ID to each request."""
        request_id = str(uuid.uuid4())
        request.state.request_id = request_id

        # Add request ID to logger context
        structlog.contextvars.bind_contextvars(request_id=request_id)

        logger.info(
            "request_started",
            method=request.method,
            url=str(request.url),
            client_ip=request.client.host if request.client else None,
        )

        start_time = time.time()

        try:
            response = await call_next(request)
            process_time = time.time() - start_time

            response.headers["X-Request-ID"] = request_id
            response.headers["X-Process-Time"] = str(process_time)

            logger.info(
                "request_completed",
                status_code=response.status_code,
                process_time_ms=round(process_time * 1000, 2),
            )

            return response

        except Exception as e:
            process_time = time.time() - start_time
            logger.error(
                "request_failed",
                error=str(e),
                process_time_ms=round(process_time * 1000, 2),
                exc_info=True
            )

            return JSONResponse(
                status_code=500,
                content={
                    "error": "Internal server error",
                    "request_id": request_id,
                    "detail": "An unexpected error occurred"
                },
                headers={"X-Request-ID": request_id}
            )

        finally:
            structlog.contextvars.clear_contextvars()

    @app.middleware("http")
    async def add_security_headers(request: Request, call_next: Callable) -> Response:
        """Add security headers to responses."""
        response = await call_next(request)

        # Security headers
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"

        # CORS headers (handled by CORSMiddleware, but adding some extras)
        response.headers["Access-Control-Allow-Credentials"] = "true"

        return response

    @app.middleware("http")
    async def log_request_body(request: Request, call_next: Callable) -> Response:
        """Log request body for debugging (only in development)."""
        from app.config import settings

        if settings.ENVIRONMENT == "development" and request.method in ["POST", "PUT", "PATCH"]:
            try:
                body = await request.body()
                if body:
                    logger.debug("request_body", body=body.decode()[:500])  # Limit to 500 chars
            except Exception:
                pass  # Ignore body logging errors

        return await call_next(request)