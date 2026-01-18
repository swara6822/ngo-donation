from fastapi import FastAPI, APIRouter, HTTPException, Header, Request, Response
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, EmailStr, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import razorpay
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.lib.enums import TA_CENTER
import io

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'

# Razorpay Configuration
RAZORPAY_KEY_ID = os.environ.get('RAZORPAY_KEY_ID', '')
RAZORPAY_KEY_SECRET = os.environ.get('RAZORPAY_KEY_SECRET', '')

# Initialize Razorpay client if keys are provided
if RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET:
    razorpay_client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))
else:
    razorpay_client = None

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Models
class UserRegister(BaseModel):
    name: str
    email: EmailStr
    phone: str
    password: str
    role: str = "donor"  # donor or admin

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class DonationCreate(BaseModel):
    amount: int  # in paise
    donor_name: Optional[str] = None
    donor_email: Optional[str] = None
    donor_phone: Optional[str] = None

class DonationVerify(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    email: str
    phone: str
    role: str
    created_at: str

class Donation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: Optional[str] = None
    donor_name: str
    donor_email: str
    donor_phone: str
    amount: int
    status: str  # pending, success, failed
    razorpay_order_id: Optional[str] = None
    razorpay_payment_id: Optional[str] = None
    created_at: str
    updated_at: str

class DashboardStats(BaseModel):
    total_registrations: int
    total_donations: int
    total_amount: int
    successful_donations: int
    pending_donations: int
    failed_donations: int

# Helper functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str, role: str) -> str:
    payload = {
        'user_id': user_id,
        'email': email,
        'role': role,
        'exp': datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def verify_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Initialize admin account
async def init_admin():
    admin_email = "admin@gmail.com"
    existing_admin = await db.users.find_one({"email": admin_email})
    if not existing_admin:
        admin_user = {
            "id": str(uuid.uuid4()),
            "name": "Admin",
            "email": admin_email,
            "phone": "0000000000",
            "password": hash_password("Admin@123"),
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(admin_user)
        logging.info(f"Admin account created: {admin_email}")

# Auth Routes
@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user_id = str(uuid.uuid4())
    user = {
        "id": user_id,
        "name": user_data.name,
        "email": user_data.email,
        "phone": user_data.phone,
        "password": hash_password(user_data.password),
        "role": user_data.role,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user)
    
    token = create_token(user_id, user_data.email, user_data.role)
    
    return {
        "token": token,
        "user": {
            "id": user_id,
            "name": user_data.name,
            "email": user_data.email,
            "phone": user_data.phone,
            "role": user_data.role
        }
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"], user["email"], user["role"])
    
    return {
        "token": token,
        "user": {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"],
            "phone": user["phone"],
            "role": user["role"]
        }
    }

@api_router.get("/auth/me")
async def get_current_user(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing authorization header")
    
    token = authorization.replace("Bearer ", "")
    payload = verify_token(token)
    
    user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return user

# Donation Routes
@api_router.post("/donations/create-order")
async def create_donation_order(donation_data: DonationCreate, authorization: str = Header(None)):
    # Get user from token if provided
    user_id = None
    donor_name = donation_data.donor_name
    donor_email = donation_data.donor_email
    donor_phone = donation_data.donor_phone
    
    if authorization and authorization.startswith("Bearer "):
        token = authorization.replace("Bearer ", "")
        try:
            payload = verify_token(token)
            user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
            if user:
                user_id = user["id"]
                donor_name = donor_name or user["name"]
                donor_email = donor_email or user["email"]
                donor_phone = donor_phone or user["phone"]
        except:
            pass
    
    # Create donation record with PENDING status
    donation_id = str(uuid.uuid4())
    donation = {
        "id": donation_id,
        "user_id": user_id,
        "donor_name": donor_name,
        "donor_email": donor_email,
        "donor_phone": donor_phone,
        "amount": donation_data.amount,
        "status": "pending",
        "razorpay_order_id": None,
        "razorpay_payment_id": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Create Razorpay order if client is configured
    if razorpay_client:
        try:
            razorpay_order = razorpay_client.order.create({
                "amount": donation_data.amount,
                "currency": "INR",
                "payment_capture": 1
            })
            donation["razorpay_order_id"] = razorpay_order["id"]
        except Exception as e:
            logging.error(f"Razorpay order creation failed: {e}")
            # Continue without Razorpay for sandbox testing
    
    await db.donations.insert_one(donation)
    
    return {
        "donation_id": donation_id,
        "razorpay_order_id": donation.get("razorpay_order_id"),
        "amount": donation_data.amount,
        "key_id": RAZORPAY_KEY_ID
    }

@api_router.post("/donations/verify")
async def verify_donation(verify_data: DonationVerify):
    # Find donation by order_id
    donation = await db.donations.find_one({"razorpay_order_id": verify_data.razorpay_order_id}, {"_id": 0})
    
    if not donation:
        raise HTTPException(status_code=404, detail="Donation not found")
    
    # Verify signature if Razorpay client is configured
    if razorpay_client:
        try:
            razorpay_client.utility.verify_payment_signature({
                'razorpay_order_id': verify_data.razorpay_order_id,
                'razorpay_payment_id': verify_data.razorpay_payment_id,
                'razorpay_signature': verify_data.razorpay_signature
            })
            # Update donation to SUCCESS
            await db.donations.update_one(
                {"razorpay_order_id": verify_data.razorpay_order_id},
                {"$set": {
                    "status": "success",
                    "razorpay_payment_id": verify_data.razorpay_payment_id,
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }}
            )
            return {"status": "success", "message": "Payment verified successfully"}
        except Exception as e:
            # Update to FAILED
            await db.donations.update_one(
                {"razorpay_order_id": verify_data.razorpay_order_id},
                {"$set": {
                    "status": "failed",
                    "razorpay_payment_id": verify_data.razorpay_payment_id,
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }}
            )
            raise HTTPException(status_code=400, detail="Payment verification failed")
    else:
        # Sandbox mode - simulate success
        await db.donations.update_one(
            {"razorpay_order_id": verify_data.razorpay_order_id},
            {"$set": {
                "status": "success",
                "razorpay_payment_id": verify_data.razorpay_payment_id,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        return {"status": "success", "message": "Payment verified (sandbox mode)"}

@api_router.post("/donations/update-status/{donation_id}")
async def update_donation_status(donation_id: str, status: str):
    """Manual status update endpoint for testing"""
    if status not in ["success", "pending", "failed"]:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    result = await db.donations.update_one(
        {"id": donation_id},
        {"$set": {
            "status": status,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Donation not found")
    
    return {"message": f"Donation status updated to {status}"}

@api_router.get("/donations/user")
async def get_user_donations(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing authorization header")
    
    token = authorization.replace("Bearer ", "")
    payload = verify_token(token)
    
    donations = await db.donations.find({"user_id": payload["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    return donations

@api_router.get("/donations/{donation_id}/receipt")
async def generate_receipt(donation_id: str):
    donation = await db.donations.find_one({"id": donation_id}, {"_id": 0})
    
    if not donation:
        raise HTTPException(status_code=404, detail="Donation not found")
    
    if donation["status"] != "success":
        raise HTTPException(status_code=400, detail="Receipt only available for successful donations")
    
    # Generate PDF
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter)
    elements = []
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#FF6B35'),
        spaceAfter=30,
        alignment=TA_CENTER
    )
    
    # Title
    elements.append(Paragraph("Donation Receipt", title_style))
    elements.append(Spacer(1, 0.3*inch))
    
    # Donation details
    data = [
        ['Receipt ID:', donation_id],
        ['Donor Name:', donation["donor_name"]],
        ['Email:', donation["donor_email"]],
        ['Phone:', donation["donor_phone"]],
        ['Amount:', f"₹{donation['amount'] / 100:.2f}"],
        ['Date:', donation["created_at"][:10]],
        ['Status:', donation["status"].upper()],
    ]
    
    if donation.get("razorpay_payment_id"):
        data.append(['Payment ID:', donation["razorpay_payment_id"]])
    
    table = Table(data, colWidths=[2*inch, 4*inch])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#FFE5D9')),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 12),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
        ('GRID', (0, 0), (-1, -1), 1, colors.grey)
    ]))
    
    elements.append(table)
    elements.append(Spacer(1, 0.5*inch))
    elements.append(Paragraph("Thank you for your generous donation!", styles['Normal']))
    
    doc.build(elements)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=receipt_{donation_id}.pdf"}
    )

# Admin Routes
@api_router.get("/admin/dashboard")
async def get_dashboard_stats(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing authorization header")
    
    token = authorization.replace("Bearer ", "")
    payload = verify_token(token)
    
    if payload.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Get stats
    total_users = await db.users.count_documents({"role": "donor"})
    total_donations_count = await db.donations.count_documents({})
    
    # Aggregate donation amounts by status
    pipeline = [
        {"$group": {
            "_id": "$status",
            "count": {"$sum": 1},
            "total_amount": {"$sum": "$amount"}
        }}
    ]
    
    donation_stats = await db.donations.aggregate(pipeline).to_list(100)
    
    stats = {
        "total_registrations": total_users,
        "total_donations": total_donations_count,
        "total_amount": 0,
        "successful_donations": 0,
        "pending_donations": 0,
        "failed_donations": 0,
        "success_amount": 0,
        "pending_amount": 0,
        "failed_amount": 0
    }
    
    for stat in donation_stats:
        status = stat["_id"]
        count = stat["count"]
        amount = stat["total_amount"]
        
        if status == "success":
            stats["successful_donations"] = count
            stats["success_amount"] = amount
            stats["total_amount"] += amount
        elif status == "pending":
            stats["pending_donations"] = count
            stats["pending_amount"] = amount
        elif status == "failed":
            stats["failed_donations"] = count
            stats["failed_amount"] = amount
    
    return stats

@api_router.get("/admin/users")
async def get_all_users(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing authorization header")
    
    token = authorization.replace("Bearer ", "")
    payload = verify_token(token)
    
    if payload.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    users = await db.users.find({"role": "donor"}, {"_id": 0, "password": 0}).sort("created_at", -1).to_list(1000)
    return users

@api_router.get("/admin/donations")
async def get_all_donations(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing authorization header")
    
    token = authorization.replace("Bearer ", "")
    payload = verify_token(token)
    
    if payload.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    donations = await db.donations.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return donations

@api_router.get("/admin/export/users")
async def export_users(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing authorization header")
    
    token = authorization.replace("Bearer ", "")
    payload = verify_token(token)
    
    if payload.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    users = await db.users.find({"role": "donor"}, {"_id": 0, "password": 0}).to_list(1000)
    
    # Create CSV
    import csv
    output = io.StringIO()
    if users:
        fieldnames = ['id', 'name', 'email', 'phone', 'created_at']
        writer = csv.DictWriter(output, fieldnames=fieldnames)
        writer.writeheader()
        for user in users:
            row = {k: user.get(k, '') for k in fieldnames}
            writer.writerow(row)
    
    csv_content = output.getvalue()
    return Response(
        content=csv_content.encode('utf-8'),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=users_export.csv"}
    )

@api_router.get("/admin/export/donations")
async def export_donations(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing authorization header")
    
    token = authorization.replace("Bearer ", "")
    payload = verify_token(token)
    
    if payload.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    donations = await db.donations.find({}, {"_id": 0}).to_list(1000)
    
    # Create CSV
    import csv
    output = io.StringIO()
    if donations:
        fieldnames = ['id', 'donor_name', 'donor_email', 'donor_phone', 'amount', 'status', 'created_at', 'razorpay_payment_id']
        writer = csv.DictWriter(output, fieldnames=fieldnames, extrasaction='ignore')
        writer.writeheader()
        for donation in donations:
            row = {k: donation.get(k, '') for k in fieldnames}
            writer.writerow(row)
    
    csv_content = output.getvalue()
    return Response(
        content=csv_content.encode('utf-8'),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=donations_export.csv"}
    )

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_event():
    await init_admin()
    logger.info("Application started")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()