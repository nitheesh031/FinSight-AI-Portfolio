
from fastapi import APIRouter, Depends, HTTPException

from fastapi.security import (
    HTTPBearer,
    HTTPAuthorizationCredentials
)

from sqlalchemy import text
from database import engine
from login import verify_access_token


router = APIRouter(tags=["Authentication"])


# Bearer Token Security
security = HTTPBearer(auto_error=False)


# Identify Currently Logged-in User
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):

    # Check whether token is provided
    if credentials is None:

        raise HTTPException(
            status_code=401,
            detail="Authentication required. Please login.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    # Verify JWT token
    user_id = verify_access_token(
        credentials.credentials
    )

    # Find authenticated user in MySQL
    with engine.connect() as connection:

        result = connection.execute(
            text("""
                SELECT
                    user_id,
                    full_name,
                    email
                FROM users
                WHERE user_id = :user_id
            """),
            {"user_id": user_id}
        )

        user = result.mappings().first()

    # Reject token if user does not exist
    if user is None:

        raise HTTPException(
            status_code=401,
            detail="User account not found",
            headers={"WWW-Authenticate": "Bearer"}
        )

    return dict(user)


# Protected User Profile API
@router.get("/me")
def get_profile(
    current_user: dict = Depends(get_current_user)
):

    return {
        "message": "Authentication successful!",
        "user_id": current_user["user_id"],
        "full_name": current_user["full_name"],
        "email": current_user["email"],
        "status": "Authenticated"
    }
