from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.delivery import Delivery, RiderProfile
from app.models.order import Order
from app.models.shop import Shop


router = APIRouter(
    prefix="/customer-tracking",
    tags=["Customer Tracking"]
)


@router.get("/orders/{order_id}")
def track_order(
    order_id: int,
    db: Session = Depends(get_db)
):
    order = db.query(Order).filter(
        Order.id == order_id
    ).first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    delivery = db.query(Delivery).filter(
        Delivery.order_id == order_id
    ).first()

    result = {
        "order_id": order.id,
        "order_status": order.status,
        "delivery_address": order.delivery_address,
        "customer_latitude": order.delivery_latitude,
        "customer_longitude": order.delivery_longitude,
        "delivery": None
    }

    if not delivery:
        return result

    shop = db.query(Shop).filter(
        Shop.id == delivery.shop_id
    ).first()

    rider = None

    if delivery.rider_id:
        rider = db.query(RiderProfile).filter(
            RiderProfile.id == delivery.rider_id
        ).first()

    result["delivery"] = {
        "delivery_id": delivery.id,
        "status": delivery.status,
        "shop_name": shop.shop_name if shop else "Grami Partner Shop",
        "shop_latitude": shop.latitude if shop else None,
        "shop_longitude": shop.longitude if shop else None,
        "rider": {
            "id": rider.id,
            "latitude": rider.latitude,
            "longitude": rider.longitude,
            "rating": rider.rating
        } if rider else None
    }

    return result
