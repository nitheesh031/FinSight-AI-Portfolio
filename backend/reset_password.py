
from getpass import getpass
from sqlalchemy import text
from database import engine
from auth import hash_password, verify_password


def reset_password():

    user_id = 1

    print("\nFinSight AI - Password Reset\n")

    print("Resetting password for User ID:", user_id)

    password = getpass("Enter new password: ")

    confirm_password = getpass("Confirm new password: ")

    if len(password) < 12:

        print("Password must contain at least 12 characters.")

        return

    if password != confirm_password:

        print("Passwords do not match!")

        return

    hashed_password = hash_password(password)

    if not verify_password(password, hashed_password):

        print("Password verification failed!")

        return

    confirmation = input(
        "Replace existing password for User ID 1? (yes/no): "
    )

    if confirmation.lower().strip() != "yes":

        print("Password reset cancelled.")

        return

    with engine.begin() as connection:

        result = connection.execute(
            text("""
                UPDATE users
                SET password = :password
                WHERE user_id = :user_id
            """),
            {
                "password": hashed_password,
                "user_id": user_id
            }
        )

        if result.rowcount == 0:

            print("User not found!")

            return

    print("\nPassword reset successfully!")

    print("User ID:", user_id)

    print("Password storage: Argon2id")

    print("Existing transactions preserved.")


if __name__ == "__main__":

    reset_password()
