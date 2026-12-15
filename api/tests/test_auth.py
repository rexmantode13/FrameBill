from datetime import datetime, timezone
from bson import ObjectId
from fastapi.testclient import TestClient

from app.api.routes.auth import get_current_user
from app.database.mongodb import get_db
from app.main import app


class _FakeUsersCollection:
    def __init__(self):
        self.docs = []

    async def insert_one(self, doc):
        for existing in self.docs:
            if existing["email"] == doc["email"]:
                from pymongo.errors import DuplicateKeyError
                raise DuplicateKeyError("duplicate email")
        doc_copy = dict(doc)
        doc_copy["_id"] = ObjectId()
        self.docs.append(doc_copy)

        class _Res:
            inserted_id = doc_copy["_id"]
        return _Res()

    async def find_one(self, query):
        for doc in self.docs:
            if all(doc.get(k) == v for k, v in query.items()):
                return doc
        return None


class _FakeDB:
    def __init__(self):
        self.users = _FakeUsersCollection()

    async def command(self, cmd):
        return {"ok": 1}


def test_health_and_auth_flow():
    fake_db = _FakeDB()
    app.dependency_overrides[get_db] = lambda: fake_db
    client = TestClient(app)

    # Health
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    # Register
    res = client.post(
        "/api/auth/register",
        json={"name": "Alex Editor", "email": "alex@framebill.io", "password": "Password123!"},
    )
    assert res.status_code == 201
    assert res.json()["email"] == "alex@framebill.io"
    assert "framebill_token" in res.cookies

    # Me (authenticated via cookie)
    res = client.get("/api/auth/me")
    assert res.status_code == 200
    assert res.json()["name"] == "Alex Editor"

    # Logout
    res = client.post("/api/auth/logout")
    assert res.status_code == 200

    # Login
    res = client.post(
        "/api/auth/login",
        json={"email": "alex@framebill.io", "password": "Password123!"},
    )
    assert res.status_code == 200
    assert res.json()["email"] == "alex@framebill.io"

    app.dependency_overrides.clear()
