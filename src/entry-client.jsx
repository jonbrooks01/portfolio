import { hydrateRoot, createRoot } from "react-dom/client";
import "@fontsource/barlow/latin-400.css";
import "@fontsource/barlow/latin-600.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "./styles.css";
import App from "./App";

const root = document.getElementById("root");
const app = <App path={window.location.pathname} />;
// Built pages already contain their HTML. The dev server starts empty.
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
