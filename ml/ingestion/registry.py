from .base import DataSource


class DataSourceRegistry:

    def __init__(self):
        self._sources: dict[str, DataSource] = {}

    def register(self, name: str, source: DataSource) -> None:
        self._sources[name] = source

    def get(self, name: str) -> DataSource:
        if name not in self._sources:
            raise KeyError(f"Unknown data source: {name}")

        return self._sources[name]

    def list_sources(self) -> list[str]:
        return list(self._sources.keys())