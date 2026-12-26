import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { installMockApi } from "./mock/install.js";
import { prechargerMedicaments } from "./mock/db.js";
import { App } from "./App.jsx";
import "./index.css";

// API de démonstration dans le navigateur. À retirer pour brancher un vrai serveur.
installMockApi();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Le référentiel des médicaments est préchargé après le premier rendu : la
// connexion s'affiche immédiatement, le catalogue arrive en tâche de fond.
setTimeout(prechargerMedicaments, 0);
