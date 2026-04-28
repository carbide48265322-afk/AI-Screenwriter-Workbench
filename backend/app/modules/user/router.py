from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List

from app.db.session import get_db
from app.modules.user.schema import UserCreate, UserResponse, UserUpdate, Token
from app.modules.user.service import UserService
from app.modules.user.model import User
from app.core.auth import create_access_token, create_refresh_token, get_current_active_user
import structlog

logger = structlog.get_logger()
router = APIRouter()


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register_user(
    user_data: UserCreate,
    db: AsyncSession = Depends(get_db)
):
    """Register a new user."""
    try:
        user_service = UserService(db)
        user = await user_service.create_user(user_data)
        logger.info("user_registered", user_id=str(user.id), email=user.email)
        return user
    except Exception as e:
        logger.error("user_registration_failed", error=str(e), email=user_data.email)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Registration failed. Email might already exist."
        )


@router.post("/login", response_model=Token)
async def login_user(
    email: str,
    password: str,
    db: AsyncSession = Depends(get_db)
):
    """Authenticate user and return tokens."""
    try:
        user_service = UserService(db)
        user = await user_service.authenticate_user(email, password)

        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email or password",
                headers={"WWW-Authenticate": "Bearer"},
            )

        access_token = create_access_token(user.id)
        refresh_token = create_refresh_token(user.id)

        logger.info("user_logged_in", user_id=str(user.id), email=user.email)
        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer"
        }
    except Exception as e:
        logger.error("user_login_failed", error=str(e), email=email)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication failed",
            headers={"WWW-Authenticate": "Bearer"},
        )


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user information."""
    return current_user


@router.put("/me", response_model=UserResponse)
async def update_current_user(
    user_data: UserUpdate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Update current user information."""
    try:
        user_service = UserService(db)
        updated_user = await user_service.update_user(current_user.id, user_data)
        logger.info("user_updated", user_id=str(current_user.id))
        return updated_user
    except Exception as e:
        logger.error("user_update_failed", error=str(e), user_id=str(current_user.id))
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User update failed"
        )


# Import auth dependencies
from app.core.auth import get_current_user