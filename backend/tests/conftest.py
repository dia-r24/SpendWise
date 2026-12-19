import pytest

from app import create_app
from app.extensions import db as _db


@pytest.fixture
def app():
    application = create_app("testing")
    with application.app_context():
        _db.create_all()
        yield application
        _db.session.remove()
        _db.drop_all()


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def register_user(client):
    def _register(name="Asha Patel", email="asha@example.com", password="Password123", currency="INR"):
        res = client.post(
            "/api/auth/register",
            json={
                "name": name,
                "email": email,
                "password": password,
                "currency": currency,
            },
        )
        assert res.status_code == 201, res.get_json()
        data = res.get_json()
        return {
            "user": data["user"],
            "token": data["access_token"],
            "headers": {"Authorization": f"Bearer {data['access_token']}"},
        }

    return _register


@pytest.fixture
def auth_user(register_user):
    return register_user()


@pytest.fixture
def second_user(register_user):
    return register_user(name="Rohan Verma", email="rohan@example.com", password="Password456")
