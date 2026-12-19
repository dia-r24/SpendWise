from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt, get_jwt_identity, jwt_required

from app.services.auth_service import (
    authenticate_user,
    get_user_by_id,
    register_user,
    revoke_token,
)
from app.utils.validators import require_json_object

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.route("/register", methods=["POST"])
def register():
    data = require_json_object(request.get_json(silent=True))
    user, token = register_user(data)
    return jsonify({"user": user.to_dict(), "access_token": token}), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    data = require_json_object(request.get_json(silent=True))
    user, token = authenticate_user(data)
    return jsonify({"user": user.to_dict(), "access_token": token}), 200


@auth_bp.route("/logout", methods=["POST"])
@jwt_required()
def logout():
    jti = get_jwt().get("jti")
    revoke_token(jti)
    return jsonify({"message": "Logged out successfully."}), 200


@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def me():
    user = get_user_by_id(get_jwt_identity())
    return jsonify({"user": user.to_dict()}), 200
