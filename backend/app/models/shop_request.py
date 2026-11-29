import enum

from sqlalchemy import Column, DateTime, Enum, ForeignKey, Integer
from sqlalchemy.sql import func

from app.database.database import Base


class ShopRequestStatus(str, enum.Enum):
    PENDING = "pending"
    ACCEPTED = "accepted"
    REJECTED = "rejected"
    EXPIRED = "expired"
    SELECTED = "selected"


class ShopOrderRequest(Base):
    __tablename__ = "shop_order_requests"

    id = Column(Integer, primary_key=True)

    order_id = Column(
        Integer,
        ForeignKey("orders.id"),
        nullable=False,
        index=True
    )

    shop_id = Column(
        Integer,
        ForeignKey("shops.id"),
        nullable=False,
        index=True
    )

    status = Column(
        Enum(ShopRequestStatus),
        nullable=False,
        default=ShopRequestStatus.PENDING
    )

    available_item_count = Column(
        Integer,
        nullable=False,
        default=0
    )

    responded_at = Column(
        DateTime(timezone=True),
        nullable=True
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
