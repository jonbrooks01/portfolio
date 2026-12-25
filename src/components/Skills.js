import React from "react";
import { skills } from "../data/portfolio";

export default function Skills() {
  return (
    <section id="skills">
      <h2 className="section-title">Skills</h2>
      <ul className="skill-list">
        {skills.map((skill) => (
          <li key={skill.name}>
            <i className={skill.icon} aria-hidden="true"></i>
            {skill.name}
          </li>
        ))}
      </ul>
    </section>
  );
}
