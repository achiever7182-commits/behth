from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_endpoint() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["service"] == "Islamic AI"
    assert "version" in body
    assert "timestamp" in body


def test_status_endpoint() -> None:
    response = client.get("/api/v1/status")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "operational"
    assert body["pgvector_ready"] is True
    assert "modules" in body
    assert body["modules"]["quran"] == "active"
    assert body["modules"]["hadith"] == "planned"
    assert body["modules"]["tafseer"] == "planned"
    assert body["modules"]["ai_research"] == "planned"
    assert body["modules"]["hadith_auth"] == "planned"
    # Ensure no secrets are ever leaked
    serialized = str(body).lower()
    assert "service_role" not in serialized
    assert "password" not in serialized


def test_config_endpoint() -> None:
    response = client.get("/api/v1/config")
    assert response.status_code == 200
    body = response.json()
    assert body["supported_languages"] == ["en", "ar", "ur", "hi"]
    assert body["default_language"] == "en"
    assert "features" in body
    assert body["features"]["quran"] is True


def test_structured_404_error() -> None:
    response = client.get("/api/v1/nonexistent")
    assert response.status_code == 404
    body = response.json()
    assert "error" in body
    assert body["error"]["code"] == "HTTP_404"
