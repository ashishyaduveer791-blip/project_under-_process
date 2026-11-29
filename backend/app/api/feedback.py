from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.delivery import Delivery, RiderProfile
from app.models.order import Order
from app.models.shop import Shop

router = APIRouter(
    prefix="/feedback",
    tags=["Customer Feedback"]
)


class FeedbackCreate(BaseModel):
    order_id: int
    shop_rating: float = Field(ge=1, le=5)
    rider_rating: float = Field(ge=1, le=5)
    comment: str | None = Field(default=None, max_length=500)


# In-memory feedback storage for the working prototype.
# Later this can be moved to a permanent database table.
feedback_store = []


@router.post("")
def submit_feedback(
    payload: FeedbackCreate,
    db: Session = Depends(get_db)
):
    order = db.query(Order).filter(
        Order.id == payload.order_id
    ).first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    delivery = db.query(Delivery).filter(
        Delivery.order_id == payload.order_id
    ).first()

    if not delivery:
        raise HTTPException(
            status_code=404,
            detail="Delivery not found"
        )

    status_value = getattr(
        delivery.status,
        "value",
        delivery.status
    )

    if str(status_value).lower() != "delivered":
        raise HTTPException(
            status_code=400,
            detail="Feedback can only be submitted after delivery"
        )

    existing = next(
        (
            item
            for item in feedback_store
            if item["order_id"] == payload.order_id
        ),
        None
    )

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Feedback already submitted for this order"
        )

    feedback = {
        "id": len(feedback_store) + 1,
        "order_id": payload.order_id,
        "shop_id": delivery.shop_id,
        "rider_id": delivery.rider_id,
        "shop_rating": payload.shop_rating,
        "rider_rating": payload.rider_rating,
        "comment": payload.comment,
    }

    feedback_store.append(feedback)

    # Update shop rating for prototype display.
    shop = db.query(Shop).filter(
        Shop.id == delivery.shop_id
    ).first()

    shop_feedbacks = [
        item
        for item in feedback_store
        if item["shop_id"] == delivery.shop_id
    ]

    if shop and shop_feedbacks:
        shop.rating = round(
            sum(
                item["shop_rating"]
                for item in shop_feedbacks
            ) / len(shop_feedbacks),
            2
        )

    # Update rider rating for prototype display.
    if delivery.rider_id:
        rider = db.query(RiderProfile).filter(
            RiderProfile.id == delivery.rider_id
        ).first()

        rider_feedbacks = [
            item
            for item in feedback_store
            if item["rider_id"] == delivery.rider_id
        ]

        if rider and rider_feedbacks:
            rider.rating = round(
                sum(
                    item["rider_rating"]
                    for item in rider_feedbacks
                ) / len(rider_feedbacks),
                2
            )

    db.commit()

    return {
        "message": "Feedback submitted successfully",
        **feedback
    }


@router.get("")
def list_feedback():
    return list(reversed(feedback_store))


@router.get("/order/{order_id}")
def get_order_feedback(order_id: int):
    feedback = next(
        (
            item
            for item in feedback_store
            if item["order_id"] == order_id
        ),
        None
    )

    if not feedback:
        return {
            "submitted": False
        }

    return {
        "submitted": True,
        **feedback
    }
