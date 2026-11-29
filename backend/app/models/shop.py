from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.sql import func

from app.database.database import Base


class Shop(Base):
    __tablename__ = "shops"

    id = Column(Integer, primary_key=True, index=True)

    owner_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    shop_name = Column(String(150), nullable=False)

    address = Column(String(300), nullable=False)

    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)

    gst_number = Column(
        String(30),
        nullable=True
    )

    opening_time = Column(
        String(10),
        nullable=True
    )

    closing_time = Column(
        String(10),
        nullable=True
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

    rating = Column(
        Float,
        nullable=False,
        default=5.0
    )

    reliability_score = Column(
        Float,
        nullable=False,
        default=100.0
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
