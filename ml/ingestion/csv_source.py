from pathlib import Path

import pandas as pd

from .base import DataSource


class CSVDataSource(DataSource):

    def __init__(self, path: str | Path):
        self.path = Path(path)

    def load(self) -> pd.DataFrame:
        if not self.path.exists():
            raise FileNotFoundError(f"Dataset not found: {self.path}")

        return pd.read_csv(self.path)

    def source_name(self) -> str:
        return f"csv:{self.path}"