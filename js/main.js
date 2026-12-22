document.addEventListener("DOMContentLoaded", () => {
  const root = document.documentElement;
  const body = document.body;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = Boolean(window.gsap && window.ScrollTrigger);

  /* smooth scroll */
  let lenis = null;
  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    if (window.Lenis && !reduce) {
      lenis = new Lenis({ lerp: 0.09 });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    }
  }
  const stopScroll = (stop) => {
    body.classList.toggle("is-active", stop);
    if (lenis) stop ? lenis.stop() : lenis.start();
  };

  /* navigation */
  const header = document.querySelector(".js_header");
  const menu = document.querySelector(".js_menu");
  const navigation = document.querySelector(".js_navigation");
  const shade = document.querySelector(".js_shade");
  if (header && menu && navigation) {
    const content = document.querySelectorAll("main, .l_footer");
    const toggleMenu = (open) => {
      header.classList.toggle("is-open", open);
      menu.setAttribute("aria-expanded", String(open));
      menu.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
      navigation.inert = !open;
      content.forEach((el) => el.inert = open);
      stopScroll(open);
      if (!open) menu.focus({ preventScroll: true });
    };
    menu.addEventListener("click", () => toggleMenu(navigation.inert));
    shade?.addEventListener("click", () => toggleMenu(false));
    navigation.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => toggleMenu(false)));
    document.addEventListener("keydown", (e) => {
      if (navigation.inert) return;
      if (e.key === "Escape") toggleMenu(false);
      if (e.key !== "Tab") return;
      const last = navigation.querySelector("li:last-child .js_nav-link");
      if (last && ((e.shiftKey && document.activeElement === menu) ||
          (!e.shiftKey && document.activeElement === last))) {
        e.preventDefault();
        (e.shiftKey ? last : menu).focus();
      }
    });
    window.addEventListener("pagehide", () => {
      if (!navigation.inert) toggleMenu(false);
    });
  }

  /* page links */
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      e.preventDefault();
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
      if (lenis) {
        lenis.scrollTo(target, { duration: 1.6 });
      } else {
        target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
      }
    });
  });

  /* space */
  const space = document.querySelector(".js_space");
  const hero = document.querySelector(".top_hero");
  if (space && hero) {
    const dim = () => space.classList.toggle("is-dimmed", hero.getBoundingClientRect().bottom < window.innerHeight * .85);
    window.addEventListener("scroll", dim, { passive: true });
    window.addEventListener("resize", dim);
    dim();
  }

  /* show */
  const show = document.querySelector(".js_show");
  if (!hasGsap) body.classList.add("no-showcase");
  if (show && hasGsap) {
    const imgs = show.querySelectorAll(".js_show-img");
    const items = show.querySelectorAll(".js_show-item");
    const jas = show.querySelectorAll(".js_show-ja");
    const count = show.querySelector(".js_show-count");
    const bar = show.querySelector(".js_show-bar");
    const total = items.length;
    let shown = -1;
    const showWork = (i) => {
      if (i === shown) return;
      shown = i;
      [imgs, items, jas].forEach((list) => list.forEach((el, k) => el.classList.toggle("is-active", k === i)));
      if (count) count.textContent = String(i + 1).padStart(2, "0") + " / " + total;
    };
    showWork(0);
    ScrollTrigger.create({
      trigger: show,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        showWork(Math.min(total - 1, Math.floor(self.progress * total)));
        if (bar) bar.style.width = self.progress * 100 + "%";
      }
    });
  }

  /* peek */
  const peekLinks = document.querySelectorAll(".js_peek-link");
  const peekImgs = document.querySelectorAll(".js_peek-img");
  if (peekLinks.length && peekImgs.length) {
    peekLinks.forEach((link, i) => {
      link.addEventListener("mouseenter", () => peekImgs.forEach((img, k) => img.classList.toggle("is-active", k === i)));
      link.addEventListener("mouseleave", () => peekImgs[i].classList.remove("is-active"));
    });
  }

  /* reveal */
  if (hasGsap && !reduce) {
    gsap.utils.toArray(".js_reveal").forEach((el) => {
      gsap.from(el, { opacity: 0, y: 30, duration: 1.2, ease: "power3.out", scrollTrigger: { trigger: el, start: "top bottom" } });
    });
  }

  /* opening */
  const firstView = () => {
    if (!hasGsap || reduce) return;
    gsap.from(".js_line", { yPercent: 40, opacity: 0, duration: 1.6, ease: "power4.out" });
    gsap.from(".js_fade", { opacity: 0, y: 14, duration: 1.4, ease: "power3.out", stagger: 0.14, delay: 0.25 });
  };
  const opening = document.querySelector(".js_opening");
  const name = opening?.querySelector(".js_opening-name");
  if (!opening || !name || reduce || root.dataset.opening !== "play") {
    opening?.remove();
    firstView();
    return;
  }

  stopScroll(true);
  if (header) header.inert = true;
  try {
    sessionStorage.setItem("shosei-opening", "1");
  } catch (e) {}

  const finish = () => {
    clearTimeout(fallback);
    document.removeEventListener("keydown", skip);
    window.removeEventListener("pagehide", finish);
    opening.remove();
    if (header) header.inert = false;
    root.dataset.opening = "seen";
    stopScroll(false);
  };
  const skip = (e) => {
    if (e.key === "Escape" || e.key === "Tab") finish();
  };
  const fallback = setTimeout(finish, 4400);
  document.addEventListener("keydown", skip);
  window.addEventListener("pagehide", finish);

  /* tiles */
  const flip = () => {
    const { width, height } = opening.getBoundingClientRect();
    const title = name.getBoundingClientRect();
    const size = Math.max(72, Math.max(width, height) / 12);
    const columns = Math.max(1, Math.round(width / size));
    const rows = Math.max(1, Math.round(height / size));
    const grid = document.createElement("div");
    grid.className = "m_opening_grid";
    grid.style.setProperty("--columns", columns);
    grid.style.setProperty("--rows", rows);
    const order = Array.from({ length: columns * rows }, (_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    order.forEach((rank, i) => {
      const tile = document.createElement("div");
      tile.className = "m_opening_tile";
      tile.style.setProperty("--delay", (rank / order.length) * 920 + "ms");
      const face = document.createElement("div");
      face.className = "m_opening_face";
      const x = (i % columns) * width / columns;
      const y = Math.floor(i / columns) * height / rows;
      if (x < title.right && x + width / columns > title.left &&
          y < title.bottom && y + height / rows > title.top) {
        const piece = document.createElement("span");
        piece.className = "m_opening_piece";
        piece.textContent = name.textContent;
        piece.style.setProperty("--left", title.left - x + .5 + "px");
        piece.style.setProperty("--top", title.top - y + .5 + "px");
        face.appendChild(piece);
      }
      tile.appendChild(face);
      grid.appendChild(tile);
    });
    let remaining = order.length;
    grid.addEventListener("animationend", (e) => {
      if (e.animationName === "tile-turn" && --remaining === 0) finish();
    });
    opening.appendChild(grid);
    opening.classList.add("is-flipping");
  };
  if (name.getAnimations?.()[0]?.playState === "finished") {
    flip();
  } else {
    name.addEventListener("animationend", flip, { once: true });
  }
});
