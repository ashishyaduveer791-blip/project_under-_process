from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.delivery import Delivery, RiderProfile
from app.models.order import Order
from app.models.shop import Shop


router = APIRouter(
    prefix="/demo",
    tags=["Demo Mode"]
)


@router.post("/deliveries/{delivery_id}/move-rider")
def move_demo_rider(
    delivery_id: int,
    db: Session = Depends(get_db)
):
    delivery = db.query(Delivery).filter(
        Delivery.id == delivery_id
    ).first()

    if not delivery:
        raise HTTPException(
            status_code=404,
            detail="Delivery not found"
        )

    if not delivery.rider_id:
        raise HTTPException(
            status_code=400,
            detail="No rider assigned"
        )

    rider = db.query(RiderProfile).filter(
        RiderProfile.id == delivery.rider_id
    ).first()

    order = db.query(Order).filter(
        Order.id == delivery.order_id
    ).first()

    shop = db.query(Shop).filter(
        Shop.id == delivery.shop_id
    ).first()

    if not rider or not order or not shop:
        raise HTTPException(
            status_code=404,
            detail="Delivery data incomplete"
        )

    target_lat = order.delivery_latitude
    target_lon = order.delivery_longitude

    if rider.latitude is None or rider.longitude is None:
        rider.latitude = shop.latitude
        rider.longitude = shop.longitude

    # Move rider 15% closer to customer on every demo step.
    rider.latitude = (
        rider.latitude
        + (target_lat - rider.latitude) * 0.15
    )

    rider.longitude = (
        rider.longitude
        + (target_lon - rider.longitude) * 0.15
    )

    db.commit()
    db.refresh(rider)

    return {
        "demo_mode": True,
        "message": "Demo rider moved toward customer",
        "delivery_id": delivery.id,
        "rider": {
            "latitude": rider.latitude,
            "longitude": rider.longitude
        },
        "customer": {
            "latitude": target_lat,
            "longitude": target_lon
        }
    }
