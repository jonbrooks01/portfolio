// A JavaScript port of routing.py from github.com/jonbrooks01/Package-Delivery.
// router.test.js checks it against the output of the Python program.
// Times are minutes after midnight.
import route from "../data/route.json";

export const DAY_START = 480;
const CORRECTION_TIME = 620; // package 9's address is fixed at 10:20 AM

const byId = new Map(route.packages.map((p) => [p.id, p]));

function nearest(from, stops) {
  let best = stops[0];
  for (const stop of stops) if (route.matrix[from][stop] < route.matrix[from][best]) best = stop;
  return best;
}

function chooseNextStop(from, now, remaining, mph, checkDeadlines) {
  const stops = [...remaining.keys()];
  const candidate = nearest(from, stops);
  if (!checkDeadlines) return candidate;

  const minutes = (miles) => (miles / mph) * 60;
  const arrival = now + minutes(route.matrix[from][candidate]);
  const atRisk = [];
  for (const stop of stops) {
    if (stop === candidate) continue;
    const due = remaining.get(stop).map((id) => byId.get(id).deadline).filter((d) => d !== null);
    if (!due.length) continue;
    const deadline = Math.min(...due);
    if (arrival + minutes(route.matrix[candidate][stop]) > deadline) atRisk.push([deadline, stop]);
  }
  if (!atRisk.length) return candidate;
  atRisk.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return atRisk[0][1];
}

function runTruck(truck, departs, mph, checkDeadlines) {
  const remaining = new Map();
  for (const id of truck.manifest) {
    const { stop } = byId.get(id);
    remaining.set(stop, [...(remaining.get(stop) ?? []), id]);
  }
  const legs = [];
  let at = 0;
  let now = departs;
  let miles = 0;
  const drive = (to, packages) => {
    const distance = route.matrix[at][to];
    const arrives = now + (distance / mph) * 60;
    legs.push({ from: at, to, leaves: now, arrives, packages });
    miles += distance;
    at = to;
    now = arrives;
  };
  while (remaining.size) {
    const stop = chooseNextStop(at, now, remaining, mph, checkDeadlines);
    const packages = remaining.get(stop);
    remaining.delete(stop);
    drive(stop, packages);
  }
  drive(0, []);
  return { id: truck.id, departs, returns: now, miles, legs };
}

export function runDay({ mph = 18, checkDeadlines = true } = {}) {
  const [one, two, three] = route.trucks;
  const first = runTruck(one, DAY_START, mph, checkDeadlines);
  const second = runTruck(two, 545, mph, checkDeadlines);
  // Two drivers: truck 3 waits for one to return, and for the corrected address.
  const third = runTruck(three, Math.max(Math.min(first.returns, second.returns), CORRECTION_TIME), mph, checkDeadlines);
  const trucks = [first, second, third];

  const delivered = new Map();
  const departed = new Map();
  for (const truck of trucks)
    for (const leg of truck.legs)
      for (const id of leg.packages) {
        delivered.set(id, leg.arrives);
        departed.set(id, truck.departs);
      }
  const packages = route.packages.map((p) => ({ ...p, delivered: delivered.get(p.id), departed: departed.get(p.id) }));
  return {
    trucks,
    packages,
    miles: trucks.reduce((sum, t) => sum + t.miles, 0),
    late: packages.filter((p) => p.deadline !== null && p.delivered > p.deadline),
    ends: Math.max(...trucks.map((t) => t.returns)),
  };
}

export function statusAt(p, time) {
  if (time >= p.delivered) return "Delivered";
  if (time >= p.departed) return "On the truck";
  if (time < p.ready) return "Delayed flight";
  return "At the hub";
}

export function truckAt(truck, time) {
  const xy = (stop) => route.points[stop];
  if (time <= truck.departs) return { point: xy(0), trail: [xy(0)] };
  const trail = [xy(0)];
  for (const leg of truck.legs) {
    if (time >= leg.arrives) {
      trail.push(xy(leg.to));
      continue;
    }
    const part = (time - leg.leaves) / (leg.arrives - leg.leaves);
    const [a, b] = [xy(leg.from), xy(leg.to)];
    const point = [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part];
    return { point, trail: [...trail, point] };
  }
  return { point: xy(0), trail };
}

export function clock(minutes) {
  const total = Math.floor(minutes + 1e-6);
  const hour = Math.floor(total / 60);
  return `${hour % 12 || 12}:${String(total % 60).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}
