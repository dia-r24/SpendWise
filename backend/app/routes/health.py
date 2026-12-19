from datetime import datetime, timezone

from flask import Blueprint, jsonify
from sqlalchemy import text

from app.extensions import db

health_bp = Blueprint("health", __name__, url_prefix="/api")


@health_bp.route("/health", methods=["GET"])
def health_check():
    db_status = "connected"
    http_status = 200
    try:
        db.session.execute(text("SELECT 1"))
    except Exception:
        db_status = "disconnected"
        http_status = 503

    return (
        jsonify(
            {
                "status": "ok" if http_status == 200 else "degraded",
                "service": "expense-budget-tracker-api",
                "database": db_status,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            }
        ),
        http_status,
    )
