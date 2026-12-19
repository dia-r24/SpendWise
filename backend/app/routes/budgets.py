from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from app.services.auth_service import get_user_by_id
from app.services.budget_service import (
    create_budget,
    delete_budget,
    enrich_budget,
    get_budget,
    list_budgets,
    update_budget,
)
from app.utils.validators import require_json_object

budgets_bp = Blueprint("budgets", __name__, url_prefix="/api/budgets")


@budgets_bp.route("", methods=["GET"])
@jwt_required()
def get_all_budgets():
    user = get_user_by_id(get_jwt_identity())
    result = list_budgets(
        user.id, request.args.get("month"), request.args.get("year")
    )
    return jsonify(result), 200


@budgets_bp.route("", methods=["POST"])
@jwt_required()
def add_budget():
    user = get_user_by_id(get_jwt_identity())
    data = require_json_object(request.get_json(silent=True))
    budget = create_budget(user.id, data)
    return jsonify({"budget": budget}), 201


@budgets_bp.route("/<int:budget_id>", methods=["GET"])
@jwt_required()
def get_single_budget(budget_id):
    user = get_user_by_id(get_jwt_identity())
    budget = get_budget(user.id, budget_id)
    return jsonify({"budget": enrich_budget(budget)}), 200


@budgets_bp.route("/<int:budget_id>", methods=["PUT"])
@jwt_required()
def edit_budget(budget_id):
    user = get_user_by_id(get_jwt_identity())
    data = require_json_object(request.get_json(silent=True))
    budget = update_budget(user.id, budget_id, data)
    return jsonify({"budget": budget}), 200


@budgets_bp.route("/<int:budget_id>", methods=["DELETE"])
@jwt_required()
def remove_budget(budget_id):
    user = get_user_by_id(get_jwt_identity())
    delete_budget(user.id, budget_id)
    return jsonify({"message": "Budget deleted successfully."}), 200
