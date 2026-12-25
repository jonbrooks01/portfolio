import React, { useEffect, useState } from "react";
import { profile } from "../data/portfolio";

function savedTheme() {
  try {
    return localStorage.getItem("theme") === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export default function Header() {
  const [theme, setTheme] = useState(savedTheme);
  const next = theme === "dark" ? "light" : "dark";

  useEffect(() => {
    document.body.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("theme", theme);
    } catch {
      // Storage can be blocked. The theme still works for this visit.
    }
  }, [theme]);

  return (
    <header className="hero">
      <nav className="wrap" aria-label="Main">
        <a href="#projects">Projects</a>
        <a href="#skills">Skills</a>
        <a href="#experience">Experience</a>
        <button type="button" onClick={() => setTheme(next)}>
          {next === "dark" ? "Dark theme" : "Light theme"}
        </button>
      </nav>
      <div className="wrap hero-layout">
        <div className="hero-text">
          <h1>{profile.name}</h1>
          <p className="intro">{profile.intro}</p>
          <p>{profile.about}</p>
          <p>{profile.goal}</p>
          <p className="hero-links">
            {profile.links.map((link) => (
              <a key={link.name} href={link.url} target="_blank" rel="noopener noreferrer">{link.name}</a>
            ))}
          </p>
        </div>
        <img src={profile.image} alt={profile.name} width="760" height="1036" />
      </div>
    </header>
  );
}
