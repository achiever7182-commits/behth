from fastapi import APIRouter, Query

from app.core.errors import ApiError
from app.modules.hadith.registry import get_hadith_registry
from app.schemas.hadith import (
    HadithCollectionSchema,
    HadithItemSchema,
    HadithProviderMetadataSchema,
    HadithSearchResponseSchema,
    HadithSectionResponseSchema,
    HadithSectionSchema,
)

router = APIRouter(prefix="/api/v1/hadith", tags=["Hadith"])


@router.get("/providers", response_model=list[HadithProviderMetadataSchema])
async def list_providers() -> list[HadithProviderMetadataSchema]:
    """List all registered Hadith data providers and their licensing metadata."""
    return [p.metadata for p in get_hadith_registry().list_providers()]


@router.get("/collections", response_model=list[HadithCollectionSchema])
async def list_collections(
    provider: str | None = Query(default=None),
) -> list[HadithCollectionSchema]:
    """List all available Hadith collections and language editions."""
    return await get_hadith_registry().get(provider).list_collections()


@router.get("/collections/{collection_id}/sections", response_model=list[HadithSectionSchema])
async def list_sections(
    collection_id: str,
    provider: str | None = Query(default=None),
) -> list[HadithSectionSchema]:
    """List books/chapters (sections) in a Hadith collection."""
    return await get_hadith_registry().get(provider).list_sections(collection_id)


@router.get(
    "/collections/{collection_id}/sections/{section_number}",
    response_model=HadithSectionResponseSchema,
)
async def get_section_hadiths(
    collection_id: str,
    section_number: int,
    language: str = Query(default="English"),
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=25, ge=1, le=100),
    provider: str | None = Query(default=None),
) -> HadithSectionResponseSchema:
    """Get paginated Hadiths in a section with Arabic matn and requested translation."""
    return await get_hadith_registry().get(provider).get_section_hadiths(
        collection_id=collection_id,
        section_number=section_number,
        language=language,
        page=page,
        per_page=per_page,
    )


@router.get(
    "/collections/{collection_id}/hadiths/{hadith_number}",
    response_model=HadithItemSchema,
)
async def get_hadith_by_number(
    collection_id: str,
    hadith_number: int,
    language: str = Query(default="English"),
    provider: str | None = Query(default=None),
) -> HadithItemSchema:
    """Fetch a specific Hadith by collection and Hadith number."""
    item = await get_hadith_registry().get(provider).get_hadith_by_number(
        collection_id=collection_id,
        hadith_number=hadith_number,
        language=language,
    )
    if item is None:
        raise ApiError(
            status_code=404,
            code="HADITH_NOT_FOUND",
            message=f"Hadith #{hadith_number} was not found in '{collection_id}'.",
        )
    return item


@router.get("/search", response_model=HadithSearchResponseSchema)
async def search_hadiths(
    q: str = Query(default=""),
    collection: str | None = Query(default="bukhari"),
    book: int | None = Query(default=None, ge=0),
    hadith_number: int | None = Query(default=None, ge=1),
    language: str = Query(default="English"),
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=20, ge=1, le=50),
    provider: str | None = Query(default=None),
) -> HadithSearchResponseSchema:
    """Search Hadiths by text, collection, book/section, or Hadith number."""
    return await get_hadith_registry().get(provider).search(
        query=q,
        collection_id=collection,
        book_number=book,
        hadith_number=hadith_number,
        language=language,
        page=page,
        per_page=per_page,
    )
