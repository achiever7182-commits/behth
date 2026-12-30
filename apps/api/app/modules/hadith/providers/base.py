from abc import ABC, abstractmethod

from app.schemas.hadith import (
    HadithCollectionSchema,
    HadithItemSchema,
    HadithProviderMetadataSchema,
    HadithSearchResponseSchema,
    HadithSectionResponseSchema,
    HadithSectionSchema,
)


class HadithProvider(ABC):
    """Abstract base class for pluggable Hadith dataset providers."""

    @property
    @abstractmethod
    def metadata(self) -> HadithProviderMetadataSchema:
        """Return provider provenance, URL, and licensing metadata."""

    @abstractmethod
    async def list_collections(self) -> list[HadithCollectionSchema]:
        """List all Hadith collections and their language editions."""

    @abstractmethod
    async def list_sections(self, collection_id: str) -> list[HadithSectionSchema]:
        """List chapters/sections for a given collection."""

    @abstractmethod
    async def get_section_hadiths(
        self,
        collection_id: str,
        section_number: int,
        language: str = "English",
        page: int = 1,
        per_page: int = 25,
    ) -> HadithSectionResponseSchema:
        """Fetch paginated Hadiths for a section with Arabic + requested translation."""

    @abstractmethod
    async def get_hadith_by_number(
        self,
        collection_id: str,
        hadith_number: int,
        language: str = "English",
    ) -> HadithItemSchema | None:
        """Fetch a single Hadith by its collection-wide number."""

    @abstractmethod
    async def search(
        self,
        query: str = "",
        collection_id: str | None = None,
        book_number: int | None = None,
        hadith_number: int | None = None,
        language: str = "English",
        page: int = 1,
        per_page: int = 20,
    ) -> HadithSearchResponseSchema:
        """Search Hadiths by text, collection, book/section, or Hadith number."""
