import React from "react";
import { earlierProjects, projects } from "../data/portfolio";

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
            {project.url && (
              <a href={project.url} target="_blank" rel="noopener noreferrer" aria-label={`View ${project.title} on GitHub`}>
                <i className="fab fa-github" aria-hidden="true"></i> View on GitHub
              </a>
            )}
          </article>
        ))}
      </div>
      <div className="earlier">
        <h3>Earlier projects (2023)</h3>
        <ul>
          {earlierProjects.map((project) => (
            <li key={project.title}>
              <a href={project.url} target="_blank" rel="noopener noreferrer">{project.title}</a>
              {" "}({project.technologies})
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
