from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import Scenario, CausalNode, CausalEdge
from schemas import ScenarioCreate, ScenarioUpdate, ScenarioBrief, ScenarioDetail, NodeOut, EdgeOut

router = APIRouter(prefix="/api/scenarios", tags=["scenarios"])


def _scenario_to_brief(s: Scenario) -> ScenarioBrief:
    return ScenarioBrief(
        id=s.id,
        title=s.title,
        premise=s.premise,
        created_at=s.created_at,
        updated_at=s.updated_at,
        node_count=len(s.nodes),
    )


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


def _edge_to_out(e: CausalEdge) -> EdgeOut:
    return EdgeOut(
        id=e.id,
        scenario_id=e.scenario_id,
        source_node_id=e.source_node_id,
        target_node_id=e.target_node_id,
        relation=e.relation,
        description=e.description,
    )


@router.post("", response_model=ScenarioDetail, status_code=201)
def create_scenario(data: ScenarioCreate, db: Session = Depends(get_db)):
    scenario = Scenario(title=data.title, premise=data.premise)
    db.add(scenario)
    db.flush()

    # Create root node representing the counterfactual premise itself
    root = CausalNode(
        scenario_id=scenario.id,
        parent_id=None,
        title=data.title,
        description=data.premise,
        depth=0,
        dimensions=[],
        position_x=400,
        position_y=50,
    )
    db.add(root)
    db.commit()
    db.refresh(scenario)

    return ScenarioDetail(
        id=scenario.id,
        title=scenario.title,
        premise=scenario.premise,
        created_at=scenario.created_at,
        updated_at=scenario.updated_at,
        node_count=1,
        nodes=[_node_to_out(root)],
        edges=[],
    )


@router.get("", response_model=list[ScenarioBrief])
def list_scenarios(db: Session = Depends(get_db)):
    scenarios = db.query(Scenario).order_by(Scenario.updated_at.desc()).all()
    return [_scenario_to_brief(s) for s in scenarios]


@router.get("/{scenario_id}", response_model=ScenarioDetail)
def get_scenario(scenario_id: str, db: Session = Depends(get_db)):
    scenario = db.query(Scenario).filter(Scenario.id == scenario_id).first()
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")

    nodes = [_node_to_out(n) for n in scenario.nodes]
    edges = [_edge_to_out(e) for e in scenario.edges]

    result = _scenario_to_brief(scenario)
    return ScenarioDetail(
        **result.model_dump(),
        nodes=nodes,
        edges=edges,
    )


@router.patch("/{scenario_id}", response_model=ScenarioBrief)
def update_scenario(scenario_id: str, data: ScenarioUpdate, db: Session = Depends(get_db)):
    scenario = db.query(Scenario).filter(Scenario.id == scenario_id).first()
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")

    if data.title is not None:
        scenario.title = data.title
    if data.premise is not None:
        scenario.premise = data.premise

    db.commit()
    db.refresh(scenario)
    return _scenario_to_brief(scenario)


@router.delete("/{scenario_id}", status_code=204)
def delete_scenario(scenario_id: str, db: Session = Depends(get_db)):
    scenario = db.query(Scenario).filter(Scenario.id == scenario_id).first()
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")
    db.delete(scenario)
    db.commit()
