from sqlalchemy import func, or_

from app.extensions import db
from app.models.expense import Expense
from app.utils.errors import APIError
from app.utils.validators import (
    decimal_to_float,
    validate_amount,
    validate_date,
    validate_description,
    validate_expense_category,
    validate_optional_date,
    validate_pagination,
)


def list_expenses(user_id, params):
    query = Expense.query.filter(Expense.user_id == user_id)

    search = (params.get("search") or "").strip()
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            or_(Expense.description.ilike(pattern), Expense.category.ilike(pattern))
        )

    category = (params.get("category") or "").strip()
    if category and category.lower() != "all":
        query = query.filter(Expense.category == validate_expense_category(category))

    start_date = validate_optional_date(params.get("start_date"), "Start date")
    end_date = validate_optional_date(params.get("end_date"), "End date")
    if start_date and end_date and start_date > end_date:
        raise APIError("Start date cannot be after end date.", 400)
    if start_date:
        query = query.filter(Expense.date >= start_date)
    if end_date:
        query = query.filter(Expense.date <= end_date)

    total_amount = (
        query.with_entities(func.coalesce(func.sum(Expense.amount), 0)).scalar()
    )
    total_count = query.count()

    sort = (params.get("sort") or "date_desc").strip()
    sort_map = {
        "date_desc": (Expense.date.desc(), Expense.id.desc()),
        "date_asc": (Expense.date.asc(), Expense.id.asc()),
        "amount_desc": (Expense.amount.desc(), Expense.id.desc()),
        "amount_asc": (Expense.amount.asc(), Expense.id.asc()),
    }
    order_by = sort_map.get(sort, sort_map["date_desc"])

    page, per_page = validate_pagination(params.get("page"), params.get("per_page"))
    items = (
        query.order_by(*order_by)
        .offset((page - 1) * per_page)
        .limit(per_page)
        .all()
    )
    pages = max(1, (total_count + per_page - 1) // per_page)

    return {
        "items": [item.to_dict() for item in items],
        "total": total_count,
        "page": page,
        "per_page": per_page,
        "pages": pages,
        "summary": {
            "total_amount": decimal_to_float(total_amount),
            "count": total_count,
        },
    }


def get_expense(user_id, expense_id):
    expense = Expense.query.filter_by(id=expense_id, user_id=user_id).first()
    if not expense:
        raise APIError("Expense not found.", 404)
    return expense


def create_expense(user_id, data):
    expense = Expense(
        user_id=user_id,
        amount=validate_amount(data.get("amount")),
        category=validate_expense_category(data.get("category")),
        description=validate_description(data.get("description"), required=True),
        date=validate_date(data.get("date")),
    )
    db.session.add(expense)
    db.session.commit()
    return expense


def update_expense(user_id, expense_id, data):
    expense = get_expense(user_id, expense_id)
    if "amount" in data:
        expense.amount = validate_amount(data.get("amount"))
    if "category" in data:
        expense.category = validate_expense_category(data.get("category"))
    if "description" in data:
        expense.description = validate_description(
            data.get("description"), required=True
        )
    if "date" in data:
        expense.date = validate_date(data.get("date"))

    db.session.commit()
    return expense


def delete_expense(user_id, expense_id):
    expense = get_expense(user_id, expense_id)
    db.session.delete(expense)
    db.session.commit()
