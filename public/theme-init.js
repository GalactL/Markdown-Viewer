(function () {
  var theme = "light";
  try {
    var raw = localStorage.getItem("md-viewer:settings");
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && (parsed.theme === "light" || parsed.theme === "dark")) {
        theme = parsed.theme;
      } else if (
        parsed &&
        parsed.theme === "system" &&
        window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches
      ) {
        theme = "dark";
      }
    } else if (
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    ) {
      theme = "dark";
    }
  } catch (_) {
    if (
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    ) {
      theme = "dark";
    }
  }
  var root = document.documentElement;
  root.dataset.theme = theme;
  root.style.backgroundColor = theme === "dark" ? "#0d1117" : "#ffffff";
  root.style.colorScheme = theme;
})();
