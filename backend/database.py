import os
from pathlib import Path
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

from rutas import preparar_carpeta_datos

BASE_DIR = Path(__file__).resolve().parent
DATOS_DIR = preparar_carpeta_datos()
DB_PATH = DATOS_DIR / 'arriendos.db'
DATABASE_URL = f"sqlite:///{DB_PATH}"

# check_same_thread: False is needed for SQLite to run in multithreaded environments like FastAPI
engine = create_engine(
    DATABASE_URL, connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
