import pandas as pd


SNAPSHOT_COLUMNS = [
    "filing_no",
    "snapshot_date",
    "case_type",
    "case_category",
    "case_status",
    "case_nature",
    "case_age_days",
    "hearing_count_so_far",
    "days_since_last_hearing",
    "has_hearings",
    "actual_case_duration_days",
]


def build_xkdr_hearing_snapshots(
    matters: pd.DataFrame,
    hearings: pd.DataFrame,
) -> pd.DataFrame:
    matters = matters.copy()
    hearings = hearings.copy()

    matters["filing_date"] = pd.to_datetime(
        matters["filing_date"],
        errors="coerce",
    )

    matters["disposal_date"] = pd.to_datetime(
        matters["disposal_date"],
        errors="coerce",
    )

    hearings["hearing_date"] = pd.to_datetime(
        hearings["hearing_date"],
        errors="coerce",
    )

    # Only historically disposed cases can provide the final target.
    matters = matters.dropna(
        subset=["filing_date", "disposal_date"]
    ).copy()

    matters["actual_case_duration_days"] = (
        matters["disposal_date"] - matters["filing_date"]
    ).dt.days

    matters = matters[
        matters["actual_case_duration_days"] >= 0
    ].copy()

    # Keep only hearings belonging to valid historical cases.
    hearings = hearings.merge(
        matters[
            [
                "filing_no",
                "filing_date",
                "disposal_date",
                "actual_case_duration_days",
            ]
        ],
        on="filing_no",
        how="inner",
    )

    hearings = hearings.dropna(
        subset=["hearing_date"]
    ).copy()

        # Remove exact duplicate hearing records from the snapshot timeline.
    # Raw data remains untouched.
    hearings = hearings.drop_duplicates().copy()

    # Only hearings occurring between filing and disposal
    # are valid historical prediction points.
    hearings = hearings[
        (hearings["hearing_date"] >= hearings["filing_date"])
        & (hearings["hearing_date"] <= hearings["disposal_date"])
    ].copy()

    

    hearings = hearings.sort_values(
        ["filing_no", "hearing_date"]
    )

    snapshots = []

    for filing_no, case_hearings in hearings.groupby(
        "filing_no",
        sort=False,
    ):
        case = matters[
            matters["filing_no"] == filing_no
        ].iloc[0]

        previous_hearing = None

        for hearing_number, (_, hearing) in enumerate(
            case_hearings.iterrows(),
            start=1,
        ):
            snapshot_date = hearing["hearing_date"]

            if previous_hearing is None:
                days_since_last_hearing = 0
            else:
                days_since_last_hearing = (
                    snapshot_date - previous_hearing
                ).days

            snapshots.append({
                "filing_no": filing_no,
                "snapshot_date": snapshot_date,
                "case_type": case["case_typology"],
                "case_category": case["case_category"],
                "case_status": case["case_status"],
                "case_nature": case["case_nature"],
                "case_age_days": (
                    snapshot_date - case["filing_date"]
                ).days,
                "hearing_count_so_far": hearing_number,
                "days_since_last_hearing": days_since_last_hearing,
                "has_hearings": True,
                "actual_case_duration_days": (
                    case["actual_case_duration_days"]
                ),
            })

            previous_hearing = snapshot_date

    return pd.DataFrame(
        snapshots,
        columns=SNAPSHOT_COLUMNS,
    )