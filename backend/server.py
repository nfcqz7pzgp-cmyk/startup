from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime, timedelta
from motor.motor_asyncio import AsyncIOMotorClient
import os
from bson import ObjectId
import bcrypt
import jwt
from dotenv import load_dotenv
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
import base64
import asyncio

load_dotenv()

app = FastAPI(title="Aegis API")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB
MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.getenv("DB_NAME", "test_database")
EMERGENT_LLM_KEY = os.getenv("EMERGENT_LLM_KEY", "")
JWT_SECRET = os.getenv("JWT_SECRET", "aegis-secret-key-change-in-production")
JWT_ALGORITHM = "HS256"

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# Collections
users_collection = db["users"]
goals_collection = db["goals"]
sessions_collection = db["sessions"]
photos_collection = db["photos"]
checkins_collection = db["checkins"]
activity_collection = db["activity"]

# Helper to convert ObjectId to string
def serialize_doc(doc):
    if doc and "_id" in doc:
        doc["_id"] = str(doc["_id"])
    return doc

# JWT token creation
def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(days=7)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

# Get current user from token
async def get_current_user(token: str):
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await users_collection.find_one({"_id": ObjectId(user_id)})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return serialize_doc(user)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

# ==================== MODELS ====================

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class OnboardingData(BaseModel):
    selected_goals: List[str]
    strictness_level: str  # "easy", "medium", "hard"
    custom_goal: Optional[str] = None

class GoalCreate(BaseModel):
    name: str
    category: str
    icon: Optional[str] = None

class SessionCreate(BaseModel):
    goal_id: str
    goal_name: str
    duration_minutes: int

class PhotoUpload(BaseModel):
    session_id: str
    image_base64: str
    mime_type: str = "image/jpeg"

class CheckInData(BaseModel):
    mood: str
    urge_level: int  # 1-10
    notes: Optional[str] = None

class UrgeLog(BaseModel):
    trigger: Optional[str] = None
    intensity: int  # 1-10
    notes: Optional[str] = None

# ==================== AUTH ENDPOINTS ====================

@app.post("/api/auth/register")
async def register(user_data: UserRegister):
    # Check if user exists
    existing = await users_collection.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Hash password
    hashed = bcrypt.hashpw(user_data.password.encode('utf-8'), bcrypt.gensalt())
    
    # Create user
    user_doc = {
        "email": user_data.email,
        "password": hashed.decode('utf-8'),
        "name": user_data.name,
        "created_at": datetime.utcnow(),
        "onboarding_complete": False,
        "selected_goals": [],
        "strictness_level": "medium",
        "streak_days": 0,
        "total_sessions": 0
    }
    result = await users_collection.insert_one(user_doc)
    
    # Create token
    token = create_access_token({"user_id": str(result.inserted_id)})
    
    return {
        "token": token,
        "user": {
            "_id": str(result.inserted_id),
            "email": user_data.email,
            "name": user_data.name,
            "onboarding_complete": False
        }
    }

@app.post("/api/auth/login")
async def login(credentials: UserLogin):
    user = await users_collection.find_one({"email": credentials.email})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Check password
    if not bcrypt.checkpw(credentials.password.encode('utf-8'), user["password"].encode('utf-8')):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token({"user_id": str(user["_id"])})
    
    return {
        "token": token,
        "user": serialize_doc(user)
    }

@app.get("/api/auth/me")
async def get_me(token: str):
    user = await get_current_user(token)
    return {"user": user}

# ==================== ONBOARDING ====================

@app.post("/api/onboarding/complete")
async def complete_onboarding(token: str, data: OnboardingData):
    user = await get_current_user(token)
    
    # Update user with onboarding data
    update_data = {
        "onboarding_complete": True,
        "selected_goals": data.selected_goals,
        "strictness_level": data.strictness_level,
        "onboarding_completed_at": datetime.utcnow()
    }
    
    if data.custom_goal:
        update_data["custom_goal"] = data.custom_goal
    
    await users_collection.update_one(
        {"_id": ObjectId(user["_id"])},
        {"$set": update_data}
    )
    
    # Create default goals for user
    default_goals = [
        {"name": "Study/Learning", "category": "education", "icon": "book"},
        {"name": "Coding/Development", "category": "work", "icon": "code"},
        {"name": "Gym/Exercise", "category": "fitness", "icon": "dumbbell"},
        {"name": "Reading", "category": "personal", "icon": "book-open"},
    ]
    
    for goal in default_goals:
        if goal["name"] in data.selected_goals:
            await goals_collection.insert_one({
                "user_id": user["_id"],
                "name": goal["name"],
                "category": goal["category"],
                "icon": goal["icon"],
                "created_at": datetime.utcnow()
            })
    
    # Add custom goal if provided
    if data.custom_goal:
        await goals_collection.insert_one({
            "user_id": user["_id"],
            "name": data.custom_goal,
            "category": "custom",
            "icon": "star",
            "created_at": datetime.utcnow()
        })
    
    return {"success": True, "message": "Onboarding completed"}

# ==================== GOALS ====================

@app.get("/api/goals")
async def get_goals(token: str):
    user = await get_current_user(token)
    goals = await goals_collection.find({"user_id": user["_id"]}).to_list(100)
    return {"goals": [serialize_doc(g) for g in goals]}

@app.post("/api/goals")
async def create_goal(token: str, goal: GoalCreate):
    user = await get_current_user(token)
    
    goal_doc = {
        "user_id": user["_id"],
        "name": goal.name,
        "category": goal.category,
        "icon": goal.icon or "star",
        "created_at": datetime.utcnow()
    }
    result = await goals_collection.insert_one(goal_doc)
    goal_doc["_id"] = str(result.inserted_id)
    
    return {"goal": goal_doc}

@app.get("/api/goals/categories")
async def get_goal_categories():
    return {
        "categories": [
            {"id": "education", "name": "Study/Learning", "icon": "book"},
            {"id": "work", "name": "Coding/Development", "icon": "code"},
            {"id": "fitness", "name": "Gym/Exercise", "icon": "dumbbell"},
            {"id": "personal", "name": "Reading", "icon": "book-open"},
            {"id": "custom", "name": "Custom Goal", "icon": "star"}
        ]
    }

# ==================== SESSIONS ====================

@app.post("/api/sessions/start")
async def start_session(token: str, session_data: SessionCreate):
    user = await get_current_user(token)
    
    session_doc = {
        "user_id": user["_id"],
        "goal_id": session_data.goal_id,
        "goal_name": session_data.goal_name,
        "duration_minutes": session_data.duration_minutes,
        "start_time": datetime.utcnow(),
        "end_time": None,
        "status": "active",  # active, completed, failed
        "photo_submitted": False,
        "photo_verified": False,
        "created_at": datetime.utcnow()
    }
    result = await sessions_collection.insert_one(session_doc)
    session_doc["_id"] = str(result.inserted_id)
    
    # Log activity
    await activity_collection.insert_one({
        "user_id": user["_id"],
        "type": "session_started",
        "session_id": str(result.inserted_id),
        "goal_name": session_data.goal_name,
        "duration": session_data.duration_minutes,
        "timestamp": datetime.utcnow()
    })
    
    return {"session": session_doc}

@app.get("/api/sessions/active")
async def get_active_session(token: str):
    user = await get_current_user(token)
    session = await sessions_collection.find_one({
        "user_id": user["_id"],
        "status": "active"
    })
    
    if not session:
        return {"session": None}
    
    return {"session": serialize_doc(session)}

@app.post("/api/sessions/complete")
async def complete_session(token: str, session_id: str):
    user = await get_current_user(token)
    
    session = await sessions_collection.find_one({
        "_id": ObjectId(session_id),
        "user_id": user["_id"]
    })
    
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    await sessions_collection.update_one(
        {"_id": ObjectId(session_id)},
        {
            "$set": {
                "end_time": datetime.utcnow(),
                "status": "completed"
            }
        }
    )
    
    return {"success": True, "message": "Session completed, please submit photo proof"}

# ==================== PHOTOS & AI VERIFICATION ====================

@app.post("/api/photos/upload")
async def upload_photo(token: str, photo_data: PhotoUpload):
    user = await get_current_user(token)
    
    # Check session exists
    session = await sessions_collection.find_one({"_id": ObjectId(photo_data.session_id)})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    # Save photo
    photo_doc = {
        "user_id": user["_id"],
        "session_id": photo_data.session_id,
        "image_base64": photo_data.image_base64,
        "mime_type": photo_data.mime_type,
        "uploaded_at": datetime.utcnow(),
        "verified": False,
        "verification_result": None
    }
    result = await photos_collection.insert_one(photo_doc)
    
    # Update session
    await sessions_collection.update_one(
        {"_id": ObjectId(photo_data.session_id)},
        {"$set": {"photo_submitted": True}}
    )
    
    return {
        "photo_id": str(result.inserted_id),
        "message": "Photo uploaded, verification in progress"
    }

@app.post("/api/photos/verify")
async def verify_photo(token: str, photo_id: str):
    user = await get_current_user(token)
    
    # Get photo
    photo = await photos_collection.find_one({"_id": ObjectId(photo_id)})
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")
    
    # Get session to know the goal
    session = await sessions_collection.find_one({"_id": ObjectId(photo["session_id"])})
    goal_name = session.get("goal_name", "work") if session else "work"
    
    try:
        # Use OpenAI Vision to verify photo
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"verify_{photo_id}",
            system_message=f"""You are an AI photo verification assistant for Aegis, a self-discipline app.
            
Analyze the photo and determine if it shows genuine proof of work for the goal: {goal_name}.
            
For example:
            - Study/Learning: desk, books, notes, laptop with educational content
            - Coding: computer screen with code editor, IDE
            - Gym: gym equipment, workout environment, exercise setup
            - Reading: book being held or read
            
Respond with JSON format:
            {{
                "verified": true/false,
                "confidence": 0.0-1.0,
                "feedback": "explanation of verification result",
                "status": "pass" or "retry"
            }}
            
Be strict but fair. If it's clearly the right activity, pass it. If suspicious or unrelated, fail it."""
        ).with_model("openai", "gpt-5.2")
        
        # Create image content
        image_content = ImageContent(image_base64=photo["image_base64"])
        
        # Send message with image
        user_message = UserMessage(
            text=f"Verify this photo as proof of work for goal: {goal_name}",
            file_contents=[image_content]
        )
        
        response = await chat.send_message(user_message)
        
        # Parse response (assuming JSON format)
        import json
        try:
            result = json.loads(response)
        except:
            # Fallback if not JSON
            result = {
                "verified": "proof" in response.lower() or "genuine" in response.lower(),
                "confidence": 0.7,
                "feedback": response,
                "status": "pass" if "proof" in response.lower() else "retry"
            }
        
        # Update photo
        await photos_collection.update_one(
            {"_id": ObjectId(photo_id)},
            {
                "$set": {
                    "verified": result["verified"],
                    "verification_result": result,
                    "verified_at": datetime.utcnow()
                }
            }
        )
        
        # Update session
        if result["verified"]:
            await sessions_collection.update_one(
                {"_id": ObjectId(photo["session_id"])},
                {"$set": {"photo_verified": True, "status": "completed"}}
            )
            
            # Update user stats
            await users_collection.update_one(
                {"_id": ObjectId(user["_id"])},
                {"$inc": {"total_sessions": 1, "streak_days": 1}}
            )
            
            # Log activity
            await activity_collection.insert_one({
                "user_id": user["_id"],
                "type": "goal_completed",
                "session_id": photo["session_id"],
                "goal_name": goal_name,
                "photo_verified": True,
                "timestamp": datetime.utcnow()
            })
        
        return {"verification": result}
        
    except Exception as e:
        print(f"Verification error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Verification failed: {str(e)}")

# ==================== AI ACCOUNTABILITY ====================

@app.post("/api/ai/checkin")
async def daily_checkin(token: str, checkin: CheckInData):
    user = await get_current_user(token)
    
    # Save check-in
    checkin_doc = {
        "user_id": user["_id"],
        "mood": checkin.mood,
        "urge_level": checkin.urge_level,
        "notes": checkin.notes,
        "timestamp": datetime.utcnow()
    }
    await checkins_collection.insert_one(checkin_doc)
    
    try:
        # Get AI response
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"checkin_{user['_id']}",
            system_message="""You are Aegis AI, a calm, supportive accountability assistant.
            
Speak like a mentor and guardian - encouraging, understanding, but firm when needed.
            Keep responses short (2-3 sentences), warm, and actionable.
            
Focus on:
            - Acknowledging their current state
            - Gentle encouragement
            - One small actionable suggestion
            
Tone: Calm, non-judgmental, wise, protective."""
        ).with_model("openai", "gpt-5.2")
        
        message = f"""Daily check-in:
        Mood: {checkin.mood}
        Urge level: {checkin.urge_level}/10
        Notes: {checkin.notes or 'None'}
        
        Please respond with encouragement and guidance."""
        
        response = await chat.send_message(UserMessage(text=message))
        
        return {"ai_response": response, "saved": True}
        
    except Exception as e:
        print(f"AI check-in error: {str(e)}")
        return {"ai_response": "Your check-in has been recorded. Keep going, you're doing great.", "saved": True}

@app.post("/api/ai/urge")
async def analyze_urge(token: str, urge: UrgeLog):
    user = await get_current_user(token)
    
    # Log urge
    urge_doc = {
        "user_id": user["_id"],
        "trigger": urge.trigger,
        "intensity": urge.intensity,
        "notes": urge.notes,
        "timestamp": datetime.utcnow(),
        "resisted": False  # Will be updated if user successfully resists
    }
    result = await activity_collection.insert_one(urge_doc)
    
    try:
        # Get AI support
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"urge_{user['_id']}",
            system_message="""You are Aegis AI in emergency intervention mode.
            
A user is experiencing a strong urge. Provide:
            1. Immediate calming statement
            2. Quick grounding technique (breathing, 5-4-3-2-1 senses)
            3. Reminder of their goals and why they're doing this
            
Keep it brief, direct, and supportive. This is a critical moment.
            Tone: Firm, protective, grounding."""
        ).with_model("openai", "gpt-5.2")
        
        message = f"""User experiencing urge:
        Intensity: {urge.intensity}/10
        Trigger: {urge.trigger or 'Unknown'}
        Notes: {urge.notes or 'None'}
        
        Provide immediate support and grounding."""
        
        response = await chat.send_message(UserMessage(text=message))
        
        return {"support": response, "urge_id": str(result.inserted_id)}
        
    except Exception as e:
        print(f"Urge analysis error: {str(e)}")
        return {
            "support": "Take a deep breath. Breathe in for 4, hold for 4, out for 4. Remember why you started. This feeling will pass. You are stronger than this moment.",
            "urge_id": str(result.inserted_id)
        }

# ==================== ACTIVITY & INSIGHTS ====================

@app.get("/api/activity/timeline")
async def get_activity_timeline(token: str):
    user = await get_current_user(token)
    
    # Get recent activities
    activities = await activity_collection.find(
        {"user_id": user["_id"]}
    ).sort("timestamp", -1).limit(50).to_list(50)
    
    return {"activities": [serialize_doc(a) for a in activities]}

@app.get("/api/stats")
async def get_stats(token: str):
    user = await get_current_user(token)
    
    # Get various stats
    total_sessions = await sessions_collection.count_documents({"user_id": user["_id"], "status": "completed"})
    total_photos = await photos_collection.count_documents({"user_id": user["_id"], "verified": True})
    total_checkins = await checkins_collection.count_documents({"user_id": user["_id"]})
    
    recent_sessions = await sessions_collection.find(
        {"user_id": user["_id"], "status": "completed"}
    ).sort("created_at", -1).limit(7).to_list(7)
    
    total_minutes = sum(s.get("duration_minutes", 0) for s in recent_sessions)
    
    return {
        "streak_days": user.get("streak_days", 0),
        "total_sessions": total_sessions,
        "total_photos_verified": total_photos,
        "total_checkins": total_checkins,
        "total_focus_minutes": total_minutes,
        "week_sessions": len(recent_sessions)
    }

@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "service": "Aegis API"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
