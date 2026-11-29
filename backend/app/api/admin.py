from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.delivery import Delivery, RiderProfile
from app.models.order import Order, OrderStatus
from app.models.shop import Shop


router = APIRouter(
    prefix="/admin",
    tags=["Admin"]
)




@router.get("/dashboard")
def dashboard(db: Session = Depends(get_db)):

    settings = get_or_create_business_settings(db)

    commission_percent = float(
        settings.merchant_commission_percent
    )

    commission_rate = (
        commission_percent / 100
    )

    orders = db.query(Order).order_by(
        Order.id.desc()
    ).all()

    total_orders = len(orders)

    delivered_orders = sum(
        1
        for order in orders
        if order.status == OrderStatus.DELIVERED
    )

    active_orders = sum(
        1
        for order in orders
        if order.status not in [
            OrderStatus.DELIVERED,
            OrderStatus.FAILED
        ]
    )

    shops = db.query(Shop).order_by(
        Shop.id.desc()
    ).all()

    riders = db.query(RiderProfile).all()

    total_shops = len(shops)

    online_shops = sum(
        1
        for shop in shops
        if shop.is_online and shop.is_approved
    )

    total_riders = len(riders)

    online_riders = sum(
        1
        for rider in riders
        if rider.is_online
    )

    total_gmv = 0.0
    total_commission = 0.0
    total_platform_fees = 0.0
    total_delivery_fees = 0.0
    total_grami_revenue = 0.0

    order_data = []

    for order in orders:

        product_value = float(
            order.product_total or 0
        )

        platform_fee = float(
            order.platform_fee or 0
        )

        delivery_fee = float(
            order.delivery_fee or 0
        )

        merchant_commission = round(
            product_value
            * commission_rate,
            2
        )

        grami_revenue = round(
            merchant_commission
            + platform_fee,
            2
        )

        total_gmv += product_value
        total_commission += merchant_commission
        total_platform_fees += platform_fee
        total_delivery_fees += delivery_fee
        total_grami_revenue += grami_revenue

        delivery = db.query(Delivery).filter(
            Delivery.order_id == order.id
        ).first()

        shop = None
        rider = None

        if delivery:
            shop = db.query(Shop).filter(
                Shop.id == delivery.shop_id
            ).first()

            if delivery.rider_id:
                rider = db.query(
                    RiderProfile
                ).filter(
                    RiderProfile.id ==
                    delivery.rider_id
                ).first()

        order_data.append({
            "id": order.id,
            "customer_id": order.customer_id,

            "status": order.status,

            "product_total": product_value,
            "delivery_fee": delivery_fee,
            "platform_fee": platform_fee,
            "total_amount": float(
                order.total_amount or 0
            ),

            "commission_rate": commission_percent,
            "merchant_commission":
                merchant_commission,

            "grami_revenue":
                grami_revenue,

            "shop_name":
                shop.shop_name
                if shop else None,

            "rider_id":
                rider.id
                if rider else None,

            "delivery_status":
                delivery.status
                if delivery else None
        })

    shop_data = [
        {
            "id": shop.id,
            "shop_name": shop.shop_name,
            "address": shop.address,
            "is_approved": shop.is_approved,
            "is_online": shop.is_online,
            "rating": shop.rating,
            "reliability_score":
                shop.reliability_score
        }
        for shop in shops
    ]

    return {
        "stats": {
            "total_orders": total_orders,
            "active_orders": active_orders,
            "delivered_orders":
                delivered_orders,

            "total_shops": total_shops,
            "online_shops": online_shops,

            "total_riders": total_riders,
            "online_riders": online_riders
        },

        "economics": {
            "commission_rate": commission_percent,

            "total_gmv":
                round(total_gmv, 2),

            "merchant_commission":
                round(
                    total_commission,
                    2
                ),

            "platform_fees":
                round(
                    total_platform_fees,
                    2
                ),

            "delivery_fees":
                round(
                    total_delivery_fees,
                    2
                ),

            "grami_revenue":
                round(
                    total_grami_revenue,
                    2
                )
        },

        "orders": order_data[:20],

        "shops": shop_data
    }


@router.get("/shops/pending")
def pending_shops(
    db: Session = Depends(get_db)
):
    return db.query(Shop).filter(
        Shop.is_approved == False
    ).all()


@router.patch("/shops/{shop_id}/approve")
def approve_shop(
    shop_id: int,
    db: Session = Depends(get_db)
):
    shop = db.query(Shop).filter(
        Shop.id == shop_id
    ).first()

    if not shop:
        raise HTTPException(
            status_code=404,
            detail="Shop not found"
        )

    shop.is_approved = True

    db.commit()

    return {
        "message": "Shop approved",
        "shop_id": shop.id
    }

from app.models.business_settings import BusinessSettings
from app.schemas.business_settings import BusinessSettingsUpdate


def get_or_create_business_settings(db: Session):
    settings = db.query(BusinessSettings).filter(
        BusinessSettings.id == 1
    ).first()

    if not settings:
        settings = BusinessSettings(
            id=1,
            merchant_commission_percent=5.0,
            platform_fee=5.0,
            base_delivery_charge=22.0
        )

        db.add(settings)
        db.commit()
        db.refresh(settings)

    return settings


@router.get("/business-settings")
def read_business_settings(
    db: Session = Depends(get_db)
):
    settings = get_or_create_business_settings(db)

    return {
        "merchant_commission_percent":
            settings.merchant_commission_percent,
        "platform_fee":
            settings.platform_fee,
        "base_delivery_charge":
            settings.base_delivery_charge
    }


@router.patch("/business-settings")
def update_business_settings(
    payload: BusinessSettingsUpdate,
    db: Session = Depends(get_db)
):
    settings = get_or_create_business_settings(db)

    settings.merchant_commission_percent = (
        payload.merchant_commission_percent
    )

    settings.platform_fee = payload.platform_fee

    settings.base_delivery_charge = (
        payload.base_delivery_charge
    )

    db.commit()
    db.refresh(settings)

    return {
        "message": "Grami business settings updated",
        "merchant_commission_percent":
            settings.merchant_commission_percent,
        "platform_fee":
            settings.platform_fee,
        "base_delivery_charge":
            settings.base_delivery_charge
    }

