from typing import Optional

from pydantic import BaseModel, Field

from app.models.user import UserRole


class UserCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    phone: str = Field(min_length=10, max_length=20)
    role: UserRole = UserRole.CUSTOMER


class ShopCreate(BaseModel):
    owner_id: int

    shop_name: str = Field(
        min_length=2,
        max_length=150
    )

    address: str = Field(
        min_length=3,
        max_length=300
    )

    latitude: float
    longitude: float

    gst_number: Optional[str] = None
    opening_time: Optional[str] = None
    closing_time: Optional[str] = None
