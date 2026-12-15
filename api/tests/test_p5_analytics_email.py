from bson import ObjectId
from fastapi.testclient import TestClient

from app.api.routes.auth import get_current_user
from app.database.mongodb import get_db
from app.main import app


class _EmptyCursor:
    def sort(self, *args): return self
    def limit(self, *args): return self
    def __aiter__(self): return self
    async def __anext__(self): raise StopAsyncIteration


class _EmptyCollection:
    def find(self, *args, **kwargs): return _EmptyCursor()


class _FakeDB:
    invoices = _EmptyCollection()
    payments = _EmptyCollection()


def test_analytics_overview_and_email_unconfigured():
    app.dependency_overrides[get_db] = lambda: _FakeDB()
    app.dependency_overrides[get_current_user] = lambda: {"_id": ObjectId(), "email": "a@b.com", "name": "A"}
    client = TestClient(app)

    res = client.get("/api/analytics/overview")
    assert res.status_code == 200
    assert res.json()["total_invoices"] == 0

    res = client.post(
        f"/api/invoices/{ObjectId()}/email",
        json={"recipient_email": "client@example.com", "subject": "Invoice", "message": "Hi"},
    )
    assert res.status_code == 503

    app.dependency_overrides.clear()
