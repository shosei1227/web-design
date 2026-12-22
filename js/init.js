(() => {
  const replay = new URLSearchParams(location.search).get("opening") === "replay";
  let seen = false;
  try {
    seen = sessionStorage.getItem("shosei-opening") === "1";
  } catch (e) {}
  if (replay || (!seen && !location.hash)) document.documentElement.dataset.opening = "play";

  const viewport = document.querySelector('meta[name="viewport"]');
  const fixViewport = () => {
    const value = window.outerWidth > 0 && window.outerWidth < 360 ? "width=360" : "width=device-width, initial-scale=1";
    if (viewport && viewport.getAttribute("content") !== value) viewport.setAttribute("content", value);
  };
  fixViewport();
  window.addEventListener("resize", fixViewport);
})();
