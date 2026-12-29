import { useEffect, useMemo, useRef, useState } from "react";
import route from "../data/route.json";
import { clock, DAY_START, runDay, statusAt, truckAt } from "../lib/router";

const xs = route.points.map((p) => p[0]);
const ys = route.points.map((p) => p[1]);
const viewBox = [-0.7, -0.7, Math.max(...xs) + 1.4, Math.max(...ys) + 1.4].map((n) => n.toFixed(2)).join(" ");
const line = (points) => points.map((p) => p.map((n) => n.toFixed(3)).join(",")).join(" ");
const PLAY_MS = 14000;

function verdict(day, mph, checkDeadlines) {
  const miles = `${day.miles.toFixed(1)} miles`;
  if (!day.late.length) return { ok: true, text: `Every deadline met in ${miles}.` };
  const n = day.late.length;
  const saved = !checkDeadlines && !runDay({ mph, checkDeadlines: true }).late.length;
  return {
    ok: false,
    text: `${n} late ${n === 1 ? "package" : "packages"}, ${miles}.${saved ? " Turn the deadline check on to fix it." : ""}`,
  };
}

export default function RouteDemo() {
  const [mph, setMph] = useState(18);
  const [checkDeadlines, setCheck] = useState(true);
  const [time, setTime] = useState(590);
  const [playing, setPlaying] = useState(false);
  const frame = useRef(0);

  const day = useMemo(() => runDay({ mph, checkDeadlines }), [mph, checkDeadlines]);
  const end = Math.ceil(day.ends);
  const now = Math.min(time, end);

  useEffect(() => {
    if (!playing) return undefined;
    let last;
    const step = (stamp) => {
      const moved = last === undefined ? 0 : ((stamp - last) / PLAY_MS) * (end - DAY_START);
      last = stamp;
      setTime((t) => Math.min(t + moved, end));
      frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame.current);
  }, [playing, end]);

  useEffect(() => {
    if (playing && time >= end) setPlaying(false);
  }, [playing, time, end]);

  function play() {
    if (!playing && now >= end) setTime(DAY_START);
    setPlaying(!playing);
  }

  const statuses = day.packages.map((p) => statusAt(p, now));
  const count = (...names) => statuses.filter((s) => names.includes(s)).length;
  const done = new Set(day.packages.filter((p) => now >= p.delivered).map((p) => p.stop));
  const lateStops = new Set(day.late.filter((p) => now >= p.deadline).map((p) => p.stop));
  const result = verdict(day, mph, checkDeadlines);

  return (
    <div className="demo">
      <div className="demo-map">
        <svg viewBox={viewBox} role="img" aria-label={`Map of the three truck routes at ${clock(now)}. ${count("Delivered")} of 40 packages delivered.`}>
          {day.trucks.map((truck) => (
            <polyline key={truck.id} className="route-plan" points={line([route.points[0], ...truck.legs.map((l) => route.points[l.to])])} />
          ))}
          {day.trucks.map((truck) => (
            <polyline key={truck.id} className={`trail truck-${truck.id}`} points={line(truckAt(truck, now).trail)} />
          ))}
          {route.points.map(([x, y], stop) =>
            stop === 0 ? (
              <rect key={stop} className="hub" x={x - 0.24} y={y - 0.24} width="0.48" height="0.48" />
            ) : (
              <circle key={stop} className={lateStops.has(stop) ? "stop late" : done.has(stop) ? "stop done" : "stop"} cx={x} cy={y} r="0.15" />
            )
          )}
          {day.trucks.filter((t) => now > t.departs && now < t.returns).map((truck) => {
            const [x, y] = truckAt(truck, now).point;
            return (
              <g key={truck.id} className={`truck truck-${truck.id}`} transform={`translate(${x.toFixed(3)} ${y.toFixed(3)})`}>
                <circle r="0.36" />
                <text y="0.15">{truck.id}</text>
              </g>
            );
          })}
        </svg>
        <p className="demo-note">
          Square: the hub. Numbered dots: the trucks. The project has a distance table but no coordinates, so stop
          positions are estimated from it.
        </p>
      </div>

      <div className="demo-panel">
        <p className="demo-clock">{clock(now)}</p>
        <dl className="demo-counts">
          <div><dt>At the hub</dt><dd>{count("At the hub", "Delayed flight")}</dd></div>
          <div><dt>On trucks</dt><dd>{count("On the truck")}</dd></div>
          <div><dt>Delivered</dt><dd>{count("Delivered")}</dd></div>
        </dl>
        <div className="demo-time">
          <button type="button" className="button" onClick={play}>{playing ? "Pause" : "Play the day"}</button>
          <label>
            <span>Time of day</span>
            <input type="range" min={DAY_START} max={end} step="1" value={Math.round(now)} aria-valuetext={clock(now)}
              onChange={(e) => { setPlaying(false); setTime(Number(e.target.value)); }} />
          </label>
        </div>
        <label className="demo-speed">
          <span>Truck speed <strong>{mph.toFixed(1)} mph</strong></span>
          <input type="range" min="10" max="18" step="0.1" value={mph} aria-valuetext={`${mph.toFixed(1)} miles per hour`}
            onChange={(e) => setMph(Number(e.target.value))} />
        </label>
        <p className="demo-presets">
          <button type="button" onClick={() => setMph(18)}>Planned, 18</button>
          <button type="button" onClick={() => setMph(12.3)}>Breaking point, 12.3</button>
          <button type="button" onClick={() => setMph(10)}>Gridlock, 10</button>
        </p>
        <label className="demo-check">
          <input type="checkbox" checked={checkDeadlines} onChange={(e) => setCheck(e.target.checked)} />
          Check deadlines before each stop
        </label>
        <div className={result.ok ? "demo-result" : "demo-result missed"} role="status">
          <p>{result.text}</p>
          {day.late.length > 0 && (
            <ul>
              {day.late.map((p) => (
                <li key={p.id}>Package {p.id}: due {clock(p.deadline)}, arrives {p.delivered - p.deadline < 1 ? "less than a minute late" : clock(p.delivered)}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <details className="demo-list">
        <summary>All 40 packages at {clock(now)}</summary>
        <div className="table-scroll" tabIndex="0" role="region" aria-label="Package status table">
          <table>
            <thead><tr><th scope="col">Package</th><th scope="col">Truck</th><th scope="col">Due</th><th scope="col">Status</th></tr></thead>
            <tbody>
              {day.packages.map((p, i) => (
                <tr key={p.id}>
                  <th scope="row">{p.id}</th>
                  <td>{p.truck}</td>
                  <td>{p.deadline ? clock(p.deadline) : "End of day"}</td>
                  <td>{statuses[i]}{statuses[i] === "Delivered" && ` at ${clock(p.delivered)}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
