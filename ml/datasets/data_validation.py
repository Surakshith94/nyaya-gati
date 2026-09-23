from dataclasses import dataclass

import pandas as pd


@dataclass
class ValidationResult:
    valid: bool
    rows: int
    columns: int
    missing_values: int


def validate_dataframe(df: pd.DataFrame) -> ValidationResult:
    missing_values = int(df.isna().sum().sum())

    return ValidationResult(
        valid=not df.empty,
        rows=len(df),
        columns=len(df.columns),
        missing_values=missing_values,
    )