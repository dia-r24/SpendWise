from datetime import date
from calendar import monthrange

from sqlalchemy import func, or_

from app.extensions import db
from app.models.income import Income
from app.utils.errors import APIError
from app.utils.validators import (
    decimal_to_float,
    validate_amount,
    validate_date,
    validate_description,
    validate_income_source,
    validate_month_year,
    validate_optional_date,
    validate_pagination,
)


def list_incomes(user_id, params):
    query = Income.query.filter(Income.user_id == user_id)

    search = (params.get("search") or "").strip()
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            or_(Income.description.ilike(pattern), Income.source.ilike(pattern))
        )

    source = (params.get("source") or "").strip()
    if source and source.lower() != "all":
        query = query.filter(Income.source == validate_income_source(source))

    start_date = validate_optional_date(params.get("start_date"), "Start date")
    end_date = validate_optional_date(params.get("end_date"), "End date")
    if start_date and end_date and start_date > end_date:
        raise APIError("Start date cannot be after end date.", 400)
    if start_date:
        query = query.filter(Income.date >= start_date)
    if end_date:
        query = query.filter(Income.date <= end_date)

    month_param = params.get("month")
    year_param = params.get("year")
    if month_param is not None or year_param is not None:
        today = date.today()
        month, year = validate_month_year(
            month_param if month_param is not None else today.month,
            year_param if year_param is not None else today.year,
        )
        last_day = monthrange(year, month)[1]
        query = query.filter(
            Income.date >= date(year, month, 1),
            Income.date <= date(year, month, last_day),
        )

    total_amount = (
        query.with_entities(func.coalesce(func.sum(Income.amount), 0)).scalar()
    )
    total_count = query.count()

    sort = (params.get("sort") or "date_desc").strip()
    sort_map = {
        "date_desc": (Income.date.desc(), Income.id.desc()),
        "date_asc": (Income.date.asc(), Income.id.asc()),
        "amount_desc": (Income.amount.desc(), Income.id.desc()),
        "amount_asc": (Income.amount.asc(), Income.id.asc()),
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


def get_income_summary(user_id, month_param=None, year_param=None):
    today = date.today()
    month, year = validate_month_year(
        month_param if month_param is not None else today.month,
        year_param if year_param is not None else today.year,
    )
    start_dt = date(year, month, 1)
    end_dt = date(year, month, monthrange(year, month)[1])

    monthly_total = (
        db.session.query(func.coalesce(func.sum(Income.amount), 0))
        .filter(Income.user_id == user_id, Income.date >= start_dt, Income.date <= end_dt)
        .scalar()
    )
    all_time_total = (
        db.session.query(func.coalesce(func.sum(Income.amount), 0))
        .filter(Income.user_id == user_id)
        .scalar()
    )
    by_source_rows = (
        db.session.query(Income.source, func.sum(Income.amount), func.count(Income.id))
        .filter(Income.user_id == user_id, Income.date >= start_dt, Income.date <= end_dt)
        .group_by(Income.source)
        .order_by(func.sum(Income.amount).desc())
        .all()
    )

    monthly_total_f = decimal_to_float(monthly_total)
    by_source = [
        {
            "source": source,
            "amount": decimal_to_float(amount),
            "count": count,
            "percentage": round((decimal_to_float(amount) / monthly_total_f) * 100, 1)
            if monthly_total_f > 0
            else 0.0,
        }
        for source, amount, count in by_source_rows
    ]

    return {
        "month": month,
        "year": year,
        "monthly_total": monthly_total_f,
        "all_time_total": decimal_to_float(all_time_total),
        "by_source": by_source,
    }


def get_income(user_id, income_id):
    income = Income.query.filter_by(id=income_id, user_id=user_id).first()
    if not income:
        raise APIError("Income record not found.", 404)
    return income


def create_income(user_id, data):
    income = Income(
        user_id=user_id,
        amount=validate_amount(data.get("amount")),
        source=validate_income_source(data.get("source")),
        description=validate_description(data.get("description"), required=False),
        date=validate_date(data.get("date")),
    )
    db.session.add(income)
    db.session.commit()
    return income


def update_income(user_id, income_id, data):
    income = get_income(user_id, income_id)
    if "amount" in data:
        income.amount = validate_amount(data.get("amount"))
    if "source" in data:
        income.source = validate_income_source(data.get("source"))
    if "description" in data:
        income.description = validate_description(
            data.get("description"), required=False
        )
    if "date" in data:
        income.date = validate_date(data.get("date"))

    db.session.commit()
    return income


def delete_income(user_id, income_id):
    income = get_income(user_id, income_id)
    db.session.delete(income)
    db.session.commit()
