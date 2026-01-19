import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import LicenseManager from "./components/LicenseManager";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <LicenseManager>
      <App />
    </LicenseManager>
  </StrictMode>,
);
