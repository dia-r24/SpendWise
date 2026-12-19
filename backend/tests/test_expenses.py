def test_expense_crud_and_filters(client, auth_user):
    h = auth_user["headers"]

    e1 = client.post(
        "/api/expenses",
        headers=h,
        json={
            "amount": 450.50,
            "category": "Food",
            "description": "Lunch at cafe",
            "date": "2026-12-10",
        },
    )
    assert e1.status_code == 201
    id1 = e1.get_json()["expense"]["id"]

    e2 = client.post(
        "/api/expenses",
        headers=h,
        json={
            "amount": 1200,
            "category": "Travel",
            "description": "Metro pass",
            "date": "2026-12-15",
        },
    )
    assert e2.status_code == 201

    res_all = client.get("/api/expenses", headers=h)
    assert res_all.status_code == 200
    body = res_all.get_json()
    assert body["total"] == 2
    assert body["summary"]["total_amount"] == 1650.5

    res_cat = client.get("/api/expenses?category=Food", headers=h)
    assert res_cat.get_json()["total"] == 1

    res_search = client.get("/api/expenses?search=Metro", headers=h)
    assert res_search.get_json()["total"] == 1

    res_range = client.get(
        "/api/expenses?start_date=2026-12-12&end_date=2026-12-20", headers=h
    )
    assert res_range.get_json()["total"] == 1

    upd = client.put(
        f"/api/expenses/{id1}",
        headers=h,
        json={"amount": 500, "description": "Updated lunch"},
    )
    assert upd.status_code == 200
    assert upd.get_json()["expense"]["amount"] == 500.0
    assert upd.get_json()["expense"]["description"] == "Updated lunch"

    delete = client.delete(f"/api/expenses/{id1}", headers=h)
    assert delete.status_code == 200

    res_after = client.get("/api/expenses", headers=h)
    assert res_after.get_json()["total"] == 1


def test_expense_validation_and_user_isolation(client, auth_user, second_user):
    h1 = auth_user["headers"]
    h2 = second_user["headers"]

    bad_amt = client.post(
        "/api/expenses",
        headers=h1,
        json={"amount": -10, "category": "Food", "description": "Bad", "date": "2026-12-01"},
    )
    assert bad_amt.status_code == 400

    bad_cat = client.post(
        "/api/expenses",
        headers=h1,
        json={"amount": 100, "category": "Invalid", "description": "Bad", "date": "2026-12-01"},
    )
    assert bad_cat.status_code == 400

    created = client.post(
        "/api/expenses",
        headers=h1,
        json={"amount": 800, "category": "Bills", "description": "Electric bill", "date": "2026-12-05"},
    )
    exp_id = created.get_json()["expense"]["id"]

    # Second user cannot list, view, edit, or delete first user's expense
    assert client.get("/api/expenses", headers=h2).get_json()["total"] == 0
    assert client.get(f"/api/expenses/{exp_id}", headers=h2).status_code == 404
    assert client.put(f"/api/expenses/{exp_id}", headers=h2, json={"amount": 1}).status_code == 404
    assert client.delete(f"/api/expenses/{exp_id}", headers=h2).status_code == 404
