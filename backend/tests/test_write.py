"""Write-endpoint tests.

SAFE tests (run by default): every request is rejected BEFORE anything is written, so the seed data stays unchanged.

FLOW test (only with RUN_WRITE_TESTS=1): really inserts rows (project, claim, evidence, review, version...).
It changes the counts used by test_health.py / test_read.py, so after running it REBUILD the database
(DROP DATABASE BASMAH; schema; seed) before running the other tests again.
The API user has no DELETE permission on purpose, so the test cannot clean up after itself.

PowerShell:  $env:RUN_WRITE_TESTS="1"; pytest tests/test_write.py -v
"""
import os

import pytest
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


# ---------- safe tests (nothing is written) ----------
def test_create_project_missing_field_gives_422():
    r = client.post("/projects", json={"description": "no name and no owner"})
    assert r.status_code == 422


def test_create_project_unknown_owner_gives_404():
    r = client.post("/projects", json={"project_name": "X", "owner_id": 9999})
    assert r.status_code == 404
    assert "User 9999 not found" in r.json()["detail"]


def test_create_source_invalid_type_gives_422():
    r = client.post("/sources", json={"title": "X", "source_type": "Banana"})
    assert r.status_code == 422
    assert "Allowed values" in r.json()["detail"]


def test_create_claim_invalid_status_gives_422():
    r = client.post("/claims", json={"project_id": 1, "created_by": 3, "claim_text": "x", "status": "Banana"})
    assert r.status_code == 422


def test_create_claim_unknown_project_gives_404():
    r = client.post("/claims", json={"project_id": 9999, "created_by": 3, "claim_text": "x"})
    assert r.status_code == 404


def test_create_claim_unknown_user_gives_404():
    r = client.post("/claims", json={"project_id": 1, "created_by": 9999, "claim_text": "x"})
    assert r.status_code == 404


def test_update_claim_without_changes_gives_422():
    r = client.put("/claims/1", json={"changed_by": 3})
    assert r.status_code == 422


def test_update_unknown_claim_gives_404():
    r = client.put("/claims/9999", json={"changed_by": 3, "status": "Verified"})
    assert r.status_code == 404


def test_create_evidence_invalid_type_gives_422():
    r = client.post("/evidence", json={"claim_id": 1, "source_id": 1, "evidence_text": "x", "evidence_type": "Banana"})
    assert r.status_code == 422


def test_create_evidence_unknown_source_gives_404():
    r = client.post("/evidence", json={"claim_id": 1, "source_id": 9999, "evidence_text": "x", "evidence_type": "Study"})
    assert r.status_code == 404


def test_review_invalid_decision_gives_422():
    r = client.post("/reviews", json={"claim_id": 1, "reviewer_id": 4, "decision": "Banana"})
    assert r.status_code == 422


def test_review_unknown_claim_gives_404():
    r = client.post("/reviews", json={"claim_id": 9999, "reviewer_id": 4, "decision": "Approve"})
    assert r.status_code == 404


def test_review_by_researcher_gives_403():
    """User 3 (Aseel) is a Researcher, so she cannot record a decision."""
    r = client.post("/reviews", json={"claim_id": 1, "reviewer_id": 3, "decision": "Approve"})
    assert r.status_code == 403
    assert "Reviewer role" in r.json()["detail"]


def test_nothing_was_written_by_the_safe_tests():
    assert client.get("/claims").json()["total"] == 12
    assert client.get("/reviews").json()["total"] == 12


# ---------- flow test (changes data!) ----------
@pytest.mark.skipif(os.getenv("RUN_WRITE_TESTS") != "1", reason="writes data; set RUN_WRITE_TESTS=1 to run")
def test_full_write_flow():
    project = client.post("/projects", json={"project_name": "Flow test project", "owner_id": 3})
    assert project.status_code == 201
    project_id = project.json()["project_id"]

    source = client.post("/sources", json={"title": "Flow test source", "source_type": "Article"})
    assert source.status_code == 201
    source_id = source.json()["source_id"]

    claim = client.post("/claims", json={"project_id": project_id, "created_by": 6, "claim_text": "Original text"})
    assert claim.status_code == 201
    claim_id = claim.json()["claim_id"]
    assert claim.json()["status"] == "Pending"

    edited = client.put(f"/claims/{claim_id}", json={"changed_by": 6, "claim_text": "Edited text"})
    assert edited.status_code == 200
    assert edited.json()["claim_text"] == "Edited text"
    assert edited.json()["versions"][0]["previous_text"] == "Original text"

    evidence = client.post("/evidence", json={"claim_id": claim_id, "source_id": source_id,
                                              "evidence_text": "Some proof", "evidence_type": "Study"})
    assert evidence.status_code == 201

    review = client.post("/reviews", json={"claim_id": claim_id, "reviewer_id": 4, "decision": "Approve"})
    assert review.status_code == 201
    assert review.json()["reviewer_name"]

    detail = client.get(f"/claims/{claim_id}").json()
    assert len(detail["evidence"]) == 1 and len(detail["reviews"]) == 1 and len(detail["versions"]) == 1
