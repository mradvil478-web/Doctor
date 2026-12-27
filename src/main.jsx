import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { installMockApi } from "./mock/install.js";
import { App } from "./App.jsx";
import "./index.css";

// API de démonstration dans le navigateur. À retirer pour brancher un vrai serveur.
// Elle précharge aussi le référentiel des médicaments après le premier rendu.
installMockApi();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
