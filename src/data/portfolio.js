// All of the site's content lives here. Edit this file to update the site.

export const profile = {
  name: "Jonathan Brooks",
  intro:
    "Software developer with a new computer science degree and 12 years at Puget Sound Naval Shipyard.",
  about:
    "I started at the shipyard as a marine nuclear electrician and now supervise crews of 5 to 15 people. I like learning new technologies, and I bring the same care to code that I bring to work on Navy vessels.",
  goal: "I'm looking for a software role in defense or government technology.",
  links: [
    { name: "GitHub", url: "https://github.com/jonbrooks01" },
    { name: "LinkedIn", url: "https://www.linkedin.com/in/jonathan-brooks/" },
  ],
};

export const site = "https://jonathan-brooks-portfolio.netlify.app";

export const projects = [
  {
    id: "delivery",
    path: "/projects/package-delivery/",
    title: "Package Delivery Router",
    date: "2026",
    description:
      "Python that loads 40 packages onto three trucks and drives the day with no missed deadlines, in 123.3 miles against a 140-mile limit. Move the clock, or slow the trucks down and see when the plan breaks.",
    technologies: ["Python", "algorithms", "27 automated tests"],
    url: "https://github.com/jonbrooks01/Package-Delivery",
  },
  {
    id: "fraud",
    path: "/projects/fraud-detection/",
    title: "Credit Card Fraud Detection",
    date: "2026",
    description:
      "A random forest model that looks for fraud in nearly 1 million synthetic card transactions, where only 1 in 1,000 is fraud.",
    technologies: ["Python", "scikit-learn", "machine learning"],
  },
  {
    id: "debt",
    path: "/projects/debt-tracker/",
    title: "Debt Tracker",
    date: "2026",
    description:
      "A budgeting app that shows when each debt will be paid off, what every paycheck has to cover, and how one extra payment changes the finish date. The demo runs on made-up people and numbers. Built with help from Claude, an AI assistant.",
    technologies: ["JavaScript", "HTML", "CSS"],
    demo: "/demos/debt-tracker/",
  },
  {
    id: "kitchen",
    path: "/projects/lean-kitchen/",
    title: "The Lean Kitchen",
    date: "2026",
    description:
      "A meal-planning web app with 958 gluten-free recipes. It plans the week, combines the shopping list, and scales recipes to the number of people. Built with help from Claude, an AI assistant.",
    technologies: ["JavaScript", "HTML", "CSS"],
  },
];

export const earlierProjects = [
  { title: "ToDo App", technologies: "React, MUI", url: "https://github.com/jonbrooks01/todo-app" },
  { title: "War Games", technologies: "Node.js, Socket.IO", url: "https://github.com/TechTrailblazers/warGames" },
  { title: "Park Finder", technologies: "React, Node.js, MongoDB", url: "https://github.com/Code-301n30-CodeGenius-Studio/trip-advisor-frontend" },
];

export const skills = [
  { group: "Languages", items: ["JavaScript", "Python", "Java", "HTML", "CSS"] },
  { group: "Familiar with", items: ["TypeScript", "C", "C++"] },
  { group: "Frameworks", items: ["React", "React Native", "Redux", "Node.js", "Express", "Socket.IO"] },
  { group: "Data and tools", items: ["MongoDB", "AWS", "Linux", "Git", "Jest", "Swagger"] },
  { group: "Certifications", items: ["ITIL 4 Foundation", "LPI Linux Essentials"] },
];

// Newest first. "mark" is the large year shown beside each entry.
export const experience = [
  {
    mark: "2026",
    title: "B.S., Computer Science",
    place: "Western Governors University",
    dates: "Dec 2023 to Dec 2026",
    details: "Coursework included algorithms, operating systems, software design, information security, and machine learning.",
  },
  {
    mark: "2025",
    title: "First-Level Supervisor",
    place: "Puget Sound Naval Shipyard",
    dates: "Sep 2025 to present",
    details: "Supervise crews of 5 to 15 people doing trade work on Navy vessels, and coordinate schedules with project management.",
  },
  {
    mark: "2023",
    title: "Certificate, Full-Stack JavaScript",
    place: "Code Fellows",
    dates: "2023",
    details: "Advanced Software Development in Full-Stack JavaScript.",
  },
  {
    mark: "2015",
    title: "Boatswain's Mate",
    place: "United States Navy Reserve",
    dates: "Oct 2015 to Dec 2022",
    details: "Planned and led training for a command of about 50 sailors.",
  },
  {
    mark: "2014",
    title: "Marine Nuclear Electrician",
    place: "Puget Sound Naval Shipyard",
    dates: "May 2014 to Sep 2025",
    details: "Completed and inspected complex electrical work, and developed methods that cut wasted labor hours.",
  },
];
