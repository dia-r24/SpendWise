import re
from datetime import date, datetime
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP

from app.utils.constants import (
    EXPENSE_CATEGORIES,
    INCOME_SOURCES,
    MAX_AMOUNT,
    SUPPORTED_CURRENCIES,
)
from app.utils.errors import APIError

EMAIL_REGEX = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")


def require_json_object(payload):
    if not isinstance(payload, dict):
        raise APIError("Request body must be a valid JSON object.", 400)
    return payload


def validate_name(value, field_name="Name"):
    if not isinstance(value, str):
        raise APIError(f"{field_name} is required.", 400)
    cleaned = value.strip()
    if len(cleaned) < 2:
        raise APIError(f"{field_name} must be at least 2 characters long.", 400)
    if len(cleaned) > 120:
        raise APIError(f"{field_name} must not exceed 120 characters.", 400)
    return cleaned


def validate_email(value):
    if not isinstance(value, str):
        raise APIError("Email address is required.", 400)
    cleaned = value.strip().lower()
    if not cleaned or len(cleaned) > 255 or not EMAIL_REGEX.match(cleaned):
        raise APIError("Please provide a valid email address.", 400)
    return cleaned


def validate_password(value, field_name="Password"):
    if not isinstance(value, str):
        raise APIError(f"{field_name} is required.", 400)
    if len(value) < 8:
        raise APIError(f"{field_name} must be at least 8 characters long.", 400)
    if len(value) > 128:
        raise APIError(f"{field_name} must not exceed 128 characters.", 400)
    has_letter = any(ch.isalpha() for ch in value)
    has_digit = any(ch.isdigit() for ch in value)
    if not (has_letter and has_digit):
        raise APIError(
            f"{field_name} must contain at least one letter and one number.", 400
        )
    return value


def validate_currency(value):
    if not isinstance(value, str):
        raise APIError("Currency must be a valid code.", 400)
    cleaned = value.strip().upper()
    if cleaned not in SUPPORTED_CURRENCIES:
        raise APIError(
            f"Unsupported currency. Choose from: {', '.join(SUPPORTED_CURRENCIES)}.",
            400,
        )
    return cleaned


def validate_amount(value, field_name="Amount"):
    if value is None or isinstance(value, bool):
        raise APIError(f"{field_name} is required.", 400)
    try:
        dec = Decimal(str(value).strip())
    except (InvalidOperation, ValueError, TypeError):
        raise APIError(f"{field_name} must be a valid number.", 400)
    if not dec.is_finite():
        raise APIError(f"{field_name} must be a finite number.", 400)
    if dec <= 0:
        raise APIError(f"{field_name} must be greater than zero.", 400)
    if dec > Decimal(str(MAX_AMOUNT)):
        raise APIError(f"{field_name} must not exceed {MAX_AMOUNT:,.2f}.", 400)
    return dec.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def validate_date(value, field_name="Date"):
    if isinstance(value, date) and not isinstance(value, datetime):
        return value
    if not isinstance(value, str) or not value.strip():
        raise APIError(f"{field_name} is required (YYYY-MM-DD).", 400)
    try:
        return datetime.strptime(value.strip(), "%Y-%m-%d").date()
    except ValueError:
        raise APIError(f"{field_name} must be in YYYY-MM-DD format.", 400)


def validate_optional_date(value, field_name="Date"):
    if value is None or (isinstance(value, str) and not value.strip()):
        return None
    return validate_date(value, field_name)


def validate_expense_category(value):
    if not isinstance(value, str):
        raise APIError("Expense category is required.", 400)
    cleaned = value.strip()
    if cleaned not in EXPENSE_CATEGORIES:
        raise APIError(
            f"Invalid category. Choose from: {', '.join(EXPENSE_CATEGORIES)}.", 400
        )
    return cleaned


def validate_income_source(value):
    if not isinstance(value, str):
        raise APIError("Income source is required.", 400)
    cleaned = value.strip()
    if cleaned not in INCOME_SOURCES:
        raise APIError(
            f"Invalid income source. Choose from: {', '.join(INCOME_SOURCES)}.", 400
        )
    return cleaned


def validate_description(value, required=True, max_length=255):
    if value is None:
        if required:
            raise APIError("Description is required.", 400)
        return ""
    if not isinstance(value, str):
        raise APIError("Description must be text.", 400)
    cleaned = value.strip()
    if required and not cleaned:
        raise APIError("Description cannot be empty.", 400)
    if len(cleaned) > max_length:
        raise APIError(f"Description must not exceed {max_length} characters.", 400)
    return cleaned


def validate_month_year(month_value, year_value):
    try:
        month = int(month_value)
    except (TypeError, ValueError):
        raise APIError("Month must be an integer between 1 and 12.", 400)
    try:
        year = int(year_value)
    except (TypeError, ValueError):
        raise APIError("Year must be an integer between 2000 and 2100.", 400)
    if month < 1 or month > 12:
        raise APIError("Month must be between 1 and 12.", 400)
    if year < 2000 or year > 2100:
        raise APIError("Year must be between 2000 and 2100.", 400)
    return month, year


def validate_pagination(page_value, per_page_value, default_per_page=20, max_per_page=100):
    try:
        page = int(page_value) if page_value is not None else 1
    except (TypeError, ValueError):
        raise APIError("Page must be a positive integer.", 400)
    try:
        per_page = int(per_page_value) if per_page_value is not None else default_per_page
    except (TypeError, ValueError):
        raise APIError("per_page must be a positive integer.", 400)
    if page < 1:
        raise APIError("Page must be at least 1.", 400)
    if per_page < 1 or per_page > max_per_page:
        raise APIError(f"per_page must be between 1 and {max_per_page}.", 400)
    return page, per_page


def sanitize_csv_cell(value):
    """Mitigate CSV formula injection for text values exported to spreadsheets."""
    if not isinstance(value, str):
        return value
    if value and value[0] in ("=", "+", "-", "@", "\t", "\r"):
        return f"'{value}"
    return value


def decimal_to_float(value):
    if value is None:
        return 0.0
    return float(Decimal(str(value)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))
