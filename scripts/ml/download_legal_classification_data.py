from datasets import load_dataset
from pathlib import Path
import pandas as pd


OUTPUT_DIR = Path("data/raw/legal_judgments")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

OUTPUT_FILE = OUTPUT_DIR / "indian_high_court_sample.parquet"

TARGET_ROWS = 50000


def main():
    print("Loading Indian Court Decisions dataset...")

    dataset = load_dataset(
        "overthelex/indian-court-decisions",
        "high_courts",
        split="train",
        streaming=True,
    )

    rows = []

    for row in dataset:
        text = row.get("full_text")

        if not text:
            continue

        if len(text.strip()) < 1000:
            continue

        rows.append(
            {
                "cnr": row.get("cnr"),
                "court_code": row.get("court_code"),
                "court_name": row.get("court_name"),
                "year": row.get("year"),
                "full_text": text,
                "text_length": row.get("text_length"),
                "title": row.get("title"),
                "judge": row.get("judge"),
                "petitioner": row.get("petitioner"),
                "respondent": row.get("respondent"),
                "decision_date": row.get("decision_date"),
                "disposal_nature": row.get("disposal_nature"),
                "disposal_nature_normalized": row.get(
                    "disposal_nature_normalized"
                ),
                "case_type": row.get("case_type"),
            }
        )

        if len(rows) >= TARGET_ROWS:
            break

        if len(rows) % 5000 == 0:
            print(f"Collected: {len(rows)}")

    df = pd.DataFrame(rows)

    df.to_parquet(
        OUTPUT_FILE,
        index=False,
    )

    print()
    print("Dataset created")
    print(f"Rows: {len(df)}")
    print(f"Columns: {len(df.columns)}")
    print(f"Output: {OUTPUT_FILE}")


if __name__ == "__main__":
    main()