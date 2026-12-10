// Runs in <head>, before the page paints.
const STORAGE_KEY = "theme";
const THEME_ATTR = "data-theme";
const QUERY_KEY = "(prefers-color-scheme: dark)";
const MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const themes = {
  LIGHT: "light",
  DARK: "dark",
};

initTheme();
initMotion();

function initTheme() {
  const savedTheme = readSaved();
  const systemDark = window.matchMedia && window.matchMedia(QUERY_KEY);

  if (savedTheme) {
    setTheme(savedTheme);
  } else if (systemDark && systemDark.matches) {
    setTheme(themes.DARK);
  } else {
    setTheme(themes.LIGHT);
  }

  // Follow the system theme until the visitor picks one
  if (systemDark) {
    systemDark.addEventListener("change", (e) => {
      if (!readSaved()) {
        setTheme(e.matches ? themes.DARK : themes.LIGHT);
      }
    });
  }
}

// Marks the page as safe for motion so CSS can stage the opening animation
function initMotion() {
  const reduce = window.matchMedia && window.matchMedia(MOTION_QUERY).matches;
  if (!reduce) {
    document.documentElement.classList.add("motion-ok");
  }
}

// Called from the theme button's onclick in _includes/menubar.html
/* exported toggleTheme */
function toggleTheme() {
  const newTheme = getTheme() === themes.DARK ? themes.LIGHT : themes.DARK;
  setTheme(newTheme);
  try {
    localStorage.setItem(STORAGE_KEY, newTheme);
  } catch {
    // Storage can be off (private windows, embedded frames); the toggle still works.
  }
}

function readSaved() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function getTheme() {
  return document.documentElement.getAttribute(THEME_ATTR);
}

function setTheme(value) {
  document.documentElement.setAttribute(THEME_ATTR, value);
  updateToggleLabel();
  document.dispatchEvent(new CustomEvent("themechange", { detail: value }));
}

function updateToggleLabel() {
  const toggler = document.getElementById("theme-toggler");
  if (toggler) {
    const next = getTheme() === themes.DARK ? "light" : "dark";
    toggler.setAttribute("aria-label", "Switch to " + next + " theme");
  }
}

document.addEventListener("DOMContentLoaded", updateToggleLabel);
