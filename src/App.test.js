import { fireEvent, render, screen } from "@testing-library/react";
import App from "./App";
import { earlierProjects, experience, projects } from "./data/portfolio";

beforeEach(() => localStorage.clear());

test("page lists every project and role", () => {
  render(<App />);
  [...projects, ...experience].forEach((item) =>
    expect(screen.getByRole("heading", { name: item.title })).toBeInTheDocument()
  );
});

test("menu links point to sections on the page", () => {
  const { container } = render(<App />);
  container.querySelectorAll("nav a").forEach((link) =>
    expect(container.querySelector(link.getAttribute("href"))).not.toBeNull()
  );
});

test("project links point to different repositories", () => {
  const urls = [...projects, ...earlierProjects].map((p) => p.url).filter(Boolean);
  urls.forEach((url) => expect(url).toMatch(/^https:\/\/github\.com\/[^/]+\/[^/]+$/));
  expect(new Set(urls).size).toBe(urls.length);
});

test("theme button switches to dark", () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Dark theme" }));
  expect(document.body).toHaveAttribute("data-theme", "dark");
});
