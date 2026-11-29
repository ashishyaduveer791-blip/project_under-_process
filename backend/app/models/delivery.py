import enum

from sqlalchemy import Boolean, Column, DateTime, Enum, Float, ForeignKey, Integer
from sqlalchemy.sql import func

from app.database.database import Base


class DeliveryStatus(str, enum.Enum):
    SEARCHING_RIDER = "searching_rider"
    RIDER_ASSIGNED = "rider_assigned"
    RIDER_TO_SHOP = "rider_to_shop"
    ARRIVED_AT_SHOP = "arrived_at_shop"
    PICKED_UP = "picked_up"
    OUT_FOR_DELIVERY = "out_for_delivery"
    DELIVERED = "delivered"
    FAILED = "failed"


class RiderProfile(Base):
    __tablename__ = "rider_profiles"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        unique=True,
        nullable=False,
        index=True
    )

    is_approved = Column(
        Boolean,
        nullable=False,
        default=False
    )

    is_online = Column(
        Boolean,
        nullable=False,
        default=False
    )

    is_available = Column(
        Boolean,
        nullable=False,
        default=True
    )

    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)

    rating = Column(
        Float,
        nullable=False,
        default=5.0
    )


class Delivery(Base):
    __tablename__ = "deliveries"

    id = Column(Integer, primary_key=True, index=True)

    order_id = Column(
        Integer,
        ForeignKey("orders.id"),
        unique=True,
        nullable=False,
        index=True
    )

    shop_id = Column(
        Integer,
        ForeignKey("shops.id"),
        nullable=False
    )

    rider_id = Column(
        Integer,
        ForeignKey("rider_profiles.id"),
        nullable=True,
        index=True
    )

    status = Column(
        Enum(DeliveryStatus),
        nullable=False,
        default=DeliveryStatus.SEARCHING_RIDER
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
