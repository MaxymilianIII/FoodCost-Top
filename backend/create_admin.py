"""
Script per creare l'utente admin Massimo
Eseguire con: python create_admin.py
"""
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
import os
from dotenv import load_dotenv
from pathlib import Path
import uuid
from datetime import datetime, timezone

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
db_name = os.environ['DB_NAME']

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def create_admin_user():
    client = AsyncIOMotorClient(mongo_url)
    db = client[db_name]
    
    admin_email = "massimo@admin.it"
    admin_password = "Tottigol/1"
    admin_name = "Massimo"
    
    # Check if user already exists
    existing_user = await db.users.find_one({"email": admin_email})
    
    if existing_user:
        # Update to admin if not already
        if not existing_user.get('is_admin', False):
            await db.users.update_one(
                {"email": admin_email},
                {"$set": {"is_admin": True}}
            )
            print(f"✅ Utente {admin_name} aggiornato come amministratore")
        else:
            print(f"✅ Utente admin {admin_name} già esistente")
    else:
        # Create new admin user
        password_hash = pwd_context.hash(admin_password)
        
        admin_user = {
            "id": str(uuid.uuid4()),
            "email": admin_email,
            "name": admin_name,
            "password_hash": password_hash,
            "is_admin": True,
            "picture": None,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        
        await db.users.insert_one(admin_user)
        print(f"✅ Utente admin {admin_name} creato con successo!")
    
    print(f"\n📧 Email: {admin_email}")
    print(f"🔑 Password: {admin_password}")
    print(f"🔗 Link di accesso: /admin-login")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(create_admin_user())
