import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "./App";
import { earlierProjects, experience, projects } from "./data/portfolio";

const show = (path) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);

beforeEach(() => localStorage.clear());

test("home page lists every project and role", () => {
  show("/");
  [...projects, ...experience].forEach((item) =>
    expect(screen.getByRole("heading", { name: item.title })).toBeInTheDocument()
  );
});

test("project links point to different repositories", () => {
  const urls = [...projects, ...earlierProjects].map((p) => p.url).filter(Boolean);
  urls.forEach((url) => expect(url).toMatch(/^https:\/\/github\.com\/[^/]+\/[^/]+$/));
  expect(new Set(urls).size).toBe(urls.length);
});

test("about page opens directly", () => {
  show("/about");
  expect(screen.getByRole("heading", { name: "About me" })).toBeInTheDocument();
});

test("theme button switches to dark", () => {
  show("/");
  fireEvent.click(screen.getByRole("button", { name: "Switch to dark theme" }));
  expect(document.body).toHaveAttribute("data-theme", "dark");
});
