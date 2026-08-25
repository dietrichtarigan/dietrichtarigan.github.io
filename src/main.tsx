import { createRoot } from "react-dom/client";
import App from "./app/App.tsx";
import AdminApp from "./app/admin/AdminApp.tsx";
import "./styles/index.css";

// Simple hash route: dietrichtarigan.me/#admin opens the control dashboard.
// Hash routing needs no server-side rewrite rules, so it works reliably on
// GitHub Pages without touching 404.html.
const isAdmin = window.location.hash.replace(/^#\/?/, "") === "admin";

createRoot(document.getElementById("root")!).render(isAdmin ? <AdminApp /> : <App />);
