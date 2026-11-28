import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Dev only: the 3D scene and scroll timeline live outside React, so a partial
// hot update would leave them out of sync with the new DOM. Reload instead.
if (import.meta.hot) {
  import.meta.hot.on("vite:beforeUpdate", () => window.location.reload());
}
