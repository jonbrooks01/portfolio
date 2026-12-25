import React from "react";
import { earlierProjects, projects } from "../data/portfolio";
import Figure from "./Figures";

export default function Projects() {
  return (
    <section id="projects" className="wrap">
      <h2>Projects</h2>
      {projects.map((project) => (
        <article className="project" key={project.id}>
          <div>
            <h3>{project.title}</h3>
            <p className="built-with">{project.date}. {project.technologies.join(", ")}</p>
            <p>{project.description}</p>
            {project.url && (
              <a href={project.url} target="_blank" rel="noopener noreferrer" aria-label={`View ${project.title} on GitHub`}>
                View on GitHub
              </a>
            )}
          </div>
          <Figure id={project.id} />
        </article>
      ))}
      <p className="earlier">
        Earlier work from 2023:{" "}
        {earlierProjects.map((project, i) => (
          <React.Fragment key={project.title}>
            <a href={project.url} target="_blank" rel="noopener noreferrer">{project.title}</a>
            {` (${project.technologies})${i < earlierProjects.length - 1 ? "; " : "."}`}
          </React.Fragment>
        ))}
      </p>
    </section>
  );
}
