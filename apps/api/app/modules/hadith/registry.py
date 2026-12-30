from app.core.errors import ApiError
from app.modules.hadith.providers.base import HadithProvider
from app.modules.hadith.providers.fawazahmed import PROVIDER_ID as FAWAZ_ID
from app.modules.hadith.providers.fawazahmed import FawazAhmedHadithProvider


class HadithProviderRegistry:
    """Registry allowing multiple Hadith APIs/datasets to coexist seamlessly."""

    def __init__(self) -> None:
        self._providers: dict[str, HadithProvider] = {}
        self._default_id: str = FAWAZ_ID

    def register(self, provider: HadithProvider, is_default: bool = False) -> None:
        pid = provider.metadata.id
        self._providers[pid] = provider
        if is_default or len(self._providers) == 1:
            self._default_id = pid

    def get(self, provider_id: str | None = None) -> HadithProvider:
        pid = provider_id or self._default_id
        provider = self._providers.get(pid)
        if provider is None:
            raise ApiError(
                status_code=404,
                code="HADITH_PROVIDER_NOT_FOUND",
                message=f"Hadith provider '{pid}' is not registered.",
            )
        return provider

    def list_providers(self) -> list[HadithProvider]:
        return list(self._providers.values())


_registry = HadithProviderRegistry()
_registry.register(FawazAhmedHadithProvider(), is_default=True)


def get_hadith_registry() -> HadithProviderRegistry:
    return _registry
