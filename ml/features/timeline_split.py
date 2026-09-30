import pandas as pd
from sklearn.model_selection import GroupShuffleSplit


def split_by_case(
    df: pd.DataFrame,
    test_size: float = 0.2,
    random_state: int = 42,
) -> tuple[pd.DataFrame, pd.DataFrame]:
    if "filing_no" not in df.columns:
        raise ValueError("Missing required column: filing_no")

    if not 0 < test_size < 1:
        raise ValueError("test_size must be between 0 and 1")

    splitter = GroupShuffleSplit(
        n_splits=1,
        test_size=test_size,
        random_state=random_state,
    )

    train_idx, test_idx = next(
        splitter.split(
            df,
            groups=df["filing_no"],
        )
    )

    train = df.iloc[train_idx].copy()
    test = df.iloc[test_idx].copy()

    return train, test