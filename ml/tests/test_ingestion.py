import pandas as pd

# from ml.ingestion.base import DataSource
from ml.ingestion.csv_source import CSVDataSource
from ml.ingestion.registry import DataSourceRegistry


def test_csv_source(tmp_path):
    path = tmp_path / "cases.csv"

    pd.DataFrame(
        {
            "case_id": ["A001"],
            "case_type": ["CIVIL"],
        }
    ).to_csv(path, index=False)

    source = CSVDataSource(path)

    data = source.load()

    assert len(data) == 1
    assert list(data.columns) == ["case_id", "case_type"]


def test_registry():
    registry = DataSourceRegistry()
    source = object.__new__(CSVDataSource)

    registry.register("test", source)

    assert registry.get("test") is source
    assert "test" in registry.list_sources()