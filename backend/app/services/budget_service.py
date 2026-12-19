from calendar import monthrange
from datetime import date
from decimal import Decimal, ROUND_HALF_UP

from sqlalchemy import func

from app.extensions import db
from app.models.budget import Budget
from app.models.expense import Expense
from app.utils.constants import BUDGET_EXCEEDED_THRESHOLD, BUDGET_WARNING_THRESHOLD
from app.utils.errors import APIError
from app.utils.validators import (
    decimal_to_float,
    validate_amount,
    validate_expense_category,
    validate_month_year,
)


def _month_bounds(month, year):
    return date(year, month, 1), date(year, month, monthrange(year, month)[1])


def _get_spent_for_period(user_id, month, year, category=None):
    start_dt, end_dt = _month_bounds(month, year)
    query = db.session.query(func.coalesce(func.sum(Expense.amount), 0)).filter(
        Expense.user_id == user_id,
        Expense.date >= start_dt,
        Expense.date <= end_dt,
    )
    if category is not None:
        query = query.filter(Expense.category == category)
    return Decimal(str(query.scalar() or 0)).quantize(
        Decimal("0.01"), rounding=ROUND_HALF_UP
    )


def enrich_budget(budget, spent_decimal=None):
    if spent_decimal is None:
        spent_decimal = _get_spent_for_period(
            budget.user_id, budget.month, budget.year, budget.category
        )
    limit_decimal = Decimal(str(budget.amount)).quantize(
        Decimal("0.01"), rounding=ROUND_HALF_UP
    )
    remaining_decimal = (limit_decimal - spent_decimal).quantize(
        Decimal("0.01"), rounding=ROUND_HALF_UP
    )
    percentage = (
        float((spent_decimal / limit_decimal) * Decimal("100"))
        if limit_decimal > 0
        else 0.0
    )
    percentage_rounded = round(percentage, 1)

    if percentage_rounded >= BUDGET_EXCEEDED_THRESHOLD:
        status = "exceeded"
        warning_message = (
            f"Budget exceeded! You have spent {percentage_rounded:.1f}% of your "
            f"{budget.category or 'overall monthly'} budget."
        )
    elif percentage_rounded >= BUDGET_WARNING_THRESHOLD:
        status = "warning"
        warning_message = (
            f"Approaching limit! You have used {percentage_rounded:.1f}% of your "
            f"{budget.category or 'overall monthly'} budget."
        )
    else:
        status = "normal"
        warning_message = None

    data = budget.to_dict()
    data.update(
        {
            "spent": decimal_to_float(spent_decimal),
            "remaining": decimal_to_float(remaining_decimal),
            "percentage": percentage_rounded,
            "progress_bar_percentage": min(percentage_rounded, 100.0),
            "status": status,
            "warning_message": warning_message,
        }
    )
    return data


def _find_duplicate_budget(user_id, month, year, category, exclude_id=None):
    query = Budget.query.filter_by(user_id=user_id, month=month, year=year)
    if category is None:
        query = query.filter(Budget.category.is_(None))
    else:
        query = query.filter(Budget.category == category)
    if exclude_id is not None:
        query = query.filter(Budget.id != exclude_id)
    return query.first()


def list_budgets(user_id, month_param=None, year_param=None):
    today = date.today()
    month, year = validate_month_year(
        month_param if month_param is not None else today.month,
        year_param if year_param is not None else today.year,
    )

    budgets = (
        Budget.query.filter_by(user_id=user_id, month=month, year=year)
        .order_by(Budget.category.is_(None).desc(), Budget.category.asc())
        .all()
    )

    start_dt, end_dt = _month_bounds(month, year)
    total_month_spent = Decimal(
        str(
            db.session.query(func.coalesce(func.sum(Expense.amount), 0))
            .filter(
                Expense.user_id == user_id,
                Expense.date >= start_dt,
                Expense.date <= end_dt,
            )
            .scalar()
            or 0
        )
    ).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    spent_by_category_rows = (
        db.session.query(Expense.category, func.sum(Expense.amount))
        .filter(
            Expense.user_id == user_id,
            Expense.date >= start_dt,
            Expense.date <= end_dt,
        )
        .group_by(Expense.category)
        .all()
    )
    spent_by_category = {
        cat: Decimal(str(amt)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        for cat, amt in spent_by_category_rows
    }

    overall_item = None
    category_items = []
    warnings = []
    category_budget_total = Decimal("0.00")

    for budget in budgets:
        spent = (
            total_month_spent
            if budget.category is None
            else spent_by_category.get(budget.category, Decimal("0.00"))
        )
        enriched = enrich_budget(budget, spent)
        if budget.category is None:
            overall_item = enriched
        else:
            category_items.append(enriched)
            category_budget_total += Decimal(str(budget.amount))
        if enriched["status"] in ("warning", "exceeded"):
            warnings.append(
                {
                    "budget_id": enriched["id"],
                    "category": enriched["category"] or "Overall Monthly",
                    "status": enriched["status"],
                    "percentage": enriched["percentage"],
                    "message": enriched["warning_message"],
                }
            )

    # Prevent double-counting overall + category budgets:
    # When an overall monthly budget exists, it is the authoritative monthly budget.
    # Otherwise fall back to the sum of category budgets for that month.
    if overall_item is not None:
        effective_budget = Decimal(str(overall_item["amount"]))
        budget_source = "overall"
    elif category_items:
        effective_budget = category_budget_total.quantize(
            Decimal("0.01"), rounding=ROUND_HALF_UP
        )
        budget_source = "category_sum"
    else:
        effective_budget = Decimal("0.00")
        budget_source = "none"

    remaining = (effective_budget - total_month_spent).quantize(
        Decimal("0.01"), rounding=ROUND_HALF_UP
    )
    unallocated = (
        (Decimal(str(overall_item["amount"])) - category_budget_total).quantize(
            Decimal("0.01"), rounding=ROUND_HALF_UP
        )
        if overall_item is not None
        else None
    )

    return {
        "month": month,
        "year": year,
        "overall": overall_item,
        "categories": category_items,
        "items": ([overall_item] if overall_item else []) + category_items,
        "warnings": warnings,
        "summary": {
            "effective_budget": decimal_to_float(effective_budget),
            "budget_source": budget_source,
            "total_spent": decimal_to_float(total_month_spent),
            "remaining": decimal_to_float(remaining),
            "category_budgets_total": decimal_to_float(category_budget_total),
            "unallocated_from_overall": decimal_to_float(unallocated)
            if unallocated is not None
            else None,
            "over_allocated": bool(unallocated is not None and unallocated < 0),
        },
    }


def get_budget(user_id, budget_id):
    budget = Budget.query.filter_by(id=budget_id, user_id=user_id).first()
    if not budget:
        raise APIError("Budget not found.", 404)
    return budget


def _parse_optional_category(value):
    if value is None or (isinstance(value, str) and value.strip() in ("", "overall", "Overall")):
        return None
    return validate_expense_category(value)


def create_budget(user_id, data):
    month, year = validate_month_year(data.get("month"), data.get("year"))
    category = _parse_optional_category(data.get("category"))
    amount = validate_amount(data.get("amount"), field_name="Budget amount")

    if _find_duplicate_budget(user_id, month, year, category):
        label = f"'{category}'" if category else "overall monthly"
        raise APIError(
            f"A {label} budget already exists for {month:02d}/{year}. Please update it instead.",
            409,
        )

    budget = Budget(
        user_id=user_id,
        month=month,
        year=year,
        category=category,
        amount=amount,
    )
    db.session.add(budget)
    db.session.commit()
    return enrich_budget(budget)


def update_budget(user_id, budget_id, data):
    budget = get_budget(user_id, budget_id)

    new_month = budget.month
    new_year = budget.year
    if "month" in data or "year" in data:
        new_month, new_year = validate_month_year(
            data.get("month", budget.month), data.get("year", budget.year)
        )

    new_category = (
        _parse_optional_category(data.get("category"))
        if "category" in data
        else budget.category
    )

    if (new_month, new_year, new_category) != (
        budget.month,
        budget.year,
        budget.category,
    ):
        if _find_duplicate_budget(
            user_id, new_month, new_year, new_category, exclude_id=budget.id
        ):
            label = f"'{new_category}'" if new_category else "overall monthly"
            raise APIError(
                f"A {label} budget already exists for {new_month:02d}/{new_year}.",
                409,
            )

    budget.month = new_month
    budget.year = new_year
    budget.category = new_category
    if "amount" in data:
        budget.amount = validate_amount(data.get("amount"), field_name="Budget amount")

    db.session.commit()
    return enrich_budget(budget)


def delete_budget(user_id, budget_id):
    budget = get_budget(user_id, budget_id)
    db.session.delete(budget)
    db.session.commit()
