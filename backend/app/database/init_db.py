from app.database.database import Base, engine
from app.models import User


def create_tables():
    Base.metadata.create_all(bind=engine)


if __name__ == "__main__":
    create_tables()
    print("Grami database created successfully.")
