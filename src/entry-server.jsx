import { renderToString } from "react-dom/server";
import App, { notFound, pages } from "./App";
import { profile, site } from "./data/portfolio";

export { notFound, pages, profile, site };
export const render = (path) => renderToString(<App path={path} />);
