def test_profile_update_and_password_change(client, auth_user):
    h = auth_user["headers"]
    email = auth_user["user"]["email"]

    res = client.get("/api/profile", headers=h)
    assert res.status_code == 200
    assert res.get_json()["user"]["email"] == email

    upd = client.put(
        "/api/profile",
        headers=h,
        json={"name": "Asha K. Patel", "currency": "USD"},
    )
    assert upd.status_code == 200
    assert upd.get_json()["user"]["name"] == "Asha K. Patel"
    assert upd.get_json()["user"]["currency"] == "USD"

    wrong_pw = client.put(
        "/api/profile/password",
        headers=h,
        json={"current_password": "WrongPassword1", "new_password": "NewPassword99"},
    )
    assert wrong_pw.status_code == 400

    change_pw = client.put(
        "/api/profile/password",
        headers=h,
        json={"current_password": "Password123", "new_password": "NewPassword99"},
    )
    assert change_pw.status_code == 200

    old_login = client.post(
        "/api/auth/login", json={"email": email, "password": "Password123"}
    )
    assert old_login.status_code == 401

    new_login = client.post(
        "/api/auth/login", json={"email": email, "password": "NewPassword99"}
    )
    assert new_login.status_code == 200
