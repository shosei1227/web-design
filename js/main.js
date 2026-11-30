document.addEventListener("DOMContentLoaded", () => {
  const root = document.documentElement;
  const body = document.body;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTop = body.classList.contains("js_top");
  const hasGsap = Boolean(window.gsap && window.ScrollTrigger);

  /* theme */
  const themeBtns = document.querySelectorAll(".js_theme-btn");
  const setTheme = (theme) => {
    root.setAttribute("data-theme", theme);
    themeBtns.forEach((btn) => btn.classList.toggle("is-active", btn.dataset.theme === theme));
    try {
      localStorage.setItem("shosei-theme", theme);
    } catch (e) {}
  };
  setTheme(root.getAttribute("data-theme") || "dark");
  themeBtns.forEach((btn) => btn.addEventListener("click", () => setTheme(btn.dataset.theme)));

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

  /* hamburger */
  const hamburger = document.querySelector(".js_hamburger");
  const navigation = document.querySelector(".js_navigation");
  if (hamburger && navigation) {
    const toggleMenu = (open) => {
      hamburger.classList.toggle("is-active", open);
      navigation.classList.toggle("is-active", open);
      hamburger.setAttribute("aria-expanded", String(open));
      hamburger.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
      stopScroll(open);
    };
    hamburger.addEventListener("click", () => toggleMenu(!hamburger.classList.contains("is-active")));
    navigation.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => toggleMenu(false)));
    window.addEventListener("resize", () => {
      if (window.innerWidth >= 768 && hamburger.classList.contains("is-active")) toggleMenu(false);
    });
  }

  /* page links */
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      e.preventDefault();
      if (lenis) {
        lenis.scrollTo(target, { duration: 1.6 });
      } else {
        target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
      }
    });
  });

  /* grain */
  const holder = document.querySelector(".js_canvas");
  let draw = () => {};
  let boost = isTop ? 1 : 0.3;
  if (holder) {
    const canvas = document.createElement("canvas");
    holder.appendChild(canvas);
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
    const vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
    const fs = [
      "precision highp float;",
      "uniform vec2 r;uniform float t;uniform vec2 m;uniform float inv;uniform float boost;uniform vec3 bg;",
      "float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}",
      "void main(){",
      " vec2 p=(gl_FragCoord.xy-.5*r)/r.y;",
      " vec2 c=vec2(-.12,-.22)+(m-.5)*vec2(.22,.16)+.035*vec2(sin(t*.21),cos(t*.17));",
      " float R=1.;float d=length(p-c);",
      " vec2 dir=normalize(vec2(1.,.55));",
      " float side=smoothstep(-.35,.75,dot(normalize(p-c+1e-4),dir));",
      " float rim=exp(-pow((d-R)*4.5,2.))*side*1.1;",
      " float body=smoothstep(R+.02,R-.9,d)*side*.22;",
      " float pool=.16*smoothstep(.8,0.,length(p-vec2(-.55-.08*(m.x-.5),-.42)));",
      " float l=(rim*.8+body+pool)*boost;",
      " float g=h(floor(gl_FragCoord.xy)+fract(t*11.)*91.7);",
      " float dotv=step(g,l*l*1.1);",
      " float tone=dotv*.62+g*.025;",
      " vec3 col=mix(bg+tone,bg-tone*.85,inv);",
      " gl_FragColor=vec4(col,1.);",
      "}"
    ].join("\n");
    const program = gl ? gl.createProgram() : null;
    if (gl && program) {
      const shader = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
      };
      gl.attachShader(program, shader(gl.VERTEX_SHADER, vs));
      gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(program);
    }
    if (gl && program && gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(program, "p");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const uni = {};
      ["r", "t", "m", "inv", "boost", "bg"].forEach((n) => (uni[n] = gl.getUniformLocation(program, n)));
      const size = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(holder.clientWidth * dpr);
        canvas.height = Math.round(holder.clientHeight * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
      };
      size();
      window.addEventListener("resize", size);

      const mouse = [0.5, 0.5];
      const mouseNow = [0.5, 0.5];
      let boostNow = reduce ? boost : 0;
      let inv = root.getAttribute("data-theme") === "light" ? 1 : 0;
      const start = performance.now();
      window.addEventListener("pointermove", (e) => {
        mouse[0] = e.clientX / window.innerWidth;
        mouse[1] = 1 - e.clientY / window.innerHeight;
      });
      draw = (now) => {
        const light = root.getAttribute("data-theme") === "light";
        mouseNow[0] += (mouse[0] - mouseNow[0]) * 0.04;
        mouseNow[1] += (mouse[1] - mouseNow[1]) * 0.04;
        boostNow += (boost - boostNow) * 0.05;
        inv += ((light ? 1 : 0) - inv) * 0.08;
        const bg = light ? [0.914, 0.914, 0.902] : [0.055, 0.055, 0.055];
        gl.uniform2f(uni.r, canvas.width, canvas.height);
        gl.uniform1f(uni.t, reduce ? 4 : (now - start) / 1000);
        gl.uniform2f(uni.m, mouseNow[0], mouseNow[1]);
        gl.uniform1f(uni.inv, inv);
        gl.uniform1f(uni.boost, boostNow);
        gl.uniform3f(uni.bg, bg[0], bg[1], bg[2]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
    }
  }
  if (hasGsap) {
    gsap.ticker.add(() => draw(performance.now()));
  } else {
    const loop = (now) => {
      draw(now);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /* header */
  const header = document.querySelector(".js_header");
  const navLinks = document.querySelectorAll(".js_nav-link");
  const onScroll = () => {
    const y = window.scrollY;
    const vh = window.innerHeight;
    if (isTop) {
      boost = y < vh * 0.5 ? 1 : 0.2;
      if (header) header.classList.toggle("is-active", y > vh * 0.6);
      let current = "";
      ["works", "index", "about", "contact"].forEach((id) => {
        const section = document.getElementById(id);
        if (section && section.offsetHeight && section.getBoundingClientRect().top < vh * 0.5) current = id;
      });
      navLinks.forEach((link) => link.classList.toggle("is-active", link.getAttribute("href") === "#" + current));
    }
  };
  if (header && !isTop) header.classList.add("is-active");
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* show */
  const show = document.querySelector(".js_show");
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
  let seen = false;
  try {
    seen = sessionStorage.getItem("shosei-opening") === "1";
  } catch (e) {}
  if (opening && !seen && !reduce) {
    try {
      sessionStorage.setItem("shosei-opening", "1");
    } catch (e) {}
    stopScroll(true);
    if (hasGsap) gsap.set([".js_line", ".js_fade"], { opacity: 0 });
    requestAnimationFrame(() => opening.classList.add("is-show"));
    setTimeout(() => {
      opening.classList.add("is-done");
      stopScroll(false);
      if (hasGsap) gsap.set([".js_line", ".js_fade"], { clearProps: "opacity" });
      firstView();
    }, 1900);
  } else {
    if (opening) opening.classList.add("is-skip");
    firstView();
  }
});
