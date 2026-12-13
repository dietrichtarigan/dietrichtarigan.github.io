// Applies the saved (or system) theme before first paint. Kept as its own file
// because the Content-Security-Policy forbids inline scripts.
(function () {
  var stored = null;
  try {
    stored = localStorage.getItem("site-theme");
  } catch (e) {}
  var dark = stored ? stored === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.classList.toggle("dark", dark);
  // Colours the browser bar on Android.
  document.querySelector('meta[name="theme-color"]').content = dark ? "#0a0a0b" : "#ffffff";
})();
