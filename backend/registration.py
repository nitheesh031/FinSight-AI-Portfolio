
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr, SecretStr
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from database import engine
from auth import hash_password


router = APIRouter(tags=["Authentication"])


# Registration Model
class RegisterUser(BaseModel):

    full_name: str

    email: EmailStr

    password: SecretStr


# User Registration API
@router.post("/register", status_code=201)
def register_user(user: RegisterUser):

    full_name = user.full_name.strip()

    email = str(user.email).strip().lower()

    password = user.password.get_secret_value()

    # Validate full name
    if not full_name or len(full_name) > 100:

        raise HTTPException(
            status_code=400,
            detail="Full name must contain 1 to 100 characters"
        )

    # Validate email length
    if len(email) > 100:

        raise HTTPException(
            status_code=400,
            detail="Email is too long"
        )

    # Validate password length
    if len(password) < 12 or len(password) > 128:

        raise HTTPException(
            status_code=400,
            detail="Password must contain 12 to 128 characters"
        )

    # Hash password securely
    hashed_password = hash_password(password)

    try:

        with engine.begin() as connection:

            # Insert new user into MySQL
            result = connection.execute(
                text("""
                    INSERT INTO users
                    (full_name, email, password)

                    VALUES
                    (:full_name, :email, :password)
                """),
                {
                    "full_name": full_name,
                    "email": email,
                    "password": hashed_password
                }
            )

            user_id = result.lastrowid

    except IntegrityError as error:

        # MySQL duplicate email error
        if getattr(error.orig, "args", ()) and (
            error.orig.args[0] == 1062
        ):

            raise HTTPException(
                status_code=409,
                detail="Email already registered"
            ) from None

        raise HTTPException(
            status_code=500,
            detail="Unable to register user"
        ) from None

    except SQLAlchemyError:

        raise HTTPException(
            status_code=500,
            detail="Database operation failed"
        ) from None

    # Registration success response
    return {
        "message": "User registered successfully!",
        "user_id": user_id,
        "full_name": full_name,
        "email": email,
        "status": "Registration successful"
    }
