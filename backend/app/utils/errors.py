from flask import jsonify


class APIError(Exception):
    """Structured application error that translates cleanly to a JSON response."""

    def __init__(self, message, status_code=400, errors=None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.errors = errors


def register_error_handlers(app, jwt_manager):
    @app.errorhandler(APIError)
    def handle_api_error(err):
        payload = {"error": err.message}
        if err.errors:
            payload["details"] = err.errors
        return jsonify(payload), err.status_code

    @app.errorhandler(400)
    def handle_bad_request(_err):
        return jsonify({"error": "Invalid request."}), 400

    @app.errorhandler(404)
    def handle_not_found(_err):
        return jsonify({"error": "Resource not found."}), 404

    @app.errorhandler(405)
    def handle_method_not_allowed(_err):
        return jsonify({"error": "Method not allowed."}), 405

    @app.errorhandler(500)
    def handle_internal_error(_err):
        return jsonify({"error": "An unexpected server error occurred."}), 500

    @jwt_manager.unauthorized_loader
    def handle_missing_token(_reason):
        return jsonify({"error": "Authentication required."}), 401

    @jwt_manager.invalid_token_loader
    def handle_invalid_token(_reason):
        return jsonify({"error": "Invalid authentication token."}), 401

    @jwt_manager.expired_token_loader
    def handle_expired_token(_jwt_header, _jwt_payload):
        return jsonify({"error": "Session expired. Please log in again."}), 401

    @jwt_manager.revoked_token_loader
    def handle_revoked_token(_jwt_header, _jwt_payload):
        return jsonify({"error": "Token has been revoked. Please log in again."}), 401
