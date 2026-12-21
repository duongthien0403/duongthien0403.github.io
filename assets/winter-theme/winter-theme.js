(function () {
  "use strict";

  // Cấu hình duy nhất: tắt hoàn toàn bằng enabled: false.
  // autoDisableAfter là ngày cuối cùng vẫn hoạt động theo ngày trên thiết bị;
  // đặt null nếu không muốn tự tắt.
  const WINTER_THEME_CONFIG = { enabled: true, autoDisableAfter: "2027-01-10" };
  const script = document.currentScript;
  if (!WINTER_THEME_CONFIG.enabled || !script) return;

  const END_DATE = WINTER_THEME_CONFIG.autoDisableAfter;
  const STORAGE_KEY = "sp_winter_enabled";
  function expired() {
    if (END_DATE === null) return false;
    if (typeof END_DATE !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(END_DATE)) return true;
    const now = new Date();
    const day = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
    return day > END_DATE;
  }
  if (expired()) return;

  const body = document.body;
  const header = document.querySelector(".top-bar");
  const brand = header && header.querySelector(".brand");
  const row = header && header.querySelector(".top-bar-row");
  if (!body || !header || !brand || !row) return;

  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("winter-theme.css", script.src).href;
  stylesheet.setAttribute("data-sp-winter-style", "");
  document.head.appendChild(stylesheet);
  body.classList.add("sp-winter-available");

  const button = document.createElement("button");
  button.type = "button";
  button.className = "icon-btn sp-winter-toggle";
  button.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 2v20M4.93 5.5l14.14 13M19.07 5.5L4.93 18.5M9 4l3 3 3-3M9 20l3-3 3 3M3 9l4 .4-1.2-3.8M21 15l-4-.4 1.2 3.8M21 9l-4 .4 1.2-3.8M3 15l4-.4-1.2 3.8"/></svg>';
  const utilities = row.querySelector(".top-utilities");
  const settings = utilities && utilities.querySelector("#settings-button");
  if (utilities) utilities.insertBefore(button, settings || null);
  else row.appendChild(button); // Trang Liên hệ không có chuông/cài đặt.

  let active = false;
  let disposeEffects = function () {};
  let expiryTimer = 0;
  function readChoice() {
    try { return localStorage.getItem(STORAGE_KEY) !== "false"; } catch (e) { return true; }
  }
  function saveChoice(value) {
    try { localStorage.setItem(STORAGE_KEY, String(value)); } catch (e) { /* Vẫn dùng được trong phiên hiện tại. */ }
  }
  function updateLabel() {
    const english = document.documentElement.lang.toLowerCase().startsWith("en");
    const label = english ? "Toggle winter theme" : "Bật/Tắt giao diện mùa đông";
    button.setAttribute("aria-label", label);
    button.setAttribute("title", label);
    button.setAttribute("aria-pressed", String(active));
  }
  const langObserver = new MutationObserver(updateLabel);
  langObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  function startEffects() {
    const removers = [];
    const hat = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    hat.setAttribute("viewBox", "0 0 64 56");
    hat.setAttribute("class", "sp-winter-hat");
    hat.setAttribute("aria-hidden", "true");
    hat.setAttribute("focusable", "false");
    hat.innerHTML = '<path d="M12 37C15 23 21 9 33 7c8-1 17 5 18 16-7-7-13-7-17-3l10 17z" fill="#dc2626"/><path d="M31 8c8-2 18 4 20 15-7-7-13-7-17-3l3 7c-4-2-9-3-15-2 2-8 5-14 9-17z" fill="#ef4444" opacity=".52"/><path d="M10 37c6-3 25-4 35-1 3 1 4 3 3 6l-1 3c-12-3-25-2-38 2l-1-4c-1-3 0-5 2-6z" fill="#fff"/><path d="M10 44c12-4 25-4 37-1v2c-12-3-25-2-38 2z" fill="#ededed"/><circle cx="52" cy="25" r="6" fill="#fff"/><circle cx="54" cy="27" r="2.2" fill="#f0f0f0"/>';
    brand.appendChild(hat);
    removers.push(function () { hat.remove(); });

    const motion = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    let canvas = null, context = null, animation = 0, flakes = [], sprites = [], width = 0, height = 0, last = 0;
    function stopSnow() {
      if (animation) cancelAnimationFrame(animation);
      animation = 0; last = 0;
      if (canvas) canvas.remove();
      canvas = null; context = null; flakes = []; sprites = [];
    }
    function sizeSnow() {
      if (!canvas || !context) return;
      width = window.innerWidth; height = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      // Rasterize a few reusable soft flakes once rather than calculating
      // an expensive canvas shadow for every particle on every frame.
      const spriteSize = 22, spriteCount = 8;
      sprites = Array.from({ length: spriteCount }, function (_, i) {
        const sprite = document.createElement("canvas");
        sprite.width = Math.ceil(spriteSize * ratio); sprite.height = Math.ceil(spriteSize * ratio);
        const brush = sprite.getContext("2d");
        if (!brush) return null;
        brush.setTransform(ratio, 0, 0, ratio, 0, 0);
        brush.shadowColor = "rgba(15, 23, 42, 0.25)"; brush.shadowBlur = 3;
        brush.fillStyle = "#ffffff"; brush.beginPath();
        brush.arc(spriteSize / 2, spriteSize / 2, 1.2 + i * 2.3 / (spriteCount - 1), 0, Math.PI * 2);
        brush.fill(); return sprite;
      });
      const count = width < 768 ? 22 : 42;
      flakes = Array.from({ length: count }, function () {
        const sizeIndex = Math.floor(Math.random() * spriteCount);
        return { x: Math.random() * width, y: Math.random() * height,
          r: 1.2 + sizeIndex * 2.3 / (spriteCount - 1), sprite: sprites[sizeIndex],
          opacity: .15 + Math.random() * .5, speed: 8 + Math.random() * 14, phase: Math.random() * 6.28, drift: 2 + Math.random() * 5 };
      });
    }
    function frame(time) {
      animation = 0;
      if (!canvas || !context || document.hidden) { last = 0; return; }
      // Snow moves slowly: 15 redraws per second reduce full-screen compositing work.
      if (last && time - last < 1000 / 15) { animation = requestAnimationFrame(frame); return; }
      const dt = last ? Math.min((time - last) / 1000, .15) : 0; last = time;
      // Clear only the previous sprite locations, then redraw all particles.
      flakes.forEach(function (f) { context.clearRect(f.x - 12, f.y - 12, 24, 24); });
      flakes.forEach(function (f) {
        f.phase += dt * .5; f.y += f.speed * dt; f.x += Math.sin(f.phase) * f.drift * dt;
        if (f.y > height + f.r) { f.y = -f.r; f.x = Math.random() * width; }
        if (f.x > width + 4) f.x = -4; if (f.x < -4) f.x = width + 4;
        if (f.sprite) { context.globalAlpha = f.opacity; context.drawImage(f.sprite, f.x - 11, f.y - 11, 22, 22); }
      });
      animation = requestAnimationFrame(frame);
    }
    function syncSnow() {
      if (motion && motion.matches) { stopSnow(); return; }
      if (!canvas) {
        canvas = document.createElement("canvas"); canvas.className = "sp-winter-snow";
        canvas.setAttribute("aria-hidden", "true"); body.appendChild(canvas);
        context = canvas.getContext("2d");
        if (!context) { stopSnow(); return; }
        sizeSnow();
      }
      if (document.hidden) { if (animation) cancelAnimationFrame(animation); animation = 0; last = 0; }
      else if (!animation) animation = requestAnimationFrame(frame);
    }
    window.addEventListener("resize", sizeSnow);
    document.addEventListener("visibilitychange", syncSnow);
    if (motion) {
      if (motion.addEventListener) motion.addEventListener("change", syncSnow);
      else if (motion.addListener) motion.addListener(syncSnow);
    }
    removers.push(function () {
      window.removeEventListener("resize", sizeSnow);
      document.removeEventListener("visibilitychange", syncSnow);
      if (motion) {
        if (motion.removeEventListener) motion.removeEventListener("change", syncSnow);
        else if (motion.removeListener) motion.removeListener(syncSnow);
      }
      stopSnow();
    });
    syncSnow();
    return function () { removers.reverse().forEach(function (fn) { fn(); }); };
  }

  function setActive(value) {
    if (value === active) { updateLabel(); return; }
    active = value;
    if (active) { body.classList.add("sp-winter-active"); disposeEffects = startEffects(); }
    else { disposeEffects(); disposeEffects = function () {}; body.classList.remove("sp-winter-active"); }
    updateLabel();
  }
  function onClick() { setActive(!active); saveChoice(active); }
  function onStorage(event) { if (event.key === STORAGE_KEY || event.key === null) setActive(readChoice()); }
  function destroy() {
    clearTimeout(expiryTimer);
    setActive(false);
    button.removeEventListener("click", onClick);
    window.removeEventListener("storage", onStorage);
    document.removeEventListener("visibilitychange", checkExpiry);
    langObserver.disconnect(); button.remove(); stylesheet.remove();
    body.classList.remove("sp-winter-available");
  }
  function checkExpiry() { if (expired()) destroy(); }
  function scheduleExpiry() {
    if (END_DATE === null) return;
    const parts = END_DATE.split("-").map(Number);
    const end = new Date(parts[0], parts[1] - 1, parts[2] + 1).getTime();
    const wait = Math.min(Math.max(end - Date.now(), 1000), 2147480000);
    expiryTimer = setTimeout(function () { if (expired()) destroy(); else scheduleExpiry(); }, wait);
  }
  button.addEventListener("click", onClick);
  window.addEventListener("storage", onStorage);
  document.addEventListener("visibilitychange", checkExpiry);
  setActive(readChoice());
  scheduleExpiry();
})();
