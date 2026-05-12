import "./app/styles.css";
import { createMorphLabApp } from "./app/createMorphLabApp";

const appHost = document.querySelector<HTMLElement>("#app");
if (!appHost) {
  throw new Error("Morph Lab could not find the app host element.");
}

void createMorphLabApp(appHost);
