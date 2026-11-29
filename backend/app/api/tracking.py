from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.delivery import Delivery, RiderProfile
from app.schemas.rider_location import RiderLocationUpdate


router = APIRouter(
    prefix="/tracking",
    tags=["Live Tracking"]
)


@router.patch("/riders/{rider_id}/location")
def update_rider_location(
    rider_id: int,
    payload: RiderLocationUpdate,
    db: Session = Depends(get_db)
):
    rider = db.query(RiderProfile).filter(
        RiderProfile.id == rider_id
    ).first()

    if not rider:
        raise HTTPException(
            status_code=404,
            detail="Rider not found"
        )

    rider.latitude = payload.latitude
    rider.longitude = payload.longitude

    db.commit()
    db.refresh(rider)

    return {
        "message": "Rider location updated",
        "rider_id": rider.id,
        "latitude": rider.latitude,
        "longitude": rider.longitude
    }


@router.get("/deliveries/{delivery_id}")
def get_delivery_tracking(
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
        return {
            "delivery_id": delivery.id,
            "status": delivery.status,
            "rider_assigned": False
        }

    rider = db.query(RiderProfile).filter(
        RiderProfile.id == delivery.rider_id
    ).first()

    if not rider:
        raise HTTPException(
            status_code=404,
            detail="Assigned rider not found"
        )

    return {
        "delivery_id": delivery.id,
        "order_id": delivery.order_id,
        "status": delivery.status,
        "rider_assigned": True,
        "rider": {
            "id": rider.id,
            "latitude": rider.latitude,
            "longitude": rider.longitude,
            "rating": rider.rating
        }
    }
