from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from app.services.auth_service import get_user_by_id
from app.services.expense_service import (
    create_expense,
    delete_expense,
    get_expense,
    list_expenses,
    update_expense,
)
from app.utils.validators import require_json_object

expenses_bp = Blueprint("expenses", __name__, url_prefix="/api/expenses")


@expenses_bp.route("", methods=["GET"])
@jwt_required()
def get_all_expenses():
    user = get_user_by_id(get_jwt_identity())
    result = list_expenses(user.id, request.args)
    return jsonify(result), 200


@expenses_bp.route("", methods=["POST"])
@jwt_required()
def add_expense():
    user = get_user_by_id(get_jwt_identity())
    data = require_json_object(request.get_json(silent=True))
    expense = create_expense(user.id, data)
    return jsonify({"expense": expense.to_dict()}), 201


@expenses_bp.route("/<int:expense_id>", methods=["GET"])
@jwt_required()
def get_single_expense(expense_id):
    user = get_user_by_id(get_jwt_identity())
    expense = get_expense(user.id, expense_id)
    return jsonify({"expense": expense.to_dict()}), 200


@expenses_bp.route("/<int:expense_id>", methods=["PUT"])
@jwt_required()
def edit_expense(expense_id):
    user = get_user_by_id(get_jwt_identity())
    data = require_json_object(request.get_json(silent=True))
    expense = update_expense(user.id, expense_id, data)
    return jsonify({"expense": expense.to_dict()}), 200


@expenses_bp.route("/<int:expense_id>", methods=["DELETE"])
@jwt_required()
def remove_expense(expense_id):
    user = get_user_by_id(get_jwt_identity())
    delete_expense(user.id, expense_id)
    return jsonify({"message": "Expense deleted successfully."}), 200
