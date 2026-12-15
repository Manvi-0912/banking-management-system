import sys
from .database import SessionLocal
from . import models


def main():
    if len(sys.argv) != 3 or sys.argv[2] not in ("customer", "employee", "admin"):
        print("Usage: python -m app.make_role <email> <customer|employee|admin>")
        return
    email, role = sys.argv[1], sys.argv[2]
    db = SessionLocal()
    user = db.query(models.User).filter(models.User.email == email).first()
    if not user:
        print("No user with that email")
        return
    user.role = role
    db.commit()
    print(f"{email} is now {role}")


if __name__ == "__main__":
    main()