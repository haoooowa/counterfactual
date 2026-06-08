from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


# ── Scenario ──────────────────────────────────────────────

class ScenarioCreate(BaseModel):
    title: str = Field(..., max_length=200)
    premise: str = Field(..., min_length=1)


class ScenarioUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    premise: Optional[str] = None


class ScenarioBrief(BaseModel):
    id: str
    title: str
    premise: str
    created_at: datetime
    updated_at: datetime
    node_count: int = 0

    model_config = {"from_attributes": True}


class ScenarioDetail(ScenarioBrief):
    nodes: list[NodeOut] = []
    edges: list[EdgeOut] = []


# ── CausalNode ────────────────────────────────────────────

class NodeOut(BaseModel):
    id: str
    scenario_id: str
    parent_id: Optional[str] = None
    branch_label: Optional[str] = None
    title: str
    description: str
    plausibility: int
    depth: int
    dimensions: list[str] = []
    position_x: float
    position_y: float

    model_config = {"from_attributes": True}


class NodeUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    plausibility: Optional[int] = Field(None, ge=1, le=10)
    dimensions: Optional[list[str]] = None
    position_x: Optional[float] = None
    position_y: Optional[float] = None


# ── CausalEdge ────────────────────────────────────────────

class EdgeOut(BaseModel):
    id: str
    scenario_id: str
    source_node_id: str
    target_node_id: str
    relation: str
    description: Optional[str] = None

    model_config = {"from_attributes": True}


# ── Reasoning ─────────────────────────────────────────────

class ReasonRequest(BaseModel):
    node_id: str
    num_children: int = Field(default=4, ge=1, le=8)
    dimensions: Optional[list[str]] = None
    branch_perspective: Optional[str] = None  # e.g. "economic", "military", "optimistic", "pessimistic"


class ReasonResponse(BaseModel):
    nodes: list[NodeOut]
    edges: list[EdgeOut]


# ── Export ────────────────────────────────────────────────

class ExportGraph(BaseModel):
    scenario: ScenarioBrief
    nodes: list[NodeOut]
    edges: list[EdgeOut]
