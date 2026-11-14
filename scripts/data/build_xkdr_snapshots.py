from pathlib import Path
import sys

BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

import pandas as pd

from ml.features.xkdr_hearing_snapshots import (
    build_xkdr_hearing_snapshots,
)


RAW_DIR = BASE_DIR / "data" / "raw" / "xkdr"
OUTPUT_DIR = BASE_DIR / "data" / "processed" / "xkdr"


def process_dataset(name: str) -> None:
    matters_path = RAW_DIR / f"xkdr_{name}_matters.csv"
    hearings_path = RAW_DIR / f"xkdr_{name}_hearings.csv"

    output_path = OUTPUT_DIR / f"xkdr_{name}_hearing_snapshots.csv"

    print(f"\nProcessing {name.upper()}...")
    print(f"Matters: {matters_path}")
    print(f"Hearings: {hearings_path}")

    matters = pd.read_csv(matters_path)
    hearings = pd.read_csv(hearings_path)

    print(f"Matters: {len(matters):,}")
    print(f"Hearings: {len(hearings):,}")

    snapshots = build_xkdr_hearing_snapshots(
        matters,
        hearings,
    )

    snapshots.to_csv(
        output_path,
        index=False,
    )

    print(f"Snapshots: {len(snapshots):,}")
    print(f"Output: {output_path}")

    if not snapshots.empty:
        print(
            f"Snapshot dates: "
            f"{snapshots['snapshot_date'].min()} → "
            f"{snapshots['snapshot_date'].max()}"
        )

        print(
            f"Cases represented: "
            f"{snapshots['filing_no'].nunique():,}"
        )

        print(
            f"Average snapshots/case: "
            f"{len(snapshots) / snapshots['filing_no'].nunique():.2f}"
        )


def main() -> None:
    process_dataset("bhc")
    process_dataset("ncltm")


if __name__ == "__main__":
    main()