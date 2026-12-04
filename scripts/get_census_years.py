# downloads % of homes with kids and median rent for our 20 Boston ZIPs, 2015-2024
# source: Census ACS 5-year
#   B11005 = households with people under 18
#   B25064 = median gross rent
import json, csv, urllib.request, urllib.error
import os
KEY = os.environ["CENSUS_KEY"]  

zips = ["02115","02134","02215","02135","02120","02130","02118","02125","02119","02116",
        "02111","02114","02128","02127","02124","02121","02122","02113","02136","02131"]

def ask_census(year, z):
    # try without the state first, then with Massachusetts (25) for older years
    for state in ["", "&in=state:25"]:
        url = (f"https://api.census.gov/data/{year}/acs/acs5"
               f"?get=B11005_001E,B11005_002E,B25064_001E"
               f"&for=zip%20code%20tabulation%20area:{z}{state}"
               f"&key={KEY}")
        try:
            text = urllib.request.urlopen(url).read().decode()
        except urllib.error.HTTPError as e:
            text = e.read().decode()  # keep the Census's error message
        if text.strip().startswith("["):
            return json.loads(text)
    # if both failed, show what the Census said so we can fix it
    print("Failed on year", year, "ZIP", z)
    print("Census said:", text[:300])
    raise SystemExit

rows = []
for year in range(2015, 2025):
    for z in zips:
        data = ask_census(year, z)
        total, kids, rent = int(data[1][0]), int(data[1][1]), int(data[1][2])
        rows.append([z, year, total, kids, round(kids / total * 100, 1), rent])
    print("done", year)

with open("data/census_by_year.csv", "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["zip_code", "year", "total_households", "households_with_kids",
                "pct_with_kids", "median_rent"])
    w.writerows(rows)
print("saved data/census_by_year.csv")