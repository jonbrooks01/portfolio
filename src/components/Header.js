import React, { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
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
    <header>
      <nav aria-label="Main">
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/about">About</NavLink>
        <button type="button" onClick={() => setTheme(next)} aria-label={`Switch to ${next} theme`}>
          <i className={theme === "dark" ? "fas fa-sun" : "fas fa-moon"} aria-hidden="true"></i>
        </button>
      </nav>
      <div className="hero">
        <i className="fas fa-laptop-code hero-icon" aria-hidden="true"></i>
        <h1>{profile.name}</h1>
        <p>{profile.title}</p>
      </div>
    </header>
  );
}
