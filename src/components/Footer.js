import React from "react";
import { profile } from "../data/portfolio";

export default function Footer() {
  return (
    <footer>
      <div className="social-links">
        {profile.links.map((link) => (
          <a key={link.name} href={link.url} target="_blank" rel="noopener noreferrer" aria-label={link.name}>
            <i className={link.icon} aria-hidden="true"></i>
          </a>
        ))}
      </div>
      <small>Copyright &copy; {new Date().getFullYear()} {profile.name}</small>
    </footer>
  );
}
