import pandas as pd

path = "data/processed/classification/frivolous_candidates.parquet"

df = pd.read_parquet(path)

print("ROWS:", len(df))

for i, row in df.head(10).iterrows():
    print("\n" + "=" * 80)
    print("INDEX:", i)
    print("MATCH:", row["matched_terms"])
    print("DATE:", row["decision_date"])
    print("TYPE:", row["case_type"])
    print("-" * 80)
    print(row["full_text"][:5000])

