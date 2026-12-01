/* src/app/main.tsx — FSAA app layer (Vite template): providers + router wiring.
   Composition root of a plain-React FSAA app: no feature code, no chrome. */

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AppRouter } from "@pages/router";
/* Design tokens first, then shared-primitive styles, then the base globals:
   later sheets may override the earlier ones. */
import "@app/tokens.css";
import "@shared/ui/primitives.css";
import "@app/globals.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <div className="page">
        <AppRouter />
      </div>
    </BrowserRouter>
  </StrictMode>,
);
