def test_register_and_login_flow(client):
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Priya Nair",
            "email": "PRIYA@example.com",
            "password": "StrongPassword1",
        },
    )
    assert reg.status_code == 201
    reg_data = reg.get_json()
    assert reg_data["user"]["email"] == "priya@example.com"
    assert reg_data["user"]["currency"] == "INR"
    assert "password_hash" not in reg_data["user"]
    assert reg_data["access_token"]

    dup = client.post(
        "/api/auth/register",
        json={
            "name": "Priya Duplicate",
            "email": "priya@example.com",
            "password": "StrongPassword1",
        },
    )
    assert dup.status_code == 409

    bad_login = client.post(
        "/api/auth/login",
        json={"email": "priya@example.com", "password": "WrongPassword1"},
    )
    assert bad_login.status_code == 401

    login = client.post(
        "/api/auth/login",
        json={"email": "priya@example.com", "password": "StrongPassword1"},
    )
    assert login.status_code == 200
    token = login.get_json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.get_json()["user"]["name"] == "Priya Nair"

    logout = client.post("/api/auth/logout", headers=headers)
    assert logout.status_code == 200

    after_logout = client.get("/api/auth/me", headers=headers)
    assert after_logout.status_code == 401


def test_register_validation_errors(client):
    res = client.post(
        "/api/auth/register",
        json={"name": "A", "email": "not-an-email", "password": "short"},
    )
    assert res.status_code == 400


def test_protected_route_requires_token(client):
    res = client.get("/api/expenses")
    assert res.status_code == 401
