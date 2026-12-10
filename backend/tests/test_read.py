"""Read-endpoint tests. They need MySQL running with the seed data loaded
(6 users, 3 projects, 8 sources, 12 claims, 16 evidence, 12 reviews, 5 versions)."""
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_allowed_values():
    r = client.get("/meta/allowed-values")
    assert r.status_code == 200
    assert "Verified" in r.json()["claim_statuses"]


def test_list_users_and_role_filter():
    assert client.get("/users").json()["total"] == 6
    assert client.get("/users", params={"role": "Reviewer"}).json()["total"] == 2


def test_projects_list_and_detail():
    assert client.get("/projects").json()["total"] == 3
    r = client.get("/projects/1")
    assert r.status_code == 200
    assert r.json()["claim_count"] == 4


def test_project_not_found():
    r = client.get("/projects/9999")
    assert r.status_code == 404


def test_claims_list_and_filters():
    assert client.get("/claims").json()["total"] == 12
    assert client.get("/claims", params={"status": "Verified"}).json()["total"] == 5
    assert client.get("/claims", params={"project_id": 2}).json()["total"] == 5
    assert client.get("/claims", params={"search": "water"}).json()["total"] == 3


def test_claims_pagination():
    r = client.get("/claims", params={"limit": 5, "offset": 5}).json()
    assert [c["claim_id"] for c in r["items"]] == [6, 7, 8, 9, 10]
    assert r["total"] == 12


def test_claim_detail_has_evidence_reviews_versions():
    d = client.get("/claims/1").json()
    assert len(d["evidence"]) == 2
    assert len(d["reviews"]) == 2
    assert len(d["versions"]) == 2


def test_claim_not_found():
    assert client.get("/claims/9999").status_code == 404


def test_invalid_filter_value_gives_422():
    r = client.get("/claims", params={"status": "Banana"})
    assert r.status_code == 422
    assert "Allowed values" in r.json()["detail"]


def test_invalid_pagination_gives_422():
    assert client.get("/claims", params={"limit": 0}).status_code == 422
    assert client.get("/claims", params={"limit": 1000}).status_code == 422


def test_sources_evidence_reviews_versions():
    assert client.get("/sources").json()["total"] == 8
    assert client.get("/sources", params={"source_type": "Dataset"}).json()["total"] == 1
    assert client.get("/evidence", params={"claim_id": 11}).json()["total"] == 2
    assert client.get("/reviews", params={"decision": "Reject"}).json()["total"] == 5
    assert client.get("/versions", params={"claim_id": 1}).json()["total"] == 2


def test_projects_search_by_name_and_owner():
    assert client.get("/projects", params={"search": "Health"}).json()["total"] == 1
    # owner of project 2 is Sara
    r = client.get("/projects", params={"search": "Sara"}).json()
    assert r["total"] == 1 and r["items"][0]["project_id"] == 2
    assert client.get("/projects", params={"search": "zzzz"}).json()["total"] == 0


def test_activity_logs_endpoint_shape():
    """The table may be empty (filled by Bayader's trigger), so only the shape is checked."""
    r = client.get("/activity-logs")
    assert r.status_code == 200
    data = r.json()
    assert isinstance(data["items"], list)
    assert isinstance(data["total"], int)
