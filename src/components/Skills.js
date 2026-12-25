import React from "react";
import { skills } from "../data/portfolio";

export default function Skills() {
  return (
    <section id="skills" className="wrap">
      <h2>Skills</h2>
      <dl>
        {skills.map(({ group, items }) => (
          <div key={group}>
            <dt>{group}</dt>
            <dd>{items.join(", ")}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
