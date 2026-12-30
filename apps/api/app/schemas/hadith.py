from typing import Literal

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        serialize_by_alias=True,
    )


class HadithProviderMetadataSchema(CamelModel):
    id: str
    name: str
    repository_url: str
    cdn_base_url: str
    license: str
    attribution_note: str


class HadithEditionSchema(CamelModel):
    name: str
    collection_id: str
    author: str
    language: str
    direction: Literal["ltr", "rtl"]
    has_sections: bool
    source: str
    comments: str
    link: str
    link_min: str
    is_diacritics_removed: bool


class HadithCollectionSchema(CamelModel):
    id: str
    name: str
    provider_id: str
    editions: list[HadithEditionSchema]
    available_languages: list[str]
    total_sections: int | None = None
    total_hadiths: int | None = None


class HadithSectionSchema(CamelModel):
    section_number: int
    name: str
    hadith_number_first: int | None = None
    hadith_number_last: int | None = None
    arabic_number_first: int | None = None
    arabic_number_last: int | None = None


class HadithScholarlyGradeSchema(CamelModel):
    scholar_name: str
    grade: str
    provenance: Literal["scholarly_source_metadata"] = "scholarly_source_metadata"


class HadithAiAssessmentSchema(CamelModel):
    is_ai_generated: Literal[True] = True
    is_established_scholarly_verdict: Literal[False] = False
    summary: str
    disclaimer: str


class HadithReferenceSchema(CamelModel):
    book: int | None = None
    hadith: int | None = None
    hadith_number: int
    arabic_number: int | None = None


class HadithSourceMetadataSchema(CamelModel):
    provider_id: str
    provider_name: str
    license: str
    arabic_edition: str | None = None
    translation_edition: str | None = None
    original_source: str
    comments: str


class HadithItemSchema(CamelModel):
    id: str
    provider_id: str
    collection_id: str
    collection_name: str
    section_number: int | None = None
    section_name: str | None = None
    hadith_number: int
    arabic_number: int | None = None
    reference: HadithReferenceSchema
    arabic_text: str | None = None
    arabic_edition: str | None = None
    translated_text: str | None = None
    translation_edition: str | None = None
    translation_language: str | None = None
    translation_direction: Literal["ltr", "rtl"] | None = None
    scholarly_grades: list[HadithScholarlyGradeSchema] = []
    ai_assessment: HadithAiAssessmentSchema | None = None
    source_metadata: HadithSourceMetadataSchema


class HadithSectionResponseSchema(CamelModel):
    collection: HadithCollectionSchema
    section: HadithSectionSchema
    hadiths: list[HadithItemSchema]
    page: int
    per_page: int
    total: int
    total_pages: int
    warnings: list[str] = []


class HadithSearchResponseSchema(CamelModel):
    query: str
    match_type: Literal["hadith_number", "book_hadith", "text", "browse"]
    total: int
    page: int
    per_page: int
    total_pages: int
    results: list[HadithItemSchema]
    warnings: list[str] = []
