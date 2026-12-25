import React from "react";
import { profile } from "../data/portfolio";

export default function Footer() {
  const linkedIn = profile.links.find((link) => link.name === "LinkedIn");
  return (
    <footer>
      <div className="wrap">
        <p>
          Want to talk about a role?{" "}
          <a href={linkedIn.url} target="_blank" rel="noopener noreferrer">Message me on LinkedIn</a>
        </p>
        <small>&copy; {new Date().getFullYear()} {profile.name}</small>
      </div>
    </footer>
  );
}
