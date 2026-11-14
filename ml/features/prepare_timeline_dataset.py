import pandas as pd

from ml.features.timeline_remaining_hearings import (
    add_remaining_hearings_target,
)
from ml.features.timeline_strict_split import (
    strict_temporal_case_split,
)
from ml.features.timeline_training_data import (
    build_timeline_training_data,
)


def prepare_timeline_dataset(
    df: pd.DataFrame,
) -> dict[str, tuple[pd.DataFrame, pd.DataFrame]]:
    data = add_remaining_hearings_target(df)

    train, validation, test = strict_temporal_case_split(data)

    prepared = {}

    for name, split in [
        ("train", train),
        ("validation", validation),
        ("test", test),
    ]:
        X, _ = build_timeline_training_data(split)

        targets = split[
            [
                "remaining_hearings",
                "remaining_hearings_bucket",
                "actual_case_duration_days",
            ]
        ].copy()

        prepared[name] = (X, targets)

    return prepared
