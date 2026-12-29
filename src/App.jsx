import Footer from "./components/Footer";
import Home from "./pages/Home";
import { DebtPage, DeliveryPage, FraudPage, KitchenPage } from "./pages/CaseStudies";
import NotFound from "./pages/NotFound";

export const pages = {
  "/": {
    Page: Home,
    title: "Jonathan Brooks | Software Developer",
    description: "Software developer with a computer science degree and 12 years at Puget Sound Naval Shipyard. See a delivery router, a fraud detection model, and more.",
  },
  "/projects/package-delivery/": {
    Page: DeliveryPage,
    title: "Package Delivery Router | Jonathan Brooks",
    description: "Forty packages, three trucks, and no missed deadlines. Replay the delivery day and see when the plan breaks.",
  },
  "/projects/fraud-detection/": {
    Page: FraudPage,
    title: "Credit Card Fraud Detection | Jonathan Brooks",
    description: "A random forest model for card fraud, and why 99.95% accuracy is the wrong thing to look at.",
  },
  "/projects/debt-tracker/": {
    Page: DebtPage,
    title: "Debt Tracker | Jonathan Brooks",
    description: "A budgeting app that works out when each debt ends and what every paycheck has to cover. Try the live demo.",
  },
  "/projects/lean-kitchen/": {
    Page: KitchenPage,
    title: "The Lean Kitchen | Jonathan Brooks",
    description: "A meal-planning web app with 958 gluten-free recipes and one combined shopping list.",
  },
};

export const notFound = { Page: NotFound, title: "Page not found | Jonathan Brooks", description: "This page does not exist." };

export default function App({ path }) {
  const clean = path.endsWith("/") ? path : `${path}/`;
  const { Page } = pages[clean] ?? notFound;
  return (<><Page /><Footer /></>);
}
