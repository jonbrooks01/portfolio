"""Export the delivery day from the Package-Delivery repo for the portfolio demo.

Usage: python3 scripts/export_route.py path/to/Package-Delivery src/data/route.json
"""
import json, os, sys
import numpy as np
from scipy.optimize import minimize

repo, out = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
sys.path.insert(0, repo)
os.chdir(repo)
import locations, main, routing, time_utils

minutes = lambda t: None if t is None else round(t.total_seconds() / 60, 4)
day = main.build_day()
matrix, index = day["matrix"], day["address_index"]
n = len(matrix)
D = np.array([[matrix[i][j] for j in range(n)] for i in range(n)], float)
D = np.maximum(D, D.T)

# The project has a distance table but no coordinates, so place the stops where
# their straight-line gaps match the table as closely as possible.
J = np.eye(n) - 1 / n
w, v = np.linalg.eigh(-0.5 * J @ (D**2) @ J)
start = (v[:, -2:] * np.sqrt(w[-2:])).ravel()
iu = np.triu_indices(n, 1)
def stress(x):
    p = x.reshape(n, 2)
    return ((np.hypot(*(p[iu[0]] - p[iu[1]]).T) - D[iu]) ** 2).sum()
pts = minimize(stress, start, method="L-BFGS-B").x.reshape(n, 2)
fit = np.corrcoef(np.hypot(*(pts[iu[0]] - pts[iu[1]]).T), D[iu])[0, 1]
if np.ptp(pts[:, 0]) < np.ptp(pts[:, 1]):
    pts = pts[:, ::-1]
pts = pts - pts.min(0)

data = {
    "matrix": [[matrix[i][j] for j in range(n)] for i in range(n)],
    "points": [[round(float(a), 2), round(float(b), 2)] for a, b in pts],
    "packages": [
        {"id": i, "stop": locations.resolve(index, p.address), "address": p.address,
         "deadline": minutes(p.deadline), "ready": minutes(p.available_at), "truck": p.truck_id,
         "delivered": minutes(p.delivery_time)}
        for i, p in sorted(day["packages"].items())],
    "trucks": [
        {"id": i, "departs": minutes(t.departure_time), "returns": minutes(t.return_time),
         "miles": round(t.mileage, 1), "manifest": list(t.manifest)}
        for i, t in sorted(day["trucks"].items())],
}
json.dump(data, open(out, "w"), separators=(",", ":"))
print("map fit", round(float(fit), 3), "miles", round(day["total_mileage"], 1))

if "--check" in sys.argv:
    routing.choose_next_stop = lambda c, t, r, p, m: min(r, key=lambda k: m[c][k])
    d = main.build_day()
    late = [(i, minutes(p.delivery_time), minutes(p.deadline)) for i, p in d["packages"].items() if p.deadline and p.delivery_time > p.deadline]
    print("nearest only: miles", round(d["total_mileage"], 1), "late", late, [round(t.mileage,1) for t in d["trucks"].values()])
