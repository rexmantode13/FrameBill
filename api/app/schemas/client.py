from datetime import datetime
from pydantic import BaseModel, EmailStr, Field


class ClientIn(BaseModel):
    client_name: str = Field(..., min_length=1, max_length=150)
    company_name: str = ""
    email: EmailStr | None = None
    phone: str = ""
    billing_address: str = ""
    city: str = ""
    state: str = ""
    country: str = "India"
    postal_code: str = ""
    gstin: str = ""


class ClientOut(ClientIn):
    id: str
    user_id: str
    created_at: datetime
