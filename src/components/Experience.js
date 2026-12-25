import React from "react";
import { experience } from "../data/portfolio";

export default function Experience() {
  return (
    <section id="experience">
      <div className="wrap">
        <h2>Experience and education</h2>
        <ol>
          {experience.map((item) => (
            <li key={item.title}>
              <span className="mark" aria-hidden="true">{item.mark}</span>
              <div>
                <h3>{item.title}</h3>
                <p className="place">{item.place}, {item.dates}</p>
                <p>{item.details}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
