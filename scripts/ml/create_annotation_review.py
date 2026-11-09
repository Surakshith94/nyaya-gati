import pandas as pd
import re

from pathlib import Path


INPUT_FILE = Path(
    "data/processed/classification/manual_annotation.csv"
)

OUTPUT_FILE = Path(
    "data/processed/classification/annotation_review.csv"
)


df = pd.read_csv(INPUT_FILE)


def extract_relevant_text(text):
    text = str(text)

    # Prefer the final 25% of the judgment.
    start = int(len(text) * 0.75)

    tail = text[start:]

    # Keep the review manageable.
    if len(tail) > 12000:
        tail = tail[-12000:]

    return tail


df["review_text"] = df["full_text"].apply(
    extract_relevant_text
)


# Remove the huge full text from the review file.
review = df[
    [
        "source_index",
        "decision_date",
        "case_type",
        "candidate_label",
        "validation_status",
        "validation_notes",
        "review_text",
    ]
].copy()


review.to_csv(
    OUTPUT_FILE,
    index=False,
)


print("=" * 80)
print("ANNOTATION REVIEW FILE")
print("=" * 80)

print(f"\nCASES: {len(review)}")
print(f"OUTPUT: {OUTPUT_FILE}")

print("\nReview file contains:")
print("- Source index")
print("- Decision date")
print("- Case type")
print("- Candidate label")
print("- Validation status")
print("- Validation notes")
print("- Relevant judgment conclusion/finding text")

print("\nANNOTATION REVIEW FILE CREATED SUCCESSFULLY")