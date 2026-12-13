import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import App from "./app/App.tsx";
import { isDraftView } from "./app/content/useContent";
import "./styles/index.css";

// Hash route: dietrichtarigan.dev/#admin opens the control dashboard. It is a
// separate chunk, so visitors never download the code that talks to GitHub.
const AdminApp = lazy(() => import("./app/admin/AdminApp.tsx"));

const wantsAdmin = () => /^#\/?admin$/.test(window.location.hash);
const isAdmin = wantsAdmin();

// Moving between site and dashboard swaps the whole app, so start clean.
window.addEventListener("hashchange", () => {
  if (wantsAdmin() !== isAdmin) window.location.reload();
});

async function start() {
  if (isAdmin || isDraftView) {
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.append(robots);
  }
  if (isAdmin) document.title = "Dashboard";
  else if (isDraftView) await (await import("./app/content/draftView")).followDraft();

  createRoot(document.getElementById("root")!).render(
    isAdmin ? (
      <Suspense fallback={null}>
        <AdminApp />
      </Suspense>
    ) : (
      <App />
    )
  );
}

start();
