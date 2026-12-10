from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}


def test_health_db_counts_match_seed():
    """Needs MySQL running with the seed data loaded (6 users, 3 projects, 12 claims)."""
    r = client.get("/health/db")
    assert r.status_code == 200
    data = r.json()
    assert data["users"] == 6
    assert data["projects"] == 3
    assert data["claims"] == 12
