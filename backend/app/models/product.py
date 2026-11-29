from sqlalchemy import Column, Float, ForeignKey, Integer, String
from app.database.database import Base


class Category(Base):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    icon = Column(String(50), nullable=True)


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    category_id = Column(
        Integer,
        ForeignKey("categories.id"),
        nullable=False,
        index=True
    )

    name = Column(String(150), nullable=False)
    brand = Column(String(100), nullable=True)
    unit = Column(String(50), nullable=False)
    price = Column(Float, nullable=False)
    image_url = Column(String(500), nullable=True)
