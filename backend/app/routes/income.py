from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from app.services.auth_service import get_user_by_id
from app.services.income_service import (
    create_income,
    delete_income,
    get_income,
    get_income_summary,
    list_incomes,
    update_income,
)
from app.utils.validators import require_json_object

income_bp = Blueprint("income", __name__, url_prefix="/api/income")


@income_bp.route("", methods=["GET"])
@jwt_required()
def get_all_income():
    user = get_user_by_id(get_jwt_identity())
    result = list_incomes(user.id, request.args)
    return jsonify(result), 200


@income_bp.route("/summary", methods=["GET"])
@jwt_required()
def income_summary():
    user = get_user_by_id(get_jwt_identity())
    result = get_income_summary(
        user.id, request.args.get("month"), request.args.get("year")
    )
    return jsonify(result), 200


@income_bp.route("", methods=["POST"])
@jwt_required()
def add_income():
    user = get_user_by_id(get_jwt_identity())
    data = require_json_object(request.get_json(silent=True))
    income = create_income(user.id, data)
    return jsonify({"income": income.to_dict()}), 201


@income_bp.route("/<int:income_id>", methods=["GET"])
@jwt_required()
def get_single_income(income_id):
    user = get_user_by_id(get_jwt_identity())
    income = get_income(user.id, income_id)
    return jsonify({"income": income.to_dict()}), 200


@income_bp.route("/<int:income_id>", methods=["PUT"])
@jwt_required()
def edit_income(income_id):
    user = get_user_by_id(get_jwt_identity())
    data = require_json_object(request.get_json(silent=True))
    income = update_income(user.id, income_id, data)
    return jsonify({"income": income.to_dict()}), 200


@income_bp.route("/<int:income_id>", methods=["DELETE"])
@jwt_required()
def remove_income(income_id):
    user = get_user_by_id(get_jwt_identity())
    delete_income(user.id, income_id)
    return jsonify({"message": "Income record deleted successfully."}), 200
