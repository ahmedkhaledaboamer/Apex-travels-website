import "./fonts.css";
import "./index.css";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import { loadSiteContent } from "./content/apply";

// Apply the dashboard's published content.json (if any) before the first render.
// The CSS preloader in index.html covers this short wait.
const rootEl = document.getElementById("root");
if (rootEl) {
  loadSiteContent().finally(() => ReactDOM.createRoot(rootEl).render(<App />));
}
