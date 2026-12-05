from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import case
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models import ImprovementPlan, User
from app.schemas.schemas import ImprovementPlanOut, ToggleRoadmapRequest

router = APIRouter(prefix="/api/improvement", tags=["Improvement Roadmap"])


@router.get("/roadmap", response_model=list[ImprovementPlanOut])
def get_roadmap(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    priority_order = case(
        (ImprovementPlan.priority == "high", 1),
        (ImprovementPlan.priority == "medium", 2),
        else_=3,
    )
    items = (
        db.query(ImprovementPlan)
        .filter(ImprovementPlan.user_id == current_user.id)
        .order_by(ImprovementPlan.completion_status.asc(), priority_order, ImprovementPlan.created_at.desc())
        .all()
    )
    return [ImprovementPlanOut.model_validate(item) for item in items]


@router.patch("/{plan_id}/complete", response_model=ImprovementPlanOut)
def toggle_roadmap_item(
    plan_id: int,
    payload: ToggleRoadmapRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(ImprovementPlan)
        .filter(ImprovementPlan.id == plan_id, ImprovementPlan.user_id == current_user.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Roadmap item not found.")

    item.completion_status = payload.completion_status
    item.completed_at = datetime.now(timezone.utc) if payload.completion_status else None
    db.add(item)
    db.commit()
    db.refresh(item)
    return ImprovementPlanOut.model_validate(item)
