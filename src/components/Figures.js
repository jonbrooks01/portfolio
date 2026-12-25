import React from "react";

// 198 fraud cases in the test set. The model caught the first 118 dots.
function FraudFigure() {
  const columns = 22;
  return (
    <figure>
      <svg viewBox="0 0 440 180" role="img" aria-label="198 dots, one for each fraud case. 118 are filled in to show the cases the model caught.">
        {Array.from({ length: 198 }, (_, i) => (
          <circle
            key={i}
            className={i < 118 ? "caught" : "missed"}
            cx={10 + (i % columns) * 20}
            cy={10 + Math.floor(i / columns) * 20}
            r="6.5"
          />
        ))}
      </svg>
      <figcaption>Each dot is a fraud case in the test set. The model caught the 118 solid ones.</figcaption>
    </figure>
  );
}

const trucks = [
  { name: "Truck 1", miles: 34.6 },
  { name: "Truck 2", miles: 36.8 },
  { name: "Truck 3", miles: 51.9 },
];

function DeliveryFigure() {
  return (
    <figure>
      <div className="miles" role="img" aria-label="Truck 1 drove 34.6 miles, truck 2 drove 36.8, and truck 3 drove 51.9, out of a 140-mile limit.">
        {trucks.map((truck) => (
          <div key={truck.name} style={{ width: `${(truck.miles / 140) * 100}%` }}>
            <span>{truck.name}</span>
            <strong>{truck.miles}</strong>
          </div>
        ))}
      </div>
      <figcaption>Miles driven by each truck. The full width is the 140-mile limit.</figcaption>
    </figure>
  );
}

function KitchenFigure() {
  return (
    <figure>
      <img src="/images/lean-kitchen.jpg" alt="The Lean Kitchen's planner showing a week of meals" width="1400" height="896" loading="lazy" />
    </figure>
  );
}

const figures = { fraud: FraudFigure, kitchen: KitchenFigure, delivery: DeliveryFigure };

export default function Figure({ id }) {
  const Content = figures[id];
  return Content ? <Content /> : null;
}
