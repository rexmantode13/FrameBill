from bson import ObjectId
from fastapi.testclient import TestClient

from app.api.routes.auth import get_current_user
from app.database.mongodb import get_db
from app.main import app


class _FakeCollection:
    def __init__(self):
        self.docs = []

    async def find_one(self, query):
        for doc in self.docs:
            if all(doc.get(k) == v for k, v in query.items()):
                return doc
        return None

    async def insert_one(self, doc):
        doc_copy = dict(doc)
        doc_copy["_id"] = ObjectId()
        self.docs.append(doc_copy)

        class _Res:
            inserted_id = doc_copy["_id"]
        return _Res()

    async def update_one(self, query, update, upsert=False):
        doc = await self.find_one(query)
        if doc:
            doc.update(update.get("$set", {}))
            class _Res:
                matched_count = 1
            return _Res()
        if upsert:
            new_doc = dict(query)
            new_doc.update(update.get("$setOnInsert", {}))
            new_doc.update(update.get("$set", {}))
            new_doc["_id"] = ObjectId()
            self.docs.append(new_doc)
            class _Res:
                matched_count = 1
            return _Res()
        class _Res:
            matched_count = 0
        return _Res()

    async def delete_one(self, query):
        for i, doc in enumerate(self.docs):
            if all(doc.get(k) == v for k, v in query.items()):
                self.docs.pop(i)
                class _Res:
                    deleted_count = 1
                return _Res()
        class _Res:
            deleted_count = 0
        return _Res()

    async def count_documents(self, query):
        return len(self.docs)

    def find(self, query):
        matched = [d for d in self.docs if d.get("user_id") == query.get("user_id")]
        class _Cursor:
            def sort(self, *args): return self
            def skip(self, *args): return self
            def limit(self, *args): return self
            def __aiter__(self):
                self._iter = iter(matched)
                return self
            async def __anext__(self):
                try:
                    return next(self._iter)
                except StopIteration:
                    raise StopAsyncIteration
        return _Cursor()


class _FakeDB:
    def __init__(self):
        self.business_profiles = _FakeCollection()
        self.clients = _FakeCollection()
        self.uploaded_assets = _FakeCollection()


def test_business_and_clients_crud():
    fake_db = _FakeDB()
    user_id = ObjectId()
    app.dependency_overrides[get_db] = lambda: fake_db
    app.dependency_overrides[get_current_user] = lambda: {"_id": user_id, "email": "a@b.com", "name": "A"}
    client = TestClient(app)

    # Upsert business profile
    res = client.put("/api/business", json={"business_name": "CutCraft Studio", "gstin": "27ABCDE1234F1Z5"})
    assert res.status_code == 200
    assert res.json()["business_name"] == "CutCraft Studio"

    # Invalid logo type rejected
    res = client.post("/api/business/logo", files={"file": ("bad.txt", b"hello", "text/plain")})
    assert res.status_code == 400

    # Create client
    res = client.post("/api/clients", json={"client_name": "Creator One", "company_name": "YT Media"})
    assert res.status_code == 201
    cid = res.json()["id"]

    # List clients
    res = client.get("/api/clients")
    assert res.status_code == 200
    assert res.json()["total"] == 1

    # Update & delete client
    res = client.put(f"/api/clients/{cid}", json={"client_name": "Creator Updated"})
    assert res.status_code == 200
    assert res.json()["client_name"] == "Creator Updated"

    res = client.delete(f"/api/clients/{cid}")
    assert res.status_code == 200

    app.dependency_overrides.clear()
