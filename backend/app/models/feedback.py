from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.sql import func

from app.database.database import Base


class CustomerFeedback(Base):
    __tablename__ = "customer_feedback"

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
        nullable=False
    )

    shop_rating = Column(
        Float,
        nullable=False
    )

    rider_rating = Column(
        Float,
        nullable=False
    )

    comment = Column(
        String(500),
        nullable=True
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
