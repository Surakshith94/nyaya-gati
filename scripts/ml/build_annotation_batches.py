import pandas as pd
import re

from pathlib import Path


INPUT_FILE = Path(
    "data/processed/classification/annotation_review.csv"
)

OUTPUT_DIR = Path(
    "data/processed/classification/annotation_batches"
)


OUTPUT_DIR.mkdir(
    parents=True,
    exist_ok=True,
)


df = pd.read_csv(INPUT_FILE)


TARGET_TERMS = re.compile(
    r"\b("
    r"frivolous|"
    r"vexatious|"
    r"abuse of (?:the )?(?:court|process)|"
    r"misuse of (?:the )?process"
    r")\b",
    re.IGNORECASE,
)


def get_context(text):
    text = str(text)

    matches = list(
        TARGET_TERMS.finditer(text)
    )

    if not matches:
        return text[-5000:]

    contexts = []

    for match in matches:

        start = max(
            0,
            match.start() - 1200,
        )

        end = min(
            len(text),
            match.end() + 1800,
        )

        contexts.append(
            text[start:end]
        )

    # Remove duplicate/overlapping contexts.
    result = "\n\n--- CONTEXT ---\n\n".join(
        contexts
    )

    return result[:10000]


df["review_context"] = df["review_text"].apply(
    get_context
)


# -------------------------------------------------------------------
# CREATE FOUR BATCHES
# -------------------------------------------------------------------

batch_size = 40

for batch_number, start in enumerate(
    range(0, len(df), batch_size),
    start=1,
):

    batch = df.iloc[
        start:start + batch_size
    ]

    output_file = (
        OUTPUT_DIR
        / f"batch_{batch_number}.txt"
    )

    with open(
        output_file,
        "w",
        encoding="utf-8",
    ) as f:

        f.write(
            "=" * 100 + "\n"
        )

        f.write(
            f"ANNOTATION BATCH {batch_number}\n"
        )

        f.write(
            "=" * 100 + "\n\n"
        )

        for _, row in batch.iterrows():

            f.write(
                "-" * 100 + "\n"
            )

            f.write(
                f"SOURCE INDEX: {row['source_index']}\n"
            )

            f.write(
                f"DATE: {row['decision_date']}\n"
            )

            f.write(
                f"CASE TYPE: {row['case_type']}\n"
            )

            f.write(
                f"CANDIDATE LABEL: "
                f"{row['candidate_label']}\n"
            )

            f.write(
                "VALIDATED LABEL: ______\n"
            )

            f.write(
                "NOTES: ______________________________________________\n\n"
            )

            f.write(
                "RELEVANT JUDGMENT CONTEXT:\n"
            )

            f.write(
                str(row["review_context"])
            )

            f.write("\n\n")


print("=" * 80)
print("ANNOTATION BATCHES CREATED")
print("=" * 80)

print(f"\nTOTAL CASES: {len(df)}")
print("BATCH SIZE: 40")
print(f"BATCHES: {(len(df) + batch_size - 1) // batch_size}")
print(f"OUTPUT DIRECTORY: {OUTPUT_DIR}")

for file in sorted(OUTPUT_DIR.glob("batch_*.txt")):
    print(file)