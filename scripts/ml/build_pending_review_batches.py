import pandas as pd
from pathlib import Path

ANNOTATION = "data/processed/classification/manual_annotation.csv"
OUTPUT_DIR = Path("data/processed/classification/pending_review_batches")

df = pd.read_csv(ANNOTATION)

pending = df[df["validation_status"] == "PENDING"].copy()
pending = pending.sort_values(["decision_date", "source_index"])

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

batch_size = 20

for i in range(0, len(pending), batch_size):
    batch = pending.iloc[i:i + batch_size]
    batch_no = i // batch_size + 1

    path = OUTPUT_DIR / f"pending_batch_{batch_no}.txt"

    with open(path, "w", encoding="utf-8") as f:
        f.write("=" * 100 + "\n")
        f.write(f"PENDING REVIEW BATCH {batch_no}\n")
        f.write("=" * 100 + "\n\n")

        for _, row in batch.iterrows():
            f.write("-" * 100 + "\n")
            f.write(f"SOURCE INDEX: {int(row['source_index'])}\n")
            f.write(f"DATE: {row['decision_date']}\n")
            f.write(f"CASE TYPE: {row['case_type']}\n")
            f.write(f"CANDIDATE LABEL: {int(row['candidate_label'])}\n")
            f.write("VALIDATED LABEL: ______\n\n")

            text = str(row["full_text"])

            # Show the final part of the judgment where the court's
            # actual conclusion is normally stated.
            review_text = text[-12000:]

            f.write("JUDGMENT END:\n")
            f.write(review_text)
            f.write("\n\n")

print("PENDING CASES:", len(pending))
print("BATCH SIZE:", batch_size)
print("BATCHES:", (len(pending) + batch_size - 1) // batch_size)
print("OUTPUT:", OUTPUT_DIR)
