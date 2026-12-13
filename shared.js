// Tiện ích và nền tảng dùng chung cho cả 5 trang SkyPulse (chạy không cần build tool).
(function () {
  "use strict";

  const THEME_COLORS = {
    "clear-day": "#1659a4",
    "golden-hour": "#252052",
    "clouds-day": "#2e4560",
    "rain-day": "#1b2f44",
    "fog-day": "#3c4f61",
    "snow-day": "#355878",
    thunder: "#101426",
    "clear-night": "#060d1c",
    "clouds-night": "#0b1424",
    "rain-night": "#08111e"
  };

  const NAV_PAGES = [
    "index.html",
    "hoatdong.html",
    "moitruong.html",
    "bautroidem.html",
    "lienhe.html"
  ];

  function isNum(v) {
    return typeof v === "number" && Number.isFinite(v);
  }

  function bounded(v, low, high) {
    return isNum(v) && v >= low && v <= high;
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function datum(arr, i) {
    return Array.isArray(arr) ? arr[i] : null;
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function cleanVi(str) {
    return String(str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d");
  }

  function normalizeKey(str) {
    return cleanVi(str).replace(/[^a-z0-9]/g, "");
  }

  function renderIcons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  }

  let lucideStarted = false;
  function loadLucide() {
    if (window.lucide) {
      renderIcons();
      return;
    }
    if (lucideStarted) return;
    lucideStarted = true;

    function inject(src, onErr) {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = renderIcons;
      if (onErr) s.onerror = onErr;
      document.head.appendChild(s);
    }

    // Bản đi kèm giúp icon hoạt động cả khi mất mạng hoặc CDN lỗi.
    inject("lucide.min.js", function () {
      inject("https://unpkg.com/lucide@1.70.0/dist/umd/lucide.min.js", function () {
        inject("https://cdn.jsdelivr.net/npm/lucide@1.70.0/dist/umd/lucide.min.js");
      });
    });
  }

  function rememberPageNavigation() {
    try {
      sessionStorage.setItem("skypulse-page-navigation", "1");
    } catch (e) {
      /* ignore */
    }
  }

  let navBound = false;
  function bindPageNavigation() {
    if (navBound) return;
    navBound = true;
    document.addEventListener("click", function (event) {
      const link = event.target.closest("a[href]");
      if (link && NAV_PAGES.includes(link.getAttribute("href"))) {
        rememberPageNavigation();
      }
    });
  }

  function centerActiveNav(navEl) {
    if (!navEl) return;
    const active = navEl.querySelector('[aria-current="page"]');
    if (active && navEl.scrollWidth > navEl.clientWidth) {
      const box = navEl.getBoundingClientRect();
      const tab = active.getBoundingClientRect();
      navEl.scrollLeft += tab.left - box.left - (box.width - tab.width) / 2;
    }
  }

  function applyStoredTheme() {
    let theme = "clear-night";
    try {
      const mode = localStorage.getItem("skypulse-theme-mode");
      const saved = localStorage.getItem("skypulse-last-theme");
      if (mode !== "dark" && saved && THEME_COLORS[saved]) theme = saved;
    } catch (e) {
      /* ignore */
    }
    document.body.dataset.skyTheme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && THEME_COLORS[theme]) meta.setAttribute("content", THEME_COLORS[theme]);
    return theme;
  }

  function syncScrollHints(scroller, wrap) {
    const targetWrap = wrap || (scroller ? scroller.parentElement : null);
    if (!scroller || !targetWrap) return { update: function () {} };

    function update() {
      const maxScroll = scroller.scrollWidth - scroller.clientWidth;
      const canScroll = maxScroll > 4;
      targetWrap.classList.toggle("can-scroll-left", canScroll && scroller.scrollLeft > 4);
      targetWrap.classList.toggle("can-scroll-right", canScroll && scroller.scrollLeft < maxScroll - 4);
    }

    if (!scroller.dataset.hintsBound) {
      scroller.dataset.hintsBound = "1";
      scroller.addEventListener("scroll", update, { passive: true });
      if ("ResizeObserver" in window) {
        new ResizeObserver(update).observe(scroller);
      } else {
        window.addEventListener("resize", update, { passive: true });
      }
    }
    requestAnimationFrame(update);
    return { update: update };
  }

  // Giữ select gốc để form và các xử lý hiện tại hoạt động; chỉ thay lớp hiển thị.
  const styledSelects = new WeakMap();
  let openStyledSelect = null;
  function enhanceSelect(select) {
    if (!select || styledSelects.has(select) || !select.id || !select.parentNode) return;
    const label = document.querySelector('label[for="' + select.id + '"]');
    if (!label) return; // Không làm mất khả năng dùng select gốc nếu không có nhãn.
    const root = document.createElement('div');
    const trigger = document.createElement('button');
    const value = document.createElement('span');
    const arrow = document.createElement('span');
    const list = document.createElement('div');
    const labelId = label.id || select.id + '-label';
    const triggerId = select.id + '-trigger';
    const listId = select.id + '-listbox';
    const valueId = select.id + '-display';
    label.id = labelId;
    root.className = 'sp-select';
    root.dataset.selectFor = select.id;
    trigger.type = 'button';
    trigger.id = triggerId;
    trigger.className = 'sp-select-trigger';
    trigger.setAttribute('role', 'combobox');
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-controls', listId);
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-labelledby', labelId + ' ' + valueId);
    value.id = valueId;
    value.className = 'sp-select-value';
    arrow.className = 'sp-select-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    list.className = 'sp-select-list';
    list.id = listId;
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-labelledby', labelId);
    list.hidden = true;
    trigger.append(value, arrow);
    root.append(trigger, list);
    select.parentNode.insertBefore(root, select);
    root.prepend(select);
    label.htmlFor = triggerId;
    select.hidden = true;
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');

    let active = -1;
    let card = null;
    let typed = '';
    let typeTimer = null;
    function enabledIndices() {
      return Array.from(select.options).map(function (o, i) { return !o.disabled && !(o.parentElement && o.parentElement.disabled) ? i : -1; }).filter(function (i) { return i >= 0; });
    }
    function updateActive(scroll) {
      const children = Array.from(list.children);
      children.forEach(function (item, i) { item.classList.toggle('is-active', i === active); });
      const node = children[active];
      if (node && !list.hidden) {
        trigger.setAttribute('aria-activedescendant', node.id);
        if (scroll) node.scrollIntoView({ block: 'nearest' });
      } else trigger.removeAttribute('aria-activedescendant');
    }
    function refresh() {
      const options = Array.from(select.options);
      const selected = options[select.selectedIndex];
      value.textContent = selected ? selected.textContent.trim() : '—';
      trigger.disabled = select.disabled || !enabledIndices().length;
      list.innerHTML = '';
      options.forEach(function (opt, i) {
        const item = document.createElement('div');
        item.id = listId + '-option-' + i;
        item.className = 'sp-select-option';
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', String(i === select.selectedIndex));
        if (opt.disabled || (opt.parentElement && opt.parentElement.disabled)) item.setAttribute('aria-disabled', 'true');
        item.textContent = opt.textContent.trim();
        item.addEventListener('mousedown', function (e) { e.preventDefault(); });
        item.addEventListener('click', function () { choose(i); });
        list.appendChild(item);
      });
      if (active >= options.length) active = select.selectedIndex;
      updateActive(false);
      if (trigger.disabled) close(false);
    }
    function positionMenu() {
      if (list.hidden) return;
      const rect = trigger.getBoundingClientRect();
      const bar = document.querySelector('.top-bar');
      const barRect = bar ? bar.getBoundingClientRect() : null;
      const topLimit = barRect && barRect.top <= 0 && barRect.bottom > 0 ? Math.min(window.innerHeight, barRect.bottom) : 0;
      const below = Math.max(0, window.innerHeight - rect.bottom - 12), above = Math.max(0, rect.top - topLimit - 12);
      const up = below < 180 && above > below;
      root.classList.toggle('opens-up', up);
      list.style.maxHeight = Math.max(0, Math.min(280, up ? above : below)) + 'px';
    }
    function close(refocus) {
      list.hidden = true;
      root.classList.remove('is-open', 'opens-up');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.removeAttribute('aria-activedescendant');
      typed = '';
      clearTimeout(typeTimer);
      if (card) card.classList.remove('sp-dropdown-parent-open');
      card = null;
      if (openStyledSelect && openStyledSelect.root === root) openStyledSelect = null;
      if (refocus && !trigger.disabled) trigger.focus();
    }
    function open() {
      if (trigger.disabled) return;
      if (openStyledSelect && openStyledSelect.root !== root) openStyledSelect.close(false);
      refresh();
      active = enabledIndices().includes(select.selectedIndex) ? select.selectedIndex : enabledIndices()[0];
      card = root.closest('.glass-card');
      if (card) card.classList.add('sp-dropdown-parent-open');
      root.classList.add('is-open');
      list.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      openStyledSelect = { root: root, label: label, close: close };
      positionMenu();
      updateActive(true);
    }
    function choose(i) {
      if (!enabledIndices().includes(i)) return;
      const changed = select.selectedIndex !== i;
      select.selectedIndex = i;
      close(true);
      if (changed) {
        select.dispatchEvent(new Event('input', { bubbles: true }));
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
      refresh();
    }
    function move(delta) {
      const usable = enabledIndices();
      if (!usable.length) return;
      let n = usable.indexOf(active);
      n = Math.max(0, Math.min(usable.length - 1, (n < 0 ? 0 : n) + delta));
      active = usable[n];
      updateActive(true);
    }
    trigger.addEventListener('click', function () { if (list.hidden) open(); else close(false); });
    trigger.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !list.hidden) { e.preventDefault(); e.stopPropagation(); close(true); return; }
      if (e.key === 'Tab') { if (!list.hidden) close(false); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (list.hidden) open(); else move(e.key === 'ArrowDown' ? 1 : -1);
      } else if ((e.key === 'Home' || e.key === 'End') && !list.hidden) {
        e.preventDefault(); const usable = enabledIndices(); active = e.key === 'Home' ? usable[0] : usable[usable.length - 1]; updateActive(true);
      } else if ((e.key === 'Enter' || e.key === ' ') && !list.hidden) {
        e.preventDefault(); choose(active);
      } else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.altKey && !e.metaKey) {
        e.preventDefault();
        if (list.hidden) open();
        typed += cleanVi(e.key);
        clearTimeout(typeTimer);
        typeTimer = setTimeout(function () { typed = ''; }, 700);
        const usable = enabledIndices();
        const match = usable.find(function (i) { return cleanVi(select.options[i].textContent.trim()).startsWith(typed); });
        if (match !== undefined) { active = match; updateActive(true); }
      }
    });
    select.addEventListener('change', refresh);
    const form = select.form;
    if (form) form.addEventListener('reset', function () { setTimeout(refresh, 0); });
    new MutationObserver(refresh).observe(select, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['disabled', 'label', 'value', 'selected'] });
    styledSelects.set(select, { refresh: refresh, close: close, position: positionMenu });
    refresh();
  }
  function initStyledSelects() {
    ['travel-date', 'travel-part', 'fb-topic'].forEach(function (id) { enhanceSelect(document.getElementById(id)); });
  }
  function refreshStyledSelect(select) {
    const control = select && styledSelects.get(select);
    if (control) control.refresh();
  }
  document.addEventListener('pointerdown', function (e) {
    if (openStyledSelect && !openStyledSelect.root.contains(e.target) && !openStyledSelect.label.contains(e.target)) openStyledSelect.close(false);
  });
  document.addEventListener('focusin', function (e) {
    if (openStyledSelect && !openStyledSelect.root.contains(e.target)) openStyledSelect.close(false);
  });
  window.addEventListener('resize', function () {
    if (!openStyledSelect) return;
    const sel = openStyledSelect.root.querySelector('select');
    const control = sel && styledSelects.get(sel);
    if (control) control.position();
  });
  window.addEventListener('scroll', function (e) {
    if (!openStyledSelect || openStyledSelect.root.contains(e.target)) return;
    const sel = openStyledSelect.root.querySelector('select');
    const control = sel && styledSelects.get(sel);
    if (control) control.position();
  }, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initStyledSelects);
  else initStyledSelects();

  loadLucide();
  bindPageNavigation();

  window.SkyPulseShared = {
    THEME_COLORS: THEME_COLORS,
    NAV_PAGES: NAV_PAGES,
    isNum: isNum,
    bounded: bounded,
    pad2: pad2,
    datum: datum,
    escapeHtml: escapeHtml,
    cleanVi: cleanVi,
    normalizeKey: normalizeKey,
    renderIcons: renderIcons,
    rememberPageNavigation: rememberPageNavigation,
    bindPageNavigation: bindPageNavigation,
    centerActiveNav: centerActiveNav,
    applyStoredTheme: applyStoredTheme,
    syncScrollHints: syncScrollHints,
    refreshStyledSelect: refreshStyledSelect
  };
})();