from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Customer Models
class CustomerCreate(BaseModel):
    company_name: str
    contact_person: str
    email: str
    phone: str
    address: Optional[str] = None

class Customer(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_name: str
    contact_person: str
    email: str
    phone: str
    address: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# Quotation Item Models
class QuotationItemCreate(BaseModel):
    product_code: str
    product_description: str
    quantity: float
    unit: str
    unit_price: float
    delivery_time: Optional[str] = None
    notes: Optional[str] = None
    purchase_unit_price: Optional[float] = 0
    supplier: Optional[str] = None
    customer_product_code: Optional[str] = None
    purchase_note: Optional[str] = None
    production_date: Optional[str] = None
    packaging_type: Optional[str] = None
    manufacturer_brand: Optional[str] = None

class QuotationItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    no: int
    product_code: str
    product_description: str
    quantity: float
    unit: str
    unit_price: float
    total_price: float
    delivery_time: Optional[str] = None
    notes: Optional[str] = None
    purchase_unit_price: Optional[float] = 0
    total_purchase_price: float
    supplier: Optional[str] = None
    profit_margin: float
    customer_product_code: Optional[str] = None
    purchase_note: Optional[str] = None
    production_date: Optional[str] = None
    packaging_type: Optional[str] = None
    manufacturer_brand: Optional[str] = None


# Quotation Models
class QuotationCreate(BaseModel):
    customer_id: str
    items: List[QuotationItemCreate]
    discount_percentage: Optional[float] = 0
    notes: Optional[str] = None

class QuotationUpdate(BaseModel):
    customer_id: Optional[str] = None
    items: Optional[List[QuotationItemCreate]] = None
    status: Optional[str] = None
    discount_percentage: Optional[float] = None
    notes: Optional[str] = None

class Quotation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    quotation_number: str
    customer_id: str
    customer_name: str
    items: List[QuotationItem]
    subtotal: float
    discount_percentage: float
    discount_amount: float
    total: float
    total_cost: float
    total_profit: float
    status: str  # Draft, Sent, Approved, Rejected
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# Helper Functions
def calculate_quotation_totals(items: List[QuotationItemCreate], discount_percentage: float = 0):
    subtotal = 0
    total_cost = 0
    
    processed_items = []
    for idx, item in enumerate(items, 1):
        total_price = item.quantity * item.unit_price
        total_purchase_price = item.quantity * (item.purchase_unit_price or 0)
        profit_margin = ((total_price - total_purchase_price) / total_price * 100) if total_price > 0 else 0
        
        processed_item = QuotationItem(
            no=idx,
            product_code=item.product_code,
            product_description=item.product_description,
            quantity=item.quantity,
            unit=item.unit,
            unit_price=item.unit_price,
            total_price=round(total_price, 2),
            delivery_time=item.delivery_time,
            notes=item.notes,
            purchase_unit_price=item.purchase_unit_price or 0,
            total_purchase_price=round(total_purchase_price, 2),
            supplier=item.supplier,
            profit_margin=round(profit_margin, 2),
            customer_product_code=item.customer_product_code,
            purchase_note=item.purchase_note,
            production_date=item.production_date,
            packaging_type=item.packaging_type,
            manufacturer_brand=item.manufacturer_brand
        )
        processed_items.append(processed_item)
        subtotal += total_price
        total_cost += total_purchase_price
    
    discount_amount = subtotal * (discount_percentage / 100)
    total = subtotal - discount_amount
    total_profit = total - total_cost
    
    return {
        "items": processed_items,
        "subtotal": round(subtotal, 2),
        "discount_amount": round(discount_amount, 2),
        "total": round(total, 2),
        "total_cost": round(total_cost, 2),
        "total_profit": round(total_profit, 2)
    }

async def generate_quotation_number():
    # Generate quotation number: TEK-YYYYMMDD-XXX
    today = datetime.now(timezone.utc).strftime("%Y%m%d")
    count = await db.quotations.count_documents({"quotation_number": {"$regex": f"^TEK-{today}"}})
    return f"TEK-{today}-{count + 1:03d}"


# Customer Routes
@api_router.post("/customers", response_model=Customer)
async def create_customer(customer: CustomerCreate):
    customer_obj = Customer(**customer.model_dump())
    doc = customer_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.customers.insert_one(doc)
    return customer_obj

@api_router.get("/customers", response_model=List[Customer])
async def get_customers():
    customers = await db.customers.find({}, {"_id": 0}).to_list(1000)
    for customer in customers:
        if isinstance(customer['created_at'], str):
            customer['created_at'] = datetime.fromisoformat(customer['created_at'])
    return customers

@api_router.get("/customers/{customer_id}", response_model=Customer)
async def get_customer(customer_id: str):
    customer = await db.customers.find_one({"id": customer_id}, {"_id": 0})
    if not customer:
        raise HTTPException(status_code=404, detail="Müşteri bulunamadı")
    if isinstance(customer['created_at'], str):
        customer['created_at'] = datetime.fromisoformat(customer['created_at'])
    return customer


# Quotation Routes
@api_router.post("/quotations", response_model=Quotation)
async def create_quotation(quotation: QuotationCreate):
    # Verify customer exists
    customer = await db.customers.find_one({"id": quotation.customer_id}, {"_id": 0})
    if not customer:
        raise HTTPException(status_code=404, detail="Müşteri bulunamadı")
    
    # Calculate totals
    calculations = calculate_quotation_totals(quotation.items, quotation.discount_percentage or 0)
    
    # Generate quotation number
    quotation_number = await generate_quotation_number()
    
    # Create quotation object
    quotation_obj = Quotation(
        quotation_number=quotation_number,
        customer_id=quotation.customer_id,
        customer_name=customer['company_name'],
        items=calculations['items'],
        subtotal=calculations['subtotal'],
        discount_percentage=quotation.discount_percentage or 0,
        discount_amount=calculations['discount_amount'],
        total=calculations['total'],
        total_cost=calculations['total_cost'],
        total_profit=calculations['total_profit'],
        status="Draft",
        notes=quotation.notes
    )
    
    # Save to database
    doc = quotation_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    doc['items'] = [item.model_dump() for item in calculations['items']]
    
    await db.quotations.insert_one(doc)
    return quotation_obj

@api_router.get("/quotations", response_model=List[Quotation])
async def get_quotations():
    quotations = await db.quotations.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    for quotation in quotations:
        if isinstance(quotation['created_at'], str):
            quotation['created_at'] = datetime.fromisoformat(quotation['created_at'])
        if isinstance(quotation['updated_at'], str):
            quotation['updated_at'] = datetime.fromisoformat(quotation['updated_at'])
    return quotations

@api_router.get("/quotations/{quotation_id}", response_model=Quotation)
async def get_quotation(quotation_id: str):
    quotation = await db.quotations.find_one({"id": quotation_id}, {"_id": 0})
    if not quotation:
        raise HTTPException(status_code=404, detail="Teklif bulunamadı")
    if isinstance(quotation['created_at'], str):
        quotation['created_at'] = datetime.fromisoformat(quotation['created_at'])
    if isinstance(quotation['updated_at'], str):
        quotation['updated_at'] = datetime.fromisoformat(quotation['updated_at'])
    return quotation

@api_router.put("/quotations/{quotation_id}", response_model=Quotation)
async def update_quotation(quotation_id: str, update_data: QuotationUpdate):
    # Find existing quotation
    existing = await db.quotations.find_one({"id": quotation_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Teklif bulunamadı")
    
    # Prepare update
    update_dict = {}
    
    if update_data.customer_id:
        customer = await db.customers.find_one({"id": update_data.customer_id}, {"_id": 0})
        if not customer:
            raise HTTPException(status_code=404, detail="Müşteri bulunamadı")
        update_dict['customer_id'] = update_data.customer_id
        update_dict['customer_name'] = customer['company_name']
    
    if update_data.items is not None:
        calculations = calculate_quotation_totals(
            update_data.items,
            update_data.discount_percentage if update_data.discount_percentage is not None else existing.get('discount_percentage', 0)
        )
        update_dict['items'] = [item.model_dump() for item in calculations['items']]
        update_dict['subtotal'] = calculations['subtotal']
        update_dict['discount_amount'] = calculations['discount_amount']
        update_dict['total'] = calculations['total']
        update_dict['total_cost'] = calculations['total_cost']
        update_dict['total_profit'] = calculations['total_profit']
    
    if update_data.status:
        update_dict['status'] = update_data.status
    
    if update_data.discount_percentage is not None and update_data.items is None:
        # Recalculate with new discount
        items_data = [QuotationItemCreate(**item) for item in existing['items']]
        calculations = calculate_quotation_totals(items_data, update_data.discount_percentage)
        update_dict['items'] = [item.model_dump() for item in calculations['items']]
        update_dict['discount_percentage'] = update_data.discount_percentage
        update_dict['discount_amount'] = calculations['discount_amount']
        update_dict['total'] = calculations['total']
    
    if update_data.notes is not None:
        update_dict['notes'] = update_data.notes
    
    update_dict['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    # Update in database
    await db.quotations.update_one({"id": quotation_id}, {"$set": update_dict})
    
    # Fetch and return updated quotation
    updated_quotation = await db.quotations.find_one({"id": quotation_id}, {"_id": 0})
    if isinstance(updated_quotation['created_at'], str):
        updated_quotation['created_at'] = datetime.fromisoformat(updated_quotation['created_at'])
    if isinstance(updated_quotation['updated_at'], str):
        updated_quotation['updated_at'] = datetime.fromisoformat(updated_quotation['updated_at'])
    return updated_quotation

@api_router.delete("/quotations/{quotation_id}")
async def delete_quotation(quotation_id: str):
    result = await db.quotations.delete_one({"id": quotation_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Teklif bulunamadı")
    return {"message": "Teklif başarıyla silindi"}


# Root endpoint
@api_router.get("/")
async def root():
    return {"message": "Teklif Modülü API"}


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()