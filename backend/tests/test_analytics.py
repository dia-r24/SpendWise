def test_dashboard_report_and_csv_export(client, auth_user):
    h = auth_user["headers"]

    client.post(
        "/api/income",
        headers=h,
        json={"amount": 40000, "source": "Salary", "description": "Pay", "date": "2026-12-01"},
    )
    client.post(
        "/api/expenses",
        headers=h,
        json={"amount": 5000, "category": "Food", "description": "Groceries", "date": "2026-12-05"},
    )
    client.post(
        "/api/expenses",
        headers=h,
        json={"amount": 2500, "category": "Education", "description": "=SUM(A1:A2)", "date": "2026-12-08"},
    )
    client.post(
        "/api/budgets",
        headers=h,
        json={"month": 12, "year": 2026, "category": None, "amount": 15000},
    )

    dash = client.get("/api/analytics/dashboard?month=12&year=2026", headers=h)
    assert dash.status_code == 200
    d = dash.get_json()
    assert d["cards"]["total_income"] == 40000.0
    assert d["cards"]["total_expenses"] == 7500.0
    assert d["cards"]["current_balance"] == 32500.0
    assert d["cards"]["monthly_budget"] == 15000.0
    assert d["cards"]["remaining_budget"] == 7500.0
    assert d["cards"]["total_savings"] == 32500.0
    assert len(d["monthly_income_vs_expense"]) == 6
    assert len(d["recent_transactions"]) == 3

    report = client.get(
        "/api/analytics/report?start_date=2026-12-01&end_date=2026-12-31", headers=h
    )
    assert report.status_code == 200
    r = report.get_json()
    assert r["summary"]["net_savings"] == 32500.0
    assert r["summary"]["savings_rate"] == 81.2

    export = client.get(
        "/api/analytics/export?start_date=2026-12-01&end_date=2026-12-31&type=all",
        headers=h,
    )
    assert export.status_code == 200
    assert "text/csv" in export.headers["Content-Type"]
    csv_text = export.get_data(as_text=True)
    assert "Date,Type,Category / Source,Description,Amount" in csv_text
    assert "Groceries" in csv_text
    # Formula injection should be neutralized
    assert "'=SUM(A1:A2)" in csv_text
