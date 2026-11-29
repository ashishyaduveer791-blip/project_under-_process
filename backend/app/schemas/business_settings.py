from pydantic import BaseModel, Field


class BusinessSettingsUpdate(BaseModel):
    merchant_commission_percent: float = Field(
        ge=0,
        le=30
    )

    platform_fee: float = Field(
        ge=0,
        le=100
    )

    base_delivery_charge: float = Field(
        ge=0,
        le=500
    )
