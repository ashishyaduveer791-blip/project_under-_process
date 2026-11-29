from app.database.database import SessionLocal, Base, engine
from app.models.product import Category, Product
import app.models


Base.metadata.create_all(bind=engine)

db = SessionLocal()

try:
    if db.query(Category).count() == 0:

        categories = [
            Category(name="Dairy", icon="milk"),
            Category(name="Grocery", icon="basket"),
            Category(name="Snacks", icon="cookie"),
            Category(name="Cold Drinks", icon="drink"),
            Category(name="Pharmacy", icon="medical"),
            Category(name="Bakery", icon="bread"),
            Category(name="Personal Care", icon="care"),
            Category(name="Household", icon="home"),
        ]

        db.add_all(categories)
        db.commit()

    dairy = db.query(Category).filter(
        Category.name == "Dairy"
    ).first()

    snacks = db.query(Category).filter(
        Category.name == "Snacks"
    ).first()

    drinks = db.query(Category).filter(
        Category.name == "Cold Drinks"
    ).first()

    if db.query(Product).count() == 0:

        products = [
            Product(
                category_id=dairy.id,
                name="Amul Taaza Milk",
                brand="Amul",
                unit="1 L",
                price=68
            ),
            Product(
                category_id=dairy.id,
                name="Amul Gold Milk",
                brand="Amul",
                unit="1 L",
                price=72
            ),
            Product(
                category_id=snacks.id,
                name="Lays Classic Salted",
                brand="Lays",
                unit="52 g",
                price=20
            ),
            Product(
                category_id=snacks.id,
                name="Parle-G",
                brand="Parle",
                unit="100 g",
                price=10
            ),
            Product(
                category_id=drinks.id,
                name="Coca-Cola",
                brand="Coca-Cola",
                unit="750 ml",
                price=40
            ),
        ]

        db.add_all(products)
        db.commit()

    print("Grami demo catalog created successfully.")

finally:
    db.close()
