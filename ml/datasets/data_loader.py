from pathlib import Path

import pandas as pd


def load_csv(path: str | Path) -> pd.DataFrame:
    path = Path(path)

    if not path.exists():
        raise FileNotFoundError(f"Dataset not found: {path}")

    if path.suffix.lower() != ".csv":
        raise ValueError(f"Unsupported dataset format: {path.suffix}")

    return pd.read_csv(path)