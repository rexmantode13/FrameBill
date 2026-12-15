from datetime import datetime, timezone
import cloudinary
import cloudinary.uploader
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from pymongo.asynchronous.database import AsyncDatabase

from app.api.routes.auth import get_current_user
from app.core.config import settings
from app.database.mongodb import get_db
from app.schemas.business import BusinessProfileIn, BusinessProfileOut

router = APIRouter(prefix="/api/business", tags=["business"])

ALLOWED_IMAGE_TYPES = {"image/png", "image/jpeg", "image/webp"}
MAX_LOGO_BYTES = 2 * 1024 * 1024  # 2 MB


def _serialize_business(doc: dict) -> BusinessProfileOut:
    return BusinessProfileOut(
        id=str(doc["_id"]),
        user_id=str(doc["user_id"]),
        business_name=doc.get("business_name", ""),
        logo_url=doc.get("logo_url", ""),
        email=doc.get("email"),
        phone=doc.get("phone", ""),
        address=doc.get("address", ""),
        city=doc.get("city", ""),
        state=doc.get("state", ""),
        country=doc.get("country", "India"),
        postal_code=doc.get("postal_code", ""),
        website=doc.get("website", ""),
        gstin=doc.get("gstin", ""),
        pan=doc.get("pan", ""),
        default_currency=doc.get("default_currency", "INR"),
        bank_details=doc.get("bank_details", {}),
    )


@router.get("", response_model=BusinessProfileOut | None)
async def get_business_profile(
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> BusinessProfileOut | None:
    doc = await db.business_profiles.find_one({"user_id": current_user["_id"]})
    return _serialize_business(doc) if doc else None


@router.post("", response_model=BusinessProfileOut)
@router.put("", response_model=BusinessProfileOut)
async def upsert_business_profile(
    body: BusinessProfileIn,
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> BusinessProfileOut:
    now = datetime.now(timezone.utc)
    payload = body.model_dump()
    payload["updated_at"] = now

    await db.business_profiles.update_one(
        {"user_id": current_user["_id"]},
        {"$set": payload, "$setOnInsert": {"user_id": current_user["_id"], "created_at": now, "logo_url": ""}},
        upsert=True,
    )
    doc = await db.business_profiles.find_one({"user_id": current_user["_id"]})
    return _serialize_business(doc)


@router.post("/logo")
async def upload_logo(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
) -> dict[str, str]:
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid image type. Allowed: PNG, JPEG, WEBP.",
        )
    data = await file.read()
    if len(data) > MAX_LOGO_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Logo file size must be 2 MB or less.",
        )
    if not settings.CLOUDINARY_URL:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Cloudinary is not configured.",
        )

    cloudinary.config(cloudinary_url=settings.CLOUDINARY_URL)
    result = cloudinary.uploader.upload(
        data,
        folder=f"framebill/logos/{current_user['_id']}",
        resource_type="image",
    )
    logo_url = result["secure_url"]
    public_id = result["public_id"]
    now = datetime.now(timezone.utc)

    await db.uploaded_assets.insert_one(
        {
            "user_id": current_user["_id"],
            "url": logo_url,
            "public_id": public_id,
            "kind": "business_logo",
            "created_at": now,
        }
    )
    await db.business_profiles.update_one(
        {"user_id": current_user["_id"]},
        {"$set": {"logo_url": logo_url, "updated_at": now}, "$setOnInsert": {"user_id": current_user["_id"], "business_name": "", "created_at": now}},
        upsert=True,
    )
    return {"logo_url": logo_url, "public_id": public_id}
