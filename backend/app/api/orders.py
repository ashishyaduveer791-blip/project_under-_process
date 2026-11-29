from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.order import Order, OrderItem, OrderStatus
from app.models.product import Product
from app.models.shop import Shop
from app.models.shop_request import ShopOrderRequest
from app.models.user import User, UserRole
from app.models.business_settings import BusinessSettings
from app.schemas.orders import BasketCreate
from app.services.distance import calculate_distance_km


router = APIRouter(
    prefix="/orders",
    tags=["Orders"]
)

MAX_SHOP_RADIUS_KM = 2.0


@router.post("")
def create_order(
    payload: BasketCreate,
    db: Session = Depends(get_db)
):
    customer = db.query(User).filter(
        User.id == payload.customer_id
    ).first()

    if not customer:
        raise HTTPException(
            status_code=404,
            detail="Customer not found"
        )

    if customer.role != UserRole.CUSTOMER:
        raise HTTPException(
            status_code=400,
            detail="User is not a customer"
        )

    product_total = 0.0
    validated_items = []

    for item in payload.items:

        product = db.query(Product).filter(
            Product.id == item.product_id
        ).first()

        if not product:
            raise HTTPException(
                status_code=404,
                detail=f"Product {item.product_id} not found"
            )

        product_total += (
            product.price * item.quantity
        )

        validated_items.append(
            (product, item.quantity)
        )

    business_settings = db.query(BusinessSettings).filter(
        BusinessSettings.id == 1
    ).first()

    delivery_fee = (
        business_settings.base_delivery_charge
        if business_settings
        else 22.0
    )

    platform_fee = (
        business_settings.platform_fee
        if business_settings
        else 5.0
    )

    order = Order(
        customer_id=payload.customer_id,
        status=OrderStatus.SEARCHING_SHOP,
        delivery_address=payload.delivery_address,
        delivery_latitude=payload.delivery_latitude,
        delivery_longitude=payload.delivery_longitude,
        product_total=product_total,
        delivery_fee=delivery_fee,
        platform_fee=platform_fee,
        total_amount=(
            product_total
            + delivery_fee
            + platform_fee
        )
    )

    db.add(order)
    db.flush()

    for product, quantity in validated_items:

        db.add(
            OrderItem(
                order_id=order.id,
                product_id=product.id,
                quantity=quantity,
                unit_price=product.price
            )
        )

    candidate_shops = db.query(Shop).filter(
        Shop.is_approved == True,
        Shop.is_online == True
    ).all()

    nearby_shops = []

    for shop in candidate_shops:

        distance = calculate_distance_km(
            payload.delivery_latitude,
            payload.delivery_longitude,
            shop.latitude,
            shop.longitude
        )

        if distance <= MAX_SHOP_RADIUS_KM:
            nearby_shops.append(
                (shop, distance)
            )

    nearby_shops.sort(
        key=lambda item: item[1]
    )

    for shop, distance in nearby_shops:

        db.add(
            ShopOrderRequest(
                order_id=order.id,
                shop_id=shop.id
            )
        )

    db.commit()
    db.refresh(order)

    return {
        "message": "Basket request created",
        "order_id": order.id,
        "status": order.status,
        "search_radius_km": MAX_SHOP_RADIUS_KM,
        "shops_notified": len(nearby_shops),
        "nearby_shops": [
            {
                "shop_id": shop.id,
                "shop_name": shop.shop_name,
                "distance_km": round(
                    distance,
                    2
                )
            }
            for shop, distance
            in nearby_shops
        ],
        "product_total": order.product_total,
        "delivery_fee": order.delivery_fee,
        "platform_fee": order.platform_fee,
        "total_amount": order.total_amount
    }


@router.get("/{order_id}")
def get_order(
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

    items = db.query(OrderItem).filter(
        OrderItem.order_id == order.id
    ).all()

    return {
        "order": order,
        "items": items
    }

