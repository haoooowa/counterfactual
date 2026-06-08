from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import CausalNode, CausalEdge
from schemas import NodeOut, NodeUpdate

router = APIRouter(prefix="/api/nodes", tags=["nodes"])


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


@router.patch("/{node_id}", response_model=NodeOut)
def update_node(node_id: str, data: NodeUpdate, db: Session = Depends(get_db)):
    node = db.query(CausalNode).filter(CausalNode.id == node_id).first()
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")

    if data.title is not None:
        node.title = data.title
    if data.description is not None:
        node.description = data.description
    if data.plausibility is not None:
        node.plausibility = data.plausibility
    if data.dimensions is not None:
        node.dimensions = data.dimensions
    if data.position_x is not None:
        node.position_x = data.position_x
    if data.position_y is not None:
        node.position_y = data.position_y

    db.commit()
    db.refresh(node)
    return _node_to_out(node)


def _delete_downstream(node_id: str, db: Session):
    """Recursively delete a node and all its downstream children."""
    children = db.query(CausalNode).filter(CausalNode.parent_id == node_id).all()
    for child in children:
        _delete_downstream(child.id, db)
    db.query(CausalNode).filter(CausalNode.id == node_id).delete()


@router.delete("/{node_id}", status_code=204)
def delete_node(node_id: str, db: Session = Depends(get_db)):
    node = db.query(CausalNode).filter(CausalNode.id == node_id).first()
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")

    # Only prevent deleting the root node (parent_id is None)
    if node.parent_id is None:
        raise HTTPException(status_code=400, detail="Cannot delete root node — delete the entire scenario instead")

    _delete_downstream(node_id, db)
    db.commit()
