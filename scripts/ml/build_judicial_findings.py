import pandas as pd
import re

INPUT = "data/raw/legal_judgments/indian_high_court_sample.parquet"
OUTPUT = "data/processed/classification/judicial_findings_candidates.csv"

df = pd.read_parquet(INPUT)

# Stronger patterns indicating that the court itself is characterizing
# the current proceeding/case/application as frivolous, vexatious,
# oppressive, or abusive.
patterns = {
    "court_finds_frivolous": [
        r"\bthe (?:present|instant|said|this)\s+(?:petition|appeal|application|proceeding|proceedings|case|suit)\b.{0,250}\b(?:is|was|appears to be|found to be|held to be)\b.{0,100}\bfrivolous\b",
        r"\b(?:petition|appeal|application|proceeding|proceedings|case|suit)\b.{0,150}\b(?:is|was|found to be|held to be)\b.{0,80}\bfrivolous\b",
        r"\bwe (?:find|hold|are of the view|are of the opinion)\b.{0,250}\bfrivolous\b",
        r"\bthis court\b.{0,250}\bfrivolous\b",
    ],
    "court_finds_vexatious": [
        r"\bthe (?:present|instant|said|this)\s+(?:petition|appeal|application|proceeding|proceedings|case|suit)\b.{0,250}\b(?:is|was|appears to be|found to be|held to be)\b.{0,100}\bvexatious\b",
        r"\b(?:petition|appeal|application|proceeding|proceedings|case|suit)\b.{0,150}\b(?:is|was|found to be|held to be)\b.{0,80}\bvexatious\b",
        r"\bwe (?:find|hold|are of the view|are of the opinion)\b.{0,250}\bvexatious\b",
        r"\bthis court\b.{0,250}\bvexatious\b",
    ],
    "court_finds_abuse": [
        r"\b(?:we|this court|the court)\b.{0,200}\b(?:find|finds|found|hold|holds|held)\b.{0,250}\babuse of (?:the )?process\b",
        r"\b(?:is|was|would be)\b.{0,100}\babuse of (?:the )?process of (?:the )?court\b",
        r"\b(?:filing|institution|continuation|prosecution)\b.{0,200}\b(?:is|was|would be)\b.{0,100}\babuse of (?:the )?process\b",
    ],
}

rows = []

for idx, row in df.iterrows():
    text = str(row["full_text"])
    lower = text.lower()

    for label, regexes in patterns.items():
        for regex in regexes:
            for match in re.finditer(regex, lower):
                start = max(0, match.start() - 700)
                end = min(len(text), match.end() + 1200)

                rows.append({
                    "source_index": idx,
                    "decision_date": row["decision_date"],
                    "case_type": row["case_type"],
                    "label_pattern": label,
                    "context": text[start:end].replace("\n", " "),
                })

result = pd.DataFrame(rows)

if len(result):
    result = result.drop_duplicates(
        subset=["source_index", "context"]
    )

result.to_csv(OUTPUT, index=False, encoding="utf-8")

print("JUDICIAL FINDING CANDIDATES:", len(result))
print("UNIQUE SOURCE JUDGMENTS:", result["source_index"].nunique() if len(result) else 0)
print("OUTPUT:", OUTPUT)

if len(result):
    print("\nPATTERN COUNTS:")
    print(result["label_pattern"].value_counts())

    print("\nFIRST 30 CANDIDATES:\n")

    for _, row in result.head(30).iterrows():
        print("=" * 100)
        print("SOURCE:", row["source_index"])
        print("PATTERN:", row["label_pattern"])
        print("DATE:", row["decision_date"])
        print("TYPE:", row["case_type"])
        print("-" * 100)
        print(row["context"])
        print()