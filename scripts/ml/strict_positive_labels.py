import pandas as pd
import re

SOURCE = "data/raw/legal_judgments/indian_high_court_sample.parquet"
INPUT = "data/processed/classification/conclusion_positive_candidates.csv"
OUTPUT = "data/processed/classification/final_positive_labels.csv"

df = pd.read_parquet(SOURCE).reset_index(drop=True)
candidates = pd.read_csv(INPUT)

candidate_ids = set(candidates["source_index"].astype(int))
df = df.loc[df.index.isin(candidate_ids)].copy()

# Only accept language explicitly connecting the PRESENT proceeding
# to frivolous/vexatious/abuse.
PRESENT_SUBJECT = (
    r"(?:the|this|present|instant|said)\s+"
    r"(?:petition|appeal|application|proceeding|proceedings|"
    r"criminal proceeding|criminal proceedings|prosecution|"
    r"complaint|case|suit|revision|fir|f\.i\.r\.)"
)

FRIVOLOUS = re.compile(
    PRESENT_SUBJECT +
    r".{0,180}"
    r"(?:is|was|would be|has been|held to be|found to be)"
    r".{0,80}frivolous",
    re.I | re.S,
)

VEXATIOUS = re.compile(
    PRESENT_SUBJECT +
    r".{0,180}"
    r"(?:is|was|would be|has been|held to be|found to be)"
    r".{0,80}vexatious",
    re.I | re.S,
)

ABUSE = re.compile(
    r"(?:"
    r"allowing\s+(?:the|this|present|instant)\s+"
    r"(?:proceeding|proceedings|prosecution|petition|application|case|trial)"
    r".{0,180}abuse of (?:the )?process"
    r"|"
    + PRESENT_SUBJECT +
    r".{0,180}"
    r"(?:is|was|would be|has been|amounts to|amounted to|"
    r"nothing but|nothing short of)"
    r".{0,100}abuse of (?:the )?process"
    r"|"
    r"(?:continuation|continuing)\s+"
    r"(?:of\s+)?(?:the|this|present|instant)\s+"
    r"(?:proceeding|proceedings|prosecution)"
    r".{0,180}abuse of (?:the )?process"
    r")",
    re.I | re.S,
)

# Exclude obvious legal-principle / precedent language.
GENERIC = re.compile(
    r"\b("
    r"supreme court has held|"
    r"apex court has held|"
    r"supreme court observed|"
    r"apex court observed|"
    r"settled law|"
    r"well settled|"
    r"legal position|"
    r"power under section 482|"
    r"inherent power|"
    r"prevent abuse of process|"
    r"object of section 482"
    r")\b",
    re.I,
)

# Exclude party submissions.
PARTY_ARGUMENT = re.compile(
    r"\b("
    r"petitioner(?:s)?\s+(?:submit|submits|contend|contends|argue|argues|claim|claims)|"
    r"appellant(?:s)?\s+(?:submit|submits|contend|contends|argue|argues|claim|claims)|"
    r"respondent(?:s)?\s+(?:submit|submits|contend|contends|argue|argues|claim|claims)|"
    r"learned counsel|"
    r"counsel for|"
    r"counsel appearing|"
    r"it was argued|"
    r"it is argued|"
    r"it was contended|"
    r"it is contended|"
    r"according to"
    r")\b",
    re.I,
)

rows = []

for _, row in candidates.iterrows():

    source_index = int(row["source_index"])
    text = str(df.loc[source_index, "full_text"])

    # Only inspect the final 20% of the judgment.
    start = int(len(text) * 0.80)
    conclusion = text[start:]

    match = None
    pattern = None

    if FRIVOLOUS.search(conclusion):
        match = FRIVOLOUS.search(conclusion)
        pattern = "FRIVOLOUS"

    elif VEXATIOUS.search(conclusion):
        match = VEXATIOUS.search(conclusion)
        pattern = "VEXATIOUS"

    elif ABUSE.search(conclusion):
        match = ABUSE.search(conclusion)
        pattern = "ABUSE_OF_PROCESS"

    if not match:
        continue

    # Examine a local context around the match.
    begin = max(0, match.start() - 500)
    end = min(len(conclusion), match.end() + 1000)
    context = conclusion[begin:end]

    # Generic legal discussion should not become a label.
    generic_hits = len(GENERIC.findall(context))

    if generic_hits >= 2:
        continue

    # Party argument is rejected unless the same local context
    # contains explicit court-first-person language.
    if PARTY_ARGUMENT.search(context):
        court_language = re.search(
            r"\b("
            r"this court finds|"
            r"this court holds|"
            r"this court is of the view|"
            r"this court is of the opinion|"
            r"we find|"
            r"we hold|"
            r"i find|"
            r"i hold|"
            r"it is held|"
            r"it is found"
            r")\b",
            context,
            re.I,
        )

        if not court_language:
            continue

    rows.append(
        {
            "source_index": source_index,
            "decision_date": df.loc[source_index, "decision_date"],
            "case_type": df.loc[source_index, "case_type"],
            "label": "FRIVOLOUS_OR_ABUSIVE",
            "label_reason": pattern,
            "context": context.replace("\n", " "),
        }
    )

result = pd.DataFrame(rows)

if len(result):
    result = result.drop_duplicates(subset=["source_index"])

result.to_csv(OUTPUT, index=False)

print("FINAL STRICT POSITIVES:", len(result))
print(
    "UNIQUE SOURCE JUDGMENTS:",
    result["source_index"].nunique() if len(result) else 0,
)
print("OUTPUT:", OUTPUT)

if len(result):
    print("\nLABEL COUNTS:")
    print(result["label_reason"].value_counts())

    print("\nFIRST 15 STRICT POSITIVES:\n")

    for _, row in result.head(15).iterrows():
        print("=" * 100)
        print("SOURCE:", row["source_index"])
        print("LABEL:", row["label_reason"])
        print("DATE:", row["decision_date"])
        print("TYPE:", row["case_type"])
        print("-" * 100)
        print(row["context"])
        print()
