import csv
import io
from calendar import month_abbr, monthrange
from datetime import date, timedelta
from decimal import Decimal

from sqlalchemy import func

from app.extensions import db
from app.models.expense import Expense
from app.models.income import Income
from app.services.budget_service import list_budgets
from app.utils.errors import APIError
from app.utils.validators import (
    decimal_to_float,
    sanitize_csv_cell,
    validate_month_year,
    validate_optional_date,
)


def _month_bounds(year, month):
    return date(year, month, 1), date(year, month, monthrange(year, month)[1])


def _shift_months(year, month, delta):
    total = year * 12 + (month - 1) + delta
    return total // 12, (total % 12) + 1


def _monthly_totals(user_id, year, month):
    start_dt, end_dt = _month_bounds(year, month)
    income_sum = (
        db.session.query(func.coalesce(func.sum(Income.amount), 0))
        .filter(Income.user_id == user_id, Income.date >= start_dt, Income.date <= end_dt)
        .scalar()
    )
    expense_sum = (
        db.session.query(func.coalesce(func.sum(Expense.amount), 0))
        .filter(
            Expense.user_id == user_id, Expense.date >= start_dt, Expense.date <= end_dt
        )
        .scalar()
    )
    return Decimal(str(income_sum or 0)), Decimal(str(expense_sum or 0))


def get_dashboard_data(user_id, month_param=None, year_param=None):
    today = date.today()
    month, year = validate_month_year(
        month_param if month_param is not None else today.month,
        year_param if year_param is not None else today.year,
    )
    start_dt, end_dt = _month_bounds(year, month)

    # Selected month totals
    month_income_dec, month_expense_dec = _monthly_totals(user_id, year, month)
    month_income = decimal_to_float(month_income_dec)
    month_expense = decimal_to_float(month_expense_dec)
    month_savings = decimal_to_float(month_income_dec - month_expense_dec)

    # All-time totals for current balance & cumulative savings
    total_income_dec = Decimal(
        str(
            db.session.query(func.coalesce(func.sum(Income.amount), 0))
            .filter(Income.user_id == user_id)
            .scalar()
            or 0
        )
    )
    total_expense_dec = Decimal(
        str(
            db.session.query(func.coalesce(func.sum(Expense.amount), 0))
            .filter(Expense.user_id == user_id)
            .scalar()
            or 0
        )
    )
    total_income = decimal_to_float(total_income_dec)
    total_expense = decimal_to_float(total_expense_dec)
    current_balance = decimal_to_float(total_income_dec - total_expense_dec)

    # Budget overview (uses safe non-double-counted logic)
    budget_data = list_budgets(user_id, month, year)
    budget_summary = budget_data["summary"]

    # Last 6 months income vs expenses + spending trend
    monthly_series = []
    for offset in range(-5, 1):
        y, m = _shift_months(year, month, offset)
        inc_d, exp_d = _monthly_totals(user_id, y, m)
        inc_f = decimal_to_float(inc_d)
        exp_f = decimal_to_float(exp_d)
        monthly_series.append(
            {
                "month": m,
                "year": y,
                "label": f"{month_abbr[m]} {str(y)[2:]}",
                "income": inc_f,
                "expenses": exp_f,
                "savings": decimal_to_float(inc_d - exp_d),
            }
        )

    # Category-wise expenses for selected month
    cat_rows = (
        db.session.query(Expense.category, func.sum(Expense.amount), func.count(Expense.id))
        .filter(
            Expense.user_id == user_id,
            Expense.date >= start_dt,
            Expense.date <= end_dt,
        )
        .group_by(Expense.category)
        .order_by(func.sum(Expense.amount).desc())
        .all()
    )
    category_breakdown = [
        {
            "category": cat,
            "amount": decimal_to_float(amt),
            "count": cnt,
            "percentage": round((decimal_to_float(amt) / month_expense) * 100, 1)
            if month_expense > 0
            else 0.0,
        }
        for cat, amt, cnt in cat_rows
    ]

    # Recent transactions (combined expenses and income, latest 8)
    recent_expenses = (
        Expense.query.filter_by(user_id=user_id)
        .order_by(Expense.date.desc(), Expense.id.desc())
        .limit(8)
        .all()
    )
    recent_incomes = (
        Income.query.filter_by(user_id=user_id)
        .order_by(Income.date.desc(), Income.id.desc())
        .limit(8)
        .all()
    )
    combined = []
    for e in recent_expenses:
        combined.append(
            {
                "id": f"exp-{e.id}",
                "record_id": e.id,
                "type": "expense",
                "description": e.description,
                "category": e.category,
                "amount": decimal_to_float(e.amount),
                "date": e.date.isoformat(),
                "created_at": e.created_at.isoformat() if e.created_at else "",
            }
        )
    for i in recent_incomes:
        combined.append(
            {
                "id": f"inc-{i.id}",
                "record_id": i.id,
                "type": "income",
                "description": i.description or i.source,
                "category": i.source,
                "amount": decimal_to_float(i.amount),
                "date": i.date.isoformat(),
                "created_at": i.created_at.isoformat() if i.created_at else "",
            }
        )
    combined.sort(key=lambda item: (item["date"], item["created_at"]), reverse=True)

    return {
        "period": {"month": month, "year": year, "label": f"{month_abbr[month]} {year}"},
        "cards": {
            "total_income": total_income,
            "total_expenses": total_expense,
            "current_balance": current_balance,
            "monthly_income": month_income,
            "monthly_expenses": month_expense,
            "monthly_budget": budget_summary["effective_budget"],
            "budget_source": budget_summary["budget_source"],
            "remaining_budget": budget_summary["remaining"],
            "total_savings": current_balance,
            "monthly_savings": month_savings,
            "savings_rate": round((month_savings / month_income) * 100, 1)
            if month_income > 0
            else 0.0,
        },
        "budget_warnings": budget_data["warnings"],
        "recent_transactions": combined[:8],
        "monthly_income_vs_expense": monthly_series,
        "spending_trend": [
            {"label": p["label"], "expenses": p["expenses"], "savings": p["savings"]}
            for p in monthly_series
        ],
        "category_breakdown": category_breakdown,
    }


def get_date_range_report(user_id, start_param=None, end_param=None):
    today = date.today()
    end_date = validate_optional_date(end_param, "End date") or today
    start_date = validate_optional_date(start_param, "Start date") or (
        end_date - timedelta(days=90)
    )
    if start_date > end_date:
        raise APIError("Start date cannot be after end date.", 400)

    expenses = (
        Expense.query.filter(
            Expense.user_id == user_id,
            Expense.date >= start_date,
            Expense.date <= end_date,
        )
        .order_by(Expense.date.asc(), Expense.id.asc())
        .all()
    )
    incomes = (
        Income.query.filter(
            Income.user_id == user_id,
            Income.date >= start_date,
            Income.date <= end_date,
        )
        .order_by(Income.date.asc(), Income.id.asc())
        .all()
    )

    total_exp_dec = sum((Decimal(str(e.amount)) for e in expenses), Decimal("0.00"))
    total_inc_dec = sum((Decimal(str(i.amount)) for i in incomes), Decimal("0.00"))
    savings_dec = total_inc_dec - total_exp_dec

    total_expenses = decimal_to_float(total_exp_dec)
    total_income = decimal_to_float(total_inc_dec)
    net_savings = decimal_to_float(savings_dec)
    savings_rate = (
        round((net_savings / total_income) * 100, 1) if total_income > 0 else 0.0
    )

    # Category breakdown
    cat_map = {}
    for e in expenses:
        entry = cat_map.setdefault(e.category, {"amount": Decimal("0.00"), "count": 0})
        entry["amount"] += Decimal(str(e.amount))
        entry["count"] += 1
    category_breakdown = sorted(
        [
            {
                "category": cat,
                "amount": decimal_to_float(vals["amount"]),
                "count": vals["count"],
                "percentage": round(
                    (decimal_to_float(vals["amount"]) / total_expenses) * 100, 1
                )
                if total_expenses > 0
                else 0.0,
            }
            for cat, vals in cat_map.items()
        ],
        key=lambda x: x["amount"],
        reverse=True,
    )

    # Income source breakdown
    src_map = {}
    for i in incomes:
        entry = src_map.setdefault(i.source, {"amount": Decimal("0.00"), "count": 0})
        entry["amount"] += Decimal(str(i.amount))
        entry["count"] += 1
    income_breakdown = sorted(
        [
            {
                "source": src,
                "amount": decimal_to_float(vals["amount"]),
                "count": vals["count"],
                "percentage": round(
                    (decimal_to_float(vals["amount"]) / total_income) * 100, 1
                )
                if total_income > 0
                else 0.0,
            }
            for src, vals in src_map.items()
        ],
        key=lambda x: x["amount"],
        reverse=True,
    )

    # Monthly breakdown covering every month in range
    month_buckets = {}
    y, m = start_date.year, start_date.month
    while (y, m) <= (end_date.year, end_date.month):
        month_buckets[(y, m)] = {
            "year": y,
            "month": m,
            "label": f"{month_abbr[m]} {y}",
            "income": Decimal("0.00"),
            "expenses": Decimal("0.00"),
        }
        y, m = _shift_months(y, m, 1)

    for i in incomes:
        key = (i.date.year, i.date.month)
        if key in month_buckets:
            month_buckets[key]["income"] += Decimal(str(i.amount))
    for e in expenses:
        key = (e.date.year, e.date.month)
        if key in month_buckets:
            month_buckets[key]["expenses"] += Decimal(str(e.amount))

    monthly_breakdown = [
        {
            "year": b["year"],
            "month": b["month"],
            "label": b["label"],
            "income": decimal_to_float(b["income"]),
            "expenses": decimal_to_float(b["expenses"]),
            "savings": decimal_to_float(b["income"] - b["expenses"]),
        }
        for b in month_buckets.values()
    ]

    days_count = max(1, (end_date - start_date).days + 1)

    return {
        "start_date": start_date.isoformat(),
        "end_date": end_date.isoformat(),
        "summary": {
            "total_income": total_income,
            "total_expenses": total_expenses,
            "net_savings": net_savings,
            "savings_rate": savings_rate,
            "transaction_count": len(expenses) + len(incomes),
            "expense_count": len(expenses),
            "income_count": len(incomes),
            "avg_daily_expense": decimal_to_float(total_exp_dec / Decimal(days_count)),
        },
        "category_breakdown": category_breakdown,
        "income_breakdown": income_breakdown,
        "monthly_breakdown": monthly_breakdown,
    }


def export_transactions_csv(user_id, start_param=None, end_param=None, tx_type="all"):
    tx_type = (tx_type or "all").strip().lower()
    if tx_type not in ("all", "expenses", "income"):
        raise APIError("Export type must be one of: all, expenses, income.", 400)

    start_date = validate_optional_date(start_param, "Start date")
    end_date = validate_optional_date(end_param, "End date")
    if start_date and end_date and start_date > end_date:
        raise APIError("Start date cannot be after end date.", 400)

    rows = []

    if tx_type in ("all", "expenses"):
        exp_q = Expense.query.filter(Expense.user_id == user_id)
        if start_date:
            exp_q = exp_q.filter(Expense.date >= start_date)
        if end_date:
            exp_q = exp_q.filter(Expense.date <= end_date)
        for e in exp_q.all():
            rows.append(
                (
                    e.date.isoformat(),
                    "Expense",
                    e.category,
                    e.description,
                    f"{decimal_to_float(e.amount):.2f}",
                )
            )

    if tx_type in ("all", "income"):
        inc_q = Income.query.filter(Income.user_id == user_id)
        if start_date:
            inc_q = inc_q.filter(Income.date >= start_date)
        if end_date:
            inc_q = inc_q.filter(Income.date <= end_date)
        for i in inc_q.all():
            rows.append(
                (
                    i.date.isoformat(),
                    "Income",
                    i.source,
                    i.description,
                    f"{decimal_to_float(i.amount):.2f}",
                )
            )

    rows.sort(key=lambda r: (r[0], r[1]), reverse=True)

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Date", "Type", "Category / Source", "Description", "Amount"])
    for date_str, kind, cat, desc, amt in rows:
        writer.writerow(
            [
                date_str,
                kind,
                sanitize_csv_cell(cat),
                sanitize_csv_cell(desc),
                amt,
            ]
        )

    suffix = f"{start_date.isoformat()}_to_{end_date.isoformat()}" if start_date and end_date else "all"
    filename = f"transactions_{tx_type}_{suffix}.csv"
    return output.getvalue(), filename
