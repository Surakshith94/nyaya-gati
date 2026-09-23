from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class DatasetDefinition:
    name: str
    description: str
    source: str
    version: str
    license: str
    raw_path: Path
    processed_path: Path


DATASETS = {
    "court_cases": DatasetDefinition(
        name="court_cases",
        description="Real-world public court case records used by NYAYA-GATI.",
        source="TO_BE_CONFIGURED",
        version="0.1",
        license="TO_BE_CONFIGURED",
        raw_path=Path("data/raw/court_cases"),
        processed_path=Path("data/processed/court_cases"),
    )
}