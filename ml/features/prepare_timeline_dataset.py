from pathlib import Path

import pandas as pd

from ml.features.timeline_strict_split import (
    strict_temporal_case_split,
)
from ml.features.timeline_training_data import (
    build_timeline_training_data,
)


def prepare_timeline_dataset(
    df: pd.DataFrame,
) -> dict[str, tuple[pd.DataFrame, pd.Series]]:

    train, validation, test = strict_temporal_case_split(df)

    train_x, train_y = build_timeline_training_data(train)
    validation_x, validation_y = build_timeline_training_data(
        validation
    )
    test_x, test_y = build_timeline_training_data(test)

    return {
        "train": (train_x, train_y),
        "validation": (validation_x, validation_y),
        "test": (test_x, test_y),
    }