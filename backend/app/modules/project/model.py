from sqlalchemy import Column, String, DateTime, Text, Integer, ForeignKey, func, JSON, Enum as SQLEnum, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import declarative_base, relationship
import uuid
from enum import Enum

Base = declarative_base()


class NodeType(str, Enum):
    """Node type enumeration."""
    OUTLINE = "outline"      # 大纲
    ACT = "act"              # 分幕
    EPISODE = "episode"      # 分集
    SCRIPT = "script"        # 剧本
    SHOT = "shot"            # 分镜
    CHARACTER = "character"  # 人物卡片
    SCENE = "scene"          # 场景卡片


class NodeStatus(str, Enum):
    """AI generation status enumeration."""
    NONE = "none"            # 未开始
    PENDING = "pending"      # 排队中
    GENERATING = "generating" # 生成中
    DONE = "done"            # 已完成
    FAILED = "failed"        # 失败


class Project(Base):
    """Project model for managing screenwriting projects."""

    __tablename__ = "projects"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True
    )
    owner_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    title = Column(
        String(200),
        nullable=False
    )
    description = Column(
        Text,
        nullable=True
    )
    canvas_state = Column(
        JSON,
        default=lambda: {
            "viewport": {"x": 0, "y": 0, "zoom": 1.0},
            "node_positions": {},
            "connections": []
        }
    )
    status = Column(
        String(20),
        default="draft",  # draft, in_progress, completed
        nullable=False
    )
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )

    # Relationships
    owner = relationship("User", back_populates="projects")
    nodes = relationship("Node", back_populates="project", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Project(id={self.id}, title={self.title}, owner_id={self.owner_id})>"


class Node(Base):
    """Node model for the hierarchical tree structure."""

    __tablename__ = "nodes"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True
    )
    project_id = Column(
        UUID(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    parent_id = Column(
        UUID(as_uuid=True),
        ForeignKey("nodes.id", ondelete="CASCADE"),
        nullable=True,
        index=True
    )
    type = Column(
        SQLEnum(NodeType, name="node_type"),
        nullable=False,
        index=True
    )
    title = Column(
        String(300),
        nullable=True
    )
    sort_order = Column(
        Integer,
        default=0
    )
    content = Column(
        JSON,
        nullable=False,
        default=dict
    )
    meta = Column(
        JSON,
        default=dict  # Store technical data like coordinates, AI parameters
    )
    version = Column(
        Integer,
        default=1,  # For optimistic locking
        nullable=False
    )
    ai_status = Column(
        SQLEnum(NodeStatus, name="ai_status"),
        default=NodeStatus.NONE,
        nullable=False,
        index=True
    )
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )

    # Relationships
    project = relationship("Project", back_populates="nodes")
    parent = relationship("Node", remote_side=[id], back_populates="children")
    children = relationship("Node", back_populates="parent", cascade="all, delete-orphan")
    resources = relationship(
        "NodeResource",
        back_populates="node",
        cascade="all, delete-orphan"
    )

    def __repr__(self):
        return f"<Node(id={self.id}, type={self.type}, title={self.title})>"


class NodeResource(Base):
    """Association table for nodes and resources (characters/scenes)."""

    __tablename__ = "node_resources"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )
    node_id = Column(
        UUID(as_uuid=True),
        ForeignKey("nodes.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    resource_id = Column(
        UUID(as_uuid=True),
        ForeignKey("nodes.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    resource_type = Column(
        SQLEnum("character", "scene", name="resource_type"),
        nullable=False
    )
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    # Relationships
    node = relationship("Node", foreign_keys=[node_id], back_populates="resources")
    resource = relationship("Node", foreign_keys=[resource_id])

    # Constraints
    __table_args__ = (
        UniqueConstraint('node_id', 'resource_id', name='unique_node_resource'),
    )

    def __repr__(self):
        return f"<NodeResource(node_id={self.node_id}, resource_id={self.resource_id}, type={self.resource_type})>"


class TaskType(str, Enum):
    """AI task type enumeration."""
    GENERATE_CHILDREN = "generate_children"
    POLISH = "polish"
    TRANSLATE_PROMPT = "translate_prompt"


class TaskStatus(str, Enum):
    """AI task status enumeration."""
    PENDING = "pending"
    RUNNING = "running"
    SUCCESS = "success"
    FAILED = "failed"


class AiTaskLog(Base):
    """AI task log for tracking async generation tasks."""

    __tablename__ = "ai_task_logs"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True
    )
    project_id = Column(
        UUID(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    node_id = Column(
        UUID(as_uuid=True),
        ForeignKey("nodes.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )
    task_type = Column(
        SQLEnum(TaskType, name="task_type"),
        nullable=False
    )
    task_status = Column(
        SQLEnum(TaskStatus, name="task_status"),
        default=TaskStatus.PENDING,
        nullable=False,
        index=True
    )
    celery_task_id = Column(
        String(255),
        nullable=True,
        index=True
    )
    input_summary = Column(
        Text,
        nullable=True
    )
    error_message = Column(
        Text,
        nullable=True
    )
    duration_ms = Column(
        Integer,
        nullable=True
    )
    request_id = Column(
        String(50),
        nullable=True,
        index=True
    )
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
    finished_at = Column(
        DateTime(timezone=True),
        nullable=True
    )

    # Relationships
    project = relationship("Project")
    node = relationship("Node")

    def __repr__(self):
        return f"<AiTaskLog(id={self.id}, type={self.task_type}, status={self.task_status})>"