from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.shop import Shop


router = APIRouter(
    prefix="/shops",
    tags=["Shops"]
)


@router.patch("/{shop_id}/online")
def go_online(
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

    if not shop.is_approved:
        raise HTTPException(
            status_code=403,
            detail="Shop is not approved by Grami"
        )

    shop.is_online = True

    db.commit()

    return {
        "message": "Shop is now online",
        "shop_id": shop.id,
        "is_online": True
    }


@router.patch("/{shop_id}/offline")
def go_offline(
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

    shop.is_online = False

    db.commit()

    return {
        "message": "Shop is now offline",
        "shop_id": shop.id,
        "is_online": False
    }
