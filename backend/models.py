import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, String, Integer, Float, JSON, DateTime, ForeignKey, Text, Enum as SAEnum
from sqlalchemy.orm import relationship

from database import Base


def generate_uuid():
    return str(uuid.uuid4())


def utcnow():
    return datetime.now(timezone.utc)


class Scenario(Base):
    __tablename__ = "scenarios"

    id = Column(String, primary_key=True, default=generate_uuid)
    title = Column(String(200), nullable=False)
    premise = Column(Text, nullable=False)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    nodes = relationship("CausalNode", back_populates="scenario", cascade="all, delete-orphan")
    edges = relationship("CausalEdge", back_populates="scenario", cascade="all, delete-orphan")


class CausalNode(Base):
    __tablename__ = "causal_nodes"

    id = Column(String, primary_key=True, default=generate_uuid)
    scenario_id = Column(String, ForeignKey("scenarios.id", ondelete="CASCADE"), nullable=False)
    parent_id = Column(String, ForeignKey("causal_nodes.id", ondelete="SET NULL"), nullable=True)
    branch_label = Column(String(100), nullable=True)
    title = Column(String(300), nullable=False)
    description = Column(Text, nullable=False, default="")
    plausibility = Column(Integer, nullable=False, default=5)
    depth = Column(Integer, nullable=False, default=0)
    dimensions = Column(JSON, nullable=False, default=list)
    position_x = Column(Float, nullable=False, default=0.0)
    position_y = Column(Float, nullable=False, default=0.0)

    scenario = relationship("Scenario", back_populates="nodes")
    parent = relationship("CausalNode", remote_side=[id], backref="children")
    outgoing_edges = relationship(
        "CausalEdge", foreign_keys="CausalEdge.source_node_id", cascade="all, delete-orphan"
    )
    incoming_edges = relationship(
        "CausalEdge", foreign_keys="CausalEdge.target_node_id", cascade="all, delete-orphan"
    )


class CausalEdge(Base):
    __tablename__ = "causal_edges"

    id = Column(String, primary_key=True, default=generate_uuid)
    scenario_id = Column(String, ForeignKey("scenarios.id", ondelete="CASCADE"), nullable=False)
    source_node_id = Column(String, ForeignKey("causal_nodes.id", ondelete="CASCADE"), nullable=False)
    target_node_id = Column(String, ForeignKey("causal_nodes.id", ondelete="CASCADE"), nullable=False)
    relation = Column(
        SAEnum("causes", "enables", "prevents", "amplifies", "diminishes", name="relation_enum"),
        nullable=False,
        default="causes",
    )
    description = Column(Text, nullable=True)

    scenario = relationship("Scenario", back_populates="edges")
    source_node = relationship("CausalNode", foreign_keys=[source_node_id], back_populates="outgoing_edges")
    target_node = relationship("CausalNode", foreign_keys=[target_node_id], back_populates="incoming_edges")
