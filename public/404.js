// GitHub Pages has no server-side routing, so /admin lands here. Send it to
// the dashboard's hash route. (On Vercel, vercel.json handles this instead.)
if (location.pathname.replace(/\/+$/, "") === "/admin") location.replace("/#admin");
