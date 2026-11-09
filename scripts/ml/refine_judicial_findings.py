import pandas as pd
import re

INPUT = "data/processed/classification/judicial_findings_candidates.csv"
OUTPUT = "data/processed/classification/high_confidence_positive_candidates.csv"

df = pd.read_csv(INPUT)

# Statements that usually indicate the phrase belongs to a party,
# lawyer, pleading, or quoted material rather than the court's own finding.
ATTRIBUTION = re.compile(
    r"\b("
    r"learned counsel|counsel for|counsel appearing|"
    r"counsel submitted|counsel submits|counsel argued|"
    r"it was argued|it is argued|"
    r"petitioner submits|petitioners submit|"
    r"appellant submits|appellants submit|"
    r"respondent submits|respondents submit|"
    r"according to|it was contended|it is contended|"
    r"the defendants pleaded|defendants pleaded|"
    r"the plaintiff pleaded|plaintiff pleaded|"
    r"the petitioner contended|petitioner contended|"
    r"the appellant contended|appellant contended"
    r")\b",
    re.I,
)

# Generic legal discussion / precedent language.
GENERIC = re.compile(
    r"\b("
    r"section 482|inherent powers|"
    r"supreme court has held|"
    r"apex court has held|"
    r"it is well settled|"
    r"settled law|"
    r"legal position|"
    r"object of exercise|"
    r"prevent abuse of process"
    r")\b",
    re.I,
)

# Strong court-language indicators.
COURT_LANGUAGE = re.compile(
    r"\b("
    r"this court finds|this court holds|this court is of the view|"
    r"this court is satisfied|this court has no hesitation|"
    r"we find|we hold|we are of the view|we are of the opinion|"
    r"in my considered opinion|in our considered opinion|"
    r"the court finds|the court holds|"
    r"it is held|it is found|"
    r"was held to be|is held to be|"
    r"deserves to be dismissed|"
    r"is hereby dismissed|is hereby rejected|"
    r"is hereby quashed|are hereby quashed|"
    r"accordingly|for the reasons stated hereinabove"
    r")\b",
    re.I,
)

rows = []

for _, row in df.iterrows():
    context = str(row["context"])
    lower = context.lower()

    # Remove obvious party/counsel contexts.
    if ATTRIBUTION.search(context):
        continue

    # Remove purely generic legal discussion.
    generic_hits = len(GENERIC.findall(context))
    court_hits = len(COURT_LANGUAGE.findall(context))

    # A strong candidate needs court language OR a very strong
    # dispositive formulation tied to the current proceeding.
    pattern = row["label_pattern"]

    if pattern == "court_finds_frivolous":
        direct = re.search(
            r"\b(?:present|instant|this|said)\s+"
            r"(?:petition|appeal|application|proceeding|proceedings|case|suit)"
            r"\b.{0,180}\b(?:is|was|found to be|held to be)\b.{0,80}\bfrivolous\b",
            lower,
        )
    elif pattern == "court_finds_vexatious":
        direct = re.search(
            r"\b(?:present|instant|this|said)\s+"
            r"(?:petition|appeal|application|proceeding|proceedings|case|suit)"
            r"\b.{0,180}\b(?:is|was|found to be|held to be)\b.{0,80}\bvexatious\b",
            lower,
        )
    else:
        direct = re.search(
            r"\b(?:filing|institution|continuation|prosecution|proceeding|proceedings|"
            r"petition|application|case|suit|fIR|complaint)"
            r"\b.{0,180}\b(?:is|was|would be|amounts to|nothing but)\b"
            r".{0,120}\babuse of (?:the )?process\b",
            lower,
        )

    if not direct and court_hits == 0:
        continue

    # Avoid contexts where the only evidence is generic Section 482 language.
    if generic_hits >= 2 and court_hits == 0 and not direct:
        continue

    rows.append({
        "source_index": row["source_index"],
        "decision_date": row["decision_date"],
        "case_type": row["case_type"],
        "label_pattern": pattern,
        "context": context,
    })

result = pd.DataFrame(rows)

if len(result):
    result = result.drop_duplicates(subset=["source_index"])

result.to_csv(OUTPUT, index=False, encoding="utf-8")

print("HIGH-CONFIDENCE CANDIDATES:", len(result))
print(
    "UNIQUE SOURCE JUDGMENTS:",
    result["source_index"].nunique() if len(result) else 0
)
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

