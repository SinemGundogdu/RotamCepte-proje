import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";

import { UserProvider } from "./context/UserContext";
import { TripProvider } from "./context/TripContext";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <UserProvider>
      <TripProvider>
        <App />
      </TripProvider>
    </UserProvider>
  </StrictMode>
);
