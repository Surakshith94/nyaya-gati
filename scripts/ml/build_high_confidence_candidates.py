import pandas as pd
import re

INPUT = "data/raw/legal_judgments/indian_high_court_sample.parquet"
OUTPUT = "data/processed/classification/high_confidence_candidates.csv"

df = pd.read_parquet(INPUT)

patterns = {
    "petition_frivolous": r"\bpetition\b.{0,150}\bfrivolous\b|\bfrivolous\b.{0,150}\bpetition\b",
    "petition_vexatious": r"\bpetition\b.{0,150}\bvexatious\b|\bvexatious\b.{0,150}\bpetition\b",
    "proceeding_frivolous": r"\bproceedings?\b.{0,150}\bfrivolous\b|\bfrivolous\b.{0,150}\bproceedings?\b",
    "proceeding_vexatious": r"\bproceedings?\b.{0,150}\bvexatious\b|\bvexatious\b.{0,150}\bproceedings?\b",
    "case_frivolous": r"\bcase\b.{0,150}\bfrivolous\b|\bfrivolous\b.{0,150}\bcase\b",
    "appeal_frivolous": r"\bappeal\b.{0,150}\bfrivolous\b|\bfrivolous\b.{0,150}\bappeal\b",
    "application_frivolous": r"\bapplication\b.{0,150}\bfrivolous\b|\bfrivolous\b.{0,150}\bapplication\b",
    "petition_vexatious_2": r"\bpetition\b.{0,150}\bvexatious\b|\bvexatious\b.{0,150}\bpetition\b",
    "abuse_process": r"\babuse of (?:the )?process\b",
}

rows = []

for idx, row in df.iterrows():
    text = str(row["full_text"])
    lower = text.lower()

    for name, pattern in patterns.items():
        matches = list(re.finditer(pattern, lower))

        for match in matches:
            start = max(0, match.start() - 500)
            end = min(len(text), match.end() + 1000)

            rows.append({
                "source_index": idx,
                "decision_date": row["decision_date"],
                "case_type": row["case_type"],
                "matched_pattern": name,
                "context": text[start:end].replace("\n", " "),
            })

result = pd.DataFrame(rows)

result.to_csv(OUTPUT, index=False, encoding="utf-8")

print("CANDIDATES:", len(result))
print("OUTPUT:", OUTPUT)

if len(result):
    print("\nPATTERN COUNTS:")
    print(result["matched_pattern"].value_counts())

    print("\nFIRST 40:\n")

    for _, row in result.head(40).iterrows():
        print("=" * 100)
        print("SOURCE:", row["source_index"])
        print("PATTERN:", row["matched_pattern"])
        print("DATE:", row["decision_date"])
        print("TYPE:", row["case_type"])
        print("-" * 100)
        print(row["context"])
        print()

