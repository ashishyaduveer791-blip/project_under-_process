from sqlalchemy import Column, Float, Integer

from app.database.database import Base


class BusinessSettings(Base):
    __tablename__ = "business_settings"

    id = Column(
        Integer,
        primary_key=True
    )

    merchant_commission_percent = Column(
        Float,
        nullable=False,
        default=5.0
    )

    platform_fee = Column(
        Float,
        nullable=False,
        default=5.0
    )

    base_delivery_charge = Column(
        Float,
        nullable=False,
        default=22.0
    )
