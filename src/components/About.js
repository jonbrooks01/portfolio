import React from "react";
import { profile } from "../data/portfolio";

export default function About() {
  return (
    <section id="about">
      <h2 className="section-title">About me</h2>
      <div className="about-layout">
        <img className="polaroid" src={profile.image} alt={profile.name} />
        <div className="about-card">
          {profile.about.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>
      </div>
    </section>
  );
}
