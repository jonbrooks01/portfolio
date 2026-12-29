import { useState } from "react";

// Results on the held-out test set, which has 198 fraud cases.
export const models = {
  before: { label: "Before tuning", caught: 118, falseAlarms: 10 },
  after: { label: "After tuning", caught: 121, falseAlarms: 18 },
};
const FRAUD = 198;
const COLUMNS = 22;
const cell = (i) => ({ cx: 10 + (i % COLUMNS) * 20, cy: 10 + Math.floor(i / COLUMNS) * 20 });

export default function FraudDemo() {
  const [chosen, setChosen] = useState("before");
  const { caught, falseAlarms } = models[chosen];
  const precision = Math.round((caught / (caught + falseAlarms)) * 100);

  return (
    <figure className="fraud">
      <fieldset>
        <legend>Show the model</legend>
        {Object.entries(models).map(([key, model]) => (
          <label key={key}>
            <input type="radio" name="model" value={key} checked={chosen === key} onChange={() => setChosen(key)} />
            {model.label}
          </label>
        ))}
      </fieldset>
      <svg viewBox="0 0 440 180" role="img" aria-label={`${FRAUD} dots, one for each fraud case. ${caught} are filled in to show the ones the model caught.`}>
        {Array.from({ length: FRAUD }, (_, i) => (
          <circle key={i} className={i < caught ? "caught" : "missed"} {...cell(i)} r="6.5" />
        ))}
      </svg>
      <p className="fraud-key"><strong>{caught}</strong> of {FRAUD} fraud cases caught</p>
      <svg viewBox="0 0 440 20" role="img" aria-label={`${falseAlarms} squares, one for each false alarm.`}>
        {Array.from({ length: falseAlarms }, (_, i) => (
          <rect key={i} className="alarm" x={4 + i * 20} y="4" width="12" height="12" />
        ))}
      </svg>
      <p className="fraud-key"><strong>{falseAlarms}</strong> good purchases flagged by mistake</p>
      <figcaption><span role="status">When this model flags a purchase, it is right {precision}% of the time.</span></figcaption>
    </figure>
  );
}
