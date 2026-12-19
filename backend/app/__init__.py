import os
from pathlib import Path

from flask import Flask

from app.config import CONFIG_MAP
from app.extensions import cors, db, jwt, migrate
from app.utils.errors import register_error_handlers


def create_app(config_name=None):
    if config_name is None:
        config_name = os.environ.get("FLASK_ENV", "development").lower()

    config_cls = CONFIG_MAP.get(config_name, CONFIG_MAP["development"])

    app = Flask(__name__, instance_relative_config=True)
    app.config.from_object(config_cls)

    if config_name != "testing":
        if not app.config.get("JWT_SECRET_KEY"):
            raise RuntimeError(
                "JWT_SECRET_KEY environment variable must be set. Copy backend/.env.example to backend/.env and configure strong secrets."
            )
        if not app.config.get("SECRET_KEY"):
            raise RuntimeError(
                "SECRET_KEY environment variable must be set. Copy backend/.env.example to backend/.env and configure strong secrets."
            )

    # Ensure instance folder exists for SQLite database
    Path(app.instance_path).mkdir(parents=True, exist_ok=True)

    # Initialize extensions
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    cors.init_app(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        expose_headers=["Content-Disposition"],
    )

    # Import models so SQLAlchemy and Flask-Migrate register all metadata
    from app import models  # noqa: F401
    from app.services.auth_service import is_token_revoked

    @jwt.token_in_blocklist_loader
    def check_if_token_revoked(_jwt_header, jwt_payload):
        return is_token_revoked(jwt_payload.get("jti"))

    # Register blueprints
    from app.routes.analytics import analytics_bp
    from app.routes.auth import auth_bp
    from app.routes.budgets import budgets_bp
    from app.routes.expenses import expenses_bp
    from app.routes.health import health_bp
    from app.routes.income import income_bp
    from app.routes.profile import profile_bp

    app.register_blueprint(health_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(expenses_bp)
    app.register_blueprint(income_bp)
    app.register_blueprint(budgets_bp)
    app.register_blueprint(analytics_bp)
    app.register_blueprint(profile_bp)

    register_error_handlers(app, jwt)

    return app
