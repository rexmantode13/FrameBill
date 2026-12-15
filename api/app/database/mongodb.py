from pymongo import ASCENDING, DESCENDING, AsyncMongoClient
from pymongo.asynchronous.database import AsyncDatabase

from app.core.config import settings

_client: AsyncMongoClient | None = None
_db: AsyncDatabase | None = None


async def connect_to_mongo() -> None:
    global _client, _db
    _client = AsyncMongoClient(settings.MONGODB_URI)
    _db = _client[settings.MONGODB_DB_NAME]
    await create_indexes(_db)


async def close_mongo_connection() -> None:
    global _client, _db
    if _client is not None:
        await _client.close()
        _client = None
        _db = None


def get_db() -> AsyncDatabase:
    if _db is None:
        raise RuntimeError("Database is not initialized")
    return _db


async def create_indexes(db: AsyncDatabase) -> None:
    await db.users.create_index([("email", ASCENDING)], unique=True)
    await db.business_profiles.create_index([("user_id", ASCENDING)], unique=True)
    await db.clients.create_index([("user_id", ASCENDING), ("client_name", ASCENDING)])
    await db.invoices.create_index([("user_id", ASCENDING), ("invoice_number", ASCENDING)], unique=True)
    await db.invoices.create_index([("user_id", ASCENDING), ("status", ASCENDING)])
    await db.invoices.create_index([("user_id", ASCENDING), ("invoice_date", DESCENDING)])
    await db.payments.create_index([("user_id", ASCENDING), ("invoice_id", ASCENDING)])
    await db.exchange_rates.create_index(
        [("base_currency", ASCENDING), ("target_currency", ASCENDING)], unique=True
    )
    await db.invoice_settings.create_index([("user_id", ASCENDING)], unique=True)
    await db.uploaded_assets.create_index([("user_id", ASCENDING)])
    await db.audit_logs.create_index([("user_id", ASCENDING), ("timestamp", DESCENDING)])
    await db.counters.create_index([("user_id", ASCENDING), ("name", ASCENDING)], unique=True)
