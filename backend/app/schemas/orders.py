from pydantic import BaseModel, Field


class BasketItem(BaseModel):
    product_id: int
    quantity: int = Field(ge=1, le=50)


class BasketCreate(BaseModel):
    customer_id: int

    delivery_address: str = Field(
        min_length=3,
        max_length=300
    )

    delivery_latitude: float
    delivery_longitude: float

    items: list[BasketItem] = Field(
        min_length=1
    )


class ShopBasketResponse(BaseModel):
    available_product_ids: list[int]
