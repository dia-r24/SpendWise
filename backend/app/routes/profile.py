from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from app.services.auth_service import change_password, get_user_by_id, update_profile
from app.utils.validators import require_json_object

profile_bp = Blueprint("profile", __name__, url_prefix="/api/profile")


@profile_bp.route("", methods=["GET"])
@jwt_required()
def get_profile():
    user = get_user_by_id(get_jwt_identity())
    return jsonify({"user": user.to_dict()}), 200


@profile_bp.route("", methods=["PUT"])
@jwt_required()
def edit_profile():
    user = get_user_by_id(get_jwt_identity())
    data = require_json_object(request.get_json(silent=True))
    updated = update_profile(user, data)
    return jsonify({"user": updated.to_dict(), "message": "Profile updated successfully."}), 200


@profile_bp.route("/password", methods=["PUT"])
@jwt_required()
def edit_password():
    user = get_user_by_id(get_jwt_identity())
    data = require_json_object(request.get_json(silent=True))
    change_password(user, data)
    return jsonify({"message": "Password changed successfully."}), 200
