import Header from "../components/Header";
import RouteDemo from "../components/RouteDemo";
import FraudDemo from "../components/FraudDemo";
import { earlierProjects, experience, profile, projects, skills } from "../data/portfolio";

const [delivery, fraud, debt, kitchen] = projects;

function ProjectText({ project, more }) {
  return (
    <div className="project-text">
      <h3>{project.title}</h3>
      <p className="built-with">{project.date}. {project.technologies.join(", ")}</p>
      <p>{project.description}</p>
      <p className="links">
        <a href={project.path}>{more}</a>
        {project.demo && <a href={project.demo}>Open the live demo</a>}
        {project.url && <a href={project.url}>See the code</a>}
      </p>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <header className="hero">
        <svg className="hull" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 17C45 17 76 14.500 98 9C95 34 90 66 85 100H0Z" />
        </svg>
        <Header home />
        <div className="wrap hero-text">
          <h1>{profile.name}</h1>
          <p className="intro">{profile.intro}</p>
          <p>{profile.about}</p>
          <p>{profile.goal}</p>
          <p className="links">
            {profile.links.map((link) => <a key={link.name} href={link.url}>{link.name}</a>)}
          </p>
        </div>
      </header>

      <main id="main">
        <section id="projects" className="wrap">
          <h2>Projects</h2>
          <article className="project project-wide">
            <ProjectText project={delivery} more="How the routing works" />
            <RouteDemo />
          </article>
          <article className="project">
            <ProjectText project={fraud} more="What the results mean" />
            <FraudDemo />
          </article>
          <article className="project">
            <ProjectText project={debt} more="How the payoff plan works" />
            <a href={debt.demo}>
              <img src="/images/debt-tracker.jpg" alt="Open the Debt Tracker demo, which shows a chart of total owed falling to zero" width="1400" height="896" loading="lazy" />
            </a>
          </article>
          <article className="project">
            <ProjectText project={kitchen} more="How the app is put together" />
            <img src="/images/lean-kitchen.jpg" alt="The Lean Kitchen's planner showing a week of meals" width="1400" height="896" loading="lazy" />
          </article>
          <p className="earlier">
            Earlier work from 2023:{" "}
            {earlierProjects.map((project, i) => (
              <span key={project.title}>
                <a href={project.url}>{project.title}</a>
                {` (${project.technologies})${i < earlierProjects.length - 1 ? "; " : "."}`}
              </span>
            ))}
          </p>
        </section>

        <section id="skills" className="wrap">
          <h2>Skills</h2>
          <dl>
            {skills.map(({ group, items }) => (
              <div key={group}><dt>{group}</dt><dd>{items.join(", ")}</dd></div>
            ))}
          </dl>
        </section>

        <section id="experience">
          <svg className="hull" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path className="boot" d="M0 0H92L91.600 2.200H0Z" />
            <path d="M0 2.200H91.600C88 28 82 62 70 100H0Z" />
          </svg>
          <div className="wrap">
            <h2>Experience and education</h2>
            <ol>
              {experience.map((item) => (
                <li key={item.title}>
                  <span className="mark" aria-hidden="true">{item.mark}</span>
                  <div>
                    <h3>{item.title}</h3>
                    <p className="place">{item.place}, {item.dates}</p>
                    <p>{item.details}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>
    </>
  );
}
