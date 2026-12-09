
import os
import secrets
import jwt

from pathlib import Path
from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr, SecretStr

from sqlalchemy import text
from database import engine

from auth import hash_password, verify_password


# Load environment variables
load_dotenv(Path(__file__).resolve().parent / ".env")


# JWT Configuration
SECRET_KEY = os.getenv("JWT_SECRET_KEY")

ALGORITHM = "HS256"

ACCESS_TOKEN_EXPIRE_MINUTES = 30


if not SECRET_KEY or len(SECRET_KEY) < 32:

    raise RuntimeError(
        "JWT secret key is missing or too short"
    )


router = APIRouter(tags=["Authentication"])


# Dummy hash for unknown email verification
DUMMY_HASH = hash_password(secrets.token_urlsafe(32))


# Login Model
class LoginUser(BaseModel):

    email: EmailStr

    password: SecretStr


# Generate JWT Access Token
def create_access_token(user_id: int):

    now = datetime.now(timezone.utc)

    expiry = now + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "iat": now,
        "exp": expiry
    }

    token = jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM
    )

    return token


# Verify JWT Access Token
def verify_access_token(token: str):

    try:

        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM],
            options={
                "require": ["sub", "iat", "exp"]
            }
        )

        user_id = int(payload["sub"])

        if user_id <= 0:

            raise ValueError("Invalid user ID")

        return user_id

    except jwt.ExpiredSignatureError:

        raise HTTPException(
            status_code=401,
            detail="Session expired. Please login again.",
            headers={"WWW-Authenticate": "Bearer"}
        ) from None

    except (jwt.InvalidTokenError, ValueError, TypeError):

        raise HTTPException(
            status_code=401,
            detail="Invalid access token",
            headers={"WWW-Authenticate": "Bearer"}
        ) from None


# User Login API
@router.post("/login")
def login_user(user: LoginUser):

    email = str(user.email).strip().lower()

    password = user.password.get_secret_value()

    if not password or len(password) > 128:

        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    # Find user in MySQL
    with engine.connect() as connection:

        result = connection.execute(
            text("""
                SELECT
                    user_id,
                    full_name,
                    email,
                    password
                FROM users
                WHERE email = :email
            """),
            {"email": email}
        )

        db_user = result.mappings().first()

    stored_hash = (
        db_user["password"]
        if db_user is not None
        else DUMMY_HASH
    )

    # Verify password
    password_valid = verify_password(
        password,
        stored_hash
    )

    if db_user is None or not password_valid:

        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    # Generate JWT token
    access_token = create_access_token(
        db_user["user_id"]
    )

    # Successful login response
    return {
        "message": "Login successful!",
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "user_id": db_user["user_id"],
        "full_name": db_user["full_name"],
        "email": db_user["email"],
        "status": "Login successful"
    }
