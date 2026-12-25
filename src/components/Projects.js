import React from "react";
import { projects } from "../data/portfolio";

export default function Projects() {
  return (
    <section id="portfolio">
      <h2 className="section-title">Projects</h2>
      <div className="project-grid">
        {projects.map((project) => (
          <article className="project-card" key={project.title}>
            <h3>{project.title}</h3>
            <span className="project-date">{project.date}</span>
            <p>{project.description}</p>
            <ul className="tags">
              {project.technologies.map((tech) => (
                <li key={tech}>{tech}</li>
              ))}
            </ul>
            <a href={project.url} target="_blank" rel="noopener noreferrer" aria-label={`View ${project.title} on GitHub`}>
              <i className="fab fa-github" aria-hidden="true"></i> View on GitHub
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
