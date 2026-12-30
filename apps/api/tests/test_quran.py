from fastapi.testclient import TestClient
from sqlalchemy import func, select

from app.core.database import session_scope
from app.main import app
from app.models.quran import QuranSurah, QuranVerse, VerseAudio, VerseTranslation

client = TestClient(app)


def test_corpus_has_114_surahs_and_6236_ayahs() -> None:
    with session_scope() as session:
        surah_count = session.scalar(select(func.count(QuranSurah.id)))
        verse_count = session.scalar(select(func.count(QuranVerse.id)))
        distinct_keys = session.scalar(select(func.count(func.distinct(QuranVerse.verse_key))))
        distinct_global = session.scalar(
            select(func.count(func.distinct(QuranVerse.global_ayah_number)))
        )

        assert surah_count == 114
        assert verse_count == 6236
        assert distinct_keys == 6236
        assert distinct_global == 6236

        # Verify each Surah's ayah_count matches actual imported rows
        surahs = session.scalars(select(QuranSurah).order_by(QuranSurah.surah_number)).all()
        assert [s.surah_number for s in surahs] == list(range(1, 115))
        for s in surahs:
            actual = session.scalar(
                select(func.count(QuranVerse.id)).where(QuranVerse.surah_id == s.id)
            )
            assert actual == s.ayah_count, f"Surah {s.surah_number} mismatch: {actual} != {s.ayah_count}"

        # Verify translation and audio counts
        assert session.scalar(select(func.count(VerseTranslation.id))) == 6236 * 6
        assert session.scalar(select(func.count(VerseAudio.id))) == 6236 * 3


def test_surahs_and_verses_endpoints() -> None:
    res = client.get("/api/v1/quran/surahs")
    assert res.status_code == 200
    surahs = res.json()
    assert len(surahs) == 114
    assert surahs[0]["surah_number"] == 1
    assert surahs[0]["ayah_count"] == 7
    assert surahs[113]["surah_number"] == 114

    v_res = client.get(
        "/api/v1/quran/surahs/1/verses?translations=en.sahih,ur.jalandhry,hi.hindi&reciter=ar.alafasy"
    )
    assert v_res.status_code == 200
    body = v_res.json()
    assert body["total"] == 7
    assert len(body["verses"]) == 7
    first = body["verses"][0]
    assert first["verse_key"] == "1:1"
    assert len(first["translations"]) == 3
    assert first["audio"]["reciter_key"] == "ar.alafasy"
    assert first["audio"]["audio_url"].startswith("https://")


def test_multilingual_and_reference_search() -> None:
    # Reference search
    r_ref = client.get("/api/v1/quran/search?q=2:255")
    assert r_ref.status_code == 200
    assert r_ref.json()["match_type"] == "reference"
    assert r_ref.json()["results"][0]["verse_key"] == "2:255"

    # Arabic normalized search (without diacritics)
    r_ar = client.get("/api/v1/quran/search?q=الرحمن&language=ar")
    assert r_ar.status_code == 200
    assert r_ar.json()["total"] > 0

    # English search
    r_en = client.get("/api/v1/quran/search?q=mercy&language=en")
    assert r_en.status_code == 200
    assert r_en.json()["total"] > 0

    # Urdu search
    r_ur = client.get("/api/v1/quran/search?q=رحمت&language=ur")
    assert r_ur.status_code == 200
    assert r_ur.json()["total"] > 0

    # Hindi search
    r_hi = client.get("/api/v1/quran/search?q=दया&language=hi")
    assert r_hi.status_code == 200
    assert r_hi.json()["total"] > 0


def test_audio_handles_missing_file() -> None:
    ok = client.get("/api/v1/quran/audio/1/1?reciter=ar.alafasy")
    assert ok.status_code == 200
    assert ok.json()["audio_url"].startswith("https://")

    missing = client.get("/api/v1/quran/audio/1/999?reciter=ar.alafasy")
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "AUDIO_NOT_FOUND"


def test_bookmarks_progress_and_private_notes_isolation() -> None:
    headers_a = {"X-User-Id": "test-user-alpha"}
    headers_b = {"X-User-Id": "test-user-beta"}

    # Bookmarks create & delete
    bm_res = client.post("/api/v1/quran/bookmarks", json={"verse_key": "2:255"}, headers=headers_a)
    assert bm_res.status_code == 201
    bm_id = bm_res.json()["id"]

    list_a = client.get("/api/v1/quran/bookmarks", headers=headers_a).json()
    list_b = client.get("/api/v1/quran/bookmarks", headers=headers_b).json()
    assert any(b["id"] == bm_id for b in list_a)
    assert not any(b["id"] == bm_id for b in list_b)

    # Reading progress persists
    prog_res = client.put(
        "/api/v1/quran/progress",
        json={"surah_number": 18, "ayah_number": 10},
        headers=headers_a,
    )
    assert prog_res.status_code == 200
    assert prog_res.json()["surah_number"] == 18
    assert prog_res.json()["ayah_number"] == 10

    got_prog = client.get("/api/v1/quran/progress", headers=headers_a).json()
    assert got_prog["surah_number"] == 18
    assert got_prog["ayah_number"] == 10

    # Notes privacy isolation
    note_res = client.post(
        "/api/v1/quran/notes",
        json={"verse_key": "2:255", "note": "Private reflection on Ayat al-Kursi."},
        headers=headers_a,
    )
    assert note_res.status_code == 201
    note_id = note_res.json()["id"]

    assert any(
        n["id"] == note_id for n in client.get("/api/v1/quran/notes", headers=headers_a).json()
    )
    assert not any(
        n["id"] == note_id for n in client.get("/api/v1/quran/notes", headers=headers_b).json()
    )

    # Update & delete note
    upd = client.put(
        f"/api/v1/quran/notes/{note_id}",
        json={"note": "Updated reflection."},
        headers=headers_a,
    )
    assert upd.status_code == 200
    assert upd.json()["note"] == "Updated reflection."

    # Beta cannot delete Alpha's note
    assert client.delete(f"/api/v1/quran/notes/{note_id}", headers=headers_b).status_code == 404
    assert client.delete(f"/api/v1/quran/notes/{note_id}", headers=headers_a).status_code == 204
    assert client.delete(f"/api/v1/quran/bookmarks/{bm_id}", headers=headers_a).status_code == 204
