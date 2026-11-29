from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.shop import Shop
from app.models.user import User, UserRole
from app.schemas.registration import ShopCreate, UserCreate


router = APIRouter(
    prefix="/registration",
    tags=["Registration"]
)


@router.post("/users")
def create_user(
    payload: UserCreate,
    db: Session = Depends(get_db)
):
    existing_user = (
        db.query(User)
        .filter(User.phone == payload.phone)
        .first()
    )

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Phone number already registered"
        )

    user = User(
        full_name=payload.full_name,
        phone=payload.phone,
        role=payload.role,
        is_verified=True
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return {
        "message": "User registered successfully",
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "phone": user.phone,
            "role": user.role
        }
    }


@router.post("/shops")
def register_shop(
    payload: ShopCreate,
    db: Session = Depends(get_db)
):
    owner = (
        db.query(User)
        .filter(User.id == payload.owner_id)
        .first()
    )

    if not owner:
        raise HTTPException(
            status_code=404,
            detail="Owner not found"
        )

    if owner.role != UserRole.SHOPKEEPER:
        raise HTTPException(
            status_code=400,
            detail="Owner must have shopkeeper role"
        )

    existing_shop = (
        db.query(Shop)
        .filter(Shop.owner_id == owner.id)
        .first()
    )

    if existing_shop:
        raise HTTPException(
            status_code=409,
            detail="Shop already registered for this owner"
        )

    shop = Shop(
        owner_id=payload.owner_id,
        shop_name=payload.shop_name,
        address=payload.address,
        latitude=payload.latitude,
        longitude=payload.longitude,
        gst_number=payload.gst_number,
        opening_time=payload.opening_time,
        closing_time=payload.closing_time,
        is_approved=False,
        is_online=False
    )

    db.add(shop)
    db.commit()
    db.refresh(shop)

    return {
        "message": "Shop submitted for admin approval",
        "shop_id": shop.id,
        "is_approved": shop.is_approved
    }
