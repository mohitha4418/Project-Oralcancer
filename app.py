import pandas as pd
import random

rows = []

for i in range(1, 1232):

    cancer = 1 if i <= 577 else 0

    if cancer:
        tobacco = random.choices(["Yes","No"], weights=[0.75,0.25])[0]
        alcohol = random.choices(["Yes","No"], weights=[0.65,0.35])[0]
        betel = random.choices(["Yes","No"], weights=[0.60,0.40])[0]
        lesions = random.choices(["Yes","No"], weights=[0.85,0.15])[0]
        patches = random.choices(["Yes","No"], weights=[0.80,0.20])[0]
        swallowing = random.choices(["Yes","No"], weights=[0.70,0.30])[0]
        bleeding = random.choices(["Yes","No"], weights=[0.60,0.40])[0]
        hygiene = random.choices(["Poor","Good"], weights=[0.65,0.35])[0]
        tumor = round(random.uniform(1.0,4.0),2)

    else:
        tobacco = random.choices(["Yes","No"], weights=[0.20,0.80])[0]
        alcohol = random.choices(["Yes","No"], weights=[0.25,0.75])[0]
        betel = random.choices(["Yes","No"], weights=[0.15,0.85])[0]
        lesions = random.choices(["Yes","No"], weights=[0.10,0.90])[0]
        patches = random.choices(["Yes","No"], weights=[0.10,0.90])[0]
        swallowing = random.choices(["Yes","No"], weights=[0.05,0.95])[0]
        bleeding = random.choices(["Yes","No"], weights=[0.05,0.95])[0]
        hygiene = random.choices(["Poor","Good"], weights=[0.30,0.70])[0]
        tumor = 0

    row = {
        "patient_id": i,
        "image_path": f"images/{i:03d}.jpg",
        "Age": random.randint(30,80),
        "Gender": random.choice(["Male","Female"]),
        "Tobacco_Use": tobacco,
        "Alcohol_Consumption": alcohol,
        "Betel_Quid_Use": betel,
        "HPV_Infection": random.choice(["Yes","No"]),
        "Poor_Oral_Hygiene": hygiene,
        "Oral_Lesions": lesions,
        "White_or_Red_Patches": patches,
        "Difficulty_Swallowing": swallowing,
        "Unexplained_Bleeding": bleeding,
        "Tumor_Size_cm": tumor,
        "Diagnosis": cancer
    }

    rows.append(row)

df = pd.DataFrame(rows)

df.to_csv("oral_cancer_multimodal_dataset.csv", index=False)

print("Dataset created with", len(df), "patients")