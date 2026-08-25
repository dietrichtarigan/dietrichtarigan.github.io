import { createRoot } from "react-dom/client";
import App from "./app/App.tsx";
import AdminApp from "./app/admin/AdminApp.tsx";
import "./styles/index.css";

// Simple hash route: dietrichtarigan.me/#admin opens the control dashboard.
// Hash routing needs no server-side rewrite rules, so it works reliably on
// GitHub Pages. A visit to the plain path /admin (no hash) 404s on GitHub
// Pages and gets bounced back here via public/404.html, so we also accept
// the plain pathname as a fallback.
const isAdmin =
  window.location.hash.replace(/^#\/?/, "") === "admin" ||
  window.location.pathname.replace(/\/+$/, "") === "/admin";

createRoot(document.getElementById("root")!).render(isAdmin ? <AdminApp /> : <App />);
