import { useEffect, useState } from "react";

export default function Header({ home }) {
  const [theme, setTheme] = useState("light");
  const next = theme === "dark" ? "light" : "dark";

  useEffect(() => setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light"), []);

  function change() {
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Storage can be blocked. The theme still works for this visit.
    }
  }

  const base = home ? "" : "/";
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <nav className="site-nav wrap" aria-label="Main">
        {!home && <a className="nav-name" href="/">Jonathan Brooks</a>}
        <a href={`${base}#projects`}>Projects</a>
        <a href={`${base}#skills`}>Skills</a>
        <a href={`${base}#experience`}>Experience</a>
        <button type="button" onClick={change}>{next === "dark" ? "Dark theme" : "Light theme"}</button>
      </nav>
    </>
  );
}
