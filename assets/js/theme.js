// Runs in <head>, before the page paints.
const root = document.documentElement;
const systemDark = matchMedia("(prefers-color-scheme: dark)");

// Marks the page as safe for motion so CSS can stage the opening animation
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  root.classList.add("motion-ok");
}

// A saved choice wins; until the visitor picks one, follow the system theme
setTheme(readSaved() || (systemDark.matches ? "dark" : "light"));
systemDark.addEventListener("change", (e) => {
  if (!readSaved()) setTheme(e.matches ? "dark" : "light");
});
document.addEventListener("DOMContentLoaded", updateToggleLabel);

// Called from the theme button's onclick in _includes/menubar.html
/* exported toggleTheme */
function toggleTheme() {
  const theme = root.dataset.theme === "dark" ? "light" : "dark";
  setTheme(theme);
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // Storage can be off (private windows, embedded frames); the toggle still works.
  }
}

function readSaved() {
  try {
    return localStorage.getItem("theme");
  } catch {
    return null;
  }
}

function setTheme(theme) {
  root.dataset.theme = theme;
  updateToggleLabel();
  document.dispatchEvent(new CustomEvent("themechange", { detail: theme }));
}

function updateToggleLabel() {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  const toggler = document.getElementById("theme-toggler");
  if (toggler) toggler.setAttribute("aria-label", `Switch to ${next} theme`);
}
