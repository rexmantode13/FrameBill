from pydantic import BaseModel, EmailStr, Field


class BankDetails(BaseModel):
    account_holder_name: str = ""
    bank_name: str = ""
    account_number: str = ""
    ifsc_code: str = ""
    upi_id: str = ""
    payment_instructions: str = ""


class BusinessProfileIn(BaseModel):
    business_name: str = Field(..., min_length=1, max_length=150)
    email: EmailStr | None = None
    phone: str = ""
    address: str = ""
    city: str = ""
    state: str = ""
    country: str = "India"
    postal_code: str = ""
    website: str = ""
    gstin: str = ""
    pan: str = ""
    default_currency: str = "INR"
    bank_details: BankDetails = Field(default_factory=BankDetails)


class BusinessProfileOut(BusinessProfileIn):
    id: str
    user_id: str
    logo_url: str = ""
