import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";

import Welcome from "./Welcome.jsx";
import App from "./App.jsx";
import ShopDashboard from "./ShopDashboard.jsx";
import RiderDashboard from "./RiderDashboard.jsx";
import CustomerTracking from "./CustomerTracking.jsx";
import AdminDashboard from "./AdminDashboard.jsx";

const path = window.location.pathname;

let CurrentApp = Welcome;

if (path.startsWith("/customer")) {
  CurrentApp = App;
} else if (path.startsWith("/shop")) {
  CurrentApp = ShopDashboard;
} else if (path.startsWith("/rider")) {
  CurrentApp = RiderDashboard;
} else if (path.startsWith("/track")) {
  CurrentApp = CustomerTracking;
} else if (path.startsWith("/admin")) {
  CurrentApp = AdminDashboard;
}

createRoot(
  document.getElementById("root")
).render(
  <StrictMode>
    <CurrentApp />
  </StrictMode>
);
