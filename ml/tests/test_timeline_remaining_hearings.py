import pandas as pd

from ml.features.timeline_remaining_hearings import (
    REMAINING_HEARING_BUCKETS,
    add_remaining_hearings_target,
)


def test_remaining_hearings_target():
    df = pd.DataFrame(
        {
            "filing_no": [
                "A", "A", "A",
                "B", "B",
            ],
            "hearing_count_so_far": [
                1, 2, 3,
                1, 2,
            ],
        }
    )

    result = add_remaining_hearings_target(df)

    assert result["remaining_hearings"].tolist() == [
        2, 1, 0,
        1, 0,
    ]


def test_remaining_hearing_bucket_boundaries():
    rows = []

    final_counts = {
        "A": 1,    # 0
        "B": 2,    # 1
        "C": 3,    # 2
        "D": 4,    # 3
        "E": 6,    # 5
        "F": 7,    # 6
        "G": 11,   # 10
        "H": 12,   # 11
    }

    # Capture a snapshot at hearing 1.
    # Remaining hearings = final_count - 1.
    for filing_no, final_count in final_counts.items():
        rows.append(
            {
                "filing_no": filing_no,
                "hearing_count_so_far": 1,
            }
        )

        # Add later hearings so the target knows the final count.
        for hearing_number in range(2, final_count + 1):
            rows.append(
                {
                    "filing_no": filing_no,
                    "hearing_count_so_far": hearing_number,
                }
            )

    result = add_remaining_hearings_target(pd.DataFrame(rows))

    first_snapshots = (
        result[result["hearing_count_so_far"] == 1]
        .set_index("filing_no")
    )

    assert first_snapshots["remaining_hearings"].to_dict() == {
        "A": 0,
        "B": 1,
        "C": 2,
        "D": 3,
        "E": 5,
        "F": 6,
        "G": 10,
        "H": 11,
    }

    assert first_snapshots["remaining_hearings_bucket"].to_dict() == {
        "A": "0",
        "B": "1_2",
        "C": "1_2",
        "D": "3_5",
        "E": "3_5",
        "F": "6_10",
        "G": "6_10",
        "H": "11_plus",
    }


def test_missing_required_columns():
    df = pd.DataFrame(
        {
            "filing_no": ["A"],
        }
    )

    try:
        add_remaining_hearings_target(df)
        assert False, "Expected ValueError"
    except ValueError as exc:
        assert "hearing_count_so_far" in str(exc)


def test_bucket_constants():
    assert REMAINING_HEARING_BUCKETS == [
        "0",
        "1_2",
        "3_5",
        "6_10",
        "11_plus",
    ]
