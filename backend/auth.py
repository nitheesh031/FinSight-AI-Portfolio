import secrets

from argon2 import PasswordHasher
from argon2.exceptions import (
    VerificationError,
    InvalidHashError
)


# Create Argon2 password hasher
password_hasher = PasswordHasher()


# Convert password into secure hash
def hash_password(password: str) -> str:

    return password_hasher.hash(password)


# Verify password during login
def verify_password(
    plain_password: str,
    hashed_password: str
) -> bool:

    try:

        return password_hasher.verify(
            hashed_password,
            plain_password
        )

    except (VerificationError, InvalidHashError):

        return False


# Test password hashing
if __name__ == "__main__":

    test_password = secrets.token_urlsafe(24)

    hashed = hash_password(test_password)

    print("\nFinSight AI - Password Security Test\n")

    print("Password hashed successfully!")

    print(
        "Correct password verification:",
        verify_password(test_password, hashed)
    )

    print(
        "Wrong password verification:",
        verify_password("WrongPassword", hashed)
    )

    print(
        "Argon2id format:",
        hashed.startswith("$argon2id$")
    )