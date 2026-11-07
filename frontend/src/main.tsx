import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4";
import App from "./app/App";
import { DateLocalizationProvider } from "./app/providers/DateLocalization";
import "./app/styles/index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <DateLocalizationProvider>
      <App />
    </DateLocalizationProvider>
  </React.StrictMode>,
);
