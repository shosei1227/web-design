(() => {
  let theme = "dark";
  try {
    theme = localStorage.getItem("shosei-theme") || "dark";
  } catch (e) {}
  document.documentElement.setAttribute("data-theme", theme);
  try {
    if (sessionStorage.getItem("shosei-opening") === "1") document.documentElement.setAttribute("data-opening", "seen");
  } catch (e) {}

  const viewport = document.querySelector('meta[name="viewport"]');
  const fixViewport = () => {
    const value = window.outerWidth > 0 && window.outerWidth < 360 ? "width=360" : "width=device-width, initial-scale=1";
    if (viewport && viewport.getAttribute("content") !== value) viewport.setAttribute("content", value);
  };
  fixViewport();
  window.addEventListener("resize", fixViewport);
})();
