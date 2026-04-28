from typing import Optional, List, Dict, Any, Union
from uuid import UUID
from datetime import datetime

from pydantic import BaseModel, Field

from app.modules.project.model import NodeType, NodeStatus


# Canvas State Schemas
class Viewport(BaseModel):
    """Canvas viewport state."""
    x: float = 0.0
    y: float = 0.0
    zoom: float = 1.0


class NodePosition(BaseModel):
    """Node position on canvas."""
    x: float
    y: float


class Connection(BaseModel):
    """Connection between nodes (for cross-hierarchy references)."""
    id: str
    source: str  # Node ID
    target: str  # Node ID
    label: Optional[str] = None


class CanvasState(BaseModel):
    """Complete canvas state."""
    viewport: Viewport = Field(default_factory=Viewport)
    node_positions: Dict[str, NodePosition] = Field(default_factory=dict)
    connections: List[Connection] = Field(default_factory=list)


# Project Schemas
class ProjectBase(BaseModel):
    """Base project schema."""
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    status: str = "draft"  # draft, in_progress, completed


class ProjectCreate(ProjectBase):
    """Schema for project creation."""
    pass


class ProjectUpdate(BaseModel):
    """Schema for project update."""
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    status: Optional[str] = None
    canvas_state: Optional[CanvasState] = None


class ProjectResponse(ProjectBase):
    """Schema for project response."""
    id: UUID
    owner_id: UUID
    canvas_state: CanvasState
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Node Content Schemas (vary by node type)
class OutlineContent(BaseModel):
    """Content for outline nodes."""
    summary: str = ""
    theme: Optional[str] = None


class ActContent(BaseModel):
    """Content for act nodes."""
    summary: str = ""
    acts: List[str] = Field(default_factory=list)


class EpisodeContent(BaseModel):
    """Content for episode nodes."""
    episode_number: int = 1
    summary: str = ""
    key_events: List[str] = Field(default_factory=list)


class ScriptContent(BaseModel):
    """Content for script nodes."""
    text: str = ""
    dialogues: List[str] = Field(default_factory=list)
    scene_description: Optional[str] = None


class ShotContent(BaseModel):
    """Content for shot nodes."""
    shot_number: int = 1
    description: str = ""
    camera: Optional[str] = None
    duration: Optional[float] = None  # in seconds
    english_prompt: Optional[str] = None


class CharacterContent(BaseModel):
    """Content for character resource nodes."""
    name: str = Field(..., min_length=1, max_length=100)
    role: str = ""  # 主角/配角/反派等
    age: Optional[int] = None
    appearance: Optional[str] = None
    personality: Optional[str] = None


class SceneContent(BaseModel):
    """Content for scene resource nodes."""
    name: str = Field(..., min_length=1, max_length=100)
    type: str = ""  # 内景/外景
    description: Optional[str] = None


# Node Schemas
class NodeBase(BaseModel):
    """Base node schema."""
    type: NodeType
    title: Optional[str] = Field(None, max_length=300)
    sort_order: int = 0
    content: Union[
        OutlineContent, ActContent, EpisodeContent,
        ScriptContent, ShotContent, CharacterContent, SceneContent, Dict[str, Any]
    ] = Field(default_factory=dict)
    meta: Dict[str, Any] = Field(default_factory=dict)
    version: int = 1


class NodeCreate(NodeBase):
    """Schema for node creation."""
    parent_id: Optional[UUID] = None


class NodeUpdate(BaseModel):
    """Schema for node update."""
    title: Optional[str] = Field(None, max_length=300)
    sort_order: Optional[int] = None
    content: Optional[Dict[str, Any]] = None
    meta: Optional[Dict[str, Any]] = None
    version: int  # Required for optimistic locking


class NodeResponse(NodeBase):
    """Schema for node response."""
    id: UUID
    project_id: UUID
    parent_id: Optional[UUID]
    ai_status: NodeStatus
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class NodeTree(NodeResponse):
    """Node with children (for tree structure)."""
    children: List['NodeTree'] = Field(default_factory=list)
    resources: List[UUID] = Field(default_factory=list)  # Associated resource IDs


NodeTree.update_forward_refs()


# Resource Schemas
class ResourceBase(BaseModel):
    """Base resource schema."""
    type: str  # character or scene
    content: Union[CharacterContent, SceneContent]


class ResourceResponse(BaseModel):
    """Schema for resource response."""
    id: UUID
    type: str
    content: Union[CharacterContent, SceneContent]
    created_at: datetime

    class Config:
        from_attributes = True


# Bulk Operations
class BulkNodeCreate(BaseModel):
    """Schema for bulk node creation."""
    nodes: List[NodeCreate]


class BulkNodeUpdate(BaseModel):
    """Schema for bulk node update."""
    nodes: List[NodeUpdate]


# Canvas Operations
class CanvasUpdate(BaseModel):
    """Schema for canvas state update."""
    canvas_state: CanvasState


class NodePositionUpdate(BaseModel):
    """Schema for updating node positions."""
    node_positions: Dict[str, NodePosition]


class ConnectionCreate(BaseModel):
    """Schema for creating connections."""
    source: str
    target: str
    label: Optional[str] = None


class ConnectionUpdate(BaseModel):
    """Schema for updating connections."""
    connections: List[Connection]