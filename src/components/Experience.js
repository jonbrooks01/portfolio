import React from "react";
import { VerticalTimeline, VerticalTimelineElement } from "react-vertical-timeline-component";
import "react-vertical-timeline-component/style.min.css";
import { experience } from "../data/portfolio";

export default function Experience() {
  return (
    <section id="resume">
      <h2 className="section-title">Experience and Education</h2>
      <VerticalTimeline animate={false}>
        {experience.map((item) => (
          <VerticalTimelineElement
            key={item.title}
            date={item.dates}
            iconStyle={{ background: "#7a6530", color: "#fff" }}
            icon={<i className={`${item.icon} experience-icon`} aria-hidden="true"></i>}
          >
            <h3>{item.title}</h3>
            <h4>{item.place}</h4>
            <p>{item.details}</p>
          </VerticalTimelineElement>
        ))}
      </VerticalTimeline>
    </section>
  );
}
