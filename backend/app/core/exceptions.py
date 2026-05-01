from typing import Optional, Any
from enum import Enum


class ErrorCode(str, Enum):
    NOT_FOUND = "40001"
    UNAUTHORIZED = "40101"
    TOKEN_EXPIRED = "40102"
    PERMISSION_DENIED = "40301"
    VERSION_CONFLICT = "40901"
    VALIDATION_ERROR = "40002"
    AI_PROVIDER_ERROR = "50001"
    RATE_LIMIT_ERROR = "42901"
    INTERNAL_ERROR = "50000"


class AppException(Exception):
    def __init__(
        self,
        code: str,
        message: str,
        detail: Optional[str] = None,
        data: Optional[Any] = None
    ):
        self.code = code
        self.message = message
        self.detail = detail
        self.data = data
        super().__init__(message)


class NotFoundError(AppException):
    def __init__(self, message: str = "资源不存在", detail: Optional[str] = None):
        super().__init__(
            code=ErrorCode.NOT_FOUND,
            message=message,
            detail=detail
        )


class UnauthorizedError(AppException):
    def __init__(self, message: str = "未授权访问", detail: Optional[str] = None):
        super().__init__(
            code=ErrorCode.UNAUTHORIZED,
            message=message,
            detail=detail
        )


class TokenExpiredError(AppException):
    def __init__(self, message: str = "Token已过期", detail: Optional[str] = None):
        super().__init__(
            code=ErrorCode.TOKEN_EXPIRED,
            message=message,
            detail=detail
        )


class PermissionDeniedError(AppException):
    def __init__(self, message: str = "权限不足", detail: Optional[str] = None):
        super().__init__(
            code=ErrorCode.PERMISSION_DENIED,
            message=message,
            detail=detail
        )


class VersionConflictError(AppException):
    def __init__(self, message: str = "版本冲突，数据已被其他操作修改", detail: Optional[str] = None):
        super().__init__(
            code=ErrorCode.VERSION_CONFLICT,
            message=message,
            detail=detail
        )


class ValidationError(AppException):
    def __init__(self, message: str = "参数校验失败", detail: Optional[str] = None):
        super().__init__(
            code=ErrorCode.VALIDATION_ERROR,
            message=message,
            detail=detail
        )


class AIProviderError(AppException):
    def __init__(self, message: str = "AI服务调用失败", detail: Optional[str] = None):
        super().__init__(
            code=ErrorCode.AI_PROVIDER_ERROR,
            message=message,
            detail=detail
        )


class RateLimitError(AppException):
    def __init__(self, message: str = "请求过于频繁，请稍后重试", detail: Optional[str] = None):
        super().__init__(
            code=ErrorCode.RATE_LIMIT_ERROR,
            message=message,
            detail=detail
        )
