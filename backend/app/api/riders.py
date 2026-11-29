from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.delivery import Delivery, DeliveryStatus, RiderProfile
from app.models.order import Order, OrderStatus
from app.models.shop import Shop


router = APIRouter(
    prefix="/riders",
    tags=["Riders"]
)


@router.patch("/{rider_id}/online")
def rider_online(
    rider_id: int,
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

    if not rider.is_approved:
        raise HTTPException(
            status_code=403,
            detail="Rider is not approved"
        )

    rider.is_online = True
    rider.is_available = True

    db.commit()

    return {
        "message": "Rider is online",
        "rider_id": rider.id
    }


@router.patch("/{rider_id}/offline")
def rider_offline(
    rider_id: int,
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

    rider.is_online = False
    rider.is_available = False

    db.commit()

    return {
        "message": "Rider is offline"
    }


@router.get("/{rider_id}/deliveries")
def rider_deliveries(
    rider_id: int,
    db: Session = Depends(get_db)
):
    deliveries = db.query(Delivery).filter(
        Delivery.rider_id == rider_id,
        Delivery.status != DeliveryStatus.DELIVERED
    ).all()

    result = []

    for delivery in deliveries:
        order = db.query(Order).filter(
            Order.id == delivery.order_id
        ).first()

        shop = db.query(Shop).filter(
            Shop.id == delivery.shop_id
        ).first()

        result.append({
            "delivery_id": delivery.id,
            "order_id": delivery.order_id,
            "status": delivery.status,
            "shop_id": delivery.shop_id,
            "shop_name": shop.shop_name if shop else "Shop",
            "shop_address": shop.address if shop else "",
            "customer_address": order.delivery_address if order else "",
            "customer_latitude": order.delivery_latitude if order else None,
            "customer_longitude": order.delivery_longitude if order else None,
        })

    return result


@router.patch("/deliveries/{delivery_id}/arrived-shop")
def arrived_at_shop(
    delivery_id: int,
    db: Session = Depends(get_db)
):
    delivery = db.query(Delivery).filter(
        Delivery.id == delivery_id
    ).first()

    if not delivery:
        raise HTTPException(404, "Delivery not found")

    delivery.status = DeliveryStatus.ARRIVED_AT_SHOP
    db.commit()

    return {"message": "Rider arrived at shop"}


@router.patch("/deliveries/{delivery_id}/pickup")
def pickup_order(
    delivery_id: int,
    db: Session = Depends(get_db)
):
    delivery = db.query(Delivery).filter(
        Delivery.id == delivery_id
    ).first()

    if not delivery:
        raise HTTPException(404, "Delivery not found")

    delivery.status = DeliveryStatus.PICKED_UP

    order = db.query(Order).filter(
        Order.id == delivery.order_id
    ).first()

    if order:
        order.status = OrderStatus.PICKED_UP

    db.commit()

    return {
        "message": "Order picked up",
        "status": delivery.status
    }


@router.patch("/deliveries/{delivery_id}/out-for-delivery")
def out_for_delivery(
    delivery_id: int,
    db: Session = Depends(get_db)
):
    delivery = db.query(Delivery).filter(
        Delivery.id == delivery_id
    ).first()

    if not delivery:
        raise HTTPException(404, "Delivery not found")

    delivery.status = DeliveryStatus.OUT_FOR_DELIVERY

    order = db.query(Order).filter(
        Order.id == delivery.order_id
    ).first()

    if order:
        order.status = OrderStatus.OUT_FOR_DELIVERY

    db.commit()

    return {
        "message": "Order is out for delivery"
    }


@router.patch("/deliveries/{delivery_id}/delivered")
def delivered(
    delivery_id: int,
    db: Session = Depends(get_db)
):
    delivery = db.query(Delivery).filter(
        Delivery.id == delivery_id
    ).first()

    if not delivery:
        raise HTTPException(404, "Delivery not found")

    delivery.status = DeliveryStatus.DELIVERED

    order = db.query(Order).filter(
        Order.id == delivery.order_id
    ).first()

    if order:
        order.status = OrderStatus.DELIVERED

    rider = db.query(RiderProfile).filter(
        RiderProfile.id == delivery.rider_id
    ).first()

    if rider:
        rider.is_available = True

    db.commit()

    return {
        "message": "Delivery completed",
        "status": "delivered"
    }
