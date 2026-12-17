import React from "react";
import ReactDOM from "react-dom/client";
import { PresetsProvider } from "./lib/PresetsContext";
import MasherPage from "./pages/MasherPage";
import "./index.css";

const root = document.getElementById("root");
if (!root) throw new Error("Visualizer Masher: missing root element");

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <PresetsProvider>
      <MasherPage />
    </PresetsProvider>
  </React.StrictMode>,
);
