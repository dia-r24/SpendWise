def test_income_crud_and_summary(client, auth_user, second_user):
    h1 = auth_user["headers"]
    h2 = second_user["headers"]

    i1 = client.post(
        "/api/income",
        headers=h1,
        json={
            "amount": 50000,
            "source": "Salary",
            "description": "December salary",
            "date": "2026-12-01",
        },
    )
    assert i1.status_code == 201
    inc_id = i1.get_json()["income"]["id"]

    i2 = client.post(
        "/api/income",
        headers=h1,
        json={
            "amount": 15000,
            "source": "Freelancing",
            "description": "Web app project",
            "date": "2026-12-10",
        },
    )
    assert i2.status_code == 201

    summary = client.get("/api/income/summary?month=12&year=2026", headers=h1)
    assert summary.status_code == 200
    sdata = summary.get_json()
    assert sdata["monthly_total"] == 65000.0
    assert len(sdata["by_source"]) == 2

    upd = client.put(
        f"/api/income/{inc_id}", headers=h1, json={"amount": 52000}
    )
    assert upd.status_code == 200
    assert upd.get_json()["income"]["amount"] == 52000.0

    # Isolation
    assert client.get(f"/api/income/{inc_id}", headers=h2).status_code == 404
    assert client.get("/api/income", headers=h2).get_json()["total"] == 0

    assert client.delete(f"/api/income/{inc_id}", headers=h1).status_code == 200
