from fastapi import FastAPI, APIRouter, HTTPException, Response, Cookie, Request, UploadFile, File
from fastapi.responses import JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import requests
from passlib.context import CryptContext
import jwt
import pandas as pd
import io
from PIL import Image
import shutil
from email_service import send_welcome_email, send_verification_email
from ai_recipe_service import generate_recipe_with_ai

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Static files directory
STATIC_DIR = ROOT_DIR / "static"
IMAGES_DIR = STATIC_DIR / "images"
IMAGES_DIR.mkdir(parents=True, exist_ok=True)

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = "HS256"

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# ============= MODELS =============

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    picture: Optional[str] = None
    password_hash: Optional[str] = None
    is_admin: bool = False
    email_verified: bool = False
    verification_token: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    trial_end_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc) + timedelta(days=30))
    subscription_active: bool = False
    subscription_expires_at: Optional[datetime] = None
    subscription_plan: Optional[str] = None  # "base" or "gold"
    subscription_billing: Optional[str] = None  # "monthly" or "yearly"

class UserSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    session_token: str
    expires_at: datetime
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Ingredient(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    price: float
    unit: str  # kg, g, L, ml, pz
    quantity_in_stock: Optional[float] = 0.0
    supplier: Optional[str] = None
    last_purchase_date: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Recipe(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    category: str  # antipasti, primi, secondi, dolci, etc.
    description: Optional[str] = None
    servings: int
    image_url: Optional[str] = None
    selling_price: Optional[float] = None  # Prezzo di vendita IVA esclusa
    allergens: Optional[List[str]] = []  # Lista allergeni presenti
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class RecipeIngredient(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    recipe_id: str
    ingredient_id: str
    quantity_needed: float

class Menu(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    description: Optional[str] = None
    recipe_ids: List[str] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Sale(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    menu_id: str
    period: str  # Format: "YYYY-MM"
    recipe_sales: dict  # {recipe_id: quantity_sold}
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# ============= INPUT MODELS =============

class RegisterInput(BaseModel):
    email: EmailStr
    password: str
    name: str

class LoginInput(BaseModel):
    email: EmailStr
    password: str

class IngredientCreate(BaseModel):
    name: str
    price: float
    unit: str
    quantity_in_stock: Optional[float] = 0.0
    supplier: Optional[str] = None
    last_purchase_date: Optional[str] = None

class IngredientUpdate(BaseModel):
    name: Optional[str] = None
    price: Optional[float] = None
    unit: Optional[str] = None
    quantity_in_stock: Optional[float] = None
    supplier: Optional[str] = None
    last_purchase_date: Optional[str] = None

class RecipeCreate(BaseModel):
    name: str
    category: str
    description: Optional[str] = None
    servings: int
    image_url: Optional[str] = None
    selling_price: Optional[float] = None
    allergens: Optional[List[str]] = []
    ingredients: List[dict]  # [{"ingredient_id": "...", "quantity_needed": 100}]

class RecipeUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    servings: Optional[int] = None
    image_url: Optional[str] = None
    selling_price: Optional[float] = None
    allergens: Optional[List[str]] = None
    ingredients: Optional[List[dict]] = None

class MenuCreate(BaseModel):
    name: str
    description: Optional[str] = None
    recipe_ids: List[str] = []

class MenuUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    recipe_ids: Optional[List[str]] = None

class SaleCreate(BaseModel):
    menu_id: str
    period: str  # Format: "YYYY-MM"
    recipe_sales: dict  # {recipe_id: quantity_sold}

class SaleUpdate(BaseModel):
    recipe_sales: dict

class FoodCostCalculation(BaseModel):
    recipe_id: str
    recipe_name: str
    total_cost: float
    cost_per_serving: float
    servings: int
    ingredients: List[dict]
    suggested_prices: dict

# ============= AUTH HELPERS =============

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_jwt_token(user_id: str) -> str:
    payload = {
        "user_id": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> Optional[User]:
    # Try cookie first
    session_token = request.cookies.get("session_token")
    
    # Try Authorization header as fallback
    if not session_token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            session_token = auth_header.replace("Bearer ", "")
    
    if not session_token:
        return None
    
    # Check if it's a JWT token
    try:
        payload = jwt.decode(session_token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        user_doc = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user_doc:
            return User(**user_doc)
    except Exception as e:
        print(f"JWT decode error: {str(e)}")
        pass
    
    # Check if it's an Emergent session token
    session = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
    if session:
        session_obj = UserSession(**session)
        if session_obj.expires_at > datetime.now(timezone.utc):
            user_doc = await db.users.find_one({"id": session_obj.user_id}, {"_id": 0})
            if user_doc:
                return User(**user_doc)
    
    return None

def prepare_for_mongo(data: dict) -> dict:
    """Convert datetime objects to ISO strings for MongoDB storage"""
    result = data.copy()
    for key, value in result.items():
        if isinstance(value, datetime):
            result[key] = value.isoformat()
    return result

def parse_from_mongo(doc: dict) -> dict:
    """Convert ISO string datetimes back to datetime objects"""
    for key in ['created_at', 'updated_at', 'expires_at']:
        if key in doc and isinstance(doc[key], str):
            doc[key] = datetime.fromisoformat(doc[key])
    return doc

# ============= AUTH ROUTES =============

@api_router.post("/auth/register")
async def register(input: RegisterInput):
    # Check if user exists
    existing = await db.users.find_one({"email": input.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email già registrata")
    
    # Generate verification token
    verification_token = str(uuid.uuid4())
    
    # Create user (NOT verified yet)
    user = User(
        email=input.email,
        name=input.name,
        password_hash=hash_password(input.password),
        email_verified=False,
        verification_token=verification_token
    )
    
    user_dict = prepare_for_mongo(user.model_dump())
    await db.users.insert_one(user_dict)
    
    # Send verification email (async, don't wait for it)
    try:
        await send_verification_email(user.name, user.email, verification_token)
        logging.info(f"Verification email sent to {user.email}")
    except Exception as e:
        # Log error but don't fail registration
        logging.error(f"Failed to send verification email to {user.email}: {str(e)}")
    
    # Return success message (NO TOKEN - user must verify email first)
    return {
        "message": "Registrazione completata! Controlla la tua email per verificare l'account.",
        "email": user.email
    }

@api_router.get("/auth/verify-email/{token}")
async def verify_email(token: str):
    """Verify user email using verification token"""
    # Find user by verification token
    user_doc = await db.users.find_one({"verification_token": token}, {"_id": 0})
    
    if not user_doc:
        raise HTTPException(status_code=400, detail="Token di verifica non valido o scaduto")
    
    user = User(**parse_from_mongo(user_doc))
    
    # Check if already verified
    if user.email_verified:
        # Still allow login, just show message
        token = create_jwt_token(user.id)
        return {
            "message": "Email già verificata in precedenza",
            "token": token,
            "user": {"id": user.id, "email": user.email, "name": user.name, "is_admin": user.is_admin}
        }
    
    # Update user: verify email and remove verification token
    await db.users.update_one(
        {"id": user.id},
        {"$set": {"email_verified": True, "verification_token": None}}
    )
    
    # Create JWT token for automatic login
    token = create_jwt_token(user.id)
    
    logging.info(f"Email verified for user: {user.email}")
    
    return {
        "message": "Email verificata con successo! Benvenuto su FoodCost Pro!",
        "token": token,
        "user": {"id": user.id, "email": user.email, "name": user.name, "is_admin": user.is_admin}
    }

@api_router.post("/auth/login")
async def login(input: LoginInput):
    # Find user
    user_doc = await db.users.find_one({"email": input.email}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Email o password errati")
    
    user = User(**parse_from_mongo(user_doc))
    
    # Debug logging
    print(f"DEBUG - Login attempt for: {user.email}")
    print(f"DEBUG - email_verified: {user.email_verified}")
    print(f"DEBUG - is_admin: {user.is_admin}")
    
    # Verify password
    if not user.password_hash or not verify_password(input.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Email o password errati")
    
    # Check if email is verified (skip for admins)
    if not user.email_verified and not user.is_admin:
        raise HTTPException(
            status_code=403, 
            detail="Devi verificare la tua email prima di accedere. Controlla la tua casella di posta."
        )
    
    # Create JWT token
    token = create_jwt_token(user.id)
    
    return {"token": token, "user": {"id": user.id, "email": user.email, "name": user.name, "is_admin": user.is_admin}}

@api_router.post("/auth/session")
async def create_session(request: Request, response: Response):
    """Process Emergent OAuth session_id"""
    data = await request.json()
    session_id = data.get("session_id")
    
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id mancante")
    
    # Call Emergent API to get user data
    try:
        emergent_response = requests.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": session_id}
        )
        emergent_response.raise_for_status()
        user_data = emergent_response.json()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Errore autenticazione: {str(e)}")
    
    # Check if user exists
    user_doc = await db.users.find_one({"email": user_data["email"]}, {"_id": 0})
    
    if not user_doc:
        # Create new user
        user = User(
            email=user_data["email"],
            name=user_data["name"],
            picture=user_data.get("picture")
        )
        user_dict = prepare_for_mongo(user.model_dump())
        await db.users.insert_one(user_dict)
    else:
        user = User(**parse_from_mongo(user_doc))
    
    # Create session
    session_token = user_data["session_token"]
    session = UserSession(
        user_id=user.id,
        session_token=session_token,
        expires_at=datetime.now(timezone.utc) + timedelta(days=7)
    )
    
    session_dict = prepare_for_mongo(session.model_dump())
    await db.user_sessions.insert_one(session_dict)
    
    # Set cookie
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=7*24*60*60
    )
    
    # Also create JWT token for consistency with regular login
    jwt_token = create_jwt_token(user.id)
    
    return {
        "user": {"id": user.id, "email": user.email, "name": user.name, "picture": user.picture},
        "token": jwt_token
    }

@api_router.get("/auth/me")
async def get_me(request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    # Check if trial is active
    trial_active = datetime.now(timezone.utc) < user.trial_end_date
    
    # Check if subscription is active
    subscription_active = user.subscription_active and (
        user.subscription_expires_at is None or 
        datetime.now(timezone.utc) < user.subscription_expires_at
    )
    
    # User has access if trial is active OR subscription is active OR is admin
    has_access = trial_active or subscription_active or user.is_admin
    
    return {
        "id": user.id, 
        "email": user.email, 
        "name": user.name, 
        "picture": user.picture, 
        "is_admin": user.is_admin,
        "trial_end_date": user.trial_end_date.isoformat(),
        "trial_active": trial_active,
        "subscription_active": subscription_active,
        "subscription_expires_at": user.subscription_expires_at.isoformat() if user.subscription_expires_at else None,
        "has_access": has_access
    }

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    session_token = request.cookies.get("session_token")
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    
    response.delete_cookie(key="session_token", path="/")
    return {"message": "Logout effettuato"}

# ============= SUBSCRIPTION ROUTES =============

class SubscriptionRequest(BaseModel):
    plan: str  # "base" or "gold"
    billing: str  # "monthly" or "yearly"

@api_router.post("/subscription/activate")
async def activate_subscription(request: Request, subscription: SubscriptionRequest):
    """Activate subscription for user (mock payment - in production integrate with payment gateway)"""
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    # Validate plan and billing
    if subscription.plan not in ["base", "gold"]:
        raise HTTPException(status_code=400, detail="Piano non valido")
    if subscription.billing not in ["monthly", "yearly"]:
        raise HTTPException(status_code=400, detail="Tipo di fatturazione non valido")
    
    # Calculate price and duration
    prices = {
        ("base", "monthly"): 19.00,
        ("base", "yearly"): 190.00,
        ("gold", "monthly"): 48.00,
        ("gold", "yearly"): 480.00
    }
    
    price = prices.get((subscription.plan, subscription.billing))
    duration_days = 30 if subscription.billing == "monthly" else 365
    
    # In a real app, you would process payment here via Stripe, PayPal, etc.
    # For now, we just activate the subscription
    
    subscription_expires = datetime.now(timezone.utc) + timedelta(days=duration_days)
    
    await db.users.update_one(
        {"id": user.id},
        {"$set": {
            "subscription_active": True,
            "subscription_expires_at": subscription_expires,
            "subscription_plan": subscription.plan,
            "subscription_billing": subscription.billing
        }}
    )
    
    return {
        "message": "Abbonamento attivato con successo",
        "subscription_expires_at": subscription_expires.isoformat(),
        "plan": subscription.plan,
        "billing": subscription.billing,
        "price": price
    }

@api_router.get("/subscription/status")
async def get_subscription_status(request: Request):
    """Get subscription status for current user"""
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    trial_active = datetime.now(timezone.utc) < user.trial_end_date
    subscription_active = user.subscription_active and (
        user.subscription_expires_at is None or 
        datetime.now(timezone.utc) < user.subscription_expires_at
    )
    
    days_remaining = None
    if trial_active:
        days_remaining = (user.trial_end_date - datetime.now(timezone.utc)).days
    elif subscription_active and user.subscription_expires_at:
        days_remaining = (user.subscription_expires_at - datetime.now(timezone.utc)).days
    
    return {
        "trial_active": trial_active,
        "trial_end_date": user.trial_end_date.isoformat(),
        "subscription_active": subscription_active,
        "subscription_expires_at": user.subscription_expires_at.isoformat() if user.subscription_expires_at else None,
        "subscription_plan": user.subscription_plan,
        "subscription_billing": user.subscription_billing,
        "has_access": trial_active or subscription_active or user.is_admin,
        "has_gold_access": subscription_active and user.subscription_plan == "gold" or user.is_admin,
        "days_remaining": days_remaining,
        "is_admin": user.is_admin
    }

@api_router.post("/auth/test-email")
async def test_email(request: Request):
    """Test endpoint to verify email configuration (admin only)"""
    from email_service import send_test_email
    
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    if not user.is_admin:
        raise HTTPException(status_code=403, detail="Solo amministratori possono testare l'email")
    
    # Send test email to admin
    success = await send_test_email(user.email)
    
    if success:
        return {"message": f"Email di test inviata con successo a {user.email}"}
    else:
        raise HTTPException(status_code=500, detail="Errore nell'invio dell'email di test")

# ============= FILE UPLOAD ROUTES =============

# Lista allergeni secondo Regolamento UE 1169/2011
ALLERGENS_LIST = [
    "Glutine (cereali)",
    "Crostacei",
    "Uova",
    "Pesce",
    "Arachidi",
    "Soia",
    "Latte e latticini",
    "Frutta a guscio",
    "Sedano",
    "Senape",
    "Semi di sesamo",
    "Anidride solforosa e solfiti",
    "Lupini",
    "Molluschi"
]

@api_router.get("/allergens")
async def get_allergens():
    """Get list of standard allergens (EU Regulation 1169/2011)"""
    return {"allergens": ALLERGENS_LIST}

@api_router.post("/upload-image")
async def upload_image(request: Request, file: UploadFile = File(...)):
    """Upload an image and return the URL"""
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    # Validate file type
    allowed_types = ["image/jpeg", "image/jpg", "image/png", "image/webp"]
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400, 
            detail="Formato non supportato. Usa JPG, PNG o WebP"
        )
    
    # Validate file size (max 5MB)
    contents = await file.read()
    if len(contents) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File troppo grande. Massimo 5MB")
    
    try:
        # Generate unique filename
        file_extension = file.filename.split('.')[-1].lower()
        unique_filename = f"{uuid.uuid4()}.{file_extension}"
        file_path = IMAGES_DIR / unique_filename
        
        # Open and optimize image
        image = Image.open(io.BytesIO(contents))
        
        # Convert RGBA to RGB if needed
        if image.mode == 'RGBA':
            background = Image.new('RGB', image.size, (255, 255, 255))
            background.paste(image, mask=image.split()[3])
            image = background
        
        # Resize if too large (max 1200px width)
        max_width = 1200
        if image.width > max_width:
            ratio = max_width / image.width
            new_size = (max_width, int(image.height * ratio))
            image = image.resize(new_size, Image.Resampling.LANCZOS)
        
        # Save optimized image
        image.save(file_path, quality=85, optimize=True)
        
        # Generate URL
        backend_url = os.environ.get('REACT_APP_BACKEND_URL', 'http://localhost:8001')
        image_url = f"{backend_url}/static/images/{unique_filename}"
        
        logging.info(f"Image uploaded successfully: {unique_filename}")
        
        return {
            "success": True,
            "url": image_url,
            "filename": unique_filename
        }
        
    except Exception as e:
        logging.error(f"Failed to upload image: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Errore durante l'upload: {str(e)}")

# ============= INGREDIENT ROUTES =============

@api_router.get("/ingredients", response_model=List[Ingredient])
async def get_ingredients(request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    ingredients = await db.ingredients.find({"user_id": user.id}, {"_id": 0}).to_list(1000)
    return [Ingredient(**parse_from_mongo(ing)) for ing in ingredients]

@api_router.post("/ingredients", response_model=Ingredient)
async def create_ingredient(input: IngredientCreate, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    ingredient = Ingredient(user_id=user.id, **input.model_dump())
    ingredient_dict = prepare_for_mongo(ingredient.model_dump())
    await db.ingredients.insert_one(ingredient_dict)
    
    return ingredient

@api_router.put("/ingredients/{ingredient_id}", response_model=Ingredient)
async def update_ingredient(ingredient_id: str, input: IngredientUpdate, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    # Check ownership
    existing = await db.ingredients.find_one({"id": ingredient_id, "user_id": user.id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Ingrediente non trovato")
    
    # Update fields
    update_data = {k: v for k, v in input.model_dump().items() if v is not None}
    if update_data:
        await db.ingredients.update_one({"id": ingredient_id}, {"$set": update_data})
    
    updated = await db.ingredients.find_one({"id": ingredient_id}, {"_id": 0})
    return Ingredient(**parse_from_mongo(updated))

@api_router.delete("/ingredients/{ingredient_id}")
async def delete_ingredient(ingredient_id: str, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    result = await db.ingredients.delete_one({"id": ingredient_id, "user_id": user.id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Ingrediente non trovato")
    
    return {"message": "Ingrediente eliminato"}

@api_router.post("/ingredients/bulk-upload")
async def bulk_upload_ingredients(request: Request, file: UploadFile = File(...)):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    # Validate file type
    if not file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(status_code=400, detail="Il file deve essere in formato Excel (.xlsx o .xls)")
    
    try:
        # Read Excel file
        contents = await file.read()
        df = pd.read_excel(io.BytesIO(contents))
        
        # Validate required columns
        required_columns = ['nome', 'prezzo', 'unita']
        missing_columns = [col for col in required_columns if col not in df.columns.str.lower()]
        
        if missing_columns:
            raise HTTPException(
                status_code=400, 
                detail=f"Colonne mancanti nel file Excel: {', '.join(missing_columns)}. Colonne richieste: nome, prezzo, unita"
            )
        
        # Normalize column names
        df.columns = df.columns.str.lower().str.strip()
        
        # Process ingredients
        created_count = 0
        skipped_count = 0
        errors = []
        
        for index, row in df.iterrows():
            try:
                # Skip empty rows
                if pd.isna(row['nome']) or row['nome'] == '':
                    skipped_count += 1
                    continue
                
                # Validate required fields
                if pd.isna(row['prezzo']):
                    errors.append(f"Riga {index + 2}: prezzo mancante")
                    skipped_count += 1
                    continue
                
                # Get optional fields
                quantita = row.get('quantita', 0.0)
                if pd.isna(quantita):
                    quantita = 0.0
                else:
                    quantita = float(quantita)
                
                fornitore = row.get('fornitore', None)
                if pd.isna(fornitore):
                    fornitore = None
                
                data_acquisto = row.get('data_acquisto', None)
                if pd.isna(data_acquisto):
                    data_acquisto = None
                elif isinstance(data_acquisto, pd.Timestamp):
                    data_acquisto = data_acquisto.strftime('%Y-%m-%d')
                else:
                    data_acquisto = str(data_acquisto)
                
                # Create ingredient
                ingredient = Ingredient(
                    user_id=user.id,
                    name=str(row['nome']).strip(),
                    price=float(row['prezzo']),
                    unit=str(row['unita']).strip(),
                    quantity_in_stock=quantita,
                    supplier=fornitore,
                    last_purchase_date=data_acquisto
                )
                
                ingredient_dict = prepare_for_mongo(ingredient.model_dump())
                await db.ingredients.insert_one(ingredient_dict)
                created_count += 1
                
            except Exception as e:
                errors.append(f"Riga {index + 2}: {str(e)}")
                skipped_count += 1
                continue
        
        return {
            "message": "Caricamento completato",
            "created": created_count,
            "skipped": skipped_count,
            "errors": errors[:10] if errors else []  # Limit errors to first 10
        }
        
    except pd.errors.EmptyDataError:
        raise HTTPException(status_code=400, detail="Il file Excel è vuoto")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Errore durante il caricamento: {str(e)}")

@api_router.get("/ingredients/template")
async def download_template(request: Request):
    """Download Excel template for bulk ingredient upload"""
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    # Create sample data
    sample_data = {
        'nome': ['Farina 00', 'Pomodoro San Marzano', 'Mozzarella di Bufala'],
        'prezzo': [1.50, 3.20, 12.00],
        'unita': ['kg', 'kg', 'kg'],
        'quantita': [25.0, 10.0, 5.0],
        'fornitore': ['Mulino Bianco', 'Ortolano Mario', 'Caseificio Del Sole'],
        'data_acquisto': ['2024-01-15', '2024-01-20', '2024-01-22']
    }
    
    df = pd.DataFrame(sample_data)
    
    # Create Excel file in memory
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name='Ingredienti')
    
    output.seek(0)
    
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=template_ingredienti.xlsx"}
    )

# ============= RECIPE ROUTES =============

@api_router.get("/recipes", response_model=List[Recipe])
async def get_recipes(request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    recipes = await db.recipes.find({"user_id": user.id}, {"_id": 0}).to_list(1000)
    return [Recipe(**parse_from_mongo(recipe)) for recipe in recipes]

@api_router.get("/recipes/template")
async def download_recipes_template(request: Request):
    """Download Excel template for bulk recipe upload"""
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    # Create sample data
    sample_data = {
        'nome': ['Spaghetti Carbonara', 'Tiramisù', 'Insalata Mista'],
        'categoria': ['primi', 'dolci', 'contorni'],
        'descrizione': [
            'Ricetta classica romana con guanciale e pecorino',
            'Dolce al cucchiaio con caffè e mascarpone',
            'Insalata fresca di stagione'
        ],
        'porzioni': [4, 6, 2],
        'prezzo_vendita': [12.50, 6.00, 5.50],
        'immagine_url': ['', '', ''],
        'allergeni': [
            'Glutine (cereali), Uova, Latte e latticini',
            'Glutine (cereali), Uova, Latte e latticini',
            ''
        ],
        'ingredienti': [
            'pasta:400; guanciale:150; uova:4; pecorino:80',
            'mascarpone:500; uova:6; savoiardi:300; caffè:200',
            'lattuga:200; pomodori:150; cetrioli:100'
        ]
    }
    
    df = pd.DataFrame(sample_data)
    
    # Create Excel file in memory
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name='Ricette')
        
        # Add instructions sheet
        instructions = pd.DataFrame({
            'Istruzioni': [
                '1. COLONNE OBBLIGATORIE:',
                '   - nome: Nome della ricetta',
                '   - categoria: primi, secondi, contorni, dolci, antipasti',
                '   - porzioni: Numero di porzioni (numero intero)',
                '',
                '2. COLONNE OPZIONALI:',
                '   - descrizione: Breve descrizione',
                '   - prezzo_vendita: Prezzo in euro (es: 12.50)',
                '   - immagine_url: URL immagine (lasciare vuoto se non disponibile)',
                '   - allergeni: Separati da virgola (es: Glutine, Uova, Latte)',
                '   - ingredienti: Formato nome:quantità separati da ; (es: pasta:400; sale:10)',
                '',
                '3. FORMATO INGREDIENTI:',
                '   nome_ingrediente:quantità;altro_ingrediente:quantità',
                '   IMPORTANTE: Il nome deve corrispondere ESATTAMENTE agli ingredienti nel tuo inventario',
                '   Esempio: farina:500; uova:3; latte:250',
                '',
                '4. ALLERGENI DISPONIBILI:',
                '   Glutine (cereali), Crostacei, Uova, Pesce, Arachidi, Soia,',
                '   Latte e latticini, Frutta a guscio, Sedano, Senape,',
                '   Semi di sesamo, Anidride solforosa e solfiti, Lupini, Molluschi',
                '',
                '5. CATEGORIE DISPONIBILI:',
                '   antipasti, primi, secondi, contorni, dolci'
            ]
        })
        instructions.to_excel(writer, index=False, sheet_name='Istruzioni')
    
    output.seek(0)
    
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=template_ricette.xlsx"}
    )

@api_router.get("/recipes/{recipe_id}")
async def get_recipe(recipe_id: str, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    recipe = await db.recipes.find_one({"id": recipe_id, "user_id": user.id}, {"_id": 0})
    if not recipe:
        raise HTTPException(status_code=404, detail="Ricetta non trovata")
    
    # Get recipe ingredients
    recipe_ingredients = await db.recipe_ingredients.find({"recipe_id": recipe_id}, {"_id": 0}).to_list(1000)
    
    # Get ingredient details
    ingredients = []
    for ri in recipe_ingredients:
        ing = await db.ingredients.find_one({"id": ri["ingredient_id"]}, {"_id": 0})
        if ing:
            ingredients.append({
                "id": ing["id"],
                "name": ing["name"],
                "price": ing["price"],
                "unit": ing["unit"],
                "quantity_needed": ri["quantity_needed"]
            })
    
    return {**recipe, "ingredients": ingredients}

@api_router.post("/recipes", response_model=Recipe)
async def create_recipe(input: RecipeCreate, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    # Create recipe
    recipe = Recipe(
        user_id=user.id,
        name=input.name,
        category=input.category,
        description=input.description,
        servings=input.servings,
        image_url=input.image_url,
        selling_price=input.selling_price,
        allergens=input.allergens or []
    )
    
    recipe_dict = prepare_for_mongo(recipe.model_dump())
    await db.recipes.insert_one(recipe_dict)
    
    # Add ingredients
    for ing in input.ingredients:
        recipe_ingredient = RecipeIngredient(
            recipe_id=recipe.id,
            ingredient_id=ing["ingredient_id"],
            quantity_needed=ing["quantity_needed"]
        )
        await db.recipe_ingredients.insert_one(recipe_ingredient.model_dump())
    
    return recipe

@api_router.put("/recipes/{recipe_id}", response_model=Recipe)
async def update_recipe(recipe_id: str, input: RecipeUpdate, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    # Check ownership
    existing = await db.recipes.find_one({"id": recipe_id, "user_id": user.id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Ricetta non trovata")
    
    # Update fields
    update_data = {k: v for k, v in input.model_dump().items() if v is not None and k != "ingredients"}
    if update_data:
        update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
        await db.recipes.update_one({"id": recipe_id}, {"$set": update_data})
    
    # Update ingredients if provided
    if input.ingredients is not None:
        # Delete old ingredients
        await db.recipe_ingredients.delete_many({"recipe_id": recipe_id})
        # Add new ingredients
        for ing in input.ingredients:
            recipe_ingredient = RecipeIngredient(
                recipe_id=recipe_id,
                ingredient_id=ing["ingredient_id"],
                quantity_needed=ing["quantity_needed"]
            )
            await db.recipe_ingredients.insert_one(recipe_ingredient.model_dump())
    
    updated = await db.recipes.find_one({"id": recipe_id}, {"_id": 0})
    return Recipe(**parse_from_mongo(updated))

@api_router.delete("/recipes/{recipe_id}")
async def delete_recipe(recipe_id: str, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    result = await db.recipes.delete_one({"id": recipe_id, "user_id": user.id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Ricetta non trovata")
    
    # Delete recipe ingredients
    await db.recipe_ingredients.delete_many({"recipe_id": recipe_id})
    
    return {"message": "Ricetta eliminata"}

# ============= FOOD COST CALCULATION =============

@api_router.get("/recipes/{recipe_id}/food-cost", response_model=FoodCostCalculation)
async def calculate_food_cost(recipe_id: str, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    # Get recipe
    recipe = await db.recipes.find_one({"id": recipe_id, "user_id": user.id}, {"_id": 0})
    if not recipe:
        raise HTTPException(status_code=404, detail="Ricetta non trovata")
    
    # Get recipe ingredients
    recipe_ingredients = await db.recipe_ingredients.find({"recipe_id": recipe_id}, {"_id": 0}).to_list(1000)
    
    total_cost = 0
    ingredients_list = []
    
    for ri in recipe_ingredients:
        ing = await db.ingredients.find_one({"id": ri["ingredient_id"]}, {"_id": 0})
        if ing:
            ingredient_cost = ing["price"] * ri["quantity_needed"]
            total_cost += ingredient_cost
            
            ingredients_list.append({
                "name": ing["name"],
                "quantity_needed": ri["quantity_needed"],
                "unit": ing["unit"],
                "price_per_unit": ing["price"],
                "total_cost": round(ingredient_cost, 2)
            })
    
    servings = recipe["servings"]
    cost_per_serving = total_cost / servings if servings > 0 else 0
    
    # Calculate suggested prices with different profit margins
    suggested_prices = {
        "70_percent_margin": round(cost_per_serving / 0.3, 2),
        "80_percent_margin": round(cost_per_serving / 0.2, 2),
        "90_percent_margin": round(cost_per_serving / 0.1, 2)
    }
    
    return FoodCostCalculation(
        recipe_id=recipe_id,
        recipe_name=recipe["name"],
        total_cost=round(total_cost, 2),
        cost_per_serving=round(cost_per_serving, 2),
        servings=servings,
        ingredients=ingredients_list,
        suggested_prices=suggested_prices
    )

@api_router.post("/recipes/generate-with-ai")
async def generate_recipe_ai(request: Request):
    """Generate a recipe using AI based on available ingredients"""
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    try:
        # Parse request body for optional parameters
        body = await request.json()
        preferences = body.get('preferences', '')
        cuisine_type = body.get('cuisine_type', '')
        difficulty = body.get('difficulty', '')
        
    except:
        preferences = ''
        cuisine_type = ''
        difficulty = ''
    
    # Get user's ingredients
    ingredients = await db.ingredients.find({"user_id": user.id}, {"_id": 0}).to_list(1000)
    
    if not ingredients:
        raise HTTPException(
            status_code=400, 
            detail="Non hai ingredienti disponibili. Aggiungi prima alcuni ingredienti per generare ricette con AI."
        )
    
    # Prepare ingredients list
    ingredients_list = [
        {
            "name": ing["name"],
            "price": ing["price"],
            "unit": ing["unit"],
            "quantity_in_stock": ing.get("quantity_in_stock", 0)
        }
        for ing in ingredients
    ]
    
    # Generate recipe with AI
    result = await generate_recipe_with_ai(
        user_id=user.id,
        ingredients_list=ingredients_list,
        preferences=preferences,
        cuisine_type=cuisine_type,
        difficulty=difficulty
    )
    
    if not result["success"]:
        raise HTTPException(status_code=500, detail=result.get("error", "Errore nella generazione"))
    
    # Return generated recipe data (not saved yet - user can review first)
    return {
        "success": True,
        "recipe": result["recipe"],
        "message": "Ricetta generata con successo! Rivedi e salva se ti piace."
    }

@api_router.post("/recipes/bulk-upload")
async def bulk_upload_recipes(request: Request, file: UploadFile = File(...)):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    # Validate file type
    if not file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(status_code=400, detail="Il file deve essere in formato Excel (.xlsx o .xls)")
    
    try:
        # Read Excel file
        contents = await file.read()
        df = pd.read_excel(io.BytesIO(contents))
        
        # Validate required columns
        required_columns = ['nome', 'categoria', 'porzioni']
        missing_columns = [col for col in required_columns if col not in df.columns.str.lower()]
        
        if missing_columns:
            raise HTTPException(
                status_code=400, 
                detail=f"Colonne mancanti: {', '.join(missing_columns)}. Richieste: nome, categoria, porzioni"
            )
        
        # Normalize column names
        df.columns = df.columns.str.lower().str.strip()
        
        # Get user's ingredients for validation
        user_ingredients = await db.ingredients.find({"user_id": user.id}, {"_id": 0}).to_list(1000)
        ingredients_map = {ing["name"].lower(): ing for ing in user_ingredients}
        
        # Process recipes
        created_count = 0
        skipped_count = 0
        errors = []
        
        for index, row in df.iterrows():
            try:
                # Skip empty rows
                if pd.isna(row['nome']) or row['nome'] == '':
                    skipped_count += 1
                    continue
                
                # Validate required fields
                if pd.isna(row['porzioni']):
                    errors.append(f"Riga {index + 2}: porzioni mancanti")
                    skipped_count += 1
                    continue
                
                # Get optional fields
                descrizione = row.get('descrizione', '')
                if pd.isna(descrizione):
                    descrizione = ''
                
                prezzo_vendita = row.get('prezzo_vendita', None)
                if pd.isna(prezzo_vendita):
                    prezzo_vendita = None
                else:
                    prezzo_vendita = float(prezzo_vendita)
                
                immagine = row.get('immagine_url', None)
                if pd.isna(immagine):
                    immagine = None
                
                # Parse allergens (comma or semicolon separated)
                allergeni_str = row.get('allergeni', '')
                allergeni = []
                if not pd.isna(allergeni_str) and str(allergeni_str).strip():
                    allergeni = [a.strip() for a in str(allergeni_str).replace(';', ',').split(',') if a.strip()]
                
                # Parse ingredients (format: "nome_ingrediente:quantità;nome2:quantità2")
                ingredienti_str = row.get('ingredienti', '')
                recipe_ingredients = []
                
                if not pd.isna(ingredienti_str) and str(ingredienti_str).strip():
                    for ing_entry in str(ingredienti_str).split(';'):
                        ing_entry = ing_entry.strip()
                        if not ing_entry:
                            continue
                        
                        parts = ing_entry.split(':')
                        if len(parts) != 2:
                            errors.append(f"Riga {index + 2}: formato ingrediente errato '{ing_entry}'. Usa 'nome:quantità'")
                            continue
                        
                        ing_name = parts[0].strip().lower()
                        try:
                            quantity = float(parts[1].strip())
                        except ValueError:
                            errors.append(f"Riga {index + 2}: quantità non valida per '{parts[0]}'")
                            continue
                        
                        # Find ingredient in user's inventory
                        if ing_name not in ingredients_map:
                            errors.append(f"Riga {index + 2}: ingrediente '{parts[0]}' non trovato nel tuo inventario")
                            continue
                        
                        ingredient = ingredients_map[ing_name]
                        recipe_ingredients.append({
                            "ingredient_id": ingredient["id"],
                            "quantity_needed": quantity
                        })
                
                # Create recipe
                recipe = Recipe(
                    user_id=user.id,
                    name=str(row['nome']).strip(),
                    category=str(row['categoria']).strip().lower(),
                    description=str(descrizione).strip() if descrizione else None,
                    servings=int(row['porzioni']),
                    image_url=str(immagine).strip() if immagine else None,
                    selling_price=prezzo_vendita,
                    allergens=allergeni
                )
                
                recipe_dict = prepare_for_mongo(recipe.model_dump())
                result = await db.recipes.insert_one(recipe_dict)
                
                # Save recipe ingredients if any
                if recipe_ingredients:
                    for ri in recipe_ingredients:
                        ri_doc = {
                            "recipe_id": recipe.id,
                            "ingredient_id": ri["ingredient_id"],
                            "quantity_needed": ri["quantity_needed"]
                        }
                        await db.recipe_ingredients.insert_one(ri_doc)
                
                created_count += 1
                
            except Exception as e:
                errors.append(f"Riga {index + 2}: {str(e)}")
                skipped_count += 1
                continue
        
        return {
            "message": "Caricamento completato",
            "created": created_count,
            "skipped": skipped_count,
            "errors": errors[:10] if errors else []  # Limit to first 10 errors
        }
        
    except pd.errors.EmptyDataError:
        raise HTTPException(status_code=400, detail="Il file Excel è vuoto")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Errore durante il caricamento: {str(e)}")

# MOVED: recipes template endpoint moved before recipes/{recipe_id} to fix routing

# ============= MENU ROUTES =============

@api_router.get("/menus", response_model=List[Menu])
async def get_menus(request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    menus = await db.menus.find({"user_id": user.id}, {"_id": 0}).to_list(1000)
    return [Menu(**parse_from_mongo(menu)) for menu in menus]

@api_router.get("/menus/{menu_id}")
async def get_menu(menu_id: str, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    menu = await db.menus.find_one({"id": menu_id, "user_id": user.id}, {"_id": 0})
    if not menu:
        raise HTTPException(status_code=404, detail="Menu non trovato")
    
    # Get recipes details
    recipes = []
    for recipe_id in menu.get("recipe_ids", []):
        recipe = await db.recipes.find_one({"id": recipe_id}, {"_id": 0})
        if recipe:
            # Get food cost for each recipe
            try:
                recipe_ingredients = await db.recipe_ingredients.find({"recipe_id": recipe_id}, {"_id": 0}).to_list(1000)
                total_cost = 0
                for ri in recipe_ingredients:
                    ing = await db.ingredients.find_one({"id": ri["ingredient_id"]}, {"_id": 0})
                    if ing:
                        total_cost += ing["price"] * ri["quantity_needed"]
                
                cost_per_serving = total_cost / recipe["servings"] if recipe["servings"] > 0 else 0
                recipes.append({
                    **recipe,
                    "cost_per_serving": round(cost_per_serving, 2),
                    "total_cost": round(total_cost, 2)
                })
            except:
                recipes.append(recipe)
    
    return {**menu, "recipes": recipes}

@api_router.post("/menus", response_model=Menu)
async def create_menu(input: MenuCreate, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    menu = Menu(user_id=user.id, **input.model_dump())
    menu_dict = prepare_for_mongo(menu.model_dump())
    await db.menus.insert_one(menu_dict)
    
    return menu

@api_router.put("/menus/{menu_id}", response_model=Menu)
async def update_menu(menu_id: str, input: MenuUpdate, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    existing = await db.menus.find_one({"id": menu_id, "user_id": user.id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Menu non trovato")
    
    update_data = {k: v for k, v in input.model_dump().items() if v is not None}
    if update_data:
        update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
        await db.menus.update_one({"id": menu_id}, {"$set": update_data})
    
    updated = await db.menus.find_one({"id": menu_id}, {"_id": 0})
    return Menu(**parse_from_mongo(updated))

@api_router.delete("/menus/{menu_id}")
async def delete_menu(menu_id: str, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    result = await db.menus.delete_one({"id": menu_id, "user_id": user.id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Menu non trovato")
    
    return {"message": "Menu eliminato"}

# ============= SALES ROUTES =============

@api_router.get("/sales")
async def get_sales(request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    sales = await db.sales.find({"user_id": user.id}, {"_id": 0}).to_list(1000)
    return [Sale(**parse_from_mongo(sale)) for sale in sales]

@api_router.get("/sales/{period}/{menu_id}")
async def get_sale_by_period_menu(period: str, menu_id: str, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    sale = await db.sales.find_one({
        "user_id": user.id,
        "period": period,
        "menu_id": menu_id
    }, {"_id": 0})
    
    if not sale:
        return None
    
    return Sale(**parse_from_mongo(sale))

@api_router.post("/sales")
async def create_or_update_sale(input: SaleCreate, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    # Check if sale already exists for this period and menu
    existing = await db.sales.find_one({
        "user_id": user.id,
        "period": input.period,
        "menu_id": input.menu_id
    }, {"_id": 0})
    
    if existing:
        # Update existing sale
        await db.sales.update_one(
            {"id": existing["id"]},
            {"$set": {
                "recipe_sales": input.recipe_sales,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        updated = await db.sales.find_one({"id": existing["id"]}, {"_id": 0})
        return Sale(**parse_from_mongo(updated))
    else:
        # Create new sale
        sale = Sale(user_id=user.id, **input.model_dump())
        sale_dict = prepare_for_mongo(sale.model_dump())
        await db.sales.insert_one(sale_dict)
        return sale

@api_router.get("/sales/report/{period}/{menu_id}")
async def get_sales_report(period: str, menu_id: str, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    # Get sale data
    sale = await db.sales.find_one({
        "user_id": user.id,
        "period": period,
        "menu_id": menu_id
    }, {"_id": 0})
    
    if not sale:
        return {"message": "Nessuna vendita registrata per questo periodo"}
    
    # Get menu
    menu = await db.menus.find_one({"id": menu_id}, {"_id": 0})
    if not menu:
        raise HTTPException(status_code=404, detail="Menu non trovato")
    
    # Calculate report
    recipe_sales = sale.get("recipe_sales", {})
    total_revenue = 0
    total_cost = 0
    recipes_report = []
    
    for recipe_id, quantity in recipe_sales.items():
        if quantity > 0:
            recipe = await db.recipes.find_one({"id": recipe_id}, {"_id": 0})
            if recipe:
                # Get food cost
                recipe_ingredients = await db.recipe_ingredients.find({"recipe_id": recipe_id}, {"_id": 0}).to_list(1000)
                recipe_total_cost = 0
                for ri in recipe_ingredients:
                    ing = await db.ingredients.find_one({"id": ri["ingredient_id"]}, {"_id": 0})
                    if ing:
                        recipe_total_cost += ing["price"] * ri["quantity_needed"]
                
                cost_per_serving = recipe_total_cost / recipe["servings"] if recipe["servings"] > 0 else 0
                selling_price = recipe.get("selling_price", 0)
                
                recipe_revenue = selling_price * quantity
                recipe_cost = cost_per_serving * quantity
                recipe_margin = recipe_revenue - recipe_cost
                
                total_revenue += recipe_revenue
                total_cost += recipe_cost
                
                recipes_report.append({
                    "recipe_name": recipe["name"],
                    "quantity_sold": quantity,
                    "selling_price": selling_price,
                    "cost_per_serving": round(cost_per_serving, 2),
                    "revenue": round(recipe_revenue, 2),
                    "cost": round(recipe_cost, 2),
                    "margin": round(recipe_margin, 2)
                })
    
    total_margin = total_revenue - total_cost
    
    return {
        "period": period,
        "menu_name": menu["name"],
        "recipes": recipes_report,
        "total_revenue": round(total_revenue, 2),
        "total_cost": round(total_cost, 2),
        "total_margin": round(total_margin, 2),
        "margin_percentage": round((total_margin / total_revenue * 100) if total_revenue > 0 else 0, 1)
    }

# ============= ADMIN ENDPOINTS =============

async def verify_admin(request: Request) -> User:
    """Verify that the current user is an admin"""
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    if not user.is_admin:
        raise HTTPException(status_code=403, detail="Accesso non autorizzato: solo amministratori")
    return user

@api_router.get("/admin/users")
async def get_all_users(request: Request):
    """Get all registered users (admin only)"""
    admin = await verify_admin(request)
    
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(10000)
    
    # Parse dates
    for user in users:
        user = parse_from_mongo(user)
    
    return users

@api_router.get("/admin/stats")
async def get_admin_stats(request: Request):
    """Get admin statistics (admin only)"""
    admin = await verify_admin(request)
    
    # Total users
    total_users = await db.users.count_documents({})
    
    # Users registered today
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    users_today = await db.users.count_documents({
        "created_at": {"$gte": today_start.isoformat()}
    })
    
    # Users registered this week
    week_start = today_start - timedelta(days=today_start.weekday())
    users_this_week = await db.users.count_documents({
        "created_at": {"$gte": week_start.isoformat()}
    })
    
    # Users registered this month
    month_start = today_start.replace(day=1)
    users_this_month = await db.users.count_documents({
        "created_at": {"$gte": month_start.isoformat()}
    })
    
    # Total recipes and ingredients across all users
    total_recipes = await db.recipes.count_documents({})
    total_ingredients = await db.ingredients.count_documents({})
    
    return {
        "total_users": total_users,
        "users_today": users_today,
        "users_this_week": users_this_week,
        "users_this_month": users_this_month,
        "total_recipes": total_recipes,
        "total_ingredients": total_ingredients
    }

@api_router.get("/admin/export-emails")
async def export_emails(request: Request):
    """Export all user emails as CSV (admin only)"""
    admin = await verify_admin(request)
    
    users = await db.users.find({}, {"_id": 0, "email": 1, "name": 1, "created_at": 1}).to_list(10000)
    
    # Create CSV content
    csv_content = "Email,Nome,Data Registrazione\n"
    for user in users:
        created_at = user.get("created_at", "")
        if isinstance(created_at, str):
            try:
                created_at = datetime.fromisoformat(created_at).strftime("%Y-%m-%d %H:%M:%S")
            except:
                pass
        csv_content += f'{user["email"]},{user["name"]},{created_at}\n'
    
    from fastapi.responses import Response
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=users_emails.csv"}
    )

@api_router.delete("/admin/users/{user_id}")
async def delete_user_account(user_id: str, request: Request):
    """Delete user account and all associated data (admin only)"""
    admin = await verify_admin(request)
    
    # Check if user exists
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="Utente non trovato")
    
    # Prevent admin from deleting themselves
    if user_id == admin.id:
        raise HTTPException(status_code=400, detail="Non puoi eliminare il tuo stesso account admin")
    
    # Delete all user data
    try:
        # Delete ingredients
        ingredients_result = await db.ingredients.delete_many({"user_id": user_id})
        
        # Delete recipes
        recipes_result = await db.recipes.delete_many({"user_id": user_id})
        
        # Delete menus
        menus_result = await db.menus.delete_many({"user_id": user_id})
        
        # Delete user sessions
        sessions_result = await db.user_sessions.delete_many({"user_id": user_id})
        
        # Delete user account
        user_result = await db.users.delete_one({"id": user_id})
        
        return {
            "message": "Account eliminato con successo",
            "deleted": {
                "user": user_result.deleted_count,
                "ingredients": ingredients_result.deleted_count,
                "recipes": recipes_result.deleted_count,
                "menus": menus_result.deleted_count,
                "sessions": sessions_result.deleted_count
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Errore durante l'eliminazione: {str(e)}")

@api_router.post("/admin/make-admin/{user_id}")
async def make_user_admin(user_id: str, request: Request):
    """Make a user an admin (admin only)"""
    admin = await verify_admin(request)
    
    result = await db.users.update_one(
        {"id": user_id},
        {"$set": {"is_admin": True}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Utente non trovato")
    
    return {"message": "Utente promosso ad amministratore"}

# ============= DASHBOARD STATS =============

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Non autenticato")
    
    # Count ingredients
    ingredients_count = await db.ingredients.count_documents({"user_id": user.id})
    
    # Count recipes
    recipes_count = await db.recipes.count_documents({"user_id": user.id})
    
    # Calculate total inventory value
    ingredients = await db.ingredients.find({"user_id": user.id}, {"_id": 0}).to_list(1000)
    total_inventory_value = sum(
        ing["price"] * (ing["quantity_in_stock"] or 0) 
        for ing in ingredients
    )
    
    # Get recipes by category
    recipes = await db.recipes.find({"user_id": user.id}, {"_id": 0}).to_list(1000)
    categories = {}
    for recipe in recipes:
        cat = recipe["category"]
        categories[cat] = categories.get(cat, 0) + 1
    
    return {
        "ingredients_count": ingredients_count,
        "recipes_count": recipes_count,
        "total_inventory_value": round(total_inventory_value, 2),
        "recipes_by_category": categories
    }

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static files
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()