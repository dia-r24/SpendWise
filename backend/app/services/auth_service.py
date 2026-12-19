from flask_jwt_extended import create_access_token

from app.extensions import db
from app.models.user import RevokedToken, User
from app.utils.errors import APIError
from app.utils.validators import (
    validate_currency,
    validate_email,
    validate_name,
    validate_password,
)


def register_user(data):
    name = validate_name(data.get("name"))
    email = validate_email(data.get("email"))
    password = validate_password(data.get("password"))
    currency = validate_currency(data.get("currency", "INR"))

    existing = User.query.filter_by(email=email).first()
    if existing:
        raise APIError("An account with this email already exists.", 409)

    user = User(name=name, email=email, currency=currency)
    user.set_password(password)
    db.session.add(user)
    db.session.commit()

    token = create_access_token(identity=str(user.id))
    return user, token


def authenticate_user(data):
    email = validate_email(data.get("email"))
    password = data.get("password")
    if not isinstance(password, str) or not password:
        raise APIError("Password is required.", 400)

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        raise APIError("Invalid email or password.", 401)

    token = create_access_token(identity=str(user.id))
    return user, token


def revoke_token(jti):
    if not jti:
        return
    if not RevokedToken.query.filter_by(jti=jti).first():
        db.session.add(RevokedToken(jti=jti))
        db.session.commit()


def is_token_revoked(jti):
    return db.session.query(RevokedToken.id).filter_by(jti=jti).first() is not None


def get_user_by_id(user_id):
    try:
        uid = int(user_id)
    except (TypeError, ValueError):
        raise APIError("Invalid authentication identity.", 401)
    user = db.session.get(User, uid)
    if not user:
        raise APIError("User account not found.", 401)
    return user


def update_profile(user, data):
    if "name" in data:
        user.name = validate_name(data.get("name"))
    if "email" in data:
        new_email = validate_email(data.get("email"))
        if new_email != user.email:
            if User.query.filter_by(email=new_email).first():
                raise APIError("That email address is already in use.", 409)
            user.email = new_email
    if "currency" in data:
        user.currency = validate_currency(data.get("currency"))

    db.session.commit()
    return user


def change_password(user, data):
    current_password = data.get("current_password")
    if not isinstance(current_password, str) or not current_password:
        raise APIError("Current password is required.", 400)
    if not user.check_password(current_password):
        raise APIError("Current password is incorrect.", 400)

    new_password = validate_password(data.get("new_password"), field_name="New password")
    if current_password == new_password:
        raise APIError("New password must be different from your current password.", 400)

    user.set_password(new_password)
    db.session.commit()
