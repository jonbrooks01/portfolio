// Runs before the page is drawn so the right theme shows from the start.
(function () {
  var theme;
  try {
    theme = localStorage.getItem("theme");
  } catch (e) {
    // Storage can be blocked. Fall back to the system setting.
  }
  if (theme !== "dark" && theme !== "light") {
    theme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  document.documentElement.dataset.theme = theme;
})();
