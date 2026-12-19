def test_budget_calculations_warnings_and_no_double_count(client, auth_user, second_user):
    h1 = auth_user["headers"]
    h2 = second_user["headers"]

    # Create overall monthly budget of 20,000
    b_overall = client.post(
        "/api/budgets",
        headers=h1,
        json={"month": 12, "year": 2026, "category": None, "amount": 20000},
    )
    assert b_overall.status_code == 201

    # Duplicate overall budget rejected
    dup_overall = client.post(
        "/api/budgets",
        headers=h1,
        json={"month": 12, "year": 2026, "category": None, "amount": 25000},
    )
    assert dup_overall.status_code == 409

    # Create category budgets: Food 5000, Travel 3000
    b_food = client.post(
        "/api/budgets",
        headers=h1,
        json={"month": 12, "year": 2026, "category": "Food", "amount": 5000},
    )
    assert b_food.status_code == 201
    food_budget_id = b_food.get_json()["budget"]["id"]

    b_travel = client.post(
        "/api/budgets",
        headers=h1,
        json={"month": 12, "year": 2026, "category": "Travel", "amount": 3000},
    )
    assert b_travel.status_code == 201

    # Spend 4,200 on Food (84% -> warning) and 3,500 on Travel (116.7% -> exceeded)
    client.post(
        "/api/expenses",
        headers=h1,
        json={"amount": 4200, "category": "Food", "description": "Groceries", "date": "2026-12-03"},
    )
    client.post(
        "/api/expenses",
        headers=h1,
        json={"amount": 3500, "category": "Travel", "description": "Flight", "date": "2026-12-04"},
    )

    res = client.get("/api/budgets?month=12&year=2026", headers=h1)
    assert res.status_code == 200
    data = res.get_json()

    # Effective budget must be 20,000 (NOT 28,000!)
    assert data["summary"]["effective_budget"] == 20000.0
    assert data["summary"]["budget_source"] == "overall"
    assert data["summary"]["total_spent"] == 7700.0
    assert data["summary"]["remaining"] == 12300.0
    assert data["summary"]["category_budgets_total"] == 8000.0
    assert data["summary"]["unallocated_from_overall"] == 12000.0

    # Warning statuses
    cat_map = {item["category"]: item for item in data["categories"]}
    assert cat_map["Food"]["status"] == "warning"
    assert cat_map["Food"]["percentage"] == 84.0
    assert cat_map["Travel"]["status"] == "exceeded"
    assert cat_map["Travel"]["remaining"] == -500.0
    assert len(data["warnings"]) == 2

    # Isolation
    assert client.get(f"/api/budgets/{food_budget_id}", headers=h2).status_code == 404
    assert client.delete(f"/api/budgets/{food_budget_id}", headers=h2).status_code == 404

    # Update Food budget to 10,000 -> warning clears
    upd = client.put(f"/api/budgets/{food_budget_id}", headers=h1, json={"amount": 10000})
    assert upd.status_code == 200
    assert upd.get_json()["budget"]["status"] == "normal"

    # Delete budget
    assert client.delete(f"/api/budgets/{food_budget_id}", headers=h1).status_code == 200
