import pandas as pd
import re

SOURCE = "data/raw/legal_judgments/indian_high_court_sample.parquet"
CANDIDATES = "data/processed/classification/high_confidence_positive_candidates.csv"
OUTPUT = "data/processed/classification/conclusion_positive_candidates.csv"

df = pd.read_parquet(SOURCE)
candidates = pd.read_csv(CANDIDATES)

# Candidate source_index refers to the original dataframe index.
df = df.reset_index(drop=True)

# Keep only candidate judgments.
candidate_ids = set(candidates["source_index"].astype(int))

df = df.loc[df.index.isin(candidate_ids)].copy()

print("CANDIDATE JUDGMENTS:", len(df))

# Take the final part of the judgment.
# This is much more likely to contain the court's actual conclusion
# than arguments, quoted precedents, or legal background.
def conclusion_text(text):
    text = str(text)

    # Use the final 25% but cap it to avoid enormous records.
    start = max(0, int(len(text) * 0.75))
    start = max(start, len(text) - 15000)

    return text[start:]


# Strong indicators that the court itself is making a finding.
COURT_FINDING = re.compile(
    r"\b("
    r"this court (?:finds|find|holds|hold|is of the view|is of the opinion|"
    r"is satisfied|has no hesitation|is constrained to hold)|"
    r"we (?:find|hold|are of the view|are of the opinion)|"
    r"i (?:find|hold|am of the view|am of the opinion)|"
    r"the court (?:finds|holds)|"
    r"it is held|"
    r"it is found|"
    r"in my considered opinion|"
    r"in our considered opinion"
    r")\b",
    re.I,
)

# Present-case abuse findings.
ABUSE = re.compile(
    r"("
    r"(?:allowing|continuing|continuation of)\s+"
    r"(?:the|this|present|instant)\s+"
    r"(?:proceeding|proceedings|petition|application|case|trial)"
    r".{0,250}"
    r"abuse of (?:the )?process|"

    r"(?:the|this|present|instant)\s+"
    r"(?:proceeding|proceedings|petition|application|case|criminal proceeding|"
    r"criminal proceedings|prosecution)"
    r".{0,180}"
    r"(?:is|was|would be|amounts to|amounted to|nothing but)"
    r".{0,100}"
    r"abuse of (?:the )?process|"

    r"(?:it|this|that)\s+(?:would|will|is|was)\s+be?\s*"
    r"(?:nothing but )?an?\s+abuse of (?:the )?process|"

    r"abuse of (?:the )?process of (?:the )?court"
    r")",
    re.I | re.S,
)

FRIVOLOUS = re.compile(
    r"("
    r"(?:the|this|present|instant)\s+"
    r"(?:petition|appeal|application|proceeding|proceedings|case|suit|"
    r"complaint|revision)"
    r".{0,150}"
    r"(?:is|was|found to be|held to be)"
    r".{0,80}"
    r"frivolous|"

    r"(?:the|this|present|instant)\s+"
    r"(?:petition|appeal|application|proceeding|proceedings|case|suit|"
    r"complaint|revision)"
    r".{0,100}"
    r"frivolous"
    r")",
    re.I | re.S,
)

VEXATIOUS = re.compile(
    r"("
    r"(?:the|this|present|instant)\s+"
    r"(?:petition|appeal|application|proceeding|proceedings|case|suit|"
    r"complaint|revision)"
    r".{0,150}"
    r"(?:is|was|found to be|held to be)"
    r".{0,80}"
    r"vexatious|"

    r"(?:the|this|present|instant)\s+"
    r"(?:petition|appeal|application|proceeding|proceedings|case|suit|"
    r"complaint|revision)"
    r".{0,100}"
    r"vexatious"
    r")",
    re.I | re.S,
)

# Strong signs that the text is quoting someone else or another judgment.
QUOTED_OR_ARGUMENT = re.compile(
    r"\b("
    r"learned counsel|"
    r"counsel for|"
    r"counsel appearing|"
    r"petitioner(?:s)?\s+(?:submit|submits|contend|contends|argue|argues|claim|claims)|"
    r"appellant(?:s)?\s+(?:submit|submits|contend|contends|argue|argues|claim|claims)|"
    r"respondent(?:s)?\s+(?:submit|submits|contend|contends|argue|argues|claim|claims)|"
    r"it was argued|"
    r"it is argued|"
    r"it was contended|"
    r"it is contended|"
    r"supreme court has held|"
    r"apex court has held|"
    r"the supreme court observed|"
    r"the apex court observed|"
    r"it is settled law|"
    r"settled position of law|"
    r"well settled"
    r")\b",
    re.I,
)

# Strong disposition language.
DISPOSITION = re.compile(
    r"\b("
    r"dismissed|"
    r"rejected|"
    r"quashed|"
    r"set aside|"
    r"allowed|"
    r"disposed of|"
    r"rule made absolute|"
    r"costs|"
    r"cost"
    r")\b",
    re.I,
)

rows = []

for source_index, row in df.iterrows():

    full_text = str(row["full_text"])
    conclusion = conclusion_text(full_text)

    # Search only the conclusion zone.
    abuse_match = ABUSE.search(conclusion)
    frivolous_match = FRIVOLOUS.search(conclusion)
    vexatious_match = VEXATIOUS.search(conclusion)

    if not (abuse_match or frivolous_match or vexatious_match):
        continue

    court_match = COURT_FINDING.search(conclusion)
    disposition_match = DISPOSITION.search(conclusion)

    # We require either explicit court language or strong disposition
    # language near the finding.
    if not court_match and not disposition_match:
        continue

    # Extract a local window around the strongest match.
    match = abuse_match or frivolous_match or vexatious_match

    start = max(0, match.start() - 700)
    end = min(len(conclusion), match.end() + 1000)

    context = conclusion[start:end]

    # Reject if the local finding is clearly attributed to a party
    # or is only discussion of precedent.
    if QUOTED_OR_ARGUMENT.search(context):
        # Allow it only if there is also an explicit first-person/
        # present-case judicial finding.
        if not COURT_FINDING.search(context):
            continue

    if abuse_match:
        pattern = "court_finds_abuse"
    elif frivolous_match:
        pattern = "court_finds_frivolous"
    else:
        pattern = "court_finds_vexatious"

    rows.append(
        {
            "source_index": source_index,
            "decision_date": row["decision_date"],
            "case_type": row["case_type"],
            "label": "FRIVOLOUS_OR_ABUSIVE",
            "label_pattern": pattern,
            "context": context.replace("\n", " "),
        }
    )

result = pd.DataFrame(rows)

if len(result):
    result = result.drop_duplicates(subset=["source_index"])

result.to_csv(OUTPUT, index=False, encoding="utf-8")

print()
print("CONCLUSION POSITIVE CANDIDATES:", len(result))
print(
    "UNIQUE SOURCE JUDGMENTS:",
    result["source_index"].nunique() if len(result) else 0
)
print("OUTPUT:", OUTPUT)

if len(result):
    print()
    print("PATTERN COUNTS:")
    print(result["label_pattern"].value_counts())

    print()
    print("FIRST 30 CONCLUSION CANDIDATES:")
    print()

    for _, row in result.head(30).iterrows():
        print("=" * 100)
        print("SOURCE:", row["source_index"])
        print("PATTERN:", row["label_pattern"])
        print("DATE:", row["decision_date"])
        print("TYPE:", row["case_type"])
        print("-" * 100)
        print(row["context"])
        print()
