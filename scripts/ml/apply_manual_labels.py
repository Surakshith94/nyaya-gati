import pandas as pd

PATH = "data/processed/classification/manual_annotation.csv"

labels = {
    # Batch 1
    31360: 0, 19221: 0, 2273: 1, 2717: 0, 2620: 1,
    2559: 0, 1695: 0, 3783: 0, 33734: 0, 36309: 0,
    3316: 1, 3829: 1, 36272: 0, 3850: 1, 36305: 0,
    36834: 0, 3267: 1, 3848: 1, 3457: 1, 6061: 1,
    31312: 0, 39925: 0, 38374: 1, 38765: 0, 5952: 1,

    # Batch 2
    6335: 1, 6159: 1, 32292: 0, 30099: 0, 39225: 0,
    38578: 0, 39332: 1, 38393: 0, 29944: 0, 5446: 0,
    5496: 1, 39449: 1, 38504: 0, 3359: 0, 5483: 0,
    49089: 0,

    # Batch 3
    40740: 1, 38106: 0, 40284: 1, 40318: 0, 38007: 0,
    40463: 1, 40929: 1, 40977: 1, 41124: 1, 40353: 1,
    40354: 1, 40723: 1, 40280: 1, 40426: 1, 40298: 1,
    40719: 1, 40913: 1,

    # Batch 4
    40348: 0, 37580: 0, 37517: 0, 42401: 0, 37501: 0,
    21408: 1, 25767: 0, 37929: 0, 42354: 1, 35938: 0,
    41277: 0, 35879: 0, 36005: 0, 36016: 0, 40110: 0,
    40072: 0, 20251: 1,
    
        # Pending review batch 1
    3400: 0, 32197: 0, 32226: 0, 32305: 0, 39144: 0,
    4099: 0, 6600: 1, 6141: 0, 29644: 1, 29693: 0,
    32252: 0, 49253: 0, 48394: 1, 49277: 1, 6246: 1,

    # Pending review batch 2
    27881: 1, 28466: 0, 44550: 1, 46090: 0, 30208: 1,
    5765: 1, 40765: 0, 40464: 0, 40907: 0, 49827: 0,
    # Current pending review batch
    37725: 0, 40377: 0, 41135: 0, 40662: 1, 41028: 1,
    40447: 0, 40576: 0, 40640: 1, 40742: 1, 40793: 1,
    41049: 1, 41101: 0, 40763: 1, 41042: 1, 40544: 1,
    37963: 0, 38035: 1, 18861: 0, 40466: 0, 38188: 1,
        # Pending review batch 1
    40345: 0, 38130: 0, 37571: 0, 37989: 0, 40828: 0,
    40632: 0, 40778: 0, 23156: 1, 40150: 0, 30650: 0,
    40035: 0, 13505: 1, 20241: 1, 30594: 0, 36062: 0,
    30833: 0, 9750: 1, 30694: 0, 24574: 1,
        # Final 9 pending cases
    24705: 0,
    40000: 1,
    40121: 1,
    40151: 1,
    40128: 1,
    40149: 1,
    39979: 1,
    40109: 1,
    39958: 1,
}

df = pd.read_csv(PATH)

df["source_index"] = df["source_index"].astype(int)

# Force columns to object so text and integer labels can be assigned safely.
df["validated_label"] = df["validated_label"].astype("object")
df["validation_status"] = df["validation_status"].astype("object")
df["validation_notes"] = df["validation_notes"].astype("object")

updated = 0

for source_index, label in labels.items():
    mask = df["source_index"] == source_index

    if mask.any():
        df.loc[mask, "validated_label"] = label
        df.loc[mask, "validation_status"] = "VALIDATED"
        df.loc[mask, "validation_notes"] = "Manual legal validation"
        updated += 1

df.to_csv(PATH, index=False)

print("LABEL UPDATE COMPLETE")
print("Cases updated:", updated)
print()
print("VALIDATION STATUS:")
print(df["validation_status"].value_counts(dropna=False))
print()
print("VALIDATED LABELS:")
print(df["validated_label"].value_counts(dropna=False))
print()
print("PENDING CASES:", (df["validation_status"] != "VALIDATED").sum())
