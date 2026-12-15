
import getpass

from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.auth.security import hash_password
from app.database import SessionLocal


def create_admin():
    print("\nTRUCK STOP NETWORK - ADMIN SETUP\n")

    first_name = input("First name: ").strip()
    last_name = input("Last name: ").strip()
    email = input("Email address: ").strip().lower()
    phone_number = input("Phone number (optional): ").strip() or None

    if not first_name or not last_name or not email:
        print("Error: First name, last name and email are required.")
        return

    password = getpass.getpass("Administrator password: ")
    confirm_password = getpass.getpass("Confirm password: ")

    if password != confirm_password:
        print("Error: Passwords do not match.")
        return

    if len(password) < 12:
        print("Error: Administrator password must be at least 12 characters.")
        return

    db = SessionLocal()

    try:
        with db.begin():
            existing_admin = db.execute(
                text("""
                    SELECT COUNT(*)
                    FROM user_roles ur
                    INNER JOIN roles r
                        ON r.role_id = ur.role_id
                    WHERE r.role_name = 'system_admin'
                """)
            ).scalar_one()

            if existing_admin > 0:
                print("An administrator account already exists.")
                return

            existing_user = db.execute(
                text("""
                    SELECT user_id
                    FROM users
                    WHERE LOWER(email) = :email
                """),
                {"email": email}
            ).first()

            if existing_user:
                print("This email already belongs to an existing account.")
                return

            admin_role = db.execute(
                text("""
                    SELECT role_id
                    FROM roles
                    WHERE role_name = 'system_admin'
                """)
            ).mappings().first()

            if not admin_role:
                print("Error: system_admin role is missing from the database.")
                return

            new_admin = db.execute(
                text("""
                    INSERT INTO users (
                        first_name,
                        last_name,
                        email,
                        phone_number,
                        password_hash,
                        is_active,
                        email_verified
                    )
                    VALUES (
                        :first_name,
                        :last_name,
                        :email,
                        :phone_number,
                        :password_hash,
                        TRUE,
                        TRUE
                    )
                    RETURNING user_id
                """),
                {
                    "first_name": first_name,
                    "last_name": last_name,
                    "email": email,
                    "phone_number": phone_number,
                    "password_hash": hash_password(password)
                }
            ).mappings().one()

            db.execute(
                text("""
                    INSERT INTO user_roles (user_id, role_id)
                    VALUES (:user_id, :role_id)
                """),
                {
                    "user_id": new_admin["user_id"],
                    "role_id": admin_role["role_id"]
                }
            )

        print("\nAdministrator account created successfully.")
        print(f"Administrator ID: {new_admin['user_id']}")
        print(f"Email: {email}")

    except IntegrityError:
        db.rollback()
        print("Error: A database constraint prevented account creation.")

    except Exception as error:
        db.rollback()
        print(f"Administrator setup failed: {error}")

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()
