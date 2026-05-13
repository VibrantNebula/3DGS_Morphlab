import { createRoot } from "react-dom/client";
import "./app/styles.css";
import { MorphLabApp } from "./app/MorphLabApp";

const appHost = document.querySelector<HTMLElement>("#app");
if (!appHost) {
  throw new Error("Morph Lab could not find the app host element.");
}

createRoot(appHost).render(<MorphLabApp />);
