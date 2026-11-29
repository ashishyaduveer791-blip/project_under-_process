from datetime import datetime, timezone, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.delivery import Delivery, DeliveryStatus, RiderProfile
from app.models.order import Order, OrderItem, OrderStatus
from app.models.product import Product
from app.models.shop import Shop
from app.models.shop_request import ShopOrderRequest, ShopRequestStatus
from app.schemas.orders import ShopBasketResponse
from app.services.distance import calculate_distance_km


router = APIRouter(
    prefix="/shop-requests",
    tags=["Shop Basket Requests"]
)

REQUEST_TIMEOUT_SECONDS = 90


def expire_old_requests(db: Session):
    now = datetime.now(timezone.utc)

    pending_requests = db.query(ShopOrderRequest).filter(
        ShopOrderRequest.status == ShopRequestStatus.PENDING
    ).all()

    changed = False

    for request in pending_requests:
        created_at = request.created_at

        if created_at is None:
            continue

        if created_at.tzinfo is None:
            created_at = created_at.replace(
                tzinfo=timezone.utc
            )

        age = (
            now - created_at
        ).total_seconds()

        if age >= REQUEST_TIMEOUT_SECONDS:
            request.status = ShopRequestStatus.EXPIRED
            changed = True

    if changed:
        db.commit()


@router.get("/shop/{shop_id}")
def get_shop_requests(
    shop_id: int,
    db: Session = Depends(get_db)
):
    expire_old_requests(db)

    requests = db.query(ShopOrderRequest).filter(
        ShopOrderRequest.shop_id == shop_id,
        ShopOrderRequest.status == ShopRequestStatus.PENDING
    ).all()

    now = datetime.now(timezone.utc)

    result = []

    for request in requests:
        created_at = request.created_at

        if created_at.tzinfo is None:
            created_at = created_at.replace(
                tzinfo=timezone.utc
            )

        age = (
            now - created_at
        ).total_seconds()

        seconds_remaining = max(
            0,
            REQUEST_TIMEOUT_SECONDS - int(age)
        )

        items = db.query(OrderItem).filter(
            OrderItem.order_id == request.order_id
        ).all()

        item_data = []

        for item in items:
            product = db.query(Product).filter(
                Product.id == item.product_id
            ).first()

            item_data.append({
                "id": item.id,
                "product_id": item.product_id,
                "product_name": (
                    product.name
                    if product
                    else f"Product #{item.product_id}"
                ),
                "brand": (
                    product.brand
                    if product
                    else ""
                ),
                "unit": (
                    product.unit
                    if product
                    else ""
                ),
                "quantity": item.quantity,
                "unit_price": item.unit_price
            })

        result.append({
            "request_id": request.id,
            "order_id": request.order_id,
            "seconds_remaining": seconds_remaining,
            "items": item_data
        })

    return result


@router.post("/{request_id}/respond")
def respond_to_basket(
    request_id: int,
    payload: ShopBasketResponse,
    db: Session = Depends(get_db)
):
    expire_old_requests(db)

    shop_request = db.query(ShopOrderRequest).filter(
        ShopOrderRequest.id == request_id
    ).first()

    if not shop_request:
        raise HTTPException(
            status_code=404,
            detail="Basket request not found"
        )

    if shop_request.status == ShopRequestStatus.EXPIRED:
        raise HTTPException(
            status_code=410,
            detail="This basket request has expired"
        )

    if shop_request.status != ShopRequestStatus.PENDING:
        raise HTTPException(
            status_code=409,
            detail="Request already handled"
        )

    order = db.query(Order).filter(
        Order.id == shop_request.order_id
    ).first()

    shop = db.query(Shop).filter(
        Shop.id == shop_request.shop_id
    ).first()

    if not order or not shop:
        raise HTTPException(
            status_code=404,
            detail="Order or shop not found"
        )

    order_items = db.query(OrderItem).filter(
        OrderItem.order_id == order.id
    ).all()

    ordered_product_ids = {
        item.product_id
        for item in order_items
    }

    available_ids = set(
        payload.available_product_ids
    )

    if not available_ids.issubset(
        ordered_product_ids
    ):
        raise HTTPException(
            status_code=400,
            detail="Invalid product IDs"
        )

    shop_request.available_item_count = len(
        available_ids
    )

    shop_request.responded_at = datetime.now(
        timezone.utc
    )

    if len(available_ids) == 0:
        shop_request.status = (
            ShopRequestStatus.REJECTED
        )

        db.commit()

        return {
            "message": "Basket rejected",
            "available_items": 0,
            "total_items": len(
                ordered_product_ids
            )
        }

    full_basket = (
        available_ids ==
        ordered_product_ids
    )

    if not full_basket:
        shop_request.status = (
            ShopRequestStatus.ACCEPTED
        )

        db.commit()

        return {
            "message":
                "Partial basket availability recorded",
            "available_items":
                len(available_ids),
            "total_items":
                len(ordered_product_ids),
            "full_basket": False
        }

    shop_request.status = (
        ShopRequestStatus.SELECTED
    )

    other_requests = db.query(
        ShopOrderRequest
    ).filter(
        ShopOrderRequest.order_id == order.id,
        ShopOrderRequest.id != shop_request.id,
        ShopOrderRequest.status ==
            ShopRequestStatus.PENDING
    ).all()

    for other_request in other_requests:
        other_request.status = (
            ShopRequestStatus.EXPIRED
        )

    order.status = OrderStatus.SHOP_ACCEPTED

    riders = db.query(RiderProfile).filter(
        RiderProfile.is_approved == True,
        RiderProfile.is_online == True,
        RiderProfile.is_available == True,
        RiderProfile.latitude.isnot(None),
        RiderProfile.longitude.isnot(None)
    ).all()

    nearest_rider = None
    nearest_distance = None

    for rider in riders:
        distance = calculate_distance_km(
            shop.latitude,
            shop.longitude,
            rider.latitude,
            rider.longitude
        )

        if (
            nearest_distance is None
            or distance < nearest_distance
        ):
            nearest_rider = rider
            nearest_distance = distance

    if nearest_rider:
        delivery = db.query(Delivery).filter(
            Delivery.order_id == order.id
        ).first()

        if not delivery:
            delivery = Delivery(
                order_id=order.id,
                shop_id=shop.id,
                rider_id=nearest_rider.id,
                status=DeliveryStatus.RIDER_TO_SHOP
            )

            db.add(delivery)

        nearest_rider.is_available = False

        order.status = (
            OrderStatus.RIDER_ASSIGNED
        )

        db.commit()
        db.refresh(delivery)

        return {
            "message":
                "Full basket accepted and nearest rider assigned",
            "full_basket": True,
            "order_id": order.id,
            "shop_id": shop.id,
            "delivery_id": delivery.id,
            "rider_id": nearest_rider.id,
            "rider_distance_km": round(
                nearest_distance,
                2
            ),
            "available_items":
                len(available_ids),
            "total_items":
                len(ordered_product_ids)
        }

    db.commit()

    return {
        "message":
            "Full basket accepted. Waiting for rider.",
        "full_basket": True,
        "order_id": order.id,
        "shop_id": shop.id,
        "rider_id": None,
        "available_items":
            len(available_ids),
        "total_items":
            len(ordered_product_ids)
    }
