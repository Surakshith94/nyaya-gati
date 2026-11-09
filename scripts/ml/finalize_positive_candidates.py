import pandas as pd
import re

INPUT = "data/processed/classification/high_confidence_positive_candidates.csv"
OUTPUT = "data/processed/classification/final_positive_candidates.csv"

df = pd.read_csv(INPUT)

# Statements that strongly indicate the phrase belongs to
# a party/counsel rather than the court.
ATTRIBUTION = re.compile(
    r"\b("
    r"petitioner(?:s)?\s+(?:submit|submits|contend|contends|argue|argues|claim|claims)|"
    r"appellant(?:s)?\s+(?:submit|submits|contend|contends|argue|argues|claim|claims)|"
    r"respondent(?:s)?\s+(?:submit|submits|contend|contends|argue|argues|claim|claims)|"
    r"learned counsel|"
    r"counsel for|"
    r"counsel appearing|"
    r"counsel submitted|"
    r"counsel submits|"
    r"counsel argued|"
    r"it was argued|"
    r"it is argued|"
    r"it was contended|"
    r"it is contended|"
    r"according to|"
    r"relying on the judgment|"
    r"relying upon the judgment"
    r")\b",
    re.I,
)

# Generic legal discussion / precedent language.
GENERIC = re.compile(
    r"\b("
    r"supreme court has held|"
    r"apex court has held|"
    r"this court has held|"
    r"it is settled law|"
    r"settled position of law|"
    r"settled position|"
    r"legal position|"
    r"well settled|"
    r"object of exercise|"
    r"inherent powers? under section 482|"
    r"power under section 482|"
    r"prevent abuse of the process|"
    r"abuse of the process of the court is|"
    r"abuse of process of the court is"
    r")\b",
    re.I,
)

# Strong direct court findings about the PRESENT proceeding.
DIRECT_ABUSE = re.compile(
    r"\b("
    r"allowing\s+(?:the|this|present|instant)\s+"
    r"(?:proceeding|proceedings|petition|application|case|trial)"
    r".{0,180}\babuse of (?:the )?process\b|"

    r"(?:the|this|present|instant)\s+"
    r"(?:proceeding|proceedings|petition|application|case|criminal proceedings)"
    r".{0,150}\b(?:is|was|would be|amounts to|amounted to|nothing but)\b"
    r".{0,100}\babuse of (?:the )?process\b|"

    r"it\s+would\s+be\s+abuse\s+of\s+(?:the )?process\b|"

    r"it\s+will\s+be\s+abuse\s+of\s+(?:the )?process\b|"

    r"would\s+be\s+nothing\s+but\s+an?\s+abuse\s+of\s+(?:the )?process\b|"

    r"is\s+nothing\s+but\s+an?\s+abuse\s+of\s+(?:the )?process\b|"

    r"is\s+an?\s+abuse\s+of\s+(?:the )?process\b"
    r")\b",
    re.I,
)

DIRECT_FRIVOLOUS = re.compile(
    r"\b("
    r"(?:the|this|present|instant)\s+"
    r"(?:petition|appeal|application|proceeding|proceedings|case|suit|complaint)"
    r".{0,120}\b(?:is|was|found to be|held to be)\b"
    r".{0,50}\bfrivolous\b|"

    r"(?:the|this|present|instant)\s+"
    r"(?:petition|appeal|application|proceeding|proceedings|case|suit|complaint)"
    r".{0,100}\bfrivolous\b"
    r")\b",
    re.I,
)

DIRECT_VEXATIOUS = re.compile(
    r"\b("
    r"(?:the|this|present|instant)\s+"
    r"(?:petition|appeal|application|proceeding|proceedings|case|suit|complaint)"
    r".{0,120}\b(?:is|was|found to be|held to be)\b"
    r".{0,50}\bvexatious\b|"

    r"(?:the|this|present|instant)\s+"
    r"(?:petition|appeal|application|proceeding|proceedings|case|suit|complaint)"
    r".{0,100}\bvexatious\b"
    r")\b",
    re.I,
)

rows = []

for _, row in df.iterrows():
    context = str(row["context"])
    lower = context.lower()
    pattern = row["label_pattern"]

    # Remove obvious party/counsel attribution.
    if ATTRIBUTION.search(context):
        continue

    # Remove contexts dominated by generic legal discussion.
    generic_hits = len(GENERIC.findall(context))

    if pattern == "court_finds_abuse":
        direct = DIRECT_ABUSE.search(context)

        if not direct:
            continue

    elif pattern == "court_finds_frivolous":
        direct = DIRECT_FRIVOLOUS.search(context)

        if not direct:
            continue

    elif pattern == "court_finds_vexatious":
        direct = DIRECT_VEXATIOUS.search(context)

        if not direct:
            continue

    else:
        continue

    # Reject obvious precedent/legal-principle contexts.
    if generic_hits >= 2:
        continue

    rows.append(
        {
            "source_index": row["source_index"],
            "decision_date": row["decision_date"],
            "case_type": row["case_type"],
            "label": "FRIVOLOUS_OR_ABUSIVE",
            "label_pattern": pattern,
            "context": context,
        }
    )

result = pd.DataFrame(rows)

if len(result):
    result = result.drop_duplicates(subset=["source_index"])

result.to_csv(OUTPUT, index=False, encoding="utf-8")

print("FINAL POSITIVE CANDIDATES:", len(result))
print(
    "UNIQUE SOURCE JUDGMENTS:",
    result["source_index"].nunique() if len(result) else 0
)
print("OUTPUT:", OUTPUT)

if len(result):
    print("\nPATTERN COUNTS:")
    print(result["label_pattern"].value_counts())

    print("\nFIRST 40 FINAL CANDIDATES:\n")

    for _, row in result.head(40).iterrows():
        print("=" * 100)
        print("SOURCE:", row["source_index"])
        print("PATTERN:", row["label_pattern"])
        print("DATE:", row["decision_date"])
        print("TYPE:", row["case_type"])
        print("-" * 100)
        print(row["context"])
        print()
