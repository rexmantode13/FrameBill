from fastapi import APIRouter, Depends
from pymongo.asynchronous.database import AsyncDatabase

from app.database.mongodb import get_db

router = APIRouter(tags=["health"])


@router.get("/health")
@router.get("/api/health")
async def health_check(db: AsyncDatabase = Depends(get_db)) -> dict[str, str]:
    await db.command("ping")
    return {"status": "ok", "database": "connected"}
