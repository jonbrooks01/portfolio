import { profile } from "../data/portfolio";

export default function Footer() {
  const linkedIn = profile.links.find((link) => link.name === "LinkedIn");
  return (
    <footer>
      <div className="wrap">
        <p>Want to talk about a role? <a href={linkedIn.url}>Message me on LinkedIn</a></p>
        <a href="https://github.com/jonbrooks01/portfolio">See how this site is built</a>
      </div>
    </footer>
  );
}
