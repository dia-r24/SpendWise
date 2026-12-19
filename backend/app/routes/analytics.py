from flask import Blueprint, Response, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from app.services.analytics_service import (
    export_transactions_csv,
    get_dashboard_data,
    get_date_range_report,
)
from app.services.auth_service import get_user_by_id

analytics_bp = Blueprint("analytics", __name__, url_prefix="/api/analytics")


@analytics_bp.route("/dashboard", methods=["GET"])
@jwt_required()
def dashboard():
    user = get_user_by_id(get_jwt_identity())
    data = get_dashboard_data(
        user.id, request.args.get("month"), request.args.get("year")
    )
    return jsonify(data), 200


@analytics_bp.route("/report", methods=["GET"])
@jwt_required()
def report():
    user = get_user_by_id(get_jwt_identity())
    data = get_date_range_report(
        user.id, request.args.get("start_date"), request.args.get("end_date")
    )
    return jsonify(data), 200


@analytics_bp.route("/export", methods=["GET"])
@jwt_required()
def export_csv():
    user = get_user_by_id(get_jwt_identity())
    csv_content, filename = export_transactions_csv(
        user.id,
        request.args.get("start_date"),
        request.args.get("end_date"),
        request.args.get("type", "all"),
    )
    return Response(
        csv_content,
        status=200,
        mimetype="text/csv",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "X-Content-Type-Options": "nosniff",
        },
    )
