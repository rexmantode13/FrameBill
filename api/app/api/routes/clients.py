from datetime import datetime, timezone
import re
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pymongo.asynchronous.database import AsyncDatabase

from app.api.routes.auth import get_current_user
from app.database.mongodb import get_db
from app.schemas.client import ClientIn, ClientOut

router = APIRouter(prefix="/api/clients", tags=["clients"])


def _serialize_client(doc: dict) -> ClientOut:
    return ClientOut(
        id=str(doc["_id"]),
        user_id=str(doc["user_id"]),
        client_name=doc["client_name"],
        company_name=doc.get("company_name", ""),
        email=doc.get("email"),
        phone=doc.get("phone", ""),
        billing_address=doc.get("billing_address", ""),
        city=doc.get("city", ""),
        state=doc.get("state", ""),
        country=doc.get("country", "India"),
        postal_code=doc.get("postal_code", ""),
        gstin=doc.get("gstin", ""),
        created_at=doc["created_at"],
    )


def _parse_oid(client_id: str) -> ObjectId:
    try:
        return ObjectId(client_id)
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid client ID")


@router.get("")
async def list_clients(
    q: str = Query(default="", max_length=100),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> dict:
    query: dict = {"user_id": current_user["_id"]}
    if q.strip():
        escaped = re.escape(q.strip())
        query["$or"] = [
            {"client_name": {"$regex": escaped, "$options": "i"}},
            {"company_name": {"$regex": escaped, "$options": "i"}},
            {"email": {"$regex": escaped, "$options": "i"}},
        ]
    total = await db.clients.count_documents(query)
    cursor = db.clients.find(query).sort("created_at", -1).skip((page - 1) * limit).limit(limit)
    items = [_serialize_client(doc) async for doc in cursor]
    return {"items": items, "total": total, "page": page, "limit": limit}


@router.post("", response_model=ClientOut, status_code=status.HTTP_201_CREATED)
async def create_client(
    body: ClientIn,
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> ClientOut:
    now = datetime.now(timezone.utc)
    doc = {**body.model_dump(), "user_id": current_user["_id"], "created_at": now}
    res = await db.clients.insert_one(doc)
    doc["_id"] = res.inserted_id
    return _serialize_client(doc)


@router.get("/{client_id}", response_model=ClientOut)
async def get_client(
    client_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> ClientOut:
    oid = _parse_oid(client_id)
    doc = await db.clients.find_one({"_id": oid, "user_id": current_user["_id"]})
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Client not found")
    return _serialize_client(doc)


@router.put("/{client_id}", response_model=ClientOut)
async def update_client(
    client_id: str,
    body: ClientIn,
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> ClientOut:
    oid = _parse_oid(client_id)
    res = await db.clients.update_one(
        {"_id": oid, "user_id": current_user["_id"]},
        {"$set": body.model_dump()},
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Client not found")
    doc = await db.clients.find_one({"_id": oid, "user_id": current_user["_id"]})
    return _serialize_client(doc)


@router.delete("/{client_id}")
async def delete_client(
    client_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> dict[str, str]:
    oid = _parse_oid(client_id)
    res = await db.clients.delete_one({"_id": oid, "user_id": current_user["_id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Client not found")
    return {"message": "Client deleted"}
