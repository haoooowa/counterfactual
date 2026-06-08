from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import Scenario, CausalNode, CausalEdge
from schemas import ReasonRequest, ReasonResponse, NodeOut, EdgeOut
from services.llm_service import call_deepseek_reasoning

router = APIRouter(prefix="/api/scenarios", tags=["reasoning"])


def _build_chain_context(node: CausalNode) -> str:
    """Build a text representation of the causal chain from root to this node."""
    parts = []
    current = node
    while current is not None:
        parts.append(f"→ **{current.title}**：{current.description}")
        current = current.parent
    parts.reverse()
    return "\n".join(parts) if parts else "（根节点）"


def _build_existing_children(node: CausalNode) -> str:
    """List existing children to help branching."""
    if not node.children:
        return ""
    lines = ["## 已有的子节点（请给出不同的可能后果）"]
    for i, child in enumerate(node.children, 1):
        lines.append(f"{i}. **{child.title}**（可信度 {child.plausibility}/10）— {child.description[:100]}")
    return "\n".join(lines)


def _node_to_out(n: CausalNode) -> NodeOut:
    return NodeOut(
        id=n.id,
        scenario_id=n.scenario_id,
        parent_id=n.parent_id,
        branch_label=n.branch_label,
        title=n.title,
        description=n.description,
        plausibility=n.plausibility,
        depth=n.depth,
        dimensions=n.dimensions or [],
        position_x=n.position_x,
        position_y=n.position_y,
    )


@router.post("/{scenario_id}/reason", response_model=ReasonResponse)
def reason_from_node(scenario_id: str, req: ReasonRequest, db: Session = Depends(get_db)):
    """
    Core endpoint: from a given node, use Claude to generate next-level consequences.
    """
    # Validate scenario
    scenario = db.query(Scenario).filter(Scenario.id == scenario_id).first()
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")

    # Validate node
    node = (
        db.query(CausalNode)
        .filter(CausalNode.id == req.node_id, CausalNode.scenario_id == scenario_id)
        .first()
    )
    if not node:
        raise HTTPException(status_code=404, detail="Node not found in this scenario")

    # Build context
    chain_context = _build_chain_context(node)
    existing_children = _build_existing_children(node) if req.branch_perspective else ""

    # Call Claude
    try:
        consequences = call_deepseek_reasoning(
            scenario_title=scenario.title,
            scenario_premise=scenario.premise,
            chain_context=chain_context,
            node_title=node.title,
            node_description=node.description,
            num_children=req.num_children,
            existing_children=existing_children,
            branch_perspective=req.branch_perspective,
        )
    except RuntimeError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=502, detail=f"LLM response parsing error: {e}")
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Unexpected error: {type(e).__name__}: {e}")

    # Calculate position offsets for new nodes
    num_new = len(consequences)
    existing_count = db.query(CausalNode).filter(CausalNode.parent_id == node.id).count()
    start_x = node.position_x + 350
    start_y = node.position_y - (num_new - 1) * 80

    new_nodes: list[CausalNode] = []
    new_edges: list[CausalEdge] = []

    for idx, csq in enumerate(consequences):
        dims = csq.get("dimensions", [])
        if isinstance(dims, str):
            dims = [dims]
        elif not isinstance(dims, list):
            dims = []

        new_node = CausalNode(
            scenario_id=scenario_id,
            parent_id=node.id,
            branch_label=req.branch_perspective if req.branch_perspective else None,
            title=csq.get("title", "Untitled"),
            description=csq.get("description", ""),
            plausibility=max(1, min(10, int(csq.get("plausibility", 5)))),
            depth=node.depth + 1,
            dimensions=dims,
            position_x=start_x,
            position_y=start_y + idx * 160,
        )
        db.add(new_node)
        db.flush()

        edge = CausalEdge(
            scenario_id=scenario_id,
            source_node_id=node.id,
            target_node_id=new_node.id,
            relation=csq.get("relation", "causes"),
            description=csq.get("relation_description", ""),
        )
        db.add(edge)
        new_nodes.append(new_node)
        new_edges.append(edge)

    db.commit()

    return ReasonResponse(
        nodes=[_node_to_out(n) for n in new_nodes],
        edges=[
            EdgeOut(
                id=e.id,
                scenario_id=e.scenario_id,
                source_node_id=e.source_node_id,
                target_node_id=e.target_node_id,
                relation=e.relation,
                description=e.description,
            )
            for e in new_edges
        ],
    )


@router.post("/{scenario_id}/export", response_model=dict)
def export_scenario(scenario_id: str, db: Session = Depends(get_db)):
    """Export scenario as JSON."""
    scenario = db.query(Scenario).filter(Scenario.id == scenario_id).first()
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")

    return {
        "scenario": {
            "id": scenario.id,
            "title": scenario.title,
            "premise": scenario.premise,
        },
        "nodes": [
            {
                "id": n.id,
                "parent_id": n.parent_id,
                "title": n.title,
                "description": n.description,
                "plausibility": n.plausibility,
                "depth": n.depth,
                "dimensions": n.dimensions,
                "branch_label": n.branch_label,
            }
            for n in scenario.nodes
        ],
        "edges": [
            {
                "id": e.id,
                "source": e.source_node_id,
                "target": e.target_node_id,
                "relation": e.relation,
                "description": e.description,
            }
            for e in scenario.edges
        ],
    }
