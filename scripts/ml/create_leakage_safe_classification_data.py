import re
from pathlib import Path

import pandas as pd


SOURCE_PATH = Path(
    "data/raw/legal_judgments/indian_high_court_sample.parquet"
)

LABEL_PATH = Path(
    "data/processed/classification/manual_annotation.csv"
)

OUTPUT_PATH = Path(
    "data/processed/classification/leakage_safe_dataset.parquet"
)


TARGET_PATTERNS = [
    r"\bfrivolous\b",
    r"\bvexatious\b",
    r"\babuse\s+of\s+the\s+process\s+of\s+(?:the\s+)?court\b",
    r"\babuse\s+of\s+process\b",
    r"\babuse\s+of\s+court\b",
    r"\bmisuse\s+of\s+process\b",
]


def mask_target_terms(text: str) -> str:
    text = str(text)

    for pattern in TARGET_PATTERNS:
        text = re.sub(
            pattern,
            " LEGAL_TARGET_TERM ",
            text,
            flags=re.IGNORECASE,
        )

    return text


def main():
    source = pd.read_parquet(SOURCE_PATH)
    labels = pd.read_csv(LABEL_PATH)

    labels["source_index"] = labels["source_index"].astype(int)

    if (labels["validation_status"] != "VALIDATED").any():
        raise ValueError("All cases must be manually validated first.")

    if labels["validated_label"].isna().any():
        raise ValueError("Validated labels contain missing values.")

    text_map = source["full_text"].to_dict()

    rows = []

    for _, row in labels.iterrows():
        source_index = int(row["source_index"])

        if source_index not in text_map:
            raise ValueError(
                f"Source index {source_index} not found in source dataset."
            )

        original_text = str(text_map[source_index])
        masked_text = mask_target_terms(original_text)

        rows.append(
            {
                "source_index": source_index,
                "decision_date": row["decision_date"],
                "case_type": row["case_type"],
                "label": int(row["validated_label"]),
                "full_text": original_text,
                "masked_text": masked_text,
            }
        )

    output = pd.DataFrame(rows)

    output.to_parquet(OUTPUT_PATH, index=False)

    print("LEAKAGE-SAFE DATASET CREATED")
    print()
    print("Total cases:", len(output))
    print("Genuine:", (output["label"] == 0).sum())
    print("Frivolous/Abusive:", (output["label"] == 1).sum())
    print()
    print("TARGET TERM COUNTS")
    
    for pattern in TARGET_PATTERNS:
        count = (
            output["masked_text"]
            .str.contains(pattern, case=False, regex=True, na=False)
            .sum()
        )
        print(f"{pattern}: {count}")

    print()
    print("Original target terms:",
          output["full_text"].str.contains(
              "|".join(TARGET_PATTERNS),
              case=False,
              regex=True,
              na=False,
          ).sum())

    print("Masked target terms:",
          output["masked_text"].str.contains(
              "|".join(TARGET_PATTERNS),
              case=False,
              regex=True,
              na=False,
          ).sum())

    print()
    print("OUTPUT:", OUTPUT_PATH)


if __name__ == "__main__":
    main()