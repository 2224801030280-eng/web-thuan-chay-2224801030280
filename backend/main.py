import json
import os
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional

import bcrypt
import httpx
import jwt
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from sqlalchemy import Column, DateTime, Integer, String, Text, create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

load_dotenv("/opt/webapp-2224801030280/.env")

DB_URL = (
    f"mysql+pymysql://{os.getenv('DB_USER')}:{os.getenv('DB_PASSWORD')}"
    f"@{os.getenv('DB_HOST')}:{os.getenv('DB_PORT')}/{os.getenv('DB_NAME')}?charset=utf8mb4"
)
JWT_SECRET = os.getenv("JWT_SECRET", "secret_2224801030280")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()

engine = create_engine(DB_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    uid = Column(String(64), unique=True, index=True, nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    display_name = Column(String(150), default="")
    role = Column(String(30), default="user")
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class AppDocument(Base):
    __tablename__ = "app_documents"
    id = Column(Integer, primary_key=True, index=True)
    collection_name = Column(String(100), index=True, nullable=False)
    doc_id = Column(String(100), index=True, nullable=False)
    payload = Column(Text(length=16777215), nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


Base.metadata.create_all(bind=engine)

app = FastAPI(title="Web Thuan Chay API - MSSV 2224801030280")


def seed_default_admin():
    db = SessionLocal()
    try:
        admin_email = "admin@luutanloi.id.vn"
        if not db.query(User).filter(User.email == admin_email).first():
            hashed = bcrypt.hashpw(b"Admin@2224801030280", bcrypt.gensalt()).decode("utf-8")
            uid = "admin_2224801030280"
            db.add(User(
                uid=uid,
                email=admin_email,
                display_name="Lưu Tấn Lợi (2224801030280)",
                role="admin",
                password_hash=hashed,
            ))
            db.add(AppDocument(
                collection_name="users",
                doc_id=uid,
                payload=json.dumps({
                    "id": uid,
                    "uid": uid,
                    "email": admin_email,
                    "displayName": "Lưu Tấn Lợi (2224801030280)",
                    "role": "admin",
                    "createdAt": datetime.now(timezone.utc).isoformat()
                }, ensure_ascii=False)
            ))
            db.commit()
    finally:
        db.close()


seed_default_admin()


class AuthPayload(BaseModel):
    email: str
    password: str
    displayName: Optional[str] = ""


def make_user_response(user: User) -> Dict[str, Any]:
    token = jwt.encode(
        {"sub": user.uid, "email": user.email, "role": user.role, "exp": datetime.now(timezone.utc) + timedelta(hours=24)},
        JWT_SECRET,
        algorithm="HS256",
    )
    return {
        "ok": True,
        "token": token,
        "user": {
            "uid": user.uid,
            "email": user.email,
            "displayName": user.display_name or user.email.split("@")[0],
            "role": user.role,
            "emailVerified": True,
            "isAnonymous": False,
        },
    }


@app.post("/api/auth/register")
def register(data: AuthPayload):
    email = data.email.strip().lower()
    if "@" not in email or len(data.password) < 6:
        raise HTTPException(status_code=400, detail="Email không hợp lệ hoặc mật khẩu dưới 6 ký tự")
    db = SessionLocal()
    try:
        if db.query(User).filter(User.email == email).first():
            raise HTTPException(status_code=400, detail="Email này đã được đăng ký")
        hashed = bcrypt.hashpw(data.password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")
        uid = "u_" + uuid.uuid4().hex[:14]
        role = "admin" if ("admin" in email or "2224801030280" in email) else "user"
        dname = data.displayName or email.split("@")[0]
        user = User(uid=uid, email=email, display_name=dname, role=role, password_hash=hashed)
        db.add(user)
        db.add(AppDocument(
            collection_name="users",
            doc_id=uid,
            payload=json.dumps({
                "id": uid,
                "uid": uid,
                "email": email,
                "displayName": dname,
                "role": role,
                "createdAt": datetime.now(timezone.utc).isoformat()
            }, ensure_ascii=False)
        ))
        db.commit()
        db.refresh(user)
        return make_user_response(user)
    finally:
        db.close()


@app.post("/api/auth/login")
def login(data: AuthPayload):
    email = data.email.strip().lower()
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == email).first()
        if not user or not bcrypt.checkpw(data.password.encode("utf-8"), user.password_hash.encode("utf-8")):
            raise HTTPException(status_code=401, detail="Sai email hoặc mật khẩu")
        return make_user_response(user)
    finally:
        db.close()


@app.get("/api/col/{collection_name}")
def get_collection(collection_name: str):
    db = SessionLocal()
    try:
        docs = db.query(AppDocument).filter(AppDocument.collection_name == collection_name).all()
        result = []
        for d in docs:
            obj = json.loads(d.payload)
            obj["id"] = d.doc_id
            result.append(obj)
        return result
    finally:
        db.close()


@app.get("/api/col/{collection_name}/{doc_id}")
def get_single_doc(collection_name: str, doc_id: str):
    db = SessionLocal()
    try:
        row = db.query(AppDocument).filter(
            AppDocument.collection_name == collection_name,
            AppDocument.doc_id == doc_id
        ).first()
        if not row:
            return {"exists": False, "data": None}
        obj = json.loads(row.payload)
        obj["id"] = row.doc_id
        return {"exists": True, "data": obj}
    finally:
        db.close()


@app.post("/api/col/{collection_name}")
def set_or_add_doc(collection_name: str, body: Dict[str, Any]):
    db = SessionLocal()
    try:
        doc_id = str(body.get("id") or uuid.uuid4().hex[:16])
        body["id"] = doc_id
        row = db.query(AppDocument).filter(
            AppDocument.collection_name == collection_name,
            AppDocument.doc_id == doc_id
        ).first()
        if row:
            row.payload = json.dumps(body, ensure_ascii=False)
            row.updated_at = datetime.now(timezone.utc)
        else:
            db.add(AppDocument(
                collection_name=collection_name,
                doc_id=doc_id,
                payload=json.dumps(body, ensure_ascii=False)
            ))
        db.commit()
        return body
    finally:
        db.close()


@app.put("/api/col/{collection_name}/{doc_id}")
def update_doc_route(collection_name: str, doc_id: str, body: Dict[str, Any]):
    db = SessionLocal()
    try:
        row = db.query(AppDocument).filter(
            AppDocument.collection_name == collection_name,
            AppDocument.doc_id == doc_id
        ).first()
        if not row:
            body["id"] = doc_id
            db.add(AppDocument(
                collection_name=collection_name,
                doc_id=doc_id,
                payload=json.dumps(body, ensure_ascii=False)
            ))
            db.commit()
            return body
        merged = json.loads(row.payload)
        merged.update(body)
        merged["id"] = doc_id
        row.payload = json.dumps(merged, ensure_ascii=False)
        row.updated_at = datetime.now(timezone.utc)
        db.commit()
        return merged
    finally:
        db.close()


@app.delete("/api/col/{collection_name}/{doc_id}")
def delete_doc_route(collection_name: str, doc_id: str):
    db = SessionLocal()
    try:
        row = db.query(AppDocument).filter(
            AppDocument.collection_name == collection_name,
            AppDocument.doc_id == doc_id
        ).first()
        if row:
            db.delete(row)
            db.commit()
        return {"ok": True, "id": doc_id}
    finally:
        db.close()


@app.post("/api/gemini-proxy")
async def gemini_full_proxy(payload: Dict[str, Any]):
    if not GEMINI_API_KEY or GEMINI_API_KEY.startswith("dien_"):
        raise HTTPException(status_code=400, detail="Chưa cấu hình GEMINI_API_KEY trong tệp .env")
    raw_url = str(payload.get("url", ""))
    model_part = "models/gemini-2.5-flash:generateContent"
    if "/models/" in raw_url:
        model_part = "models/" + raw_url.split("/models/", 1)[1].split("?", 1)[0]
    target_url = f"https://generativelanguage.googleapis.com/v1beta/{model_part}"
    headers = {
        "Content-Type": "application/json",
        "x-goog-api-key": GEMINI_API_KEY,
    }
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(target_url, headers=headers, json=payload.get("body", {}))
        if resp.status_code != 200:
            raise HTTPException(status_code=resp.status_code, detail=resp.text)
        return resp.json()
