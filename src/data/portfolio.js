// All of the site's content lives here. Edit this file to update the site.

export const profile = {
  name: "Jonathan Brooks",
  title: "Software Developer",
  image: "/images/myProfile.jpg",
  about: [
    "Hello, my name is Jonathan Brooks and I am a software developer. I earned my B.S. in Computer Science from Western Governors University in December 2026, after completing the full-stack JavaScript program at Code Fellows.",
    "I work at Puget Sound Naval Shipyard, where I started as a marine nuclear electrician and now supervise crews of 5 to 15 people. I also served in the United States Navy Reserve.",
    "I enjoy taking on new challenges and learning new technologies. I am detail oriented, I learn from the people around me, and I work hard to help my team finish the job.",
  ],
  links: [
    { name: "GitHub", url: "https://github.com/jonbrooks01", icon: "fab fa-github" },
    { name: "LinkedIn", url: "https://www.linkedin.com/in/jonathan-brooks/", icon: "fab fa-linkedin-in" },
  ],
};

export const projects = [
  {
    title: "Package Delivery Router",
    date: "2026",
    description:
      "A routing simulation that delivers 40 packages across three trucks with no missed deadlines in 123.3 miles, against a 140-mile limit. Includes a self-resizing hash table written from scratch and 27 automated tests.",
    technologies: ["Python"],
    url: "https://github.com/jonbrooks01/Package-Delivery",
  },
  {
    title: "ToDo App",
    date: "2023",
    description:
      "A task manager that sets who can edit and complete tasks based on each user's access level.",
    technologies: ["JavaScript", "React", "SCSS", "MUI"],
    url: "https://github.com/jonbrooks01/todo-app",
  },
  {
    title: "War Games",
    date: "2023",
    description:
      "A team project: a text-based strategy game where countries launch attacks, automated defenses respond, and players can message each other.",
    technologies: ["JavaScript", "Node.js", "Socket.IO"],
    url: "https://github.com/TechTrailblazers/warGames",
  },
  {
    title: "Park Finder",
    date: "2023",
    description:
      "A team project that helps travelers find parks near their destination, with current weather and user reviews.",
    technologies: ["React", "Node.js", "MongoDB"],
    url: "https://github.com/Code-301n30-CodeGenius-Studio/trip-advisor-frontend",
  },
  {
    title: "Milkshakes R Us",
    date: "2023",
    description:
      "A team project that recommends a milkshake based on a short quiz about the flavors you like.",
    technologies: ["HTML", "CSS", "JavaScript"],
    url: "https://github.com/CodeFellows-201n30-Team1/MilkshakesRUs",
  },
  {
    title: "Odd Duck",
    date: "2023",
    description:
      "A product poll that charts how often each item was shown and how often it was picked.",
    technologies: ["HTML", "CSS", "JavaScript"],
    url: "https://github.com/jonbrooks01/odd-duck",
  },
];

export const skills = [
  { name: "JavaScript", icon: "devicon-javascript-plain" },
  { name: "Python", icon: "devicon-python-plain" },
  { name: "Java", icon: "devicon-java-plain" },
  { name: "TypeScript", icon: "devicon-typescript-plain" },
  { name: "C++", icon: "devicon-cplusplus-plain" },
  { name: "C", icon: "devicon-c-plain" },
  { name: "React", icon: "devicon-react-original" },
  { name: "Node.js", icon: "devicon-nodejs-plain" },
  { name: "Express", icon: "devicon-express-original" },
  { name: "MongoDB", icon: "devicon-mongodb-plain" },
  { name: "HTML", icon: "devicon-html5-plain" },
  { name: "CSS", icon: "devicon-css3-plain" },
  { name: "AWS", icon: "devicon-amazonwebservices-plain-wordmark" },
  { name: "Linux", icon: "devicon-linux-plain" },
  { name: "Git", icon: "devicon-git-plain" },
];

export const experience = [
  {
    title: "First-Level Supervisor",
    place: "Puget Sound Naval Shipyard",
    dates: "Sep 2025 – Present",
    icon: "fas fa-users",
    details: "Supervise crews of 5 to 15 people and coordinate work schedules with project management.",
  },
  {
    title: "Marine Nuclear Electrician",
    place: "Puget Sound Naval Shipyard",
    dates: "May 2014 – Sep 2025",
    icon: "fas fa-bolt",
    details: "Completed and inspected complex electrical work, and developed new methods that cut wasted labor hours.",
  },
  {
    title: "B.S., Computer Science",
    place: "Western Governors University",
    dates: "Dec 2023 – Dec 2026",
    icon: "fas fa-graduation-cap",
    details: "Also earned ITIL 4 Foundation and LPI Linux Essentials certifications in 2026.",
  },
  {
    title: "Certificate, Full-Stack JavaScript",
    place: "Code Fellows",
    dates: "2023",
    icon: "fas fa-laptop-code",
    details: "Advanced Software Development in Full-Stack JavaScript.",
  },
  {
    title: "Boatswain's Mate",
    place: "United States Navy Reserve",
    dates: "Oct 2015 – Dec 2022",
    icon: "fas fa-anchor",
    details: "Planned and led training for a command of about 50 sailors.",
  },
];
