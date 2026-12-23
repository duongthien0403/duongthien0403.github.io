(function () {
  "use strict";

  const shared = window.SkyPulseShared;
  if (!shared) return;

  const isNum = shared.isNum;
  const bounded = shared.bounded;
  const pad2 = shared.pad2;
  const datum = shared.datum;
  const escapeHtml = shared.escapeHtml;
  const cleanVi = shared.cleanVi;
  const normalizeKey = shared.normalizeKey;
  const renderIcons = shared.renderIcons;
  const THEME_COLORS = shared.THEME_COLORS;

  const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
  const GEOAPIFY_API_KEY = "ea4a046d8ed34f3c837f282fa96af4c4";
  const GEOAPIFY_URL = "https://api.geoapify.com/v1/geocode/search";
  const geoSearchCache = new Map();
  const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
  const AIR_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";
  const MARINE_URL = "https://marine-api.open-meteo.com/v1/marine";
  const REVERSE_URL = "https://api.bigdatacloud.net/data/reverse-geocode-client";
  const AURORA_URL = "https://services.swpc.noaa.gov/json/ovation_aurora_latest.json";
  const KP_URL = "https://services.swpc.noaa.gov/json/planetary_k_index_1m.json";
  const OFFLINE_KEY = "skypulse-last-snapshot";

  const WORLD_CITIES = [
    { name: "Hà Nội", state: "Hà Nội", country: "Việt Nam", lat: 21.0285, lon: 105.8542, region: "vn" },
    { name: "TP. Hồ Chí Minh", state: "TP. Hồ Chí Minh", country: "Việt Nam", lat: 10.8231, lon: 106.6297, region: "vn" },
    { name: "Đà Nẵng", state: "Đà Nẵng", country: "Việt Nam", lat: 16.0544, lon: 108.2022, region: "vn" },
    { name: "Đà Lạt", state: "Lâm Đồng", country: "Việt Nam", lat: 11.9404, lon: 108.4583, region: "vn" },
    { name: "Tokyo", state: "Tokyo", country: "Nhật Bản", lat: 35.6762, lon: 139.6503, region: "asia" },
    { name: "Seoul", state: "Seoul", country: "Hàn Quốc", lat: 37.5665, lon: 126.978, region: "asia" },
    { name: "Singapore", state: "", country: "Singapore", lat: 1.3521, lon: 103.8198, region: "asia" },
    { name: "Dubai", state: "Dubai", country: "UAE", lat: 25.2048, lon: 55.2708, region: "asia" },
    { name: "London", state: "England", country: "Anh", lat: 51.5072, lon: -0.1276, region: "west" },
    { name: "Paris", state: "Île-de-France", country: "Pháp", lat: 48.8566, lon: 2.3522, region: "west" },
    { name: "New York", state: "New York", country: "Hoa Kỳ", lat: 40.7128, lon: -74.006, region: "west" },
    { name: "Sydney", state: "New South Wales", country: "Úc", lat: -33.8688, lon: 151.2093, region: "west" }
  ];

  const WORLD_CITIES_EN = [
    "Hanoi", "Ho Chi Minh City", "Da Nang", "Da Lat",
    "Tokyo", "Seoul", "Singapore", "Dubai",
    "London", "Paris", "New York", "Sydney"
  ];

  const WMO_LABELS = {
    0: ["Trời quang", "clear"], 1: ["Ít mây", "clear"], 2: ["Mây rải rác", "clouds"], 3: ["Nhiều mây", "clouds"],
    45: ["Sương mù", "fog"], 48: ["Sương mù dày", "fog"],
    51: ["Mưa phùn nhẹ", "drizzle"], 53: ["Mưa phùn", "drizzle"], 55: ["Mưa phùn dày", "drizzle"],
    56: ["Mưa phùn lạnh", "drizzle"], 57: ["Mưa phùn lạnh dày", "drizzle"],
    61: ["Mưa nhẹ", "rain"], 63: ["Mưa vừa", "rain"], 65: ["Mưa to", "rain"],
    66: ["Mưa đóng băng", "rain"], 67: ["Mưa đóng băng nặng", "rain"],
    71: ["Tuyết nhẹ", "snow"], 73: ["Tuyết rơi", "snow"], 75: ["Tuyết dày", "snow"], 77: ["Hạt tuyết", "snow"],
    80: ["Mưa rào nhẹ", "rain"], 81: ["Mưa rào", "rain"], 82: ["Mưa rào to", "rain"],
    85: ["Tuyết rào nhẹ", "snow"], 86: ["Tuyết rào nặng", "snow"],
    95: ["Mưa dông", "thunder"], 96: ["Dông kèm mưa đá", "thunder"], 99: ["Dông, mưa đá lớn", "thunder"]
  };

  const POLLEN_FIELDS = [
    ["grass_pollen", "grass"], ["birch_pollen", "birch"], ["alder_pollen", "alder"],
    ["mugwort_pollen", "mugwort"], ["olive_pollen", "olive"], ["ragweed_pollen", "ragweed"]
  ];

  const INFO_MAP = {
    air: ["infoAirTitle", "infoAirBullets"],
    activities: ["infoActivitiesTitle", "infoActivitiesBullets"],
    change: ["infoChangeTitle", "infoChangeBullets"],
    pollen: ["infoPollenTitle", "infoPollenBullets"],
    marine: ["infoMarineTitle", "infoMarineBullets"],
    photo: ["infoPhotoTitle", "infoPhotoBullets"],
    stars: ["infoStarsTitle", "infoStarsBullets"],
    aurora: ["infoAuroraTitle", "infoAuroraBullets"],
    kp: ["infoKpTitle", "infoKpBullets"],
    calendar: ["infoCalendarTitle", "infoCalendarBullets"],
    nowcast: ["infoNowcastTitle", "infoNowcastBullets"]
  };

  const ROUTE_VIEWS = ["#weather-view", "#activity-view", "#environment-view", "#night-view"];
  const CHART_COL = 68, CHART_H = 104, CHART_PAD_T = 26, CHART_PAD_B = 14;
  const AURORA_CACHE_MS = 5 * 60 * 1000, MANUAL_COOLDOWN_MS = 60 * 1000;

  const hasWeatherView = Boolean(document.getElementById("weather-view"));
  const detachedControls = new Map();
  const realEl = function (id) { return document.getElementById(id); };
  const el = function (id) {
    const node = document.getElementById(id);
    if (node) return node;
    if (!detachedControls.has(id)) detachedControls.set(id, document.createElement("div"));
    return detachedControls.get(id);
  };
  function iconMarkup(code, isDay) {
    return '<i data-lucide="' + describeWmo(code, isDay).icon + '" aria-hidden="true"></i>';
  }

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mobileQuery = window.matchMedia("(max-width: 640px)");

  const bgVideo = el("bg-video"), topBar = el("top-bar"), searchForm = el("search-form"), cityInput = el("city-input");
  const mobileSearchBtn = el("mobile-search-btn"), suggestionDropdown = el("suggestion-dropdown");
  const suggestionHeader = el("suggestion-header"), suggestionList = el("suggestion-list");
  const clearRecentBtn = el("clear-recent-locations"), recentRemovalStatus = el("recent-removal-status");
  const currentLocationBtn = el("current-location-button"), loadingBar = el("loading-bar");
  const searchErrorDisplay = el("search-error"), favBar = el("fav-bar"), favList = el("fav-list"), primaryNav = el("primary-nav");

  const weatherResults = el("weather-results"), weatherResultsInner = weatherResults.querySelector(".weather-results-inner") || document.createElement("div");
  const currentAlertsDisplay = el("current-alerts"), refreshWeatherBtn = el("refresh-weather-btn"), favoriteToggleBtn = el("favorite-toggle-button");
  const hourlyDayPills = el("hourly-day-pills"), hourlyTabs = el("hourly-tabs"), hourlyInspector = el("hourly-inspector");
  const hourlyScroll = el("hourly-scroll"), hourlyTop = el("hourly-top"), hourlyChart = el("hourly-chart");
  const hourlyRainRow = el("hourly-rain-row"), hourlySrSummary = el("hourly-sr-summary");

  const forecastList = el("forecast-list"), radarSection = el("weather-radar"), radarLayers = el("radar-layers");
  const radarOpenLink = el("radar-open-link"), radarExpandBtn = el("radar-expand-btn"), radarLoader = el("radar-loader");
  const radarIframe = el("radar-iframe"), radarFrameWrap = radarIframe.parentElement || document.createElement("div");
  const radarTouchShield = el("radar-touch-shield"), radarLockBtn = el("radar-lock-btn");

  const activitiesGrid = el("activities-grid"), activitiesNote = el("activities-note");
  const worldCitiesGrid = el("world-cities-grid"), worldRegionTabs = el("world-region-tabs"), scrollTopBtn = el("scroll-top-btn");
  const settingsButton = el("settings-button"), settingsBackdrop = el("settings-backdrop"), settingsPanel = el("settings-panel"), settingsClose = el("settings-close");
  const unitSegmented = el("unit-segmented"), langSegmented = el("lang-segmented"), bgSegmented = el("bg-segmented"), themeSegmented = el("theme-segmented");
  const infoBackdrop = el("info-backdrop"), infoDialog = el("info-dialog"), infoDialogTitle = el("info-dialog-title"), infoDialogBody = el("info-dialog-body"), infoDialogClose = el("info-dialog-close");

  // ===== State =====
  let unitSystem = "metric", themeMode = "auto";
  try {
    if (localStorage.getItem("skypulse-unit") === "imperial") unitSystem = "imperial";
    if (localStorage.getItem("skypulse-theme-mode") === "dark") themeMode = "dark";
  } catch (e) { /* ignore */ }

  let isBgVideoEnabled = (function () {
    try {
      const s = localStorage.getItem("skypulse-bg-video");
      if (s === "on") return true;
      if (s === "off") return false;
    } catch (e) { /* ignore */ }
    const saveData = navigator.connection && navigator.connection.saveData;
    const touch = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
    return !reducedMotionQuery.matches && !saveData && !touch;
  })();

  let currentRoute = "#weather-view", weatherCache = null, weatherLoadedAt = 0, isShowingCachedSnapshot = false;
  let weatherStatus = "loading", weatherErrorKey = null;
  let worldCitiesCache = null, worldCitiesLoading = false, worldRegionFilter = "all";
  let favoriteTempsCache = new Map(), lastHeroTempValue = null, tempAnimFrame = null;
  let chosenLocation = null, suggestedPlaces = [], currentDropdownMode = "recents", activeSuggestion = -1;
  let suggestionTimer = null, suggestionController = null, autocompleteBlockedUntil = 0;
  let isSearching = false, reqId = 0, weatherController = null, activeSearchError = null;
  let hourlyMetric = "temp", hourlyRenderedItems = [], hourlyChartPoints = [], activeChartIdx = 0, isHourlyDragging = false, alertsExpanded = false;
  let hourlyDayScrollLocked = false, hourlyDayScrollTimer = 0;
  function releaseHourlyDayScrollLock() {
    clearTimeout(hourlyDayScrollTimer);
    hourlyDayScrollLocked = false;
  }
  function deferHourlyDayScrollUnlock() {
    clearTimeout(hourlyDayScrollTimer);
    hourlyDayScrollTimer = setTimeout(releaseHourlyDayScrollLock, 350);
  }
  let radarLayer = "radar", pendingRadarSrc = "", radarLoadedSrc = "", isRadarInView = !("IntersectionObserver" in window);
  let selectedActivityType = "run", selectedActivityHour = 0, activeHeatmapController = null, stargazingFilter = "night";
  let envAirMetric = "aqi", envAirScrubIdx = 0, envMarineMetric = "waves", envMarineScrubIdx = 0;
  let activeInfoTrigger = null, activeInfoKey = null;

  const extraStates = {
    pollen: { key: null, status: "idle", data: null, loadedAt: 0, pending: null, controller: null, errStatus: null, errName: null },
    marine: { key: null, status: "idle", data: null, loadedAt: 0, pending: null, controller: null, errStatus: null, errName: null },
    kp: { key: null, status: "idle", data: null, loadedAt: 0, pending: null, controller: null, errStatus: null, errName: null }
  };
  let auroraCache = null, auroraFetchPromise = null, auroraRequestId = 0, auroraLocationKey = null;
  let auroraViewState = { status: "noLocation", point: null, errorStatus: null, errorName: null };

  try {
    const savedActivity = sessionStorage.getItem("skypulse-selected-activity");
    window.skyPulseIncomingActivity = savedActivity;
    if (["run", "cycle", "picnic", "laundry"].includes(savedActivity)) selectedActivityType = savedActivity;
    sessionStorage.removeItem("skypulse-selected-activity");
  } catch (e) { /* ignore */ }

  // ===== Utilities =====
  function orDash(v, fmt) { return isNum(v) ? fmt(v) : "--"; }
  function fmtNum(val, maxFrac) { return Number(val).toLocaleString(getLocale(), { maximumFractionDigits: maxFrac !== undefined ? maxFrac : 1 }); }
  function formatHHMM(d) { return Number.isFinite(d.getTime()) ? pad2(d.getUTCHours()) + ":" + pad2(d.getUTCMinutes()) : "--:--"; }
  function formatShortDate(d) { return Number.isFinite(d.getTime()) ? pad2(d.getUTCDate()) + "/" + pad2(d.getUTCMonth() + 1) : ""; }
  function formatClockNow(ts) { if (!ts) return ""; const d = new Date(ts); return pad2(d.getHours()) + ":" + pad2(d.getMinutes()); }
  function formatFullDateTime(ts) {
    if (!isNum(ts) || ts <= 0) return "--";
    const d = new Date(ts);
    if (!Number.isFinite(d.getTime())) return "--";
    return pad2(d.getDate()) + "/" + pad2(d.getMonth() + 1) + "/" + d.getFullYear() + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }
  function formatUpdatedStamp(ts) {
    if (!isNum(ts) || ts <= 0) return "";
    const d = new Date(ts), now = new Date();
    const sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
    return sameDay ? formatClockNow(ts) : formatFullDateTime(ts);
  }
  function parseLocal(str) { return typeof str === "string" ? new Date(str.length === 10 ? str + "T00:00:00Z" : str + ":00Z") : new Date(NaN); }
  function clampScore(n) { return Math.max(0, Math.min(100, Math.round(n))); }
  function emptyStatusText() {
    if (weatherStatus === "loading") return t("loadingData");
    if (weatherStatus === "error") return t("loadFailed");
    return t("placeFirst");
  }

  function civilFromUtcMs(utcMs, timezone) {
    if (!Number.isFinite(utcMs) || !timezone || typeof Intl === "undefined") return new Date(NaN);
    try {
      const fmt = new Intl.DateTimeFormat("en-GB", {
        timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
      });
      if (typeof fmt.formatToParts !== "function") return new Date(NaN);
      const p = {};
      fmt.formatToParts(new Date(utcMs)).forEach(function (part) { if (part.type !== "literal") p[part.type] = Number(part.value); });
      return new Date(Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second));
    } catch (e) { return new Date(NaN); }
  }

  function forecastCivilDate(value, source) {
    const fixed = parseLocal(value);
    if (!Number.isFinite(fixed.getTime()) || !source || !isNum(source.utc_offset_seconds) || !source.timezone) return new Date(NaN);
    return civilFromUtcMs(fixed.getTime() - source.utc_offset_seconds * 1000, source.timezone);
  }

  function civilDateAfterHours(rawTime, source, deltaHours) {
    const fixed = parseLocal(rawTime);
    if (!Number.isFinite(fixed.getTime()) || !source || !isNum(source.utc_offset_seconds) || !source.timezone) return new Date(NaN);
    return civilFromUtcMs(fixed.getTime() - source.utc_offset_seconds * 1000 + deltaHours * 3600000, source.timezone);
  }

  // Mốc 00:00 do API dùng làm biên của một ngày sáng/tối liên tục
  // không được tự động coi là sự kiện mọc/lặn. Chỉ nhận diện khi cả
  // thời lượng và cặp mốc khớp mẫu biên ngày; 00:00 đơn lẻ vẫn giữ lại.
  function solarDayInfo(forecast, index) {
    const d = forecast && forecast.daily;
    if (!d || !Array.isArray(d.time) || index < 0 || index >= d.time.length) return { kind: "unknown", sunrise: null, sunset: null };
    const day = d.time[index], start = parseLocal(day), next = new Date(start.getTime() + 86400000);
    const rise = datum(d.sunrise, index), set = datum(d.sunset, index), duration = datum(d.daylight_duration, index);
    if (typeof day !== "string" || !Number.isFinite(start.getTime()) || !Number.isFinite(next.getTime())) return { kind: "unknown", sunrise: null, sunset: null };
    const boundary = day + "T00:00", following = next.toISOString().slice(0, 10) + "T00:00";
    if (duration === 86400 && rise === boundary && set === following) return { kind: "continuousDay", sunrise: null, sunset: null };
    if (duration === 0 && rise === boundary && set === boundary) return { kind: "continuousNight", sunrise: null, sunset: null };
    return { kind: "normal", sunrise: typeof rise === "string" ? rise : null, sunset: typeof set === "string" ? set : null };
  }

  function solarEventRaw(forecast, index, kind) {
    const info = solarDayInfo(forecast, index);
    return kind === "sunrise" ? info.sunrise : kind === "sunset" ? info.sunset : null;
  }

  function sunTimeWithDate(dt, referenceDay) {
    if (!dt || !Number.isFinite(dt.getTime())) return "--:--";
    const day = dt.toISOString().slice(0, 10);
    return formatHHMM(dt) + (referenceDay && day !== referenceDay ? " (" + formatShortDate(dt) + ")" : "");
  }

  function sunWindowText(raw, forecast, referenceDay) {
    if (typeof raw !== "string") return "--";
    const start = civilDateAfterHours(raw, forecast, -1), end = civilDateAfterHours(raw, forecast, 1);
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) return "--";
    return sunTimeWithDate(start, referenceDay) + " – " + sunTimeWithDate(end, referenceDay);
  }

  // Open-Meteo: lượng mưa/xác suất tại mốc T thuộc khoảng [T-1h, T].
  // Giữ mọi khoảng một giờ giao với cửa sổ tương lai, kể cả hai giờ rìa.
  function futureRainIntervals(forecast, hours) {
    const h = forecast && forecast.hourly, c = forecast && forecast.current;
    const start = c ? parseLocal(c.time).getTime() : NaN, end = start + hours * 3600000;
    if (!h || !Array.isArray(h.time) || !Number.isFinite(start) || !Number.isFinite(end)) return { indices: [], complete: false, partial: false };
    const out = [];
    h.time.forEach(function (raw, index) {
      const stop = parseLocal(raw).getTime();
      if (Number.isFinite(stop) && stop > start && stop - 3600000 < end) out.push({ index: index, stop: stop });
    });
    const ordered = out.every(function (it, i) { return i === 0 || it.stop - out[i - 1].stop === 3600000; });
    const complete = out.length > 0 && ordered && out[0].stop - 3600000 <= start && out[out.length - 1].stop >= end;
    return { indices: out.map(function (it) { return it.index; }), complete: complete,
      partial: complete && (out[0].stop - 3600000 < start || out[out.length - 1].stop > end) };
  }

  function sunWindowRainText(raw, forecast, referenceDay) {
    const start = civilDateAfterHours(raw, forecast, -1), end = forecastCivilDate(raw, forecast);
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) return "";
    return sunTimeWithDate(start, referenceDay) + "–" + sunTimeWithDate(end, referenceDay);
  }

  function formatUtcOffset(minutes) {
    if (!isNum(minutes)) return "";
    const rounded = Math.round(minutes), abs = Math.abs(rounded);
    return "UTC" + (rounded < 0 ? "−" : "+") + pad2(Math.floor(abs / 60)) + (abs % 60 ? ":" + pad2(abs % 60) : "");
  }

  function civilOffsetLabel(value, source, civilDate) {
    const fixed = parseLocal(value);
    if (!source || !isNum(source.utc_offset_seconds) || !Number.isFinite(fixed.getTime()) || !civilDate || !Number.isFinite(civilDate.getTime())) return "";
    return formatUtcOffset((civilDate.getTime() - (fixed.getTime() - source.utc_offset_seconds * 1000)) / 60000);
  }

  function markRepeatedCivilHours(items, source) {
    const counts = new Map();
    items.forEach(function (it) {
      if (!it.dt || !Number.isFinite(it.dt.getTime())) return;
      const k = it.dt.toISOString().slice(0, 16);
      counts.set(k, (counts.get(k) || 0) + 1);
    });
    const seen = new Map();
    items.forEach(function (it) {
      it.repeated = false; it.sup = ""; it.offsetText = "";
      if (!it.dt || !Number.isFinite(it.dt.getTime())) return;
      const k = it.dt.toISOString().slice(0, 16);
      if (counts.get(k) > 1) {
        const n = (seen.get(k) || 0) + 1;
        seen.set(k, n);
        it.repeated = true;
        it.sup = n === 1 ? "¹" : n === 2 ? "²" : " (" + n + ")";
        it.offsetText = civilOffsetLabel(it.rawTime, source, it.dt);
      }
    });
  }

  function buildSegmentedPaths(points, baseY, smooth) {
    const segments = [];
    let cur = [];
    points.forEach(function (pt) {
      if (!pt || !isNum(pt.y)) { if (cur.length) segments.push(cur); cur = []; }
      else cur.push(pt);
    });
    if (cur.length) segments.push(cur);

    let dLine = "", dArea = "";
    const isolatedDots = [];
    segments.forEach(function (seg) {
      if (seg.length === 1) { isolatedDots.push(seg[0]); return; }
      let path = "M " + seg[0].x.toFixed(1) + "," + seg[0].y.toFixed(1);
      for (let k = 1; k < seg.length; k++) {
        if (smooth) {
          const mx = ((seg[k - 1].x + seg[k].x) / 2).toFixed(1);
          path += " C " + mx + "," + seg[k - 1].y.toFixed(1) + " " + mx + "," + seg[k].y.toFixed(1) + " " + seg[k].x.toFixed(1) + "," + seg[k].y.toFixed(1);
        } else path += " L " + seg[k].x.toFixed(1) + "," + seg[k].y.toFixed(1);
      }
      dLine += path + " ";
      dArea += path + " L " + seg[seg.length - 1].x.toFixed(1) + "," + baseY + " L " + seg[0].x.toFixed(1) + "," + baseY + " Z ";
    });
    return { dLine: dLine.trim(), dArea: dArea.trim(), isolatedDots: isolatedDots };
  }

  function bindSvgScrubber(svg, count, startX, stepX, totalW, onMove) {
    function scrubX(clientX) {
      const rect = svg.getBoundingClientRect();
      if (!rect.width || count < 1) return;
      const idx = Math.max(0, Math.min(count - 1, Math.round((((clientX - rect.left) / rect.width) * totalW - startX) / stepX)));
      onMove(idx);
    }
    let dragging = false;
    svg.onpointerdown = function (e) { dragging = true; if (svg.setPointerCapture) { try { svg.setPointerCapture(e.pointerId); } catch (_) {} } scrubX(e.clientX); };
    svg.onpointermove = function (e) { if (e.pointerType === "mouse" || dragging) scrubX(e.clientX); };
    svg.onpointerup = function () { dragging = false; };
    svg.onpointercancel = function () { dragging = false; };
    svg.onclick = function (e) { scrubX(e.clientX); };
  }

  function formatDuration(seconds) {
    if (!isNum(seconds)) return "--";
    const mTotal = Math.round(seconds / 60), h = Math.floor(mTotal / 60), m = mTotal % 60;
    return currentLanguage === "en" ? h + "h " + m + "m" : h + "g " + pad2(m) + "p";
  }

  function getUnits() {
    const m = unitSystem === "metric";
    return {
      isMetric: m,
      temp: function (c) { return Math.round(m ? c : (c * 9) / 5 + 32); }, tempU: m ? "°C" : "°F",
      wind: function (kmh) { return isNum(kmh) ? +(m ? kmh : kmh * 0.621371).toFixed(1) : null; }, windU: m ? "km/h" : "mph",
      precip: function (mm) { return isNum(mm) ? +(m ? mm.toFixed(1) : (mm * 0.03937).toFixed(2)) : null; }, precipU: m ? "mm" : "in",
      dist: function (km) { return +(m ? km : km * 0.621371).toFixed(1); }, distU: m ? "km" : "mi",
      press: function (hpa) { return m ? Math.round(hpa) : +(hpa * 0.02953).toFixed(2); }, pressU: m ? "hPa" : "inHg",
      length: function (meters) { return isNum(meters) ? +(m ? meters : meters * 3.28084).toFixed(2) : null; }, lengthU: m ? "m" : "ft"
    };
  }

  function placeKey(p) { return p && isNum(p.lat) && isNum(p.lon) ? p.lat.toFixed(5) + "," + p.lon.toFixed(5) : null; }
  function isSamePlace(a, b) {
    if (!a || !b) return false;
    return isNum(a.lat) && isNum(a.lon) && isNum(b.lat) && isNum(b.lon) ? Math.abs(a.lat - b.lat) < 0.0001 && Math.abs(a.lon - b.lon) < 0.0001 : a.name === b.name;
  }

  function localizedFixedPlace(place) {
    if (currentLanguage !== "en" || !place) return place;
    const idx = WORLD_CITIES.findIndex(function (c) { return c.lat === place.lat && c.lon === place.lon && c.name === place.name; });
    if (idx < 0) return place;
    const states = ["Hanoi", "Ho Chi Minh City", "Da Nang", "Lam Dong", "Tokyo", "Seoul", "", "Dubai", "England", "Île-de-France", "New York", "New South Wales"];
    const countries = ["Vietnam", "Vietnam", "Vietnam", "Vietnam", "Japan", "South Korea", "Singapore", "UAE", "UK", "France", "USA", "Australia"];
    return Object.assign({}, place, { name: WORLD_CITIES_EN[idx], state: states[idx], country: countries[idx] });
  }
  function getPlaceName(p) { return !p ? t("noSelectedPlace") : p.name === "Vị trí hiện tại" ? t("currentLocation") : localizedFixedPlace(p).name; }
  function formatPlaceSubtitle(place) {
    const p = localizedFixedPlace(place), parts = [];
    if (p.state && p.state !== p.name) parts.push(p.state);
    if (p.country && p.country !== p.name) parts.push(p.country);
    return parts.join(", ");
  }
  function formatPlaceFull(p) { const n = getPlaceName(p), s = formatPlaceSubtitle(p); return s ? n + ", " + s : n; }
  function toDayState(v) { return v === 1 ? true : v === 0 ? false : null; }

  function describeWmo(code, isDay) {
    if (!isNum(code) || !Object.prototype.hasOwnProperty.call(WMO_LABELS, code)) return { text: t("noData"), kind: "clouds", icon: "cloud" };
    const day = isDay !== false, entry = WMO_LABELS[code] || ["Nhiều mây", "clouds"];
    const text = currentLanguage === "en" ? (weatherLabelsEn[code] || "Cloudy") : entry[0], kind = entry[1];
    let icon = "cloud-sun";
    if (kind === "clear") icon = isDay === null ? "circle" : (code === 1 && day ? "cloud-sun" : (day ? "sun" : "moon"));
    else if (kind === "clouds") icon = code === 2 ? (isDay === null ? "cloud" : (day ? "cloud-sun" : "cloud-moon")) : "cloudy";
    else if (kind === "fog") icon = "cloud-fog";
    else if (kind === "drizzle") icon = "cloud-drizzle";
    else if (kind === "rain") icon = isDay === null ? "cloud-rain" : (day ? "cloud-sun-rain" : "cloud-moon-rain");
    else if (kind === "snow") icon = "cloud-snow";
    else if (kind === "thunder") icon = "cloud-lightning";
    return { text: text, kind: kind, icon: icon };
  }
  function getWeatherVideo(code, isDay) { return isDay === true || isDay === false ? "videos/" + describeWmo(code, isDay).kind + "-" + (isDay ? "day" : "night") + ".mp4" : null; }

  function getCurrentHourIndex(forecast) {
    if (!forecast || !forecast.current || typeof forecast.current.time !== "string" || !forecast.hourly || !Array.isArray(forecast.hourly.time)) return -1;
    const key = forecast.current.time.slice(0, 13) + ":00";
    const curMs = parseLocal(key).getTime();
    if (!Number.isFinite(curMs)) return -1;
    const idx = forecast.hourly.time.findIndex(function (time) { return typeof time === "string" && time >= key; });
    if (idx < 0) return -1;
    const matchedMs = parseLocal(forecast.hourly.time[idx]).getTime();
    if (!Number.isFinite(matchedMs) || Math.abs(matchedMs - curMs) > 60 * 60000) return -1;
    return idx;
  }

  function getTodayIndex(forecast) {
    const date = forecast && forecast.current && forecast.current.time;
    const days = forecast && forecast.daily && forecast.daily.time;
    return typeof date === "string" && Array.isArray(days) ? days.indexOf(date.slice(0, 10)) : -1;
  }

  function getVisibilityKm(forecast, idx) {
    if (idx < 0) return null;
    const raw = forecast.hourly.visibility ? forecast.hourly.visibility[idx] : undefined;
    return isNum(raw) && raw >= 0 ? raw / 1000 : null;
  }

  function getWindDirectionLabel(deg, shortForm) { return isNum(deg) && deg >= 0 && deg <= 360 ? t(shortForm ? "windDirectionsShort" : "windDirections")[Math.round(deg / 45) % 8] : ""; }
  function getWindDesc(k) { return k < 2 ? t("windCalm") : k < 12 ? t("windLight") : k < 29 ? t("windModerate") : k < 50 ? t("windStrong") : k < 75 ? t("windVeryStrong") : t("windStorm"); }
  function getHumidityDesc(h) { return h < 30 ? t("humidityDry") : h < 60 ? t("humidityComfortable") : h < 80 ? t("humiditySlightlyHumid") : t("humidityVeryHumid"); }
  function getVisDesc(km) { return km >= 10 ? t("visVeryGood") : km >= 5 ? t("visGood") : km >= 2 ? t("visLimited") : t("visVeryPoor"); }
  function getCloudDesc(p) { return p < 20 ? t("cloudClear") : p < 50 ? t("cloudFew") : p < 80 ? t("cloudMany") : t("cloudOvercast"); }
  function getDewPointCelsius(c, h) { const a = (17.62 * c) / (243.12 + c) + Math.log(Math.max(h, 1) / 100); return (243.12 * a) / (17.62 - a); }
  function getUvInfo(uv) {
    if (uv < 3) return { level: t("uvLow"), color: "#4ade80", advice: t("uvLowAdvice") };
    if (uv < 6) return { level: t("uvModerate"), color: "#facc15", advice: t("uvModerateAdvice") };
    if (uv < 8) return { level: t("uvHigh"), color: "#fb923c", advice: t("uvHighAdvice") };
    if (uv < 11) return { level: t("uvVeryHigh"), color: "#f87171", advice: t("uvVeryHighAdvice") };
    return { level: t("uvExtreme"), color: "#c084fc", advice: t("uvExtremeAdvice") };
  }
  function getUsAqiInfo(aqi) {
    if (!isNum(aqi) || aqi < 0) return { label: t("aqiUnknown"), color: "#94a3b8", text: t("aqiUnknownText") };
    if (aqi <= 50) return { label: t("aqiGood"), color: "#4ade80", text: t("aqiGoodText") };
    if (aqi <= 100) return { label: t("aqiModerate"), color: "#facc15", text: t("aqiModerateText") };
    if (aqi <= 150) return { label: t("aqiSensitive"), color: "#fb923c", text: t("aqiSensitiveText") };
    if (aqi <= 200) return { label: t("aqiUnhealthy"), color: "#f87171", text: t("aqiUnhealthyText") };
    if (aqi <= 300) return { label: t("aqiVeryUnhealthy"), color: "#c084fc", text: t("aqiVeryUnhealthyText") };
    return { label: t("aqiHazardous"), color: "#be123c", text: t("aqiHazardousText") };
  }
  function tempToColor(c) { return !isNum(c) ? "#7dd3fc" : c <= 0 ? "#60a5fa" : c <= 10 ? "#38bdf8" : c <= 18 ? "#2dd4bf" : c <= 25 ? "#a3e635" : c <= 31 ? "#fbbf24" : c <= 36 ? "#fb923c" : "#f87171"; }

  function getMoonPhase(date) {
    const synodic = 29.530588853, known = Date.UTC(2000, 0, 6, 18, 14);
    const p = ((((date.getTime() - known) / 86400000) % synodic) + synodic) % synodic / synodic;
    const name = p < 0.03 || p > 0.97 ? "Trăng non" : p < 0.22 ? "Trăng lưỡi liềm đầu tháng" : p < 0.28 ? "Thượng huyền (bán nguyệt)"
      : p < 0.47 ? "Trăng khuyết đầu tháng" : p < 0.53 ? "Trăng tròn" : p < 0.72 ? "Trăng khuyết cuối tháng"
      : p < 0.78 ? "Hạ huyền (bán nguyệt)" : "Trăng lưỡi liềm cuối tháng";
    return { p: p, name: name, illumination: Math.round(((1 - Math.cos(2 * Math.PI * p)) / 2) * 100), age: p * synodic, daysToFull: p <= 0.5 ? (0.5 - p) * synodic : (1.5 - p) * synodic };
  }

  function adverseActivityCode(c) {
    return isNum(c) && (c === 45 || c === 48 || c === 65 || c === 82 || c === 56 || c === 57 || c === 66 || c === 67 || (c >= 71 && c <= 77) || c === 85 || c === 86 || (c >= 95 && c <= 99));
  }
  function adverseCodeReason(c) {
    if (c >= 95 && c <= 99) return t("reasonStorm");
    if (c === 65 || c === 82) return currentLanguage === "en" ? "Heavy rain forecast" : "Dự báo mưa lớn";
    if (c === 45 || c === 48) return t("reasonFog");
    if (c === 56 || c === 57 || c === 66 || c === 67) return t("reasonFreezing");
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return t("reasonSnow");
    return "";
  }
  function haversineKm(a1, o1, a2, o2) {
    const r = Math.PI / 180, dLat = (a2 - a1) * r, dLon = (o2 - o1) * r;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(a1 * r) * Math.cos(a2 * r) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  }

  // ===== Dynamic Sky Theme =====
  function resolveSkyTheme() {
    if (themeMode === "dark") return "clear-night";
    if (!weatherCache || !weatherCache.forecast) { const h = new Date().getHours(); return h >= 6 && h < 18 ? "clear-day" : "clear-night"; }
    const f = weatherCache.forecast, c = f.current, d = f.daily, todayIdx = getTodayIndex(f);
    const isDay = toDayState(c.is_day), kind = describeWmo(c.weather_code, isDay).kind;
    if (kind === "thunder") return "thunder";
    if (todayIdx >= 0 && kind !== "rain" && kind !== "fog") {
      const sun = solarDayInfo(f, todayIdx);
      const nowMs = parseLocal(c.time).getTime(), riseMs = parseLocal(sun.sunrise).getTime(), setMs = parseLocal(sun.sunset).getTime();
      if (Number.isFinite(nowMs) && ((Number.isFinite(riseMs) && Math.abs(nowMs - riseMs) <= 3300000) || (Number.isFinite(setMs) && Math.abs(nowMs - setMs) <= 3300000))) return "golden-hour";
    }
    if (isDay === false) return (kind === "rain" || kind === "drizzle") ? "rain-night" : (kind === "clear" ? "clear-night" : "clouds-night");
    return kind === "clear" ? "clear-day" : (kind === "rain" || kind === "drizzle") ? "rain-day" : kind === "fog" ? "fog-day" : kind === "snow" ? "snow-day" : "clouds-day";
  }

  function applySkyTheme() {
    const theme = resolveSkyTheme();
    document.body.dataset.skyTheme = theme;
    try { localStorage.setItem("skypulse-last-theme", theme); } catch (e) { /* ignore */ }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && THEME_COLORS[theme]) meta.setAttribute("content", THEME_COLORS[theme]);
  }

  function syncThemeButtons() {
    if (!themeSegmented) return;
    Array.from(themeSegmented.querySelectorAll(".seg-btn")).forEach(function (b) {
      const a = b.dataset.themeMode === themeMode; b.classList.toggle("is-active", a); b.setAttribute("aria-pressed", String(a));
    });
  }
  if (realEl("theme-segmented")) {
    themeSegmented.addEventListener("click", function (e) {
      const btn = e.target.closest(".seg-btn");
      if (!btn || btn.dataset.themeMode === themeMode) return;
      themeMode = btn.dataset.themeMode;
      try { localStorage.setItem("skypulse-theme-mode", themeMode); } catch (err) { /* ignore */ }
      syncThemeButtons(); applySkyTheme();
    });
  }

  // ===== Mobile Collapsing Header =====
  function setMobileCompact(compact) {
    if (!topBar || !mobileSearchBtn) return;
    const on = compact && mobileQuery.matches;
    topBar.classList.toggle("is-compact", on);
    mobileSearchBtn.hidden = !on;
  }
  function syncMobileHeader() {
    if (!mobileQuery.matches || document.activeElement === cityInput || !suggestionDropdown.hidden) { setMobileCompact(false); return; }
    if (window.scrollY > 88) setMobileCompact(true);
    else if (window.scrollY < 28) setMobileCompact(false);
  }
  if (realEl("mobile-search-btn")) mobileSearchBtn.addEventListener("click", function () { setMobileCompact(false); setTimeout(function () { cityInput.focus(); }, 60); });
  if (mobileQuery.addEventListener) mobileQuery.addEventListener("change", syncMobileHeader);
  else if (mobileQuery.addListener) mobileQuery.addListener(syncMobileHeader);

  (function initCompassTicks() {
    const group = realEl("compass-ticks");
    if (!group) return;
    let html = "";
    for (let k = 0; k < 36; k++) {
      const major = k % 9 === 0;
      html += '<line x1="60" y1="8" x2="60" y2="' + (major ? 17 : 12) + '" stroke="rgba(255,255,255,' + (major ? 0.65 : 0.26) + ')" stroke-width="' + (major ? 2 : 1) + '" transform="rotate(' + (k * 10) + ' 60 60)"/>';
    }
    group.innerHTML = html;
  })();

  // ===== Video nền & Tự làm mới khi quay lại tab sau >15 phút =====
  const failedBgVideos = new Set();
  function safePlayVideo() { if (document.hidden || !isBgVideoEnabled) { bgVideo.pause(); return; } bgVideo.play().catch(function () {}); }
  function getDesiredBgSrc() {
    if (weatherCache) return getWeatherVideo(weatherCache.forecast.current.weather_code, toDayState(weatherCache.forecast.current.is_day));
    const h = new Date().getHours();
    return h < 6 || h >= 18 ? "videos/clouds-night.mp4" : "videos/clouds-day.mp4";
  }
  function setBgVideoSource(src) {
    if (src && failedBgVideos.has(src)) src = failedBgVideos.has("videos/clouds-day.mp4") ? null : "videos/clouds-day.mp4";
    if (!src) { bgVideo.pause(); if (bgVideo.getAttribute("src")) { bgVideo.removeAttribute("src"); bgVideo.load(); } return; }
    if (bgVideo.getAttribute("src") !== src) bgVideo.src = src;
    safePlayVideo();
  }
  function syncBgVideoState() {
    Array.from(bgSegmented.querySelectorAll(".seg-btn")).forEach(function (b) {
      const a = (b.dataset.bg === "on") === isBgVideoEnabled; b.classList.toggle("is-active", a); b.setAttribute("aria-pressed", String(a));
    });
    if (!isBgVideoEnabled) { bgVideo.pause(); bgVideo.removeAttribute("src"); bgVideo.load(); return; }
    setBgVideoSource(getDesiredBgSrc());
  }
  if (realEl("bg-video")) {
    bgVideo.addEventListener("error", function () {
      const failed = bgVideo.getAttribute("src"); if (!failed) return;
      failedBgVideos.add(failed);
      if (isBgVideoEnabled && failed !== "videos/clouds-day.mp4" && !failedBgVideos.has("videos/clouds-day.mp4")) bgVideo.src = "videos/clouds-day.mp4";
      else { bgVideo.pause(); bgVideo.removeAttribute("src"); bgVideo.load(); }
    });
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden || !isBgVideoEnabled) bgVideo.pause();
    else if (bgVideo.getAttribute("src")) safePlayVideo();
    if (!document.hidden && navigator.onLine && weatherCache && currentRoute === "#environment-view") { ensurePollen(false); ensureMarine(false); }
    if (!document.hidden && weatherCache && weatherLoadedAt && Date.now() - weatherLoadedAt > 15 * 60 * 1000 && navigator.onLine && !isSearching) {
      refreshCurrentWeather(true);
    }
  });
  bgSegmented.addEventListener("click", function (e) {
    const btn = e.target.closest(".seg-btn"); if (!btn) return;
    isBgVideoEnabled = btn.dataset.bg === "on";
    if (isBgVideoEnabled) failedBgVideos.clear();
    try { localStorage.setItem("skypulse-bg-video", isBgVideoEnabled ? "on" : "off"); } catch (err) { /* ignore */ }
    syncBgVideoState();
  });
  syncBgVideoState();

  // ===== Storage =====
  let favoriteLocations = (function () {
    try { return (JSON.parse(localStorage.getItem("skypulse-favorites")) || []).filter(function (p) { return p && p.name && isNum(p.lat) && isNum(p.lon); }).slice(0, 8); }
    catch (e) { return []; }
  })();
  let recentLocations = (function () {
    try { return (JSON.parse(localStorage.getItem("skypulse-recent-locations")) || []).map(function (i) { return typeof i === "string" ? { name: i } : i; }).filter(function (i) { return i && i.name; }).slice(0, 6); }
    catch (e) { return []; }
  })();
  function saveFavorites() { try { localStorage.setItem("skypulse-favorites", JSON.stringify(favoriteLocations)); } catch (e) { /* ignore */ } }
  function saveRecents() { try { localStorage.setItem("skypulse-recent-locations", JSON.stringify(recentLocations)); } catch (e) { /* ignore */ } }
  function addRecentLocation(p) {
    if (!p || !p.name) return;
    recentLocations = recentLocations.filter(function (x) { return !isSamePlace(x, p); });
    recentLocations.unshift({ name: p.name, state: p.state || "", country: p.country || "", lat: p.lat, lon: p.lon });
    recentLocations = recentLocations.slice(0, 6); saveRecents();
  }

  // ===== Fetch & Geocoding (Open-Meteo + Geoapify) =====
  async function fetchJson(url, signal, timeoutMs) {
    const controller = new AbortController();
    let timedOut = false;
    const abortCaller = function () { controller.abort(); };
    const timer = setTimeout(function () { timedOut = true; controller.abort(); }, timeoutMs || 12000);
    if (signal) { if (signal.aborted) abortCaller(); else signal.addEventListener("abort", abortCaller, { once: true }); }
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) { const err = new Error("HTTP " + res.status); err.status = res.status; throw err; }
      return await res.json();
    } catch (err) {
      if (timedOut && !(signal && signal.aborted)) { const te = new Error("Timeout"); te.name = "TimeoutError"; throw te; }
      throw err;
    } finally {
      clearTimeout(timer);
      if (signal) signal.removeEventListener("abort", abortCaller);
    }
  }

  async function searchPlaces(query, signal) {
    const parts = query.split(","), input = parts[0].trim();
    const hasViAccent = /[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]/i.test(query);
    function normalizeName(v) {
      const raw = String(v || "").trim().replace(/^(?:đảo|vịnh|núi|city of)\s+/i, "");
      const words = cleanVi(raw).trim();
      return words.replace(/^(?:phuong|xa|thi tran|quan|huyen|tinh|thanh pho|tp\.?|district)\s+/i, "").replace(/\s+(?:ward|district|city)$/i, "").replace(/[^a-z0-9]/g, "");
    }
    const alias = normalizeKey(input);
    const hcmAliases = ["hcm", "hcmc", "hcmcity", "tphcmcity", "tphcm", "hochiminh", "tphochiminh", "thanhphohochiminh", "saigon", "tpsaigon"];
    const hanoiAliases = ["hanoi", "tphanoi", "thanhphohanoi"], haiphongAliases = ["haiphong", "tphaiphong", "thanhphohaiphong"];

    let cleanQuery = input.replace(/^(?:tỉnh\s+|thành phố\s+|tp\.\s*|tp\s+)/i, ""), matchedFixedCity = false;
    if (hcmAliases.includes(alias)) { cleanQuery = "Ho Chi Minh"; matchedFixedCity = true; }
    else if (hanoiAliases.includes(alias)) { cleanQuery = currentLanguage === "en" ? "Hanoi" : "Hà Nội"; matchedFixedCity = true; }
    else if (haiphongAliases.includes(alias)) { cleanQuery = currentLanguage === "en" ? "Haiphong" : "Hải Phòng"; matchedFixedCity = true; }
    if (cleanQuery.length < 2) return [];

    const hints = parts.slice(1).map(function (p) { return p.trim(); }).filter(Boolean);
    function canonicalHint(v) {
      const k = normalizeName(v);
      if (hcmAliases.includes(k) || k === "hochiminhcity") return "hochiminh";
      if (hanoiAliases.includes(k)) return "hanoi";
      if (haiphongAliases.includes(k)) return "haiphong";
      const map = {
        vietnam: "vn", unitedstates: "us", usa: "us", hoaky: "us", my: "us", unitedkingdom: "gb", anh: "gb", uk: "gb",
        japan: "jp", nhatban: "jp", southkorea: "kr", hanquoc: "kr", france: "fr", phap: "fr", australia: "au", uc: "au",
        uae: "ae", unitedarabemirates: "ae", germany: "de", duc: "de", italy: "it", spain: "es", taybannha: "es",
        china: "cn", trungquoc: "cn", thailand: "th", thailan: "th", canada: "ca", russia: "ru", nga: "ru", singapore: "sg"
      };
      return map[k] || k;
    }
    function matchesHint(place, hint) {
      const k = canonicalHint(hint);
      if (!k) return true;
      if (k.length === 2 && normalizeKey(place.country_code) === k) return true;
      return [place.admin1, place.admin2, place.admin3, place.city, place.county, place.state, place.country].some(function (val) {
        const n = normalizeName(val);
        return n && (canonicalHint(val) === k || n.includes(k));
      });
    }

    const regionHint = hints[0] || "", regionKey = canonicalHint(regionHint);
    const serverHint = regionKey === "hochiminh" ? "Ho Chi Minh" : regionKey === "hanoi" ? "Hanoi" : regionHint;
    const queryLang = hasViAccent ? "vi" : "en";

    const vnDistrict = /^(?:quận|quan|q\.?)\s*(\d+)$/i.exec(cleanQuery);
    const geoPrefixMatch = /^(?:đảo|dao|vịnh|vinh|núi|nui|city of)\s+(.+)$/i.exec(cleanQuery);
    const serverName = cleanQuery.replace(/^(?:đảo|vịnh|núi|city of)\s+/i, "");
    const requestedName = normalizeName(cleanQuery);
    const altRequestedName = geoPrefixMatch ? normalizeName(geoPrefixMatch[1]) : "";

    const url = new URL(GEOCODING_URL);
    url.searchParams.set("name", serverHint ? serverName + ", " + serverHint : serverName);
    url.searchParams.set("count", hints.length ? "15" : "8");
    url.searchParams.set("language", queryLang);
    url.searchParams.set("format", "json");

    function nameMatches(names, allowAlt) {
      return names.some(function (name) {
        const n = normalizeName(name);
        if (vnDistrict) return ["district" + vnDistrict[1], "quan" + vnDistrict[1]].includes(normalizeKey(name));
        if (!n || !requestedName) return false;
        if (n.indexOf(requestedName) === 0 || (matchedFixedCity && canonicalHint(name) === canonicalHint(cleanQuery))) return true;
        return Boolean(allowAlt && altRequestedName.length >= 2 && n.indexOf(altRequestedName) === 0);
      });
    }

    let rawPlaces = [], openMeteoError = null;
    try {
      const data = await fetchJson(url, signal, 10000);
      rawPlaces = (Array.isArray(data.results) ? data.results : []).filter(function (pl) { return nameMatches([pl.name], false) && hints.every(function (h) { return matchesHint(pl, h); }); });
      if (!rawPlaces.length && (hints.length || vnDistrict)) {
        const fbUrl = new URL(url);
        fbUrl.searchParams.set("name", vnDistrict ? "District " + vnDistrict[1] : serverName);
        fbUrl.searchParams.set("count", "100");
        if (vnDistrict) fbUrl.searchParams.set("language", "en");
        const fbData = await fetchJson(fbUrl, signal, 10000);
        rawPlaces = (Array.isArray(fbData.results) ? fbData.results : []).filter(function (pl) {
          return ((vnDistrict && normalizeKey(pl.name) === "district" + vnDistrict[1]) || nameMatches([pl.name], false)) && hints.every(function (h) { return matchesHint(pl, h); });
        });
      }
      if (!rawPlaces.length && !vnDistrict && geoPrefixMatch && altRequestedName.length >= 2 && altRequestedName !== requestedName) {
        const altUrl = new URL(url);
        const altTerm = geoPrefixMatch[1].trim();
        altUrl.searchParams.set("name", serverHint ? altTerm + ", " + serverHint : altTerm);
        const altData = await fetchJson(altUrl, signal, 10000);
        rawPlaces = (Array.isArray(altData.results) ? altData.results : []).filter(function (pl) {
          return nameMatches([pl.name], true) && hints.every(function (h) { return matchesHint(pl, h); });
        });
      }
    } catch (err) {
      if (signal && signal.aborted) throw err;
      openMeteoError = err;
    }

    const seen = new Set();
    const places = rawPlaces.filter(function (p) { return isNum(p.latitude) && isNum(p.longitude); }).map(function (p) {
      return { name: p.name, state: p.admin1 || "", country: p.country || "", lat: p.latitude, lon: p.longitude };
    }).filter(function (p) {
      const k = normalizeKey(p.name) + "|" + normalizeKey(p.state) + "|" + normalizeKey(p.country) + "|" + p.lat + "|" + p.lon;
      if (seen.has(k)) return false;
      seen.add(k); return true;
    });
    if (places.length) return places.slice(0, 8);

    const key = GEOAPIFY_API_KEY.trim();
    if (!key) {
      if (openMeteoError) { openMeteoError.service = "geocoding"; throw openMeteoError; }
      const err = new Error("Geoapify key not configured"); err.service = "geocoding"; err.code = "geoKeyMissing"; throw err;
    }
    const cacheKey = currentLanguage + "|" + query.trim().toLowerCase();
    const cached = geoSearchCache.get(cacheKey);
    if (cached && Date.now() - cached.at < 10 * 60000) return cached.places;
    const geoUrl = new URL(GEOAPIFY_URL);
    geoUrl.searchParams.set("text", query.trim()); geoUrl.searchParams.set("format", "json");
    geoUrl.searchParams.set("limit", "20"); geoUrl.searchParams.set("lang", currentLanguage); geoUrl.searchParams.set("apiKey", key);
    let geoData;
    try { geoData = await fetchJson(geoUrl, signal, 10000); }
    catch (err) { err.service = "geocoding"; err.provider = "geoapify"; throw err; }
    if (!geoData || !Array.isArray(geoData.results)) { const err = new Error("Invalid location response"); err.service = "geocoding"; throw err; }

    function extractGeoMatches(allowAlt) {
      return geoData.results.filter(function (p) {
        const ownNames = [p.name, p.suburb, p.district, p.city, p.county];
        if (p.other_names && typeof p.other_names === "object") Object.keys(p.other_names).forEach(function (k) { ownNames.push(p.other_names[k]); });
        return isNum(p.lat) && Math.abs(p.lat) <= 90 && isNum(p.lon) && Math.abs(p.lon) <= 180 && nameMatches(ownNames, allowAlt) && hints.every(function (h) { return matchesHint(p, h); });
      });
    }
    let matchedGeo = extractGeoMatches(false);
    let usedAltGeo = false;
    if (!matchedGeo.length && altRequestedName.length >= 2 && altRequestedName !== requestedName) {
      matchedGeo = extractGeoMatches(true);
      usedAltGeo = true;
    }

    const geoPlaces = matchedGeo.map(function (p) {
      const n = p.other_names || {};
      const fallbackName = [p.name, p.suburb, p.district, p.city, p.county].concat(Object.values(n)).find(function (name) { return typeof name === "string" && nameMatches([name], usedAltGeo); });
      const preferred = currentLanguage === "vi" ? (n["name:vi"] || n["_place_name:vi"] || n.name || fallbackName) : (p.name || fallbackName);
      const region = [p.city, p.county, p.state].filter(function (v, i, list) { return v && normalizeKey(v) !== normalizeKey(preferred) && list.findIndex(function (x) { return normalizeKey(x) === normalizeKey(v); }) === i; }).join(", ");
      return { name: preferred, state: region, country: p.country || "", lat: p.lat, lon: p.lon, needsChoice: true, sourceAttribution: p.datasource && p.datasource.attribution, sourceUrl: p.datasource && p.datasource.url };
    }).filter(function (p) {
      const k = normalizeKey(p.name) + "|" + normalizeKey(p.state) + "|" + normalizeKey(p.country) + "|" + p.lat + "|" + p.lon;
      if (seen.has(k)) return false;
      seen.add(k); return true;
    }).slice(0, 8);
    if (!geoPlaces.length && openMeteoError) { openMeteoError.service = "geocoding"; throw openMeteoError; }
    if (!(signal && signal.aborted)) {
      if (geoSearchCache.size >= 100) geoSearchCache.delete(geoSearchCache.keys().next().value);
      geoSearchCache.set(cacheKey, { at: Date.now(), places: geoPlaces });
    }
    return geoPlaces;
  }

  async function reversePlace(lat, lon, signal) {
    try {
      const j = await fetchJson(REVERSE_URL + "?latitude=" + lat + "&longitude=" + lon + "&localityLanguage=" + currentLanguage, signal, 10000);
      return { name: j.locality || j.city || "Vị trí hiện tại", state: j.principalSubdivision || "", country: j.countryName || "", lat: lat, lon: lon };
    } catch (e) { return { name: "Vị trí hiện tại", state: "", country: "", lat: lat, lon: lon }; }
  }

  async function fetchForecast(lat, lon, signal) {
    const url = new URL(FORECAST_URL);
    url.searchParams.set("latitude", String(lat)); url.searchParams.set("longitude", String(lon));
    url.searchParams.set("current", "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m");
    url.searchParams.set("hourly", "temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,relative_humidity_2m,uv_index,visibility,pressure_msl,dew_point_2m,is_day,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high");
    url.searchParams.set("daily", "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,daylight_duration");
    url.searchParams.set("minutely_15", "precipitation");
    url.searchParams.set("past_minutely_15", "0");
    url.searchParams.set("forecast_minutely_15", "9");
    url.searchParams.set("timezone", "auto"); url.searchParams.set("past_days", "1"); url.searchParams.set("forecast_days", "8");

    const data = await fetchJson(url, signal, 12000);
    if (!data || !data.current || typeof data.current.time !== "string" || !data.hourly || !Array.isArray(data.hourly.time) || !data.hourly.time.length || !data.daily || !Array.isArray(data.daily.time) || !data.daily.time.length || !Number.isFinite(parseLocal(data.current.time).getTime())) {
      throw new Error("Invalid forecast response");
    }
    url.searchParams.get("hourly").split(",").forEach(function (f) { if (!Array.isArray(data.hourly[f])) data.hourly[f] = Array(data.hourly.time.length).fill(null); });
    url.searchParams.get("daily").split(",").forEach(function (f) { if (!Array.isArray(data.daily[f])) data.daily[f] = Array(data.daily.time.length).fill(null); });
    // Giá trị ngoài miền hợp lệ là dữ liệu thiếu, không được làm tròn thành 0.
    const nonnegative = function (v) { return isNum(v) && v >= 0; };
    const positive = function (v) { return isNum(v) && v > 0; };
    const percent = function (v) { return bounded(v, 0, 100); };
    const checks = { precipitation: nonnegative, precipitation_probability: percent, wind_speed_10m: nonnegative,
      wind_gusts_10m: nonnegative, pressure_msl: positive, relative_humidity_2m: percent,
      cloud_cover: percent, cloud_cover_low: percent, cloud_cover_mid: percent, cloud_cover_high: percent,
      uv_index: nonnegative, visibility: nonnegative, precipitation_sum: nonnegative,
      precipitation_probability_max: percent, wind_speed_10m_max: nonnegative };
    Object.keys(checks).forEach(function (key) {
      const valid = checks[key];
      if (Object.prototype.hasOwnProperty.call(data.current, key) && !valid(data.current[key])) data.current[key] = null;
      [data.hourly, data.daily].forEach(function (group) { if (Array.isArray(group[key])) group[key] = group[key].map(function (v) { return valid(v) ? v : null; }); });
    });
    return data;
  }

  async function fetchAir(lat, lon, signal) {
    try {
      const url = new URL(AIR_URL);
      url.searchParams.set("latitude", String(lat)); url.searchParams.set("longitude", String(lon));
      url.searchParams.set("current", "us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone");
      url.searchParams.set("hourly", "pm2_5,us_aqi"); url.searchParams.set("timezone", "auto"); url.searchParams.set("forecast_days", "5");
      const j = await fetchJson(url, signal, 12000);
      return j.current ? Object.assign({}, j.current, { _hourly: j.hourly || null, _timezone: j.timezone || null, _utcOffset: j.utc_offset_seconds }) : null;
    } catch (e) {
      if (signal && signal.aborted) throw e;
      return { _error: e.status === 429 ? "rate" : e.name === "TimeoutError" ? "timeout" : "failed" };
    }
  }
  function airErrorText(air) { return !air || !air._error ? "" : t(air._error === "rate" ? "airRate" : air._error === "timeout" ? "airTimeout" : "airFailed"); }

  async function fetchFavoriteTemps() {
    const missing = favoriteLocations.filter(function (p) { return isNum(p.lat) && isNum(p.lon) && !favoriteTempsCache.has(placeKey(p)); });
    if (!missing.length) return;
    try {
      const url = new URL(FORECAST_URL);
      url.searchParams.set("latitude", missing.map(function (p) { return p.lat; }).join(","));
      url.searchParams.set("longitude", missing.map(function (p) { return p.lon; }).join(","));
      url.searchParams.set("current", "temperature_2m,weather_code,is_day"); url.searchParams.set("timezone", "auto");
      const data = await fetchJson(url, null, 10000);
      (Array.isArray(data) ? data : [data]).forEach(function (item, idx) {
        const cur = item && item.current;
        if (cur && missing[idx]) favoriteTempsCache.set(placeKey(missing[idx]), { tempC: cur.temperature_2m, code: cur.weather_code, isDay: toDayState(cur.is_day) });
      });
      renderFavoritesBar(); renderIcons();
    } catch (e) { /* ignore */ }
  }

  async function fetchWorldCities() {
    if (!hasWeatherView || worldCitiesLoading) return;
    worldCitiesLoading = true;
    if (!worldCitiesCache) worldCitiesGrid.innerHTML = Array.from({ length: 8 }, function () { return '<div class="city-skeleton"></div>'; }).join("");
    try {
      const url = new URL(FORECAST_URL);
      url.searchParams.set("latitude", WORLD_CITIES.map(function (c) { return c.lat; }).join(","));
      url.searchParams.set("longitude", WORLD_CITIES.map(function (c) { return c.lon; }).join(","));
      url.searchParams.set("current", "temperature_2m,weather_code,is_day"); url.searchParams.set("timezone", "auto");
      const data = await fetchJson(url, null, 12000);
      worldCitiesCache = (Array.isArray(data) ? data : [data]).map(function (item, i) {
        const cur = item && item.current ? item.current : {};
        const info = { place: WORLD_CITIES[i], tempC: cur.temperature_2m, code: cur.weather_code, isDay: toDayState(cur.is_day) };
        favoriteTempsCache.set(placeKey(WORLD_CITIES[i]), { tempC: info.tempC, code: info.code, isDay: info.isDay });
        return info;
      });
      renderWorldCities(); renderFavoritesBar(); renderIcons();
    } catch (e) {
      if (!worldCitiesCache) worldCitiesGrid.innerHTML = '<p class="metric-sub">' + escapeHtml(t(e.status === 429 ? "errorRateLimit" : "errorCities")) + "</p>";
    } finally { worldCitiesLoading = false; }
  }

  // ===== Search Error & Loading =====
  function updateSearchErrorLanguage() {
    if (!activeSearchError || searchErrorDisplay.hidden) return;
    let msg = t(activeSearchError.message);
    if (activeSearchError.params && activeSearchError.params.query !== undefined) msg = msg.replace("{query}", function () { return activeSearchError.params.query; });
    activeSearchError.msgEl.textContent = msg;
    if (activeSearchError.retryBtn) activeSearchError.retryBtn.textContent = t("retry");
  }
  function showSearchError(messageKey, onRetry, params) {
    searchErrorDisplay.innerHTML = "";
    const msgSpan = document.createElement("span");
    searchErrorDisplay.appendChild(msgSpan);
    let retryBtn = null;
    if (typeof onRetry === "function") {
      retryBtn = document.createElement("button");
      retryBtn.type = "button"; retryBtn.className = "retry-btn"; retryBtn.addEventListener("click", onRetry);
      searchErrorDisplay.appendChild(retryBtn);
    }
    activeSearchError = { message: messageKey, params: params, msgEl: msgSpan, retryBtn: retryBtn };
    searchErrorDisplay.classList.toggle("is-info", messageKey === "chooseSearchPlace");
    searchErrorDisplay.hidden = false;
    updateSearchErrorLanguage();
  }
  function setLoading(loading) {
    currentLocationBtn.disabled = loading;
    searchForm.setAttribute("aria-busy", String(loading));
    loadingBar.classList.toggle("is-active", loading);
    if (hasWeatherView) weatherResultsInner.classList.toggle("is-updating", Boolean(loading && weatherCache));
  }

  // ===== Favorites Bar =====
  function updateFavoriteButtonState() {
    if (!weatherCache || !realEl("favorite-toggle-button")) return;
    const active = favoriteLocations.some(function (p) { return isSamePlace(p, weatherCache.place); });
    favoriteToggleBtn.classList.toggle("is-fav", active);
    const lbl = t(active ? "favoriteRemove" : "favoriteAdd");
    favoriteToggleBtn.setAttribute("aria-label", lbl); favoriteToggleBtn.title = lbl;
  }

  function renderFavoritesBar() {
    if (!favoriteLocations.length) { favBar.hidden = true; favList.innerHTML = ""; return; }
    const u = getUnits();
    favBar.hidden = false; favList.innerHTML = "";
    favoriteLocations.forEach(function (place, idx) {
      const isCurrent = weatherCache && isSamePlace(place, weatherCache.place);
      const cached = favoriteTempsCache.get(placeKey(place));
      const chip = document.createElement("div"); chip.className = "fav-chip" + (isCurrent ? " is-current" : "");
      const btn = document.createElement("button"); btn.type = "button"; btn.className = "fav-chip-name tabular";
      if (cached && isNum(cached.code)) { const ic = document.createElement("span"); ic.className = "fav-chip-icon"; ic.innerHTML = iconMarkup(cached.code, cached.isDay); btn.appendChild(ic); }
      const n = document.createElement("span"); n.textContent = getPlaceName(place); btn.appendChild(n);
      if (cached && isNum(cached.tempC)) { const tp = document.createElement("span"); tp.className = "fav-chip-temp"; tp.textContent = u.temp(cached.tempC) + "°"; btn.appendChild(tp); }
      btn.addEventListener("click", function () { selectPlaceAndLoad(place); });
      const del = document.createElement("button"); del.type = "button"; del.className = "fav-chip-del";
      del.setAttribute("aria-label", t("removePlace").replace("{place}", function () { return getPlaceName(place); }));
      del.innerHTML = '<i data-lucide="x" aria-hidden="true"></i>';
      del.addEventListener("click", function () {
        favoriteLocations.splice(idx, 1); saveFavorites(); renderFavoritesBar(); updateFavoriteButtonState(); renderHeroPager(); renderIcons();
      });
      chip.appendChild(btn); chip.appendChild(del); favList.appendChild(chip);
    });
  }

  if (realEl("favorite-toggle-button")) {
    favoriteToggleBtn.addEventListener("click", function () {
      if (!weatherCache) return;
      const cur = weatherCache.place;
      if (favoriteLocations.some(function (p) { return isSamePlace(p, cur); })) {
        favoriteLocations = favoriteLocations.filter(function (p) { return !isSamePlace(p, cur); });
      } else {
        favoriteLocations.unshift({ name: cur.name, state: cur.state || "", country: cur.country || "", lat: cur.lat, lon: cur.lon });
        favoriteLocations = favoriteLocations.slice(0, 8);
      }
      saveFavorites(); updateFavoriteButtonState(); renderFavoritesBar(); renderHeroPager(); renderIcons();
    });
  }

  // ===== Dropdown Tìm kiếm & Lịch sử =====
  function hideSuggestions() {
    suggestionDropdown.hidden = true; suggestionHeader.hidden = true; suggestionList.innerHTML = "";
    const src = realEl("suggestion-source"), ds = realEl("suggestion-data-sources");
    if (src) src.hidden = true;
    if (ds) ds.textContent = "";
    suggestedPlaces = []; activeSuggestion = -1;
    cityInput.setAttribute("aria-expanded", "false"); cityInput.removeAttribute("aria-activedescendant");
  }

  function setActiveSuggestion(idx) {
    activeSuggestion = idx;
    Array.from(suggestionList.children).forEach(function (row, i) {
      row.classList.toggle("is-active", i === idx);
      row.setAttribute("aria-selected", String(i === idx));
    });
    if (idx >= 0 && suggestionList.children[idx]) {
      const target = suggestionList.children[idx];
      const activeItem = currentDropdownMode === "recents" ? target.querySelector('[role="gridcell"]') : target;
      if (activeItem) cityInput.setAttribute("aria-activedescendant", activeItem.id);
      target.scrollIntoView({ block: "nearest" });
    } else cityInput.removeAttribute("aria-activedescendant");
  }

  function renderDropdown(places, mode) {
    currentDropdownMode = mode;
    suggestionList.innerHTML = ""; activeSuggestion = -1; suggestedPlaces = places || [];
    cityInput.removeAttribute("aria-activedescendant");
    if (!suggestedPlaces.length) { hideSuggestions(); return; }
    suggestionHeader.hidden = mode !== "recents";

    if (mode === "search") {
      suggestionList.setAttribute("role", "listbox"); suggestionList.removeAttribute("aria-label");
      cityInput.setAttribute("aria-haspopup", "listbox");
    } else {
      suggestionList.setAttribute("role", "grid"); suggestionList.setAttribute("aria-label", t("recentSearches"));
      cityInput.setAttribute("aria-haspopup", "grid");
    }

    suggestedPlaces.forEach(function (place, idx) {
      const li = document.createElement("li"), sub = formatPlaceSubtitle(place);
      li.id = "suggestion-opt-" + idx;
      if (mode === "search") {
        li.className = "suggestion-row suggestion-option";
        li.setAttribute("role", "option"); li.setAttribute("aria-selected", "false");
        li.innerHTML = '<i data-lucide="map-pin" aria-hidden="true"></i>';
        const tw = document.createElement("span"), ns = document.createElement("span");
        ns.className = "suggestion-name"; ns.textContent = getPlaceName(place); tw.appendChild(ns);
        if (sub) { const ss = document.createElement("span"); ss.className = "suggestion-state"; ss.textContent = sub; tw.appendChild(ss); }
        li.appendChild(tw);
        li.addEventListener("mousedown", function (e) { e.preventDefault(); });
        li.addEventListener("click", function () { selectPlaceAndLoad(place); });
      } else {
        li.className = "suggestion-row"; li.setAttribute("role", "row");
        const mainCell = document.createElement("span"); mainCell.className = "suggestion-cell-main"; mainCell.id = "suggestion-cell-" + idx; mainCell.setAttribute("role", "gridcell");
        const selBtn = document.createElement("button"); selBtn.type = "button"; selBtn.className = "suggestion-select";
        selBtn.innerHTML = '<i data-lucide="clock" aria-hidden="true"></i>';
        const tw = document.createElement("span"), ns = document.createElement("span");
        ns.className = "suggestion-name"; ns.textContent = getPlaceName(place); tw.appendChild(ns);
        if (sub) { const ss = document.createElement("span"); ss.className = "suggestion-state"; ss.textContent = sub; tw.appendChild(ss); }
        selBtn.appendChild(tw);
        selBtn.addEventListener("mousedown", function (e) { e.preventDefault(); });
        selBtn.addEventListener("click", function () { selectPlaceAndLoad(place); });
        mainCell.appendChild(selBtn); li.appendChild(mainCell);

        const actCell = document.createElement("span"); actCell.className = "suggestion-cell-act"; actCell.setAttribute("role", "gridcell");
        const delBtn = document.createElement("button"); delBtn.type = "button"; delBtn.className = "suggestion-remove";
        delBtn.setAttribute("aria-label", t("removePlace").replace("{place}", function () { return getPlaceName(place); }));
        delBtn.innerHTML = '<i data-lucide="x" aria-hidden="true"></i>';
        delBtn.addEventListener("mousedown", function (e) { e.preventDefault(); });
        delBtn.addEventListener("click", function (e) {
          e.stopPropagation();
          const removedName = getPlaceName(place);
          recentLocations.splice(idx, 1); saveRecents();
          recentRemovalStatus.textContent = t("recentDeleted").replace("{place}", function () { return removedName; });
          renderDropdown(recentLocations, "recents");
          const nextBtns = suggestionList.querySelectorAll(".suggestion-remove");
          (nextBtns[Math.min(idx, nextBtns.length - 1)] || cityInput).focus();
        });
        actCell.appendChild(delBtn); li.appendChild(actCell);
      }
      suggestionList.appendChild(li);
    });

    const source = realEl("suggestion-source"), dataSources = realEl("suggestion-data-sources");
    if (source && dataSources) {
      source.hidden = !suggestedPlaces.some(function (p) { return p.needsChoice; });
      dataSources.textContent = "";
      const credits = new Set();
      suggestedPlaces.forEach(function (p) {
        if (!p.needsChoice || !p.sourceAttribution || credits.has(p.sourceAttribution)) return;
        credits.add(p.sourceAttribution);
        const text = document.createElement("span"); text.appendChild(document.createTextNode(" · "));
        try {
          const url = new URL(p.sourceUrl);
          if (url.protocol !== "https:") throw new Error("Invalid URL");
          const link = document.createElement("a"); link.href = url.href; link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = p.sourceAttribution; text.appendChild(link);
        } catch (e) { text.appendChild(document.createTextNode(p.sourceAttribution)); }
        dataSources.appendChild(text);
      });
    }
    suggestionDropdown.hidden = false;
    cityInput.setAttribute("aria-expanded", "true");
    renderIcons();
  }

  clearRecentBtn.addEventListener("mousedown", function (e) { e.preventDefault(); });
  clearRecentBtn.addEventListener("click", function () {
    recentLocations = [];
    try { localStorage.removeItem("skypulse-recent-locations"); } catch (e) { /* ignore */ }
    hideSuggestions(); cityInput.focus();
  });

  cityInput.addEventListener("focus", function () {
    setMobileCompact(false);
    if (cityInput.value.trim().length < 2 && recentLocations.length) renderDropdown(recentLocations, "recents");
  });

  cityInput.addEventListener("input", function () {
    chosenLocation = null;
    if (Date.now() >= autocompleteBlockedUntil || !cityInput.value.trim()) searchErrorDisplay.hidden = true;
    clearTimeout(suggestionTimer);
    if (suggestionController) suggestionController.abort();
    const text = cityInput.value.trim();
    if (text.length < 2) { if (recentLocations.length) renderDropdown(recentLocations, "recents"); else hideSuggestions(); return; }
    if (Date.now() < autocompleteBlockedUntil) { hideSuggestions(); return; }
    suggestionTimer = setTimeout(async function () {
      const controller = new AbortController(); suggestionController = controller;
      try {
        const places = await searchPlaces(text, controller.signal);
        if (controller.signal.aborted || cityInput.value.trim() !== text || document.activeElement !== cityInput) return;
        renderDropdown(places, "search");
      } catch (err) {
        if (controller.signal.aborted) return;
        if (err.status === 429) { autocompleteBlockedUntil = Date.now() + 30000; showSearchError("errorGeocodingRateLimit"); }
        if (err.name !== "AbortError") hideSuggestions();
      }
    }, 380);
  });

  cityInput.addEventListener("keydown", function (e) {
    if (suggestionDropdown.hidden || !suggestedPlaces.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActiveSuggestion((activeSuggestion + 1) % suggestedPlaces.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActiveSuggestion(activeSuggestion <= 0 ? suggestedPlaces.length - 1 : activeSuggestion - 1); }
    else if (e.key === "Enter" && activeSuggestion >= 0) { e.preventDefault(); selectPlaceAndLoad(suggestedPlaces[activeSuggestion]); }
    else if (e.key === "Escape") hideSuggestions();
  });

  function closeDropdownIfUnfocused() {
    setTimeout(function () {
      if (!suggestionDropdown.contains(document.activeElement) && document.activeElement !== cityInput) { hideSuggestions(); syncMobileHeader(); }
    }, 0);
  }
  cityInput.addEventListener("blur", closeDropdownIfUnfocused);
  suggestionDropdown.addEventListener("focusout", closeDropdownIfUnfocused);
  suggestionDropdown.addEventListener("keydown", function (e) { if (e.key === "Escape") { hideSuggestions(); cityInput.focus(); } });

  function selectPlaceAndLoad(place) {
    chosenLocation = isNum(place.lat) && isNum(place.lon) ? place : null;
    hideSuggestions(); cityInput.value = chosenLocation ? "" : place.name; cityInput.blur();
    executeSearch(chosenLocation, chosenLocation ? "" : place.name, true);
    window.scrollTo({ top: 0, behavior: reducedMotionQuery.matches ? "auto" : "smooth" });
  }

  // ===== Khu vực 1: Hero + Nowcast 15p + Vuốt thành phố + Cảnh báo + Tóm tắt =====
  function animateHeroTemp(targetVal) {
    const node = el("current-temp");
    if (tempAnimFrame) cancelAnimationFrame(tempAnimFrame);
    if (!isNum(targetVal)) { lastHeroTempValue = null; node.textContent = "--"; return; }
    if (reducedMotionQuery.matches || !isNum(lastHeroTempValue) || lastHeroTempValue === targetVal) { lastHeroTempValue = targetVal; node.textContent = String(targetVal); return; }
    const startVal = lastHeroTempValue, startTime = performance.now();
    node.classList.remove("hero-temp-pop"); void node.offsetWidth; node.classList.add("hero-temp-pop");
    function step(now) {
      const p = Math.min(1, (now - startTime) / 280);
      node.textContent = String(Math.round(startVal + (targetVal - startVal) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) tempAnimFrame = requestAnimationFrame(step); else { lastHeroTempValue = targetVal; tempAnimFrame = null; }
    }
    tempAnimFrame = requestAnimationFrame(step);
  }

  let nowcastTimer = null;
  function renderNowcast(forecast) {
    const strip = realEl("nowcast-strip"), textEl = realEl("nowcast-text"), barsEl = realEl("nowcast-bars");
    if (nowcastTimer) { clearTimeout(nowcastTimer); nowcastTimer = null; }
    if (!strip || !textEl || !barsEl) return;
    strip.hidden = true;
    const m15 = forecast && forecast.minutely_15;
    if (!m15 || !Array.isArray(m15.time) || !Array.isArray(m15.precipitation) || !isNum(forecast.utc_offset_seconds) || !forecast.timezone) return;

    const now = Date.now(), interval = 15 * 60000;
    const points = m15.time.map(function (time, i) {
      return { end: parseLocal(time).getTime() - forecast.utc_offset_seconds * 1000, value: datum(m15.precipitation, i) };
    });
    const startIdx = points.findIndex(function (p) { return Number.isFinite(p.end) && p.end - interval <= now && now < p.end; });
    if (startIdx < 0) return;

    const usable = [];
    for (let i = startIdx; i < points.length && usable.length < 8; i++) {
      const point = points[i];
      if (!Number.isFinite(point.end) || !isNum(point.value) || point.value < 0 || (usable.length && point.end !== usable[usable.length - 1].end + interval)) break;
      usable.push(point);
    }
    const firstRain = usable.find(function (p) { return p.value >= 0.05; });
    nowcastTimer = setTimeout(function () {
      nowcastTimer = null;
      if (weatherCache && weatherCache.forecast === forecast) renderNowcast(forecast);
    }, Math.max(1000, points[startIdx].end - now + 100));
    if (!firstRain) return;

    const startCivil = civilFromUtcMs(firstRain.end - interval, forecast.timezone);
    const endCivil = civilFromUtcMs(firstRain.end, forecast.timezone);
    if (!Number.isFinite(startCivil.getTime()) || !Number.isFinite(endCivil.getTime())) return;
    const startOffset = (startCivil.getTime() - (firstRain.end - interval)) / 60000;
    const endOffset = (endCivil.getTime() - firstRain.end) / 60000;
    const offsetChange = startOffset !== endOffset;
    const startLabel = formatHHMM(startCivil) + (offsetChange ? " " + formatUtcOffset(startOffset) : "");
    const endLabel = formatHHMM(endCivil) + (offsetChange ? " " + formatUtcOffset(endOffset) : "");
    textEl.textContent = t("nowcastRainInterval").replace("{start}", startLabel).replace("{end}", endLabel);
    const maxMm = Math.max(1.2, Math.max.apply(null, usable.map(function (p) { return p.value; })));
    barsEl.innerHTML = usable.map(function (p) {
      const pct = p.value >= 0.05 ? Math.max(16, Math.min(100, (p.value / maxMm) * 100)) : 6;
      const cls = p.value >= 1.5 ? "is-heavy" : p.value >= 0.4 ? "is-mod" : p.value >= 0.05 ? "is-light" : "";
      const endTime = civilFromUtcMs(p.end, forecast.timezone), endLabel = Number.isFinite(endTime.getTime()) ? formatHHMM(endTime) : "--:--";
      const units = getUnits(), amount = units.isMetric ? fmtNum(p.value, 2) + " mm" : fmtNum(p.value * 0.03937, 3) + " in";
      const accessible = (currentLanguage === "vi" ? "Đến " : "Until ") + endLabel + ": " + amount;
      return '<div class="nowcast-col" role="img" aria-label="' + escapeHtml(accessible) + '"><div class="nowcast-bar ' + cls + '" style="height:calc(' + pct.toFixed(0) + '% - ' + (18 * pct / 100).toFixed(2) + 'px)"></div><span class="nowcast-lbl" aria-hidden="true">' + escapeHtml(endLabel) + "</span></div>";
    }).join("");
    strip.hidden = false;
  }

  function getSwipePlaces() {
    if (!favoriteLocations.length) return [];
    const list = favoriteLocations.slice();
    if (weatherCache && weatherCache.place && !list.some(function (p) { return isSamePlace(p, weatherCache.place); })) list.unshift(weatherCache.place);
    return list.length >= 2 ? list : [];
  }

  function renderHeroPager() {
    const pager = realEl("hero-pager");
    if (!pager) return;
    const places = getSwipePlaces();
    if (places.length < 2) { pager.hidden = true; pager.innerHTML = ""; return; }
    pager.hidden = false; pager.innerHTML = "";
    places.forEach(function (place) {
      const active = weatherCache && isSamePlace(place, weatherCache.place);
      const dot = document.createElement("button"); dot.type = "button"; dot.className = "pager-dot" + (active ? " is-active" : "");
      dot.setAttribute("aria-label", getPlaceName(place)); dot.setAttribute("aria-pressed", String(Boolean(active)));
      dot.addEventListener("click", function () { if (!active) selectPlaceAndLoad(place); });
      pager.appendChild(dot);
    });
  }

  (function initHeroSwipe() {
    const hero = realEl("current-weather");
    if (!hero) return;
    let sx = 0, sy = 0, st = 0;
    hero.addEventListener("touchstart", function (e) { if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); } }, { passive: true });
    hero.addEventListener("touchend", function (e) {
      const places = getSwipePlaces();
      if (places.length < 2 || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Date.now() - st > 500 || Math.abs(dx) < 58 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
      const curIdx = places.findIndex(function (p) { return weatherCache && isSamePlace(p, weatherCache.place); });
      const base = curIdx < 0 ? 0 : curIdx;
      const nextIdx = dx < 0 ? (base + 1) % places.length : (base - 1 + places.length) % places.length;
      hero.classList.remove("hero-slide-left", "hero-slide-right"); void hero.offsetWidth;
      hero.classList.add(dx < 0 ? "hero-slide-left" : "hero-slide-right");
      selectPlaceAndLoad(places[nextIdx]);
    }, { passive: true });
  })();

  function getTodayUvWindow(forecast, todayIdx) {
    const h = forecast.hourly, d = forecast.daily;
    if (todayIdx < 0 || !d || !Array.isArray(d.time) || !h || !Array.isArray(h.uv_index)) return null;
    const todayStr = d.time[todayIdx];
    const ranges = [];
    let active = null;
    h.time.forEach(function (raw, idx) {
      const dt = forecastCivilDate(raw, forecast);
      const matches = Number.isFinite(dt.getTime()) && dt.toISOString().slice(0, 10) === todayStr && isNum(h.uv_index[idx]) && h.uv_index[idx] >= 3;
      if (!matches) { active = null; return; }
      if (active && parseLocal(raw).getTime() - parseLocal(active.endRaw).getTime() !== 3600000) active = null;
      if (!active) {
        active = { start: dt, endRaw: raw };
        ranges.push(active);
      } else {
        active.endRaw = raw;
      }
    });
    if (!ranges.length) return null;
    return ranges.map(function (range) {
      const endDt = civilDateAfterHours(range.endRaw, forecast, 1);
      return formatHHMM(range.start) + "–" + formatHHMM(endDt);
    }).join(", ");
  }

  function renderCurrentAndAdvice() {
    if (!weatherCache || !hasWeatherView) return;
    const { place, forecast, air } = weatherCache;
    const u = getUnits(), c = forecast.current, d = forecast.daily, h = forecast.hourly;
    const todayIdx = getTodayIndex(forecast), idx = getCurrentHourIndex(forecast);
    const isDay = toDayState(c.is_day), wmo = describeWmo(c.weather_code, isDay);

    el("location").textContent = getPlaceName(place);
    const subParts = [], sub = formatPlaceSubtitle(place);
    if (sub) subParts.push(sub);
    if (isNum(forecast.elevation)) subParts.push(t("elevationShort").replace("{height}", Math.round(u.isMetric ? forecast.elevation : forecast.elevation * 3.28084)).replace("{unit}", u.isMetric ? "m" : "ft"));
    el("location-sub").textContent = subParts.join(" · ");

    const localNow = forecastCivilDate(c.time, forecast), offsetStr = civilOffsetLabel(c.time, forecast, localNow);
    el("updated-time").textContent = Number.isFinite(localNow.getTime()) ? formatHHMM(localNow) + (offsetStr ? " · " + offsetStr : "") : "--:--";
    el("refresh-status").textContent = weatherLoadedAt
      ? (isShowingCachedSnapshot ? t("cachedStatus").replace("{time}", formatFullDateTime(weatherLoadedAt)) : t("updatedAt").replace("{time}", formatUpdatedStamp(weatherLoadedAt)))
      : "";

    animateHeroTemp(isNum(c.temperature_2m) ? u.temp(c.temperature_2m) : null);
    el("temp-unit").textContent = u.tempU;
    el("weather-description").textContent = wmo.text;
    el("temp-max").textContent = orDash(d.temperature_2m_max[todayIdx], function (v) { return u.temp(v) + "°"; });
    el("temp-min").textContent = orDash(d.temperature_2m_min[todayIdx], function (v) { return u.temp(v) + "°"; });
    el("feels-like").textContent = orDash(c.apparent_temperature, function (v) { return u.temp(v) + "°"; });
    el("weather-icon").innerHTML = iconMarkup(c.weather_code, isDay);

    const rain12 = futureRainIntervals(forecast, 12);
    const next12Pops = rain12.indices.map(function (i) { return datum(h.precipitation_probability, i); });
    const hasFullRain12 = rain12.complete && next12Pops.every(function (v) { return bounded(v, 0, 100); });
    const maxPop12 = hasFullRain12 ? Math.max.apply(null, next12Pops) : null;
    const maxPopAt = maxPop12 !== null ? rain12.indices[next12Pops.indexOf(maxPop12)] : -1;

    let highlight = t("highlightRainMissing");
    if (hasFullRain12) {
      if (maxPop12 >= 35) {
        const localNow = forecastCivilDate(c.time, forecast);
        const referenceDay = Number.isFinite(localNow.getTime()) ? localNow.toISOString().slice(0, 10) : null;
        const range = sunWindowRainText(h.time[maxPopAt], forecast, referenceDay);
        highlight = range ? t("highlightRain").replace("{percent}", maxPop12).replace("{time}", range) : t("highlightRainNoTime").replace("{percent}", maxPop12);
      } else highlight = t("highlightRainLow").replace("{percent}", maxPop12);
    }
    el("current-highlight").textContent = highlight;
    renderNowcast(forecast);

    let vsYestChip = "";
    const yestTempC = idx >= 24 ? datum(h.temperature_2m, idx - 24) : null;
    if (isNum(c.temperature_2m) && isNum(yestTempC)) {
      const deltaC = c.temperature_2m - yestTempC;
      const diff = Math.round(deltaC * (u.isMetric ? 1 : 1.8));
      if (deltaC >= 2) vsYestChip = '<span class="quick-chip chip-delta-warm tabular"><i data-lucide="trending-up"></i> ' + escapeHtml(t("vsYesterdayWarmer").replace("{diff}", diff)) + "</span>";
      else if (deltaC <= -2) vsYestChip = '<span class="quick-chip chip-delta-cool tabular"><i data-lucide="trending-down"></i> ' + escapeHtml(t("vsYesterdayCooler").replace("{diff}", Math.abs(diff))) + "</span>";
      else vsYestChip = '<span class="quick-chip"><i data-lucide="minus"></i> ' + escapeHtml(t("vsYesterdaySame")) + "</span>";
    }

    const uvNow = idx >= 0 && isNum(h.uv_index[idx]) && h.uv_index[idx] >= 0 ? h.uv_index[idx] : null;
    const aqi = air && isNum(air.us_aqi) && air.us_aqi >= 0 ? air.us_aqi : null;
    const windDirShort = getWindDirectionLabel(c.wind_direction_10m, true);

    // Chip tóm tắt nhanh: tránh lặp lại Độ ẩm/Tầm nhìn của Bento ngay dưới, ưu tiên biến đổi hôm qua + gió + chỉ số ngoài trời nhanh
    el("current-chips").innerHTML =
      vsYestChip +
      '<span class="quick-chip tabular"><i data-lucide="wind"></i> ' + orDash(c.wind_speed_10m, function (v) { return fmtNum(u.wind(v), 1); }) + " " + u.windU + (windDirShort ? " " + escapeHtml(windDirShort) : "") + "</span>" +
      (isNum(uvNow) ? '<span class="quick-chip tabular"><i data-lucide="sun"></i> UV ' + escapeHtml(fmtNum(uvNow, 1)) + " · " + escapeHtml(getUvInfo(uvNow).level) + "</span>" : "") +
      (aqi !== null ? '<span class="quick-chip tabular"><i data-lucide="leaf"></i> AQI ' + aqi + " · " + escapeHtml(getUsAqiInfo(aqi).label) + "</span>" : "") +
      (isNum(c.precipitation) && c.precipitation >= 0.1 ? '<span class="quick-chip tabular"><i data-lucide="cloud-rain"></i> ' + fmtNum(u.precip(c.precipitation), u.isMetric ? 1 : 2) + " " + u.precipU + "</span>" : "");
    renderHeroPager();

    const alerts = [];
    if (wmo.kind === "thunder") alerts.push({ level: "danger", text: t("alertThunder") });
    if (c.wind_gusts_10m >= 60) alerts.push({ level: "danger", text: t("alertGustDanger").replace("{speed}", fmtNum(u.wind(c.wind_gusts_10m), 1) + " " + u.windU) });
    else if (c.wind_gusts_10m >= 40) alerts.push({ level: "warn", text: t("alertGustWarn").replace("{speed}", fmtNum(u.wind(c.wind_gusts_10m), 1) + " " + u.windU) });
    if (c.apparent_temperature >= 39) alerts.push({ level: "danger", text: t("alertHeatDanger") });
    else if (c.apparent_temperature >= 35) alerts.push({ level: "warn", text: t("alertHeatWarn") });
    if (isNum(c.apparent_temperature) && c.apparent_temperature <= 5) alerts.push({ level: "warn", text: t("alertCold") });
    if (aqi !== null && aqi >= 151) alerts.push({ level: "danger", text: t("alertAirDanger").replace("{label}", getUsAqiInfo(aqi).label).replace("{aqi}", aqi) });
    else if (aqi !== null && aqi >= 101) alerts.push({ level: "warn", text: t("alertAirWarn").replace("{aqi}", aqi) });
    if (isNum(uvNow) && uvNow >= 8) alerts.push({ level: "warn", text: t("alertUv").replace("{uv}", fmtNum(uvNow, 1)) });
    alerts.sort(function (a, b) { return (a.level === "danger" ? 0 : 1) - (b.level === "danger" ? 0 : 1); });

    function renderAlertsList() {
      currentAlertsDisplay.innerHTML = "";
      if (!alerts.length) return;
      (alertsExpanded ? alerts : alerts.slice(0, 1)).forEach(function (a, i) {
        const bar = document.createElement("div"); bar.className = "alert-compact is-" + a.level;
        const left = document.createElement("div"); left.className = "alert-compact-left";
        left.innerHTML = '<i data-lucide="alert-triangle" aria-hidden="true"></i>';
        const span = document.createElement("span"); span.textContent = a.text; left.appendChild(span); bar.appendChild(left);
        if (i === 0 && alerts.length > 1) {
          const btn = document.createElement("button"); btn.type = "button"; btn.className = "alert-toggle-btn";
          const rest = alerts.length - 1;
          btn.textContent = alertsExpanded ? t("alertHide") : t(rest === 1 ? "alertMoreOne" : "alertMore").replace("{count}", rest);
          btn.addEventListener("click", function () { alertsExpanded = !alertsExpanded; renderAlertsList(); renderIcons(); });
          bar.appendChild(btn);
        }
        currentAlertsDisplay.appendChild(bar);
      });
    }
    renderAlertsList();

    // Tóm tắt nhanh: phân vai rõ, không lặp lại dòng mưa 12g trong Hero hay câu cảnh báo ở Alerts
    const tips = [];
    if (isNum(c.apparent_temperature)) {
      const f = c.apparent_temperature;
      const cloth = f < 8 ? [t("tipClothesVeryCold"), "warn"] : f < 16 ? [t("tipClothesCold"), "info"] : f < 22 ? [t("tipClothesCool"), "info"] : f >= 34 ? [t("tipClothesHot"), "warn"] : [t("tipClothesNormal"), "good"];
      tips.push({ level: cloth[1], icon: "shirt", title: t("tipClothesTitle").replace("{temperature}", u.temp(f) + u.tempU), text: cloth[0] });
    }

    const dMin = todayIdx >= 0 ? d.temperature_2m_min[todayIdx] : null;
    const dMax = todayIdx >= 0 ? d.temperature_2m_max[todayIdx] : null;
    if (isNum(dMin) && isNum(dMax)) {
      const swing = Math.abs(u.temp(dMax) - u.temp(dMin));
      const swingC = Math.abs(dMax - dMin);
      tips.push({
        level: swingC >= 10 ? "warn" : "info",
        icon: "thermometer",
        title: t("tempRangeNote"),
        text: t("tempSwingText").replace("{min}", u.temp(dMin) + "°").replace("{max}", u.temp(dMax) + u.tempU).replace("{diff}", swing)
      });
    }

    const uvMax = todayIdx >= 0 ? d.uv_index_max[todayIdx] : null;
    const uvWin = getTodayUvWindow(forecast, todayIdx);
    if (isNum(uvMax) && uvMax >= 3) {
      const uvInf = getUvInfo(uvMax);
      tips.push({
        level: uvMax >= 6 ? "warn" : "info",
        icon: "sun",
        title: t("tipUvTitle").replace("{uv}", fmtNum(uvMax, 1)).replace("{level}", uvInf.level),
        text: (uvWin ? t("uvPeakWindow").replace("{range}", uvWin) + " · " : "") + uvInf.advice
      });
    }

    // Khung giờ dịu & ít mưa nhất trong 12 giờ tới
    if (idx >= 0) {
      let bestIdx = -1, bestScore = -Infinity;
      for (let k = 0; k < 12; k++) {
        const hi = idx + k; if (hi >= h.time.length) break;
        const pop = datum(h.precipitation_probability, hi), tc = datum(h.temperature_2m, hi), w = datum(h.wind_speed_10m, hi), code = datum(h.weather_code, hi);
        const rain = datum(h.precipitation, hi), gust = datum(h.wind_gusts_10m, hi);
        const feels = datum(h.apparent_temperature, hi), uv = datum(h.uv_index, hi), vis = datum(h.visibility, hi), daytime = datum(h.is_day, hi);
        const hrAir = getHourlyAir(air, forecast, h.time[hi]);
        // Không gọi là khô ráo khi đang thiếu dữ liệu quan trọng hoặc có mưa, gió mạnh.
        if (daytime !== 1 || !bounded(feels, 18, 32) || !bounded(uv, 0, 7.999) || !isNum(vis) || vis < 2000 || !hrAir || !bounded(hrAir.aqi, 0, 100) || !bounded(pop, 0, 30) || !bounded(tc, 18, 30) || !bounded(w, 0, 30) || !bounded(gust, 0, 39.999) || !isNum(code) || !isNum(rain) || rain < 0 || rain >= 0.1 || adverseActivityCode(code) || (code >= 51 && code <= 67) || (code >= 80 && code <= 82)) continue;
        const sc = 100 - pop - Math.abs(tc - 23) * 1.6 - Math.max(0, w - 20) * 0.8;
        if (sc > bestScore) { bestScore = sc; bestIdx = hi; }
      }
      if (bestIdx >= 0 && bestScore >= 40) {
        const dtBest = forecastCivilDate(h.time[bestIdx], forecast);
        tips.push({
          level: "good",
          icon: "clock",
          title: t("bestWindowShort"),
          text: t("bestWindowDetail")
            .replace("{time}", formatHHMM(dtBest))
            .replace("{temp}", u.temp(h.temperature_2m[bestIdx]) + u.tempU)
            .replace("{percent}", Math.round(h.precipitation_probability[bestIdx]))
        });
      }
    }

    if (isNum(c.wind_speed_10m) && c.wind_speed_10m >= 25 && !(c.wind_gusts_10m >= 40)) {
      const dir = getWindDirectionLabel(c.wind_direction_10m, false);
      tips.push({ level: "warn", icon: "wind", title: t("tipWindTitle").replace("{speed}", fmtNum(u.wind(c.wind_speed_10m), 1) + " " + u.windU), text: dir ? t("tipWindText").replace("{direction}", dir) : t("tipWindNoDirection") });
    } else if (bounded(c.relative_humidity_2m, 80, 100) && isNum(c.temperature_2m) && c.temperature_2m >= 24) {
      tips.push({ level: "info", icon: "droplets", title: t("tipHumidityTitle").replace("{humidity}", Math.round(c.relative_humidity_2m)), text: t("tipHumidityText") });
    }

    const rank = { warn: 0, info: 1, good: 2 };
    tips.sort(function (a, b) { return rank[a.level] - rank[b.level]; });
    const listEl = el("advice-list"); listEl.innerHTML = "";
    tips.slice(0, 4).forEach(function (tip) {
      const li = document.createElement("li"); li.className = "advice-item is-" + tip.level;
      li.innerHTML = '<span class="advice-icon" aria-hidden="true"><i data-lucide="' + tip.icon + '"></i></span><div><p class="advice-title"></p><p class="advice-text"></p></div>';
      li.querySelector(".advice-title").textContent = tip.title; li.querySelector(".advice-text").textContent = tip.text;
      listEl.appendChild(li);
    });
  }

  // ===== Khu vực 2: Biểu đồ 48 giờ =====
  function getHourlyVal(item, metric, u) {
    const raw = metric === "temp" ? item.tempC : metric === "feels" ? item.feelsC : metric === "pop" ? item.pop : metric === "wind" ? item.windKmh : metric === "humidity" ? item.humidity : item.uv;
    if (!isNum(raw)) return null;
    if (metric === "temp" || metric === "feels") return u.temp(raw);
    if (metric === "wind") return Math.round(u.wind(raw));
    if (metric === "uv") return Math.round(raw * 10) / 10;
    return raw;
  }

  function updateHourlyInspector(idx) {
    if (!hasWeatherView || !hourlyRenderedItems.length || !weatherCache) return;
    idx = Math.max(0, Math.min(hourlyRenderedItems.length - 1, idx));
    activeChartIdx = idx;
    const item = hourlyRenderedItems[idx], pt = hourlyChartPoints[idx], u = getUnits(), wmo = describeWmo(item.code, item.isDay);

    const band = el("chart-active-band"), guide = el("chart-guide"), dot = el("chart-active-dot");
    if (band && pt) { band.setAttribute("x", (idx * CHART_COL).toFixed(1)); band.setAttribute("visibility", "visible"); }
    if (guide && pt) { guide.setAttribute("x1", pt.x); guide.setAttribute("x2", pt.x); guide.setAttribute("visibility", "visible"); }
    if (dot && pt) {
      if (pt.y === null || hourlyMetric === "pop") dot.setAttribute("visibility", "hidden");
      else { dot.setAttribute("cx", pt.x); dot.setAttribute("cy", pt.y); dot.setAttribute("visibility", "visible"); }
    }

    const dayStr = Number.isFinite(item.dt.getTime()) ? item.dt.toLocaleDateString(getLocale(), { weekday: "short", day: "numeric", month: "numeric", timeZone: "UTC" }) : "";
    const windDir = getWindDirectionLabel(item.windDir, true);
    hourlyInspector.innerHTML = "";
    [
      "<strong>" + escapeHtml(formatHHMM(item.dt) + item.sup) + (item.repeated && item.offsetText ? " (" + escapeHtml(item.offsetText) + ")" : "") + (dayStr ? " · " + escapeHtml(dayStr) : "") + "</strong>",
      "<strong>" + escapeHtml(orDash(item.tempC, function (v) { return u.temp(v) + u.tempU; })) + "</strong> · " + escapeHtml(wmo.text),
      escapeHtml(t("feelsLike")) + " " + escapeHtml(orDash(item.feelsC, function (v) { return u.temp(v) + "°"; })),
      escapeHtml(t("tabRain")) + " " + escapeHtml(orDash(item.pop, function (v) { return v + "%"; })) + (isNum(item.precip) && item.precip > 0 ? " (" + fmtNum(u.precip(item.precip), u.isMetric ? 1 : 2) + " " + u.precipU + ")" : ""),
      escapeHtml(t("tabWind")) + " " + escapeHtml(orDash(item.windKmh, function (v) { return fmtNum(u.wind(v), 1) + " " + u.windU; })) + (windDir ? " " + escapeHtml(windDir) : ""),
      escapeHtml(t("tabHumidity")) + " " + escapeHtml(orDash(item.humidity, function (v) { return v + "%"; })),
      "UV " + escapeHtml(orDash(item.uv, function (v) { return fmtNum(v, 1); }))
    ].forEach(function (html) { const s = document.createElement("span"); s.innerHTML = html; hourlyInspector.appendChild(s); });
  }

  function renderHourlyChartOnly() {
    if (!hasWeatherView || !hourlyRenderedItems.length) return;
    const u = getUnits(), items = hourlyRenderedItems;
    hourlyChart.setAttribute("width", items.length * CHART_COL);
    hourlyChart.setAttribute("height", CHART_H);
    hourlyRainRow.hidden = hourlyMetric === "pop";

    const vals = items.map(function (x) { return getHourlyVal(x, hourlyMetric, u); }), valid = vals.filter(isNum);
    let minV = valid.length ? Math.min.apply(null, valid) : 0, maxV = valid.length ? Math.max.apply(null, valid) : 1;
    if (hourlyMetric === "pop" || hourlyMetric === "humidity") { minV = 0; maxV = 100; }
    else if (hourlyMetric === "uv") { minV = 0; maxV = Math.max(maxV, 6); }
    else if (hourlyMetric === "wind") { minV = 0; maxV = Math.max(maxV, 10); }
    if (maxV === minV) maxV = minV + 1;

    const suf = (hourlyMetric === "temp" || hourlyMetric === "feels") ? "°" : (hourlyMetric === "pop" || hourlyMetric === "humidity") ? "%" : "";
    const pts = vals.map(function (v, k) {
      return { x: k * CHART_COL + CHART_COL / 2, y: isNum(v) ? CHART_PAD_T + (1 - (v - minV) / (maxV - minV)) * (CHART_H - CHART_PAD_T - CHART_PAD_B) : null, v: v };
    });
    hourlyChartPoints = pts;

    const dividers = items.map(function (x, k) { return x.newDay ? '<line x1="' + (k * CHART_COL) + '" x2="' + (k * CHART_COL) + '" y1="0" y2="' + CHART_H + '" stroke="rgba(255,255,255,0.18)" stroke-dasharray="3 4"/>' : ""; }).join("");
    let bodySvg = "";
    if (hourlyMetric === "pop") {
      const baseH = CHART_H - 10, maxBarH = CHART_H - CHART_PAD_T - 12;
      bodySvg = pts.map(function (p) {
        if (!isNum(p.v)) return '<text x="' + p.x + '" y="' + (CHART_H / 2) + '" text-anchor="middle" font-size="11" fill="#94a3b8">--</text>';
        const bh = Math.max(3, (p.v / 100) * maxBarH), by = baseH - bh;
        return '<rect x="' + (p.x - 12) + '" y="' + by.toFixed(1) + '" width="24" height="' + bh.toFixed(1) + '" rx="6" fill="url(#rainColGrad)"/><text x="' + p.x + '" y="' + (by - 6).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="600" fill="#e0f2fe">' + p.v + "%</text>";
      }).join("");
    } else {
      const paths = buildSegmentedPaths(pts, CHART_H, true);
      const dots = pts.map(function (p, k) {
        if (p.y === null) return '<text x="' + p.x + '" y="' + (CHART_H / 2) + '" text-anchor="middle" font-size="11" fill="#94a3b8">--</text>';
        const lbl = hourlyMetric === "uv" ? fmtNum(p.v, 1) : fmtNum(p.v, 0);
        const arrow = hourlyMetric === "wind" && isNum(items[k].windDir) ? '<g transform="translate(' + p.x + ' ' + (CHART_H - 7) + ') rotate(' + items[k].windDir + ')"><path d="M0 -5 L3 3 L0 1 L-3 3 Z" fill="#7dd3fc"/></g>' : "";
        return '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (k === 0 ? 4.2 : 3.2) + '" fill="' + (k === 0 ? "#fde68a" : "#7dd3fc") + '"/><text x="' + p.x + '" y="' + (p.y - 9) + '" text-anchor="middle" font-size="11.5" font-weight="600" fill="#fff">' + lbl + suf + "</text>" + arrow;
      }).join("");
      bodySvg = (paths.dArea ? '<path d="' + paths.dArea + '" fill="url(#hourlyAreaGrad)"/>' : "") + (paths.dLine ? '<path d="' + paths.dLine + '" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>' : "") + dots;
    }

    hourlyChart.innerHTML =
      '<defs><linearGradient id="hourlyAreaGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#7dd3fc" stop-opacity="0.3"/><stop offset="100%" stop-color="#7dd3fc" stop-opacity="0"/></linearGradient><linearGradient id="rainColGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#7dd3fc"/><stop offset="100%" stop-color="#0284c7" stop-opacity="0.75"/></linearGradient></defs>' +
      '<rect id="chart-active-band" x="0" y="0" width="' + CHART_COL + '" height="' + CHART_H + '" rx="8" fill="rgba(255,255,255,0.07)" visibility="hidden"/>' +
      dividers + '<line id="chart-guide" x1="0" y1="0" x2="0" y2="' + CHART_H + '" visibility="hidden"/>' +
      bodySvg + '<circle id="chart-active-dot" cx="0" cy="0" r="5.5" visibility="hidden"/>';
    updateHourlyInspector(Math.min(activeChartIdx, pts.length - 1));
  }

  function renderHourlySection() {
    if (!weatherCache || !hasWeatherView) return;
    const { forecast } = weatherCache, h = forecast.hourly, d = forecast.daily, start = getCurrentHourIndex(forecast);
    if (start < 0) {
      hourlyRenderedItems = []; hourlyChartPoints = [];
      hourlyDayPills.innerHTML = ""; hourlyTop.innerHTML = ""; hourlyRainRow.innerHTML = ""; hourlyChart.innerHTML = "";
      hourlyInspector.textContent = t("noData"); hourlySrSummary.textContent = t("noData"); return;
    }

    const sunMarkers = new Map();
    if (d && Array.isArray(d.time)) d.time.forEach(function (_, i) {
      [["sunrise", "☀ "], ["sunset", "🌙 "]].forEach(function (event) {
        const dt = forecastCivilDate(solarEventRaw(forecast, i, event[0]), forecast);
        if (Number.isFinite(dt.getTime())) sunMarkers.set(dt.toISOString().slice(0, 13), event[1] + formatHHMM(dt));
      });
    });

    const items = [], dayStarts = [], seenDays = new Set();
    for (let k = 0; k < 48; k++) {
      const i = start + k; if (i >= h.time.length) break;
      const dt = forecastCivilDate(h.time[i], forecast), ok = Number.isFinite(dt.getTime()), dayKey = ok ? dt.toISOString().slice(0, 10) : null;
      const prev = items.length ? items[items.length - 1] : null;
      if (dayKey && !seenDays.has(dayKey)) {
        seenDays.add(dayKey); const di = dayStarts.length;
        dayStarts.push({ index: k, label: di === 0 ? t("today") : di === 1 ? t("tomorrow") : dt.toLocaleDateString(getLocale(), { weekday: "short", timeZone: "UTC" }) });
      }
      items.push({
        rawTime: h.time[i], dt: dt, dayKey: dayKey, newDay: Boolean(prev && dayKey && prev.dayKey && dayKey !== prev.dayKey),
        sunTag: ok ? sunMarkers.get(dt.toISOString().slice(0, 13)) || "" : "",
        dayShort: ok ? dt.toLocaleDateString(getLocale(), { weekday: "short", timeZone: "UTC" }) : "",
        code: h.weather_code[i], isDay: toDayState(h.is_day[i]), pop: h.precipitation_probability[i], precip: h.precipitation[i],
        tempC: h.temperature_2m[i], feelsC: h.apparent_temperature[i], windKmh: h.wind_speed_10m[i],
        windDir: h.wind_direction_10m ? h.wind_direction_10m[i] : null, humidity: h.relative_humidity_2m[i], uv: h.uv_index[i]
      });
    }

    markRepeatedCivilHours(items, forecast);
    const curHourKey = forecast.current.time.slice(0, 13) + ":00";
    items.forEach(function (it, k) { it.label = (k === 0 && it.rawTime === curHourKey) ? t("now") : formatHHMM(it.dt) + it.sup; });
    hourlyRenderedItems = items; activeChartIdx = 0;
    if (!items.length) return;

    hourlyDayPills.innerHTML = "";
    dayStarts.forEach(function (ds, idx) {
      const btn = document.createElement("button"); btn.type = "button"; btn.className = "day-pill" + (idx === 0 ? " is-active" : "");
      btn.textContent = ds.label; btn.dataset.scrollIndex = String(ds.index);
      btn.addEventListener("click", function () {
        hourlyDayScrollLocked = true;
        deferHourlyDayScrollUnlock();
        hourlyScroll.scrollTo({ left: ds.index * CHART_COL, behavior: reducedMotionQuery.matches ? "auto" : "smooth" });
        Array.from(hourlyDayPills.children).forEach(function (b) { b.classList.toggle("is-active", b === btn); });
        updateHourlyInspector(ds.index);
      });
      hourlyDayPills.appendChild(btn);
    });

    hourlyTop.innerHTML = items.map(function (x) {
      const topTag = x.sunTag ? escapeHtml(x.sunTag) : (x.newDay ? escapeHtml(x.dayShort) : "&nbsp;");
      return '<div class="hourly-col-head tabular"><span class="hourly-sun-tag">' + topTag + '</span><span class="hourly-time-label">' + escapeHtml(x.label) + '</span><span class="hourly-icon-wrap">' + iconMarkup(x.code, x.isDay) + "</span></div>";
    }).join("");

    hourlyRainRow.innerHTML = items.map(function (x) {
      return '<div class="hourly-rain-col tabular"><div class="rain-bar-bg"><div class="rain-bar-fill" style="height:' + (isNum(x.pop) ? Math.max(0, Math.min(100, x.pop)) : 0) + '%"></div></div><span class="rain-pct-text">' + orDash(x.pop, function (v) { return v + "%"; }) + "</span></div>";
    }).join("");

    const u = getUnits();
    hourlySrSummary.textContent = t("hourlySrSummary").replace("{items}", function () {
      return items.filter(function (_, k) { return k % 3 === 0; }).slice(0, 8).map(function (x) {
        return x.label + (x.repeated && x.offsetText ? " (" + x.offsetText + ")" : "") + ": " + orDash(x.tempC, function (v) { return u.temp(v) + u.tempU; }) + ", " + describeWmo(x.code, x.isDay).text;
      }).join("; ");
    });
    renderHourlyChartOnly();
  }

  if (hasWeatherView) {
    hourlyTabs.addEventListener("click", function (e) {
      const btn = e.target.closest(".tab-btn"); if (!btn) return;
      hourlyMetric = btn.dataset.metric;
      Array.from(hourlyTabs.querySelectorAll(".tab-btn")).forEach(function (b) { const a = b === btn; b.classList.toggle("is-active", a); b.setAttribute("aria-pressed", String(a)); });
      renderHourlyChartOnly();
    });
    function inspectHourlyByClientX(clientX) {
      if (!hourlyChartPoints.length) return;
      const rect = hourlyChart.getBoundingClientRect();
      const idx = Math.max(0, Math.min(hourlyChartPoints.length - 1, Math.round((clientX - rect.left - CHART_COL / 2) / CHART_COL)));
      if (idx !== activeChartIdx) updateHourlyInspector(idx);
    }
    hourlyChart.addEventListener("pointerdown", function (e) { if (e.pointerType === "mouse") isHourlyDragging = true; inspectHourlyByClientX(e.clientX); });
    hourlyChart.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse" || isHourlyDragging) inspectHourlyByClientX(e.clientX); });
    window.addEventListener("pointerup", function () { isHourlyDragging = false; });
    hourlyChart.addEventListener("click", function (e) { inspectHourlyByClientX(e.clientX); });
    hourlyChart.addEventListener("keydown", function (e) {
      if (!hourlyChartPoints.length) return;
      if (e.key === "ArrowRight") { e.preventDefault(); updateHourlyInspector(activeChartIdx + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); updateHourlyInspector(activeChartIdx - 1); }
      else return;
      const pt = hourlyChartPoints[activeChartIdx];
      if (pt) hourlyScroll.scrollLeft = Math.max(0, pt.x - hourlyScroll.clientWidth / 2);
    });
    ["wheel", "pointerdown", "touchstart", "keydown"].forEach(function (eventName) {
      hourlyScroll.addEventListener(eventName, releaseHourlyDayScrollLock, { passive: true });
    });
    hourlyScroll.addEventListener("scroll", function () {
      if (hourlyDayScrollLocked) { deferHourlyDayScrollUnlock(); return; }
      const btns = Array.from(hourlyDayPills.querySelectorAll(".day-pill")); if (btns.length < 2) return;
      const leftIdx = Math.floor((hourlyScroll.scrollLeft + 1) / CHART_COL);
      let activePill = btns[0];
      btns.forEach(function (b) { if (leftIdx >= Number(b.dataset.scrollIndex)) activePill = b; });
      const maxScroll = hourlyScroll.scrollWidth - hourlyScroll.clientWidth;
      if (maxScroll > 0 && hourlyScroll.scrollLeft >= maxScroll - 1) activePill = btns[btns.length - 1];
      btns.forEach(function (b) { b.classList.toggle("is-active", b === activePill); });
    }, { passive: true });
  }

  // ===== Khu vực 3: 9 Thẻ Chỉ số & Mặt trăng 3D =====
  function renderMoon3D(phase, targetSvg, p) {
    const r = 34, waxing = phase.p <= 0.5, southern = Boolean(weatherCache && weatherCache.place && isNum(weatherCache.place.lat) && weatherCache.place.lat < 0);
    const flipLit = southern ? waxing : !waxing, pp = waxing ? phase.p : 1 - phase.p, k = Math.cos(2 * Math.PI * pp);
    const litPath = "M 40 " + (40 - r) + " A " + r + " " + r + " 0 0 1 40 " + (40 + r) + " A " + Math.max(0.05, r * Math.abs(k)).toFixed(2) + " " + r + " 0 0 " + (k > 0 ? 0 : 1) + " 40 " + (40 - r) + " Z";
    targetSvg.innerHTML =
      '<defs><radialGradient id="' + p + 'Limb" cx="45%" cy="40%" r="58%"><stop offset="55%" stop-color="rgba(0,0,0,0)"/><stop offset="88%" stop-color="rgba(5,10,24,0.38)"/><stop offset="100%" stop-color="rgba(5,10,24,0.75)"/></radialGradient><clipPath id="' + p + 'Clip"><circle cx="40" cy="40" r="' + r + '"/></clipPath><filter id="' + p + 'Soft"><feGaussianBlur stdDeviation="1.3"/></filter><mask id="' + p + 'Mask"><rect width="80" height="80" fill="#2b2b2b"/><g transform="' + (flipLit ? "translate(80 0) scale(-1 1)" : "") + '"><path d="' + litPath + '" fill="#fff" filter="url(#' + p + 'Soft)"/></g></mask></defs>' +
      '<circle cx="40" cy="40" r="' + r + '" fill="#090f20"/><g clip-path="url(#' + p + 'Clip)" mask="url(#' + p + 'Mask)"><circle cx="40" cy="40" r="' + r + '" fill="#cbd5e1"/><image href="videos/moon.jpg" x="4" y="4" width="72" height="72" preserveAspectRatio="xMidYMid slice"/><circle cx="40" cy="40" r="' + r + '" fill="url(#' + p + 'Limb)"/></g>';
    // Nếu không có ảnh đi kèm, giữ hình trăng SVG thay vì biểu tượng ảnh lỗi.
    const moonImage = targetSvg.querySelector("image");
    if (moonImage) moonImage.addEventListener("error", function () { moonImage.style.display = "none"; }, { once: true });
  }

  function renderMoonSummary() {
    if (!weatherCache || !weatherCache.forecast) {
      ["moon-name", "moon-illum", "moon-next-full", "night-moon-name", "night-moon-brightness", "night-moon-age", "night-moon-next-full", "night-moon-impact"].forEach(function (id) { const node = realEl(id); if (node) node.textContent = "--"; });
      ["moon-svg", "night-moon-svg"].forEach(function (id) { const node = realEl(id); if (node) node.innerHTML = ""; });
      return;
    }
    const hasMainMoon = Boolean(realEl("moon-svg"));
    const hasNightMoon = Boolean(realEl("night-moon-svg"));
    if (!hasMainMoon && !hasNightMoon) return;

    const forecast = weatherCache.forecast, nowDate = parseLocal(forecast.current.time);
    if (!isNum(forecast.utc_offset_seconds) || !Number.isFinite(nowDate.getTime())) {
      if (hasMainMoon) { el("moon-name").textContent = t("noData"); el("moon-illum").textContent = "--"; el("moon-next-full").textContent = "--"; el("moon-svg").innerHTML = ""; }
      if (hasNightMoon) { el("night-moon-name").textContent = t("noData"); el("night-moon-brightness").textContent = "--"; el("night-moon-age").textContent = "--"; el("night-moon-next-full").textContent = "--"; el("night-moon-impact").textContent = ""; el("night-moon-svg").innerHTML = ""; }
      return;
    }
    const moon = getMoonPhase(new Date(nowDate.getTime() - forecast.utc_offset_seconds * 1000));
    const moonName = currentLanguage === "en" ? (moonPhasesEn[moon.name] || moon.name) : moon.name;
    const illum = moon.illumination + "%", ageR = Math.round(moon.age * 10) / 10, fullD = Math.round(moon.daysToFull);
    const nextFull = moon.daysToFull < 0.8 ? t("fullMoonNow") : t(fullD === 1 ? "fullMoonInOne" : "fullMoonInMany").replace("{days}", fullD);
    if (hasMainMoon) {
      el("moon-name").textContent = moonName; el("moon-illum").textContent = illum; el("moon-next-full").textContent = nextFull;
      renderMoon3D(moon, el("moon-svg"), "m1");
    }
    if (hasNightMoon) {
      el("night-moon-name").textContent = moonName; el("night-moon-brightness").textContent = illum;
      el("night-moon-age").textContent = fmtNum(ageR, 1) + " " + t(ageR === 1 ? "dayOne" : "dayMany"); el("night-moon-next-full").textContent = nextFull;
      el("night-moon-impact").textContent = t(moon.illumination < 30 ? "moonImpactLow" : moon.illumination <= 70 ? "moonImpactMed" : "moonImpactHigh");
      renderMoon3D(moon, el("night-moon-svg"), "m2");
    }
  }

  function renderPollutantGrid(container, air) {
    container.innerHTML = [["PM2.5", air ? air.pm2_5 : null], ["PM10", air ? air.pm10 : null], ["O₃", air ? air.ozone : null], ["NO₂", air ? air.nitrogen_dioxide : null], ["SO₂", air ? air.sulphur_dioxide : null], ["CO", air ? air.carbon_monoxide : null]]
      .map(function (r) { return '<div class="pollutant-box"><span class="pollutant-name">' + r[0] + '</span><span class="pollutant-val">' + (isNum(r[1]) && r[1] >= 0 ? Math.round(r[1]) : "–") + "</span></div>"; }).join("");
  }

  function renderPressureSparkline(pressures, currentOffsetIdx) {
    const svg = el("pressure-sparkline"), valid = pressures.filter(isNum);
    if (valid.length < 1) { svg.innerHTML = ""; return; }
    const minP = Math.min.apply(null, valid), maxP = Math.max.apply(null, valid), span = Math.max(2, maxP - minP);
    const pts = pressures.map(function (v, k) {
      return isNum(v) ? { x: 8 + (k / Math.max(1, pressures.length - 1)) * 164, y: 34 - ((v - minP) / span) * 26, isCur: k === currentOffsetIdx } : null;
    });
    const paths = buildSegmentedPaths(pts, 40, false);
    const curPt = pts.find(function (pt) { return pt && pt.isCur; });
    const isolated = paths.isolatedDots.map(function (pt) { return '<circle cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="2.5" fill="#7dd3fc"/>'; }).join("");
    svg.innerHTML =
      '<defs><linearGradient id="pSparkGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#7dd3fc" stop-opacity="0.35"/><stop offset="100%" stop-color="#7dd3fc" stop-opacity="0"/></linearGradient></defs>' +
      (paths.dArea ? '<path d="' + paths.dArea + '" fill="url(#pSparkGrad)"/>' : "") +
      (paths.dLine ? '<path d="' + paths.dLine + '" fill="none" stroke="#7dd3fc" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' : "") +
      isolated + (curPt ? '<circle cx="' + curPt.x.toFixed(1) + '" cy="' + curPt.y.toFixed(1) + '" r="3.8" fill="#fff" stroke="#7dd3fc" stroke-width="2"/>' : "");
  }

  function renderDetailedMetrics() {
    if (!weatherCache || !hasWeatherView) return;
    const { forecast, air } = weatherCache, u = getUnits(), c = forecast.current, d = forecast.daily, h = forecast.hourly;
    const todayIdx = getTodayIndex(forecast), idx = getCurrentHourIndex(forecast);

    const aqiVal = air && isNum(air.us_aqi) && air.us_aqi >= 0 ? air.us_aqi : null, aqiInf = getUsAqiInfo(aqiVal);
    el("aqi-value").textContent = aqiVal !== null ? aqiVal : "--";
    const aqiBadge = el("aqi-badge"); aqiBadge.textContent = aqiInf.label; aqiBadge.style.background = aqiInf.color; aqiBadge.style.color = isNum(aqiVal) && aqiVal > 300 ? "#fff" : "#0b1526";
    el("aqi-dot").style.visibility = aqiVal === null ? "hidden" : "visible";
    el("aqi-dot").style.setProperty("--dot-pos", (aqiVal !== null ? Math.min(aqiVal / 500, 1) * 100 : 0) + "%");
    const aqiStatus = el("aqi-status"); aqiStatus.textContent = airErrorText(air); aqiStatus.hidden = !aqiStatus.textContent;
    renderPollutantGrid(el("aqi-grid"), air);

    const uvNow = idx >= 0 && isNum(h.uv_index[idx]) && h.uv_index[idx] >= 0 ? h.uv_index[idx] : null;
    const uvPeakVal = isNum(d.uv_index_max[todayIdx]) && d.uv_index_max[todayIdx] >= 0 ? d.uv_index_max[todayIdx] : null;
    const uvInf = isNum(uvNow) ? getUvInfo(uvNow) : null;
    el("uv-value").textContent = orDash(uvNow, function (v) { return fmtNum(v, 1); });
    el("uv-level").textContent = uvInf ? uvInf.level : t("noData"); el("uv-level").style.color = uvInf ? uvInf.color : "#94a3b8";
    el("uv-peak").textContent = isNum(uvPeakVal) ? t("uvPeak").replace("{uv}", fmtNum(uvPeakVal, 1)) : "";
    el("uv-dot").style.visibility = uvInf ? "visible" : "hidden";
    if (uvInf) el("uv-dot").style.setProperty("--dot-pos", Math.max(0, Math.min(uvNow / 12, 1)) * 100 + "%");
    el("uv-advice").textContent = uvInf ? uvInf.advice : t("uvUnavailable");
    const uvWin = getTodayUvWindow(forecast, todayIdx);
    el("uv-window").textContent = uvWin ? t("uvPeakWindow").replace("{range}", uvWin) : (isNum(uvPeakVal) ? t(uvPeakVal < 3 ? "uvNoPeakWindow" : "uvWindowUnavailable") : "--");

    const windDeg = c.wind_direction_10m, hasDir = isNum(windDeg) && windDeg >= 0 && windDeg <= 360;
    el("wind-needle").style.visibility = hasDir ? "visible" : "hidden";
    if (hasDir) el("wind-needle").style.transform = "rotate(" + windDeg + "deg)";
    el("wind-speed").textContent = orDash(c.wind_speed_10m, function (v) { return fmtNum(u.wind(v), 1); });
    el("wind-unit").textContent = u.windU;
    el("wind-desc").textContent = isNum(c.wind_speed_10m) ? getWindDesc(c.wind_speed_10m) : "--";
    el("wind-direction").textContent = hasDir ? t("windDirectionPrefix") + " " + getWindDirectionLabel(windDeg, false) + " (" + Math.round(windDeg) + "°)" : t("windDirectionPrefix") + " --";
    el("wind-gust").textContent = orDash(c.wind_gusts_10m, function (v) { return fmtNum(u.wind(v), 1) + " " + u.windU; });

    const rain24 = futureRainIntervals(forecast, 24), rainIndices = rain24.indices;
    const precip24 = rainIndices.map(function (i) { return datum(h.precipitation, i); });
    const prob24 = rainIndices.map(function (i) { return datum(h.precipitation_probability, i); });
    const hasRain24 = rain24.complete && precip24.every(function (v) { return isNum(v) && v >= 0; });
    const hasProb24 = rain24.complete && prob24.every(function (v) { return bounded(v, 0, 100); });
    const rainValue = hasRain24 ? fmtNum(u.precip(precip24.reduce(function (sum, v) { return sum + v; }, 0)), u.isMetric ? 1 : 2) : "--";
    el("rain-24h-value").textContent = hasRain24 && rain24.partial ? "~" + rainValue : rainValue;
    el("rain-24h-unit").textContent = u.precipU;
    el("rain-chance-sub").textContent = hasProb24 ? t(rain24.partial ? "rain24ChancePartial" : "rain24Chance").replace("{percent}", Math.max.apply(null, prob24)) : t("rain24Missing");
    el("rain-24h-value").title = rain24.partial && hasRain24 ? t("rain24PartialExplanation") : "";
    el("rain-24h-value").setAttribute("aria-label", hasRain24 ? (rain24.partial ? t("rain24PartialExplanation") + " " : "") + rainValue + " " + u.precipU : t("noData"));
    el("rain-today").textContent = orDash(d.precipitation_sum[todayIdx], function (v) { return fmtNum(u.precip(v), u.isMetric ? 1 : 2) + " " + u.precipU; });
    el("rain-tomorrow").textContent = orDash(d.precipitation_sum[todayIdx >= 0 ? todayIdx + 1 : -1], function (v) { return fmtNum(u.precip(v), u.isMetric ? 1 : 2) + " " + u.precipU; });
    let barsHtml = "";
    for (let b = 0; b < 6; b++) {
      const from = Math.floor(b * rainIndices.length / 6), to = Math.floor((b + 1) * rainIndices.length / 6);
      const sl = prob24.slice(from, to), missing = !rain24.complete || !sl.length || !sl.every(function (v) { return bounded(v, 0, 100); }), peak = missing ? 0 : Math.max.apply(null, sl);
      const dt = !missing ? forecastCivilDate(h.time[rainIndices[from]], forecast) : new Date(NaN);
      barsHtml += '<div class="rain-bucket" title="' + escapeHtml(missing ? t("noData") : peak + "%") + '"><div class="rain-bucket-bar' + (missing ? ' is-missing' : '') + '" style="height:calc(' + peak + '% - ' + (18 * peak / 100).toFixed(2) + 'px)"></div><span class="rain-bucket-lbl">' + (missing ? '—' : (Number.isFinite(dt.getTime()) ? pad2(dt.getUTCHours()) + "h" : "--")) + "</span></div>";
    }
    el("rain-mini-bars").innerHTML = barsHtml;

    const hum = bounded(c.relative_humidity_2m, 0, 100) ? c.relative_humidity_2m : null;
    el("humidity-value").textContent = orDash(hum, function (v) { return Math.round(v); });
    el("humidity-desc").textContent = isNum(hum) ? getHumidityDesc(hum) : "--";
    el("humidity-dot").style.visibility = isNum(hum) ? "visible" : "hidden";
    if (isNum(hum)) el("humidity-dot").style.setProperty("--dot-pos", hum + "%");
    const dewRaw = idx >= 0 && h.dew_point_2m ? h.dew_point_2m[idx] : null;
    el("dew-point").textContent = orDash(isNum(dewRaw) ? dewRaw : (isNum(c.temperature_2m) && isNum(hum) ? getDewPointCelsius(c.temperature_2m, hum) : null), function (v) { return u.temp(v) + u.tempU; });
    const todayDateStr = todayIdx >= 0 && d.time[todayIdx] ? d.time[todayIdx] : null;
    const todayHums = [];
    if (todayDateStr && Array.isArray(h.relative_humidity_2m)) {
      h.time.forEach(function (raw, hi) {
        const dt = forecastCivilDate(raw, forecast);
        if (Number.isFinite(dt.getTime()) && dt.toISOString().slice(0, 10) === todayDateStr && bounded(h.relative_humidity_2m[hi], 0, 100)) {
          todayHums.push(Math.round(h.relative_humidity_2m[hi]));
        }
      });
    }
    el("humidity-range").textContent = todayHums.length
      ? t("humidityRange").replace("{min}", Math.min.apply(null, todayHums)).replace("{max}", Math.max.apply(null, todayHums))
      : "--";

    const press = c.pressure_msl, pHours = Array.isArray(h.pressure_msl) ? h.pressure_msl : [];
    const prevP = idx >= 0 ? pHours[Math.max(0, idx - 3)] : null, nextP = idx >= 0 ? pHours[idx + 3] : null;
    const trend = isNum(prevP) && isNum(nextP) ? nextP - prevP : null;
    const pressRange = u.isMetric ? "980–1040 hPa" : "28.9–30.7 inHg";
    el("pressure-unit").textContent = u.pressU;
    el("pressure-value").textContent = isNum(press) ? fmtNum(u.press(press), u.isMetric ? 0 : 2) : "--";
    el("pressure-trend").textContent = !isNum(trend) ? "--" : (Math.abs(trend) < 1 ? t("pressureStable") : (trend > 0 ? t("pressureRising") : t("pressureFalling")));
    el("pressure-desc").textContent = !isNum(press) ? t("noData") : (press < 1009 ? t("pressureLow") : press > 1022 ? t("pressureHigh") : t("pressureNormal")) + " · " + pressRange;
    const sparkStart = idx >= 0 ? Math.max(0, idx - 3) : 0;
    renderPressureSparkline(idx >= 0 ? pHours.slice(sparkStart, sparkStart + 13) : [], idx >= 0 ? idx - sparkStart : -1);

    const visKm = getVisibilityKm(forecast, idx);
    el("visibility-value").textContent = visKm === null ? "--" : fmtNum(u.dist(visKm), 1);
    el("visibility-unit").textContent = u.distU;
    el("visibility-desc").textContent = visKm === null ? "" : getVisDesc(visKm);
    el("visibility-bar").style.width = visKm === null ? "0%" : Math.min(100, (visKm / 20) * 100) + "%";

    const cloudPct = bounded(c.cloud_cover, 0, 100) ? Math.round(c.cloud_cover) : null;
    el("cloud-value").textContent = cloudPct === null ? "--" : cloudPct;
    el("cloud-desc").textContent = cloudPct === null ? "" : getCloudDesc(cloudPct);
    el("cloud-bar").style.width = cloudPct === null ? "0%" : cloudPct + "%";

    const sun = solarDayInfo(forecast, todayIdx);
    const riseDate = parseLocal(sun.sunrise), setDate = parseLocal(sun.sunset), nowDate = parseLocal(c.time);
    const riseCivil = forecastCivilDate(sun.sunrise, forecast), setCivil = forecastCivilDate(sun.sunset, forecast);
    const localNow = forecastCivilDate(c.time, forecast), sunRefDay = Number.isFinite(localNow.getTime()) ? localNow.toISOString().slice(0, 10) : null;
    el("sunrise-time").textContent = sunTimeWithDate(riseCivil, sunRefDay); el("sunset-time").textContent = sunTimeWithDate(setCivil, sunRefDay);
    el("daylight-duration").textContent = formatDuration(d.daylight_duration[todayIdx]);
    const frac = (nowDate - riseDate) / (setDate - riseDate);
    const validSun = Number.isFinite(riseCivil.getTime()) && Number.isFinite(setCivil.getTime()) && Number.isFinite(nowDate.getTime()) && setDate > riseDate;
    el("sun-arc-bg").setAttribute("opacity", validSun && frac >= 0 && frac <= 1 ? "1" : "0.25");
    el("sun-night-dot").setAttribute("visibility", "hidden");

    if (!validSun) {
      el("daylight-remaining").textContent = t(sun.kind === "continuousDay" ? "continuousDay" : sun.kind === "continuousNight" ? "continuousNight" : "sunTimesMissing"); el("sun-arc-lit").setAttribute("d", "");
      el("sun-glow").setAttribute("visibility", "hidden"); el("sun-dot").setAttribute("visibility", "hidden");
    } else if (nowDate < riseDate) {
      el("daylight-remaining").textContent = t("beforeSunrise"); el("sun-arc-lit").setAttribute("d", "");
      el("sun-glow").setAttribute("visibility", "hidden"); el("sun-dot").setAttribute("visibility", "hidden");
      el("sun-night-dot").setAttribute("cx", "36"); el("sun-night-dot").setAttribute("visibility", "visible");
    } else if (nowDate >= setDate) {
      el("daylight-remaining").textContent = t("afterSunset"); el("sun-arc-lit").setAttribute("d", "M 20 72 A 80 62 0 0 1 180 72");
      el("sun-glow").setAttribute("visibility", "hidden"); el("sun-dot").setAttribute("visibility", "hidden");
      el("sun-night-dot").setAttribute("cx", "164"); el("sun-night-dot").setAttribute("visibility", "visible");
    } else {
      el("daylight-remaining").textContent = t("daylightLeft").replace("{hours}", fmtNum((setDate - nowDate) / 3600000, 1));
      const a = frac * Math.PI, sx = 100 - 80 * Math.cos(a), sy = 72 - 62 * Math.sin(a);
      el("sun-arc-lit").setAttribute("d", "M 20 72 A 80 62 0 0 1 " + sx.toFixed(1) + " " + sy.toFixed(1));
      el("sun-glow").setAttribute("cx", sx.toFixed(1)); el("sun-glow").setAttribute("cy", sy.toFixed(1));
      el("sun-dot").setAttribute("cx", sx.toFixed(1)); el("sun-dot").setAttribute("cy", sy.toFixed(1));
      el("sun-glow").setAttribute("visibility", "visible"); el("sun-dot").setAttribute("visibility", "visible");
    }
  }

  // ===== Khu vực 4: Dự báo 7 ngày =====
  function buildDay24hScrubber(container, dayHours, gradId, dMin, dMax, defaultHourIdx) {
    const u = getUnits();
    if (!dayHours.length) { container.innerHTML = '<p class="metric-sub">' + escapeHtml(t("noData")) + "</p>"; return; }
    markRepeatedCivilHours(dayHours, weatherCache.forecast);

    let dayMetric = "temp", activeIdx = Math.max(0, Math.min(dayHours.length - 1, defaultHourIdx)), currentPts = [];
    const tabsRow = document.createElement("div"); tabsRow.className = "day-metric-tabs";
    [["temp", t("tabTemp")], ["pop", t("tabRain")], ["wind", t("tabWind")], ["uv", t("tabUv")]].forEach(function (pair) {
      const b = document.createElement("button"); b.type = "button"; b.className = "day-metric-btn" + (pair[0] === dayMetric ? " is-active" : "");
      b.textContent = pair[1];
      b.addEventListener("click", function () { dayMetric = pair[0]; Array.from(tabsRow.children).forEach(function (x) { x.classList.toggle("is-active", x === b); }); drawDayChart(); });
      tabsRow.appendChild(b);
    });

    const readout = document.createElement("div"); readout.className = "day-24h-readout tabular";
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 420 98"); svg.setAttribute("class", "day-24h-svg"); svg.setAttribute("tabindex", "0");
    svg.setAttribute("role", "group"); svg.setAttribute("aria-label", t("dayChartLabel"));
    const stepX = 392 / Math.max(1, dayHours.length - 1);

    function metricVal(hr) {
      if (dayMetric === "temp") return isNum(hr.tempC) ? u.temp(hr.tempC) : null;
      if (dayMetric === "pop") return isNum(hr.pop) ? hr.pop : null;
      if (dayMetric === "wind") return isNum(hr.wind) ? u.wind(hr.wind) : null;
      return isNum(hr.uv) ? hr.uv : null;
    }

    function updateScrub(idx) {
      activeIdx = Math.max(0, Math.min(currentPts.length - 1, idx));
      const p = currentPts[activeIdx]; if (!p) return;
      const hr = p.hr, wmo = describeWmo(hr.code, hr.isDay);
      const guide = svg.querySelector(".day-guide"), dot = svg.querySelector(".day-dot");
      if (guide) { guide.setAttribute("x1", p.x.toFixed(1)); guide.setAttribute("x2", p.x.toFixed(1)); }
      if (dot) {
        if (p.y !== null && dayMetric !== "pop") { dot.setAttribute("cx", p.x.toFixed(1)); dot.setAttribute("cy", p.y.toFixed(1)); dot.setAttribute("visibility", "visible"); }
        else dot.setAttribute("visibility", "hidden");
      }
      readout.innerHTML =
        "<strong>" + formatHHMM(hr.dt) + hr.sup + (hr.repeated && hr.offsetText ? " (" + escapeHtml(hr.offsetText) + ")" : "") + "</strong>" +
        "<strong>" + orDash(hr.tempC, function (v) { return u.temp(v) + u.tempU; }) + "</strong>" +
        "<span>" + escapeHtml(wmo.text) + "</span>" +
        "<span>" + escapeHtml(t("tabRain")) + " " + orDash(hr.pop, function (v) { return v + "%"; }) + "</span>" +
        "<span>" + escapeHtml(t("tabWind")) + " " + orDash(hr.wind, function (v) { return fmtNum(u.wind(v), 0) + " " + u.windU; }) + "</span>" +
        "<span>UV " + orDash(hr.uv, function (v) { return fmtNum(v, 1); }) + "</span>";
    }

    function drawDayChart() {
      const vals = dayHours.map(metricVal), valid = vals.filter(isNum);
      let minV = valid.length ? Math.min.apply(null, valid) : 0, maxV = valid.length ? Math.max.apply(null, valid) : 1;
      if (dayMetric === "pop") { minV = 0; maxV = 100; }
      else if (dayMetric === "uv") { minV = 0; maxV = Math.max(6, maxV); }
      else if (dayMetric === "wind") { minV = 0; maxV = Math.max(10, maxV); }
      const span = Math.max(1, maxV - minV);

      currentPts = dayHours.map(function (hr, idx) {
        return { x: 14 + idx * stepX, y: isNum(vals[idx]) ? 66 - ((vals[idx] - minV) / span) * 48 : null, hr: hr, val: vals[idx] };
      });
      const ticks = currentPts.filter(function (_, idx) { return idx === 0 || idx === 6 || idx === 12 || idx === 18 || idx === currentPts.length - 1; })
        .map(function (p) { return '<text x="' + p.x.toFixed(1) + '" y="93" text-anchor="middle" font-size="9.5" fill="rgba(226,238,252,0.68)">' + pad2(p.hr.dt.getUTCHours()) + "h" + p.hr.sup + "</text>"; }).join("");

      let body = "";
      if (dayMetric === "pop") {
        body = currentPts.map(function (p) {
          if (!isNum(p.val)) return "";
          const bh = Math.max(2, (Math.max(0, Math.min(100, p.val)) / 100) * 52);
          return '<rect x="' + (p.x - 5).toFixed(1) + '" y="' + (74 - bh).toFixed(1) + '" width="10" height="' + bh.toFixed(1) + '" rx="3" fill="rgba(56,189,248,0.82)"/>';
        }).join("");
      } else {
        const paths = buildSegmentedPaths(currentPts, 74, true);
        const strokeC = dayMetric === "temp" ? "url(#" + gradId + "-stroke)" : dayMetric === "wind" ? "#2dd4bf" : "#fbbf24";
        const fillC = dayMetric === "temp" ? "url(#" + gradId + "-fill)" : dayMetric === "wind" ? "rgba(45,212,191,0.18)" : "rgba(251,191,36,0.2)";
        const rainBg = dayMetric === "temp" ? currentPts.map(function (p) {
          if (!isNum(p.hr.pop) || p.hr.pop < 5) return "";
          const bh = (Math.min(100, p.hr.pop) / 100) * 22;
          return '<rect x="' + (p.x - 4).toFixed(1) + '" y="' + (76 - bh).toFixed(1) + '" width="8" height="' + bh.toFixed(1) + '" rx="2" fill="rgba(56,189,248,0.35)"/>';
        }).join("") : "";
        const iso = paths.isolatedDots.map(function (p) { return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="3" fill="' + strokeC + '"/>'; }).join("");
        body = rainBg + (paths.dArea ? '<path d="' + paths.dArea + '" fill="' + fillC + '"/>' : "") + (paths.dLine ? '<path d="' + paths.dLine + '" fill="none" stroke="' + strokeC + '" stroke-width="2.4" stroke-linecap="round"/>' : "") + iso;
      }

      const cLow = tempToColor(dMin), cMid = tempToColor((dMin + dMax) / 2), cHigh = tempToColor(dMax);
      svg.innerHTML =
        '<defs><linearGradient id="' + gradId + '-stroke" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="' + cLow + '"/><stop offset="50%" stop-color="' + cMid + '"/><stop offset="100%" stop-color="' + cHigh + '"/></linearGradient><linearGradient id="' + gradId + '-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + cMid + '" stop-opacity="0.28"/><stop offset="100%" stop-color="' + cMid + '" stop-opacity="0"/></linearGradient></defs>' +
        body + ticks + '<line class="day-guide" x1="14" y1="8" x2="14" y2="76" stroke="rgba(255,255,255,0.55)" stroke-dasharray="2 3" stroke-width="1"/><circle class="day-dot" cx="14" cy="40" r="4.5" fill="#fff" stroke="#7dd3fc" stroke-width="2"/>';
      updateScrub(activeIdx);
    }

    bindSvgScrubber(svg, dayHours.length, 14, stepX, 420, function (idx) {
      if (idx !== activeIdx) updateScrub(idx);
    });
    svg.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); updateScrub(activeIdx + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); updateScrub(activeIdx - 1); }
    });

    drawDayChart();
    container.appendChild(tabsRow); container.appendChild(readout); container.appendChild(svg);
  }

  function renderDailySection(keepOpen) {
    if (!weatherCache || !hasWeatherView) return;
    const { forecast } = weatherCache, u = getUnits(), d = forecast.daily, h = forecast.hourly;
    const curTemp = forecast.current.temperature_2m, todayIdx = getTodayIndex(forecast), startDay = todayIdx >= 0 ? todayIdx : 0;
    const displayDays = [];
    for (let i = startDay; i < Math.min(d.time.length, startDay + 7); i++) displayDays.push(i);
    const openStates = keepOpen ? Array.from(forecastList.querySelectorAll(".daily-item")).map(function (n) { return n.classList.contains("open"); }) : [];
    forecastList.innerHTML = "";

    const vMins = displayDays.map(function (i) { return d.temperature_2m_min[i]; }).filter(isNum);
    const vMaxs = displayDays.map(function (i) { return d.temperature_2m_max[i]; }).filter(isNum);
    const weekMin = vMins.length ? Math.min.apply(null, vMins) : null, weekMax = vMaxs.length ? Math.max.apply(null, vMaxs) : null;
    const hasScale = isNum(weekMin) && isNum(weekMax) && weekMax >= weekMin, weekRange = hasScale ? (weekMax - weekMin) || 1 : 1;

    const hoursByDay = new Map();
    h.time.forEach(function (val, hi) {
      const dt = forecastCivilDate(val, forecast);
      if (!Number.isFinite(dt.getTime())) return;
      const key = dt.toISOString().slice(0, 10);
      if (!hoursByDay.has(key)) hoursByDay.set(key, []);
      hoursByDay.get(key).push({
        rawTime: val, dt: dt, tempC: datum(h.temperature_2m, hi), pop: datum(h.precipitation_probability, hi),
        wind: datum(h.wind_speed_10m, hi), uv: datum(h.uv_index, hi), code: datum(h.weather_code, hi), isDay: toDayState(datum(h.is_day, hi))
      });
    });
    const curCivilHour = forecastCivilDate(forecast.current.time, forecast).getUTCHours();

    displayDays.forEach(function (i, pos) {
      const dateStr = d.time[i], dt = parseLocal(dateStr), dMin = d.temperature_2m_min[i], dMax = d.temperature_2m_max[i];
      const hasRange = hasScale && isNum(dMin) && isNum(dMax) && dMax >= dMin;
      const widthPct = hasRange ? Math.min(100, Math.max(((dMax - dMin) / weekRange) * 100, 8)) : 0, leftPct = hasRange ? Math.max(0, Math.min(100 - widthPct, ((dMin - weekMin) / weekRange) * 100)) : 0;
      const curPct = hasScale && isNum(curTemp) ? Math.max(0, Math.min(100, ((curTemp - weekMin) / weekRange) * 100)) : null;
      const grad = hasRange ? "linear-gradient(90deg," + tempToColor(dMin) + "," + tempToColor((dMin + dMax) / 2) + "," + tempToColor(dMax) + ")" : "linear-gradient(90deg,#7dd3fc,#38bdf8)";
      const dayTitle = i === todayIdx ? t("today") : i === todayIdx + 1 ? t("tomorrow") : dt.toLocaleDateString(getLocale(), { weekday: "long", timeZone: "UTC" });
      const dateShort = dt.toLocaleDateString(getLocale(), { day: "2-digit", month: "2-digit", timeZone: "UTC" });
      const pop = orDash(d.precipitation_probability_max[i], function (v) { return v + "%"; });

      const extrasHtml =
        '<div class="daily-extras tabular">' +
        '<div class="extra-stat"><i data-lucide="sunrise"></i><div><span class="extra-label">' + escapeHtml(t("sunrise")) + '</span><span class="extra-val">' + sunTimeWithDate(forecastCivilDate(solarEventRaw(forecast, i, "sunrise"), forecast), dateStr) + "</span></div></div>" +
        '<div class="extra-stat"><i data-lucide="sunset"></i><div><span class="extra-label">' + escapeHtml(t("sunset")) + '</span><span class="extra-val">' + sunTimeWithDate(forecastCivilDate(solarEventRaw(forecast, i, "sunset"), forecast), dateStr) + "</span></div></div>" +
        '<div class="extra-stat"><i data-lucide="clock"></i><div><span class="extra-label">' + escapeHtml(t("daylight")) + '</span><span class="extra-val">' + formatDuration(d.daylight_duration[i]) + "</span></div></div>" +
        '<div class="extra-stat"><i data-lucide="droplets"></i><div><span class="extra-label">' + escapeHtml(t("rainTitle")) + '</span><span class="extra-val">' + orDash(d.precipitation_sum[i], function (v) { return fmtNum(u.precip(v), u.isMetric ? 1 : 2) + " " + u.precipU; }) + "</span></div></div>" +
        '<div class="extra-stat"><i data-lucide="wind"></i><div><span class="extra-label">' + escapeHtml(t("maxWind")) + '</span><span class="extra-val">' + orDash(d.wind_speed_10m_max[i], function (v) { return fmtNum(u.wind(v), 1) + " " + u.windU; }) + "</span></div></div>" +
        '<div class="extra-stat"><i data-lucide="sun"></i><div><span class="extra-label">' + escapeHtml(t("maxUv")) + '</span><span class="extra-val">' + orDash(d.uv_index_max[i], function (v) { return fmtNum(v, 1); }) + "</span></div></div>" +
        "</div>";

      const isOpenInit = Boolean(openStates[pos]), item = document.createElement("div");
      item.className = "daily-item" + (isOpenInit ? " open" : "");
      const drawerId = "daily-drawer-" + pos;
      item.innerHTML =
        '<button type="button" class="daily-summary" aria-controls="' + drawerId + '" aria-expanded="' + isOpenInit + '">' +
        '<span><span class="daily-day">' + escapeHtml(dayTitle) + '</span><span class="daily-date tabular">' + escapeHtml(dateShort) + "</span></span>" +
        '<span class="daily-cond tabular">' + iconMarkup(d.weather_code[i], true) + pop + "</span>" +
        '<span class="daily-range tabular"><span class="daily-min">' + orDash(dMin, function (v) { return u.temp(v) + "°"; }) + '</span><span class="temp-bar-track"><span class="temp-bar-fill" style="left:' + leftPct + "%;width:" + widthPct + "%;background:" + grad + '"></span>' +
        (i === todayIdx && curPct !== null ? '<span class="temp-now-dot" style="left:' + curPct + '%"></span>' : "") +
        '</span><span class="daily-max">' + orDash(dMax, function (v) { return u.temp(v) + "°"; }) + '</span></span><i class="daily-chevron" data-lucide="chevron-down"></i></button>' +
        '<div id="' + drawerId + '" class="daily-drawer" aria-hidden="' + !isOpenInit + '"><div class="daily-drawer-inner"><div class="daily-drawer-body"><div class="day-24h-wrap"></div>' + extrasHtml + "</div></div></div>";

      const dayHours = hoursByDay.get(dateStr) || [];
      let defHour = 12;
      if (i === todayIdx && Number.isFinite(curCivilHour)) {
        const match = dayHours.findIndex(function (hr) { return hr.dt.getUTCHours() === curCivilHour; });
        if (match >= 0) defHour = match;
      } else if (dayHours.length) {
        let peakIdx = 0, peakVal = -Infinity;
        dayHours.forEach(function (hr, idx2) { if (isNum(hr.tempC) && hr.tempC > peakVal) { peakVal = hr.tempC; peakIdx = idx2; } });
        defHour = peakIdx;
      }
      buildDay24hScrubber(item.querySelector(".day-24h-wrap"), dayHours, "dayg-" + pos, dMin, dMax, defHour);

      const btn = item.querySelector(".daily-summary"), drawer = item.querySelector(".daily-drawer");
      drawer.inert = !isOpenInit;
      btn.addEventListener("click", function () {
        const opened = item.classList.toggle("open");
        btn.setAttribute("aria-expanded", String(opened));
        drawer.setAttribute("aria-hidden", String(!opened));
        drawer.inert = !opened;
      });
      forecastList.appendChild(item);
    });
  }

  // ===== Bản đồ Windy =====
  function loadPendingRadar() {
    if (!hasWeatherView) return;
    if (!navigator.onLine) {
      radarFrameWrap.classList.add("is-offline-map");
      radarTouchShield.disabled = true;
      radarLockBtn.disabled = true;
      radarLoader.classList.remove("is-loaded");
      radarLoader.classList.add("is-offline");
      radarLoader.textContent = currentLanguage === "en" ? "Map unavailable offline" : "Bản đồ không khả dụng khi ngoại tuyến";
      return;
    }
    radarFrameWrap.classList.remove("is-offline-map");
    radarTouchShield.disabled = false;
    radarLockBtn.disabled = false;
    radarLoader.classList.remove("is-offline");
    radarLoader.textContent = "";
    if (!isRadarInView || !pendingRadarSrc) return;
    if (radarIframe.getAttribute("src") !== pendingRadarSrc) {
      radarLoader.classList.remove("is-loaded");
      radarLoadedSrc = "";
      radarIframe.src = pendingRadarSrc;
    } else if (radarLoadedSrc === pendingRadarSrc) {
      radarLoader.classList.add("is-loaded");
    }
  }
  function renderRadar() {
    if (!weatherCache || !hasWeatherView) return;
    const { place } = weatherCache, u = getUnits(), lat = place.lat.toFixed(3), lon = place.lon.toFixed(3);
    const params = new URLSearchParams({
      lat: lat, lon: lon, detailLat: lat, detailLon: lon, zoom: "7", level: "surface", overlay: radarLayer,
      product: "ecmwf", menu: "", message: "true", marker: "true", calendar: "now", type: "map",
      location: "coordinates", detail: "", metricWind: u.windU, metricTemp: u.tempU, radarRange: "-1"
    });
    pendingRadarSrc = "https://embed.windy.com/embed2.html?" + params.toString();
    radarOpenLink.href = "https://www.windy.com/" + lat + "/" + lon + "?" + radarLayer + "," + lat + "," + lon + ",7";
    loadPendingRadar();
  }
  function setRadarInteractive(active) {
    if (!hasWeatherView) return;
    radarFrameWrap.classList.toggle("is-interactive", active);
    radarIframe.tabIndex = active ? 0 : -1;
    radarTouchShield.tabIndex = active ? -1 : 0;
    radarLockBtn.hidden = !active || radarSection.classList.contains("is-fullscreen");
  }
  function setRadarFullscreen(open) {
    if (!hasWeatherView) return;
    radarSection.classList.toggle("is-fullscreen", open);
    document.body.classList.toggle("radar-fullscreen-open", open);
    radarExpandBtn.textContent = t(open ? "radarCollapse" : "radarExpand");
    radarExpandBtn.setAttribute("aria-expanded", String(open));
    const closeHint = realEl("radar-close-hint"); if (closeHint) closeHint.hidden = !open;
    if (open) {
      radarSection.setAttribute("role", "dialog");
      radarSection.setAttribute("aria-modal", "true");
      radarSection.setAttribute("aria-labelledby", "radar-heading");
    } else {
      radarSection.removeAttribute("role"); radarSection.removeAttribute("aria-modal"); radarSection.removeAttribute("aria-labelledby");
    }
    setRadarInteractive(open);
    if (open) { isRadarInView = true; loadPendingRadar(); radarExpandBtn.focus(); }
  }
  if (hasWeatherView) {
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) { isRadarInView = entries[0].isIntersecting; if (isRadarInView) loadPendingRadar(); }, { rootMargin: "200px 0px" }).observe(radarIframe);
    }
    radarIframe.addEventListener("load", function () {
      radarLoadedSrc = radarIframe.getAttribute("src") || "";
      if (navigator.onLine) radarLoader.classList.add("is-loaded");
    });
    radarTouchShield.addEventListener("click", function () { setRadarInteractive(true); });
    radarLockBtn.addEventListener("click", function () { setRadarInteractive(false); });
    document.addEventListener("pointerdown", function (e) { if (!radarSection.classList.contains("is-fullscreen") && !radarFrameWrap.contains(e.target)) setRadarInteractive(false); });
    radarExpandBtn.addEventListener("click", function () { setRadarFullscreen(!radarSection.classList.contains("is-fullscreen")); });
    radarSection.addEventListener("keydown", function (e) {
      if (e.key !== "Tab" || !radarSection.classList.contains("is-fullscreen")) return;
      const controls = Array.from(radarSection.querySelectorAll('button:not([disabled]), a[href], iframe:not([tabindex="-1"])')).filter(function (node) { return node.getClientRects().length && !node.hidden; });
      if (!controls.length) { e.preventDefault(); return; }
      if (e.shiftKey && document.activeElement === controls[0]) { e.preventDefault(); controls[controls.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === controls[controls.length - 1]) { e.preventDefault(); controls[0].focus(); }
    });
    document.addEventListener("focusin", function (e) {
      if (radarSection.classList.contains("is-fullscreen") && !radarSection.contains(e.target)) radarExpandBtn.focus();
    });
    radarLayers.addEventListener("click", function (e) {
      const btn = e.target.closest(".tab-btn"); if (!btn) return;
      radarLayer = btn.dataset.layer;
      Array.from(radarLayers.querySelectorAll(".tab-btn")).forEach(function (b) { const a = b === btn; b.classList.toggle("is-active", a); b.setAttribute("aria-pressed", String(a)); });
      renderRadar();
    });
  }

  // ===== Khu vực 5 & Tab 2: Hoạt động =====
  function getHourlyAir(air, forecast, timestamp) {
    if (!air || !air._hourly || !Array.isArray(air._hourly.time) || !air._timezone || air._timezone !== forecast.timezone || !isNum(air._utcOffset) || !isNum(forecast.utc_offset_seconds) || air._utcOffset !== forecast.utc_offset_seconds) return null;
    const i = air._hourly.time.indexOf(timestamp);
    return i < 0 ? null : { aqi: datum(air._hourly.us_aqi, i), pm: datum(air._hourly.pm2_5, i) };
  }
  function buildToneResult(score, reason) {
    if (score >= 72) return { score: score, tone: "good", status: t("statusGood"), reason: reason };
    if (score >= 50) return { score: score, tone: "fair", status: t("statusFair"), reason: reason };
    if (score >= 32) return { score: score, tone: "caution", status: t("statusCaution"), reason: reason };
    return { score: score, tone: "avoid", status: t("statusAvoid"), reason: reason };
  }
  function toneColor(tone) { return tone === "good" ? "#4ade80" : tone === "fair" ? "#facc15" : tone === "caution" ? "#fb923c" : tone === "avoid" ? "#f87171" : "#94a3b8"; }

  // Các giới hạn tham khảo giữ nhãn tích cực không che lấp nguy cơ đã biết.
  function activityRiskLimit(aqi, gust, uv, isDay, code, amount, wind, visibility, feels, type) {
    const risks = [];
    function add(avoid, reason) { risks.push({ score: null, tone: avoid ? "avoid" : "caution", status: t(avoid ? "statusAvoid" : "statusCaution"), reason: reason, caution: true }); }
    if (adverseActivityCode(code)) add(true, adverseCodeReason(code));
    if (isNum(amount) && amount >= 7) add(true, currentLanguage === "en" ? "Heavy precipitation" : "Giáng thủy lớn");
    else if ((isNum(amount) && amount >= (type === "laundry" ? 0.1 : 2.5)) || (isNum(code) && (type === "laundry" ? ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) : [63, 81].includes(code)))) add(false, currentLanguage === "en" ? "Rain forecast" : "Dự báo có mưa");
    if (isNum(wind) && wind >= 45) add(false, t("reasonWindy").replace("{speed}", fmtNum(getUnits().wind(wind), 1) + " " + getUnits().windU));
    if (isNum(visibility) && visibility >= 0 && visibility < 2000 && type !== "laundry") add(false, currentLanguage === "en" ? "Low visibility" : "Tầm nhìn hạn chế");
    if (isNum(feels) && feels <= 5 && type !== "laundry") add(false, t("reasonCold").replace("{temp}", getUnits().temp(feels) + "°"));
    if (isNum(gust) && gust >= 40) add(gust >= 60, (currentLanguage === "en" ? "Gusts " : "Gió giật ") + fmtNum(getUnits().wind(gust), 1) + " " + getUnits().windU);
    if (type !== "laundry" && isNum(aqi) && aqi >= 101) add(aqi >= 201, t("reasonAir").replace("{aqi}", Math.round(aqi)));
    if (type !== "laundry" && isDay === 1 && isNum(uv) && uv >= 6) add(false, "UV " + fmtNum(uv, 1));
    return risks.find(function (r) { return r.tone === "avoid"; }) || risks[0] || null;
  }

  function evaluateHourlyActivity(forecast, air, i, type) {
    const h = forecast.hourly, u = getUnits();
    const feels = datum(h.apparent_temperature, i), temp = datum(h.temperature_2m, i), rain = datum(h.precipitation_probability, i);
    const wind = datum(h.wind_speed_10m, i), hum = datum(h.relative_humidity_2m, i), uv = datum(h.uv_index, i), code = datum(h.weather_code, i), isDay = datum(h.is_day, i);
    const hrAir = getHourlyAir(air, forecast, h.time[i]), aqi = hrAir ? hrAir.aqi : null;

    if (type === "laundry") {
      const laundryRisk = activityRiskLimit(null, datum(h.wind_gusts_10m, i), null, isDay, code, datum(h.precipitation, i), wind, null, null, type);
      if (laundryRisk) return laundryRisk;
      if (isDay === 0) return { score: null, tone: "caution", status: t("statusCaution"), reason: t("reasonNight") };
      if (isNum(temp) && temp < 20) return { score: null, tone: "caution", status: t("statusCaution"), reason: t("reasonCool").replace("{temp}", u.temp(20) + "°") };
      if (isDay !== 1 || !isNum(temp) || temp < 20 || !bounded(hum, 0, 100) || !bounded(rain, 0, 100) || !isNum(code) || !isNum(wind) || wind < 0 || !isNum(datum(h.wind_gusts_10m, i)) || datum(h.wind_gusts_10m, i) < 0 || !isNum(datum(h.precipitation, i)) || datum(h.precipitation, i) < 0) {
        return { score: null, tone: "missing", status: t("statusUnavailable"), reason: t("noData") };
      }
      const kind = describeWmo(code, true).kind;
      const score = clampScore(100 - hum * 0.55 - rain * 0.9 - (kind === "clear" ? 0 : 12) + (isNum(uv) && uv > 4 ? 10 : 0));
      return buildToneResult(score, hum >= 75 ? t("reasonHumid").replace("{humidity}", hum) : (rain >= 40 ? t("reasonRainy").replace("{percent}", rain) : ""));
    }

    const risk = activityRiskLimit(aqi, datum(h.wind_gusts_10m, i), uv, isDay, code, datum(h.precipitation, i), wind, datum(h.visibility, i), feels, type);
    if (risk) return risk;
    if (isNum(feels) && feels >= 35) return { score: null, tone: "caution", status: t("statusCaution"), reason: t("reasonHot").replace("{temp}", u.temp(feels) + "°"), caution: true };
    if (isNum(feels) && feels <= 0) return { score: null, tone: "caution", status: t("statusCaution"), reason: t("reasonCold").replace("{temp}", u.temp(feels) + "°"), caution: true };
    if (!isNum(aqi) || aqi < 0) return { score: null, tone: "missing", status: t("statusUnavailable"), reason: t("reasonNoAqi") };
    if (!isNum(feels) || !bounded(rain, 0, 100) || !isNum(wind) || wind < 0 || !isNum(code) || !isNum(datum(h.wind_gusts_10m, i)) || datum(h.wind_gusts_10m, i) < 0 || !isNum(datum(h.precipitation, i)) || datum(h.precipitation, i) < 0 || !isNum(datum(h.visibility, i)) || datum(h.visibility, i) < 0 || (isDay !== 0 && isDay !== 1) || (isDay === 1 && (!isNum(uv) || uv < 0))) return { score: null, tone: "missing", status: t("statusUnavailable"), reason: t("noData") };

    const raw = type === "run" ? 100 - Math.abs(feels - 18) * 3 - rain * 0.6 - Math.max(0, aqi - 50) * 0.5 - Math.max(0, wind - 20) * 1.2
      : type === "cycle" ? 100 - Math.abs(feels - 22) * 2.8 - rain * 0.7 - Math.max(0, wind - 24) * 1.5 - Math.max(0, aqi - 80) * 0.4
      : 100 - Math.abs(feels - 25) * 3.4 - rain * 0.9 - Math.max(0, wind - 18) * 1.4 - Math.max(0, aqi - 80) * 0.4;
    let reason = t("reasonMild").replace("{temp}", u.temp(feels) + "°");
    if (rain >= 45) reason = t("reasonRainy").replace("{percent}", rain);
    else if (aqi > 100) reason = t("reasonAir").replace("{aqi}", Math.round(aqi));
    else if (wind >= 25) reason = t("reasonWindy").replace("{speed}", fmtNum(u.wind(wind), 0) + " " + u.windU);
    const result = buildToneResult(clampScore(raw), reason);
    if (result.tone !== "good" && reason === t("reasonMild").replace("{temp}", u.temp(feels) + "°")) result.reason = (currentLanguage === "en" ? "Feels like " : "Cảm nhận ") + u.temp(feels) + "°";
    return result;
  }

  function findBestNextHour(forecast, air, type) {
    const start = getCurrentHourIndex(forecast);
    if (start < 0) return "";
    let bestIdx = -1, bestScore = -1;
    for (let i = start; i < Math.min(start + 24, forecast.hourly.time.length); i++) {
      const res = evaluateHourlyActivity(forecast, air, i, type);
      if (isNum(res.score) && res.score >= 60 && res.score > bestScore) { bestScore = res.score; bestIdx = i; }
    }
    if (bestIdx < 0) return "";
    const dt = forecastCivilDate(forecast.hourly.time[bestIdx], forecast);
    return Number.isFinite(dt.getTime()) ? formatHHMM(dt) : "";
  }

  function findLaundryWindowIndex(forecast) {
    const h = forecast.hourly, start = getCurrentHourIndex(forecast);
    if (start < 0) return -1;
    for (let i = start; i < Math.min(start + 24, h.time.length - 2); i++) {
      const firstMs = parseLocal(h.time[i]).getTime();
      const suitable = Number.isFinite(firstMs) && [i, i + 1, i + 2].every(function (j) {
        if (parseLocal(h.time[j]).getTime() !== firstMs + (j - i) * 3600000) return false;
        const code = datum(h.weather_code, j), temp = datum(h.temperature_2m, j);
        return datum(h.is_day, j) === 1 && isNum(temp) && temp >= 20 &&
          bounded(datum(h.precipitation, j), 0, 0.09) && !((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) &&
          bounded(datum(h.relative_humidity_2m, j), 0, 75) && isNum(code) && !adverseActivityCode(code) &&
          bounded(datum(h.precipitation_probability, j), 0, 30) && bounded(datum(h.wind_gusts_10m, j), 0, 39.999) && bounded(datum(h.wind_speed_10m, j), 0, 44.999);
      });
      if (suitable) return i;
    }
    return -1;
  }

  function renderActivitiesOverview() {
    if (!weatherCache || !hasWeatherView) return;
    const { forecast, air } = weatherCache, u = getUnits(), idx = getCurrentHourIndex(forecast);
    const h = forecast.hourly, c = forecast.current, d = forecast.daily, todayIdx = getTodayIndex(forecast);
    const feels = c.apparent_temperature, wind = c.wind_speed_10m, hasAqi = air && isNum(air.us_aqi) && air.us_aqi >= 0;
    const visKm = getVisibilityKm(forecast, idx), uvNow = idx >= 0 ? h.uv_index[idx] : null;
    const rain6Window = futureRainIntervals(forecast, 6);
    const rain6 = rain6Window.indices.map(function (i) { return datum(h.precipitation_probability, i); });
    const hasRain6 = rain6Window.complete && rain6.every(function (v) { return bounded(v, 0, 100); }), pop6 = hasRain6 ? Math.max.apply(null, rain6) : null;
    const pop3 = todayIdx >= 0 ? d.precipitation_probability_max.slice(todayIdx, todayIdx + 3) : [];
    const hasPop3 = pop3.length === 3 && pop3.every(function (v) { return bounded(v, 0, 100); });
    const totals3 = todayIdx >= 0 && Array.isArray(d.precipitation_sum) ? d.precipitation_sum.slice(todayIdx, todayIdx + 3) : [];
    const hasTotals3 = totals3.length === 3 && totals3.every(function (v) { return isNum(v) && v >= 0; });
    const hasCode = isNum(c.weather_code), kind = hasCode ? describeWmo(c.weather_code, toDayState(c.is_day)).kind : null, stormy = kind === "thunder" ? 60 : 0;

    function evalOutdoor(type) {
      const best = findBestNextHour(forecast, air, type), bestLabel = best ? t("bestAt").replace("{time}", best) : "";
      const currentRisk = activityRiskLimit(hasAqi ? air.us_aqi : null, c.wind_gusts_10m, uvNow, c.is_day, c.weather_code, c.precipitation, c.wind_speed_10m, idx >= 0 ? datum(h.visibility, idx) : null, feels, type);
      const hourlyRisk = idx >= 0 ? activityRiskLimit(hasAqi ? air.us_aqi : null, datum(h.wind_gusts_10m, idx), uvNow, datum(h.is_day, idx), datum(h.weather_code, idx), datum(h.precipitation, idx), datum(h.wind_speed_10m, idx), datum(h.visibility, idx), datum(h.apparent_temperature, idx), type) : null;
      if (currentRisk || hourlyRisk) return Object.assign({}, currentRisk && currentRisk.tone === "avoid" ? currentRisk : hourlyRisk && hourlyRisk.tone === "avoid" ? hourlyRisk : currentRisk || hourlyRisk, { best: bestLabel });
      if (isNum(feels) && feels >= 35) return { tone: "caution", status: t("statusCaution"), reason: t("reasonHot").replace("{temp}", u.temp(feels) + "°"), best: bestLabel };
      if (isNum(feels) && feels <= 0) return { tone: "caution", status: t("statusCaution"), reason: t("reasonCold").replace("{temp}", u.temp(feels) + "°"), best: bestLabel };
      if (!hasAqi) return { tone: "missing", status: t("statusUnavailable"), reason: t("reasonNoAqi"), best: "" };
      if (!isNum(feels) || !isNum(wind) || wind < 0 || !hasRain6 || !hasCode || idx < 0 || !isNum(datum(h.wind_gusts_10m, idx)) || datum(h.wind_gusts_10m, idx) < 0 || !isNum(datum(h.precipitation, idx)) || datum(h.precipitation, idx) < 0 || !isNum(datum(h.visibility, idx)) || datum(h.visibility, idx) < 0 || (datum(h.is_day, idx) !== 0 && datum(h.is_day, idx) !== 1) || (datum(h.is_day, idx) === 1 && (!isNum(uvNow) || uvNow < 0))) return { tone: "missing", status: t("statusUnavailable"), reason: t("noData"), best: "" };
      const aqiPen = type === "run" ? Math.max(0, air.us_aqi - 50) * 0.5 : Math.max(0, air.us_aqi - 80) * 0.4;
      const raw = type === "run" ? 100 - Math.abs(feels - 18) * 3 - pop6 * 0.6 - aqiPen - Math.max(0, wind - 20) * 1.2 - stormy
        : type === "cycle" ? 100 - Math.abs(feels - 22) * 2.8 - pop6 * 0.7 - Math.max(0, wind - 24) * 1.5 - aqiPen - stormy
        : 100 - Math.abs(feels - 25) * 3.4 - pop6 * 0.9 - Math.max(0, wind - 18) * 1.4 - aqiPen - stormy;
      const res = buildToneResult(clampScore(raw), pop6 >= 45 ? t("reasonRainy").replace("{percent}", pop6) : air.us_aqi > 100 ? t("reasonAir").replace("{aqi}", air.us_aqi) : t("reasonMild").replace("{temp}", u.temp(feels) + "°"));
      if (res.tone !== "good" && res.reason === t("reasonMild").replace("{temp}", u.temp(feels) + "°")) res.reason = (currentLanguage === "en" ? "Feels like " : "Cảm nhận ") + u.temp(feels) + "°";
      res.best = res.tone !== "good" ? bestLabel : ""; return res;
    }

    const lIdx = findLaundryWindowIndex(forecast), lTime = lIdx >= 0 ? formatHHMM(forecastCivilDate(h.time[lIdx], forecast)) : "";
    const lBest = lTime ? t("bestDryAt").replace("{time}", lTime) : "";
    let laundryRes;
    const laundryNow = activityRiskLimit(null, c.wind_gusts_10m, null, c.is_day, c.weather_code, c.precipitation, c.wind_speed_10m, null, null, "laundry");
    const laundryHour = idx >= 0 ? activityRiskLimit(null, datum(h.wind_gusts_10m, idx), null, datum(h.is_day, idx), datum(h.weather_code, idx), datum(h.precipitation, idx), datum(h.wind_speed_10m, idx), null, null, "laundry") : null;
    const laundryRisk = laundryNow && laundryNow.tone === "avoid" ? laundryNow : laundryHour && laundryHour.tone === "avoid" ? laundryHour : laundryNow || laundryHour;
    if (laundryRisk) laundryRes = Object.assign({}, laundryRisk, { best: lBest });
    else if (c.is_day === 0) laundryRes = { tone: "caution", status: t("statusCaution"), reason: t("reasonNight"), best: lBest };
    else if (isNum(c.temperature_2m) && c.temperature_2m < 20) laundryRes = { tone: "caution", status: t("statusCaution"), reason: t("reasonCool").replace("{temp}", u.temp(20) + "°"), best: lBest };
    else if (c.is_day === 1 && isNum(c.temperature_2m) && c.temperature_2m >= 20 && bounded(c.relative_humidity_2m, 0, 100) && isNum(uvNow) && uvNow >= 0 && hasRain6 && hasCode && idx >= 0 && bounded(datum(h.wind_gusts_10m, idx), 0, 39.999) && bounded(datum(h.wind_speed_10m, idx), 0, 44.999) && bounded(datum(h.precipitation, idx), 0, 0.099)) {
      laundryRes = buildToneResult(clampScore(100 - c.relative_humidity_2m * 0.55 - pop6 * 0.9 - (kind === "clear" ? 0 : 12) + (uvNow > 4 ? 10 : 0)), pop6 >= 40 ? t("reasonRainy").replace("{percent}", pop6) : t("reasonHumid").replace("{humidity}", c.relative_humidity_2m));
      laundryRes.best = laundryRes.tone !== "good" ? lBest : "";
    } else laundryRes = { tone: "missing", status: t("statusUnavailable"), reason: t("noData"), best: lBest };

    let carRes;
    if (adverseActivityCode(c.weather_code)) carRes = { tone: "avoid", status: t("statusAvoid"), reason: adverseCodeReason(c.weather_code), best: "" };
    else if (isNum(c.temperature_2m) && c.temperature_2m <= 0) carRes = { tone: "caution", status: t("statusCaution"), reason: t("reasonFreezing"), best: "" };
    else if (hasPop3 && hasTotals3 && hasCode && isNum(c.precipitation) && c.precipitation >= 0) {
      const m3 = Math.max.apply(null, pop3);
      const rainNow = c.precipitation >= 0.1 || (c.weather_code >= 51 && c.weather_code <= 67) || (c.weather_code >= 80 && c.weather_code <= 82);
      const hasWet3 = totals3.some(function (v) { return v >= 1; });
      const rawScore = clampScore(100 - m3 * 1.1 - (kind === "thunder" ? 20 : 0));
      carRes = buildToneResult(rawScore, m3 <= 30 ? t("reasonLowRain3d") : t("reasonRain3d").replace("{percent}", m3));
      if (rainNow && carRes.tone !== "avoid") {
        carRes = { tone: "caution", status: t("statusCaution"), reason: currentLanguage === "en" ? "Rain currently forecast" : "Hiện có mưa dự báo" };
      } else if (hasWet3 && (carRes.tone === "good" || carRes.tone === "fair")) {
        carRes = { tone: "caution", status: t("statusCaution"), reason: currentLanguage === "en" ? "Rain forecast in the next 3 days" : "Dự báo có mưa trong 3 ngày" };
      }
      carRes.best = "";
    } else if ((isNum(c.precipitation) && c.precipitation >= 0.1) || (isNum(c.weather_code) && ((c.weather_code >= 51 && c.weather_code <= 67) || (c.weather_code >= 80 && c.weather_code <= 82)))) {
      carRes = { tone: "caution", status: t("statusCaution"), reason: currentLanguage === "en" ? "Rain currently forecast" : "Hiện có mưa dự báo", best: "" };
    } else carRes = { tone: "missing", status: t("statusUnavailable"), reason: t("noData"), best: "" };

    // Thông tin dự báo tại điểm, không chấm điểm an toàn cho việc lái xe.
    const driveRes = {
      tone: "missing", status: currentLanguage === "vi" ? "Chỉ dự báo" : "Forecast only",
      reason: visKm === null ? t("reasonNoVis") : t("reasonClearVis").replace("{dist}", fmtNum(u.dist(visKm), 1) + " " + u.distU), best: ""
    };

    activitiesGrid.innerHTML = "";
    [
      { key: "run", name: t("activityRun"), icon: "footprints", res: evalOutdoor("run") },
      { key: "cycle", name: t("activityCycle"), icon: "bike", res: evalOutdoor("cycle") },
      { key: "picnic", name: t("activityPicnic"), icon: "trees", res: evalOutdoor("picnic") },
      { key: "laundry", name: t("activityLaundry"), icon: "shirt", res: laundryRes },
      { key: "carwash", name: t("activityCarWash"), icon: "droplets", res: carRes },
      { key: "drive", name: t("activityDrive"), icon: "car", res: driveRes }
    ].forEach(function (card) {
      const color = toneColor(card.res.tone), btn = document.createElement("button");
      btn.type = "button"; btn.className = "activity-card";
      btn.innerHTML =
        '<span class="activity-top"><i data-lucide="' + card.icon + '" aria-hidden="true"></i><span>' + escapeHtml(card.name) + "</span></span>" +
        '<span class="activity-status-line" style="color:' + color + '"><span class="status-dot" style="background:' + color + '"></span>' + escapeHtml(card.res.status) + "</span>" +
        '<span class="activity-reason tabular">' + escapeHtml(card.res.reason) + "</span>" +
        (card.res.best ? '<span class="activity-best tabular">' + escapeHtml(card.res.best) + "</span>" : "");
      btn.addEventListener("click", function () {
        if (["run", "cycle", "picnic", "laundry"].includes(card.key)) { selectedActivityType = card.key; syncActivityTabs(); }
        try { sessionStorage.setItem("skypulse-selected-activity", card.key); } catch (e) { /* ignore */ }
        navigateTo("#activity-view");
      });
      activitiesGrid.appendChild(btn);
    });

    const missing = [];
    if (!hasAqi) missing.push(t("factorAir"));
    if (visKm === null) missing.push(t("factorVisibility"));
    activitiesNote.hidden = !missing.length;
    if (missing.length) activitiesNote.textContent = t("activityMissing").replace("{factors}", missing.join(" " + t("andWord") + " "));
  }

  function syncActivityTabs() {
    const tabs = realEl("activity-filter-tabs");
    if (!tabs) return;
    Array.from(tabs.querySelectorAll(".tab-btn")).forEach(function (b) {
      const a = b.dataset.activity === selectedActivityType; b.classList.toggle("is-active", a); b.setAttribute("aria-pressed", String(a));
    });
  }

  if (realEl("activity-heatmap")) {
    realEl("activity-heatmap").addEventListener("keydown", function (e) {
      if (!activeHeatmapController) return;
      if (e.key === "ArrowRight") { e.preventDefault(); activeHeatmapController.move(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); activeHeatmapController.move(-1); }
      else if (e.key === "Home") { e.preventDefault(); activeHeatmapController.select(0, true); }
      else if (e.key === "End") { e.preventDefault(); activeHeatmapController.select(activeHeatmapController.count - 1, true); }
    });
  }

  function renderActivityDetailView() {
    if (!realEl("activity-view")) return;
    const heatmap = el("activity-heatmap"), detailPanel = el("activity-hour-detail"), bestBanner = el("activity-best-banner");
    const airNote = el("activity-air-status"), laundryResEl = el("laundry-window-result"), laundryTimeline = el("laundry-timeline"), carwashList = el("carwash-3day-list");
    if (!weatherCache || !weatherCache.forecast) {
      activeHeatmapController = null; bestBanner.textContent = emptyStatusText(); heatmap.innerHTML = ""; detailPanel.innerHTML = "";
      laundryResEl.textContent = "--"; laundryTimeline.textContent = ""; carwashList.innerHTML = ""; return;
    }

    const { forecast, air } = weatherCache, h = forecast.hourly, d = forecast.daily, u = getUnits(), start = getCurrentHourIndex(forecast);
    const airErr = airErrorText(air); airNote.textContent = airErr; airNote.hidden = !airErr;
    if (start < 0) {
      activeHeatmapController = null; bestBanner.textContent = t("noData"); heatmap.innerHTML = "";
      detailPanel.innerHTML = '<p class="metric-sub">' + escapeHtml(t("noData")) + "</p>";
      laundryResEl.textContent = t("noData"); laundryTimeline.textContent = t("laundryRuleShort").replace("{temp}", u.temp(20) + u.tempU);
      carwashList.innerHTML = ""; return;
    }

    const hours = [];
    for (let k = 0; k < 24; k++) {
      const i = start + k; if (i >= h.time.length) break;
      hours.push({
        rawTime: h.time[i], dt: forecastCivilDate(h.time[i], forecast),
        tempC: datum(h.temperature_2m, i), feelsC: datum(h.apparent_temperature, i), pop: datum(h.precipitation_probability, i),
        wind: datum(h.wind_speed_10m, i), hum: datum(h.relative_humidity_2m, i),
        air: getHourlyAir(air, forecast, h.time[i]), eval: evaluateHourlyActivity(forecast, air, i, selectedActivityType)
      });
    }
    markRepeatedCivilHours(hours, forecast);
    hours.forEach(function (hr) {
      hr.hourLabel = Number.isFinite(hr.dt.getTime()) ? pad2(hr.dt.getUTCHours()) + "h" + hr.sup : "--";
      hr.fullTime = Number.isFinite(hr.dt.getTime())
        ? formatHHMM(hr.dt) + hr.sup + (hr.repeated && hr.offsetText ? " (" + hr.offsetText + ")" : "") + " · " + pad2(hr.dt.getUTCDate()) + "/" + pad2(hr.dt.getUTCMonth() + 1) : "--";
    });

    let bestStart = -1, bestLen = 0, bestSum = -1, curStart = -1, curSum = 0;
    hours.forEach(function (hr, idx) {
      if (isNum(hr.eval.score) && hr.eval.score >= 65) {
        if (curStart < 0) { curStart = idx; curSum = 0; }
        curSum += hr.eval.score;
        const len = idx - curStart + 1;
        if (len > bestLen || (len === bestLen && curSum > bestSum)) { bestStart = curStart; bestLen = len; bestSum = curSum; }
      } else curStart = -1;
    });

    if (bestStart >= 0) {
      const sHr = hours[bestStart], eHr = hours[Math.min(hours.length - 1, bestStart + bestLen - 1)];
      const endDt = civilDateAfterHours(eHr.rawTime, forecast, 1);
      const range = formatHHMM(sHr.dt) + sHr.sup + " – " + formatHHMM(endDt);
      const summary = orDash(sHr.tempC, function (v) { return u.temp(v) + u.tempU; }) + " · " + t("tabRain") + " " + orDash(sHr.pop, function (v) { return v + "%"; });
      bestBanner.textContent = "★ " + t("bestWindowTitle").replace("{range}", range).replace("{summary}", summary);
    } else bestBanner.textContent = t("bestWindowNone");

    selectedActivityHour = Math.max(0, Math.min(hours.length - 1, selectedActivityHour));

    function renderDetail() {
      const hr = hours[selectedActivityHour]; if (!hr) return;
      const color = toneColor(hr.eval.tone), badge = isNum(hr.eval.score) ? hr.eval.status + " (" + hr.eval.score + "/100)" : hr.eval.status;
      detailPanel.innerHTML =
        '<div class="hour-detail-head"><span>' + escapeHtml(t("selectedHourLabel")) + ": <strong>" + escapeHtml(hr.fullTime) + '</strong></span><span class="status-pill" style="background:' + color + ";color:" + (hr.eval.tone === "avoid" ? "#fff" : "#0b1526") + '">' + escapeHtml(badge) + "</span></div>" +
        (hr.eval.caution ? '<p class="metric-note">' + escapeHtml(t("cautionNotScored")) + "</p>" : "") +
        '<div class="hour-detail-chips">' +
        '<span class="quick-chip">' + escapeHtml(t("feelsLike")) + " " + escapeHtml(orDash(hr.feelsC, function (v) { return u.temp(v) + u.tempU; })) + "</span>" +
        '<span class="quick-chip">' + escapeHtml(t("tabRain")) + " " + escapeHtml(orDash(hr.pop, function (v) { return v + "%"; })) + "</span>" +
        '<span class="quick-chip">' + escapeHtml(t("tabWind")) + " " + escapeHtml(orDash(hr.wind, function (v) { return fmtNum(u.wind(v), 1) + " " + u.windU; })) + "</span>" +
        '<span class="quick-chip">' + escapeHtml(t("humidityTitle")) + " " + escapeHtml(orDash(hr.hum, function (v) { return v + "%"; })) + "</span>" +
        '<span class="quick-chip">US AQI ' + escapeHtml(hr.air && isNum(hr.air.aqi) && hr.air.aqi >= 0 ? String(Math.round(hr.air.aqi)) : "--") + "</span>" +
        '<span class="quick-chip">PM2.5 ' + escapeHtml(hr.air && isNum(hr.air.pm) && hr.air.pm >= 0 ? fmtNum(hr.air.pm, 1) + " µg/m³" : "--") + "</span></div>";
    }

    function selectHour(idx, shouldFocus) {
      selectedActivityHour = Math.max(0, Math.min(hours.length - 1, idx));
      Array.from(heatmap.children).forEach(function (c, ci) {
        const a = ci === selectedActivityHour;
        c.classList.toggle("is-selected", a); c.setAttribute("aria-selected", String(a)); c.tabIndex = a ? 0 : -1;
      });
      const activeBtn = heatmap.children[selectedActivityHour];
      if (activeBtn && shouldFocus) { activeBtn.focus(); activeBtn.scrollIntoView({ block: "nearest", inline: "nearest" }); }
      renderDetail();
    }
    activeHeatmapController = { count: hours.length, select: selectHour, move: function (delta) { selectHour(selectedActivityHour + delta, true); } };

    heatmap.innerHTML = "";
    hours.forEach(function (hr, idx) {
      const active = idx === selectedActivityHour, btn = document.createElement("button");
      btn.type = "button"; btn.className = "heat-cell" + (active ? " is-selected" : "");
      btn.setAttribute("role", "option"); btn.setAttribute("aria-selected", String(active));
      btn.tabIndex = active ? 0 : -1;
      btn.innerHTML =
        '<span class="heat-hour">' + escapeHtml(hr.hourLabel) + '</span><span class="heat-block tone-' + hr.eval.tone + '">' +
        (isNum(hr.eval.score) ? String(hr.eval.score) : (hr.eval.tone === "avoid" ? "!" : "–")) +
        '</span><span class="heat-temp">' + orDash(hr.tempC, function (v) { return u.temp(v) + "°"; }) + "</span>";
      btn.addEventListener("click", function () { selectHour(idx, false); });
      heatmap.appendChild(btn);
    });
    renderDetail();

    const lIdx = findLaundryWindowIndex(forecast);
    if (lIdx >= 0) {
      const startDt = forecastCivilDate(h.time[lIdx], forecast), endDt = civilDateAfterHours(h.time[lIdx], forecast, 3);
      laundryResEl.textContent = formatHHMM(startDt) + " – " + formatHHMM(endDt) + " (" + pad2(startDt.getUTCDate()) + "/" + pad2(startDt.getUTCMonth() + 1) + ")";
    } else laundryResEl.textContent = t("bestWindowNone");
    laundryTimeline.textContent = t("laundryRuleShort").replace("{temp}", u.temp(20) + u.tempU);

    const todayIdx = getTodayIndex(forecast);
    carwashList.innerHTML = "";
    for (let offset = 0; offset < 3; offset++) {
      const di = todayIdx >= 0 ? todayIdx + offset : offset; if (di >= d.time.length) break;
      const dt = parseLocal(d.time[di]), lbl = offset === 0 ? t("today") : offset === 1 ? t("tomorrow") : dt.toLocaleDateString(getLocale(), { weekday: "short", timeZone: "UTC" });
      const box = document.createElement("div"); box.className = "carwash-day";
      box.innerHTML = "<span>" + escapeHtml(lbl) + "</span>" + iconMarkup(d.weather_code[di], true) + "<strong>" + orDash(d.precipitation_probability_max[di], function (v) { return v + "%"; }) + "</strong>";
      carwashList.appendChild(box);
    }
  }

  if (realEl("activity-filter-tabs")) {
    realEl("activity-filter-tabs").addEventListener("click", function (e) {
      const btn = e.target.closest(".tab-btn"); if (!btn) return;
      selectedActivityType = btn.dataset.activity; syncActivityTabs(); renderActivityDetailView(); renderIcons();
    });
  }

  // ===== Tab 3: Môi trường & Biển =====
  function requestExtra(name, key, loader, maxAgeMs, forceManual) {
    const state = extraStates[name], now = Date.now(), age = now - state.loadedAt;
    if (state.key === key && state.status === "loading") return false;
    if (state.key === key && state.status === "ready" && age >= 0 && age < (forceManual ? MANUAL_COOLDOWN_MS : maxAgeMs)) return false;
    if (state.key === key && state.status === "error" && !forceManual) return false;
    if (state.controller) state.controller.abort();

    const controller = new AbortController(), token = {};
    state.key = key; state.status = "loading"; state.data = null; state.pending = token; state.controller = controller; state.errStatus = null; state.errName = null;
    renderExtraResource(name);
    Promise.resolve().then(function () { return loader(controller.signal); })
      .then(function (data) { if (state.pending !== token) return; state.status = "ready"; state.data = data; state.loadedAt = Date.now(); })
      .catch(function (err) { if (state.pending !== token) return; state.status = "error"; state.data = null; state.errStatus = err.status; state.errName = err.name; })
      .finally(function () { if (state.pending !== token) return; state.pending = null; state.controller = null; renderExtraResource(name); });
    return true;
  }
  function extraErrorText(s) { return t(s.errStatus === 429 ? "errorRateLimit" : s.errName === "TimeoutError" ? "errorTimeout" : "loadFailed"); }

  function renderAir24hScrubber(forecast, air) {
    const wrap = realEl("env-air-24h"), emptyEl = realEl("env-air-24h-empty");
    const readout = realEl("env-air-readout"), svg = realEl("env-air-chart");
    if (!wrap || !emptyEl || !readout || !svg) return;

    wrap.hidden = true; emptyEl.hidden = true;
    if (!air || air._error || !air._hourly || !Array.isArray(air._hourly.time) || !air._timezone || !isNum(air._utcOffset)) {
      if (air && !air._error) { emptyEl.textContent = t("envAir24hMissing"); emptyEl.hidden = false; }
      return;
    }

    const ah = air._hourly;
    const airSrc = { timezone: air._timezone, utc_offset_seconds: air._utcOffset };
    const anchorStr = typeof forecast.current.time === "string" && air._timezone === forecast.timezone
      ? forecast.current.time.slice(0, 13) + ":00"
      : (typeof air.time === "string" ? air.time.slice(0, 13) + ":00" : null);
    const startIdx = anchorStr ? ah.time.findIndex(function (tm) { return typeof tm === "string" && tm >= anchorStr; }) : 0;
    if (startIdx < 0) { emptyEl.textContent = t("envAir24hMissing"); emptyEl.hidden = false; return; }

    const items = [];
    for (let k = 0; k < 24; k++) {
      const i = startIdx + k; if (i >= ah.time.length) break;
      const dt = forecastCivilDate(ah.time[i], airSrc);
      if (!Number.isFinite(dt.getTime())) continue;
      items.push({
        rawTime: ah.time[i], dt: dt,
        aqi: isNum(datum(ah.us_aqi, i)) && ah.us_aqi[i] >= 0 ? ah.us_aqi[i] : null,
        pm25: isNum(datum(ah.pm2_5, i)) && ah.pm2_5[i] >= 0 ? ah.pm2_5[i] : null
      });
    }
    markRepeatedCivilHours(items, airSrc);
    const hasAny = items.some(function (it) { return isNum(it.aqi) || isNum(it.pm25); });
    if (!items.length || !hasAny) { emptyEl.textContent = t("envAir24hMissing"); emptyEl.hidden = false; return; }

    wrap.hidden = false;
    const stepX = 564 / Math.max(1, items.length - 1);
    envAirScrubIdx = Math.max(0, Math.min(items.length - 1, envAirScrubIdx));
    let pts = [];

    function updateReadout(idx) {
      envAirScrubIdx = Math.max(0, Math.min(items.length - 1, idx));
      const p = pts[envAirScrubIdx]; if (!p) return;
      const it = p.it, guide = svg.querySelector(".day-guide"), dot = svg.querySelector(".day-dot");
      if (guide) { guide.setAttribute("x1", p.x.toFixed(1)); guide.setAttribute("x2", p.x.toFixed(1)); }
      if (dot) {
        if (p.y !== null) { dot.setAttribute("cx", p.x.toFixed(1)); dot.setAttribute("cy", p.y.toFixed(1)); dot.setAttribute("visibility", "visible"); }
        else dot.setAttribute("visibility", "hidden");
      }
      const aqiInf = getUsAqiInfo(it.aqi);
      readout.innerHTML =
        "<strong>" + formatHHMM(it.dt) + it.sup + (it.repeated && it.offsetText ? " (" + escapeHtml(it.offsetText) + ")" : "") + " · " + formatShortDate(it.dt) + "</strong>" +
        "<span>US AQI <strong>" + (isNum(it.aqi) ? Math.round(it.aqi) : "--") + "</strong>" + (isNum(it.aqi) ? " (" + escapeHtml(aqiInf.label) + ")" : "") + "</span>" +
        "<span>PM2.5 <strong>" + (isNum(it.pm25) ? fmtNum(it.pm25, 1) + " µg/m³" : "--") + "</strong></span>";
    }

    const vals = items.map(function (it) { return envAirMetric === "aqi" ? it.aqi : it.pm25; });
    const valid = vals.filter(isNum);
    const minV = 0, maxV = valid.length ? Math.max(envAirMetric === "aqi" ? 60 : 20, Math.max.apply(null, valid) * 1.1) : 100;
    pts = items.map(function (it, idx) {
      const v = vals[idx];
      return { x: 18 + idx * stepX, y: isNum(v) ? 80 - ((v - minV) / (maxV - minV)) * 58 : null, it: it, val: v };
    });
    const paths = buildSegmentedPaths(pts, 86, true);
    const strokeC = envAirMetric === "aqi" ? "#4ade80" : "#7dd3fc";
    const fillC = envAirMetric === "aqi" ? "rgba(74, 222, 128, 0.2)" : "rgba(125, 211, 252, 0.2)";
    const ticks = pts.filter(function (_, idx) { return idx === pts.length - 1 || (idx % 4 === 0 && pts.length - 1 - idx >= 2); })
      .map(function (p) { return '<text x="' + p.x.toFixed(1) + '" y="102" text-anchor="middle" font-size="10" fill="rgba(226,238,252,0.7)">' + pad2(p.it.dt.getUTCHours()) + "h" + p.it.sup + "</text>"; }).join("");
    const dots = pts.map(function (p, idx) {
      if (p.y === null) return "";
      const c = envAirMetric === "aqi" ? getUsAqiInfo(p.val).color : "#7dd3fc";
      return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (idx % 3 === 0 ? 3.2 : 2) + '" fill="' + c + '"/>';
    }).join("");

    svg.innerHTML =
      (paths.dArea ? '<path d="' + paths.dArea + '" fill="' + fillC + '"/>' : "") +
      (paths.dLine ? '<path d="' + paths.dLine + '" fill="none" stroke="' + strokeC + '" stroke-width="2.4" stroke-linecap="round"/>' : "") +
      dots + ticks +
      '<line class="day-guide" x1="18" y1="8" x2="18" y2="86" stroke="rgba(255,255,255,0.55)" stroke-dasharray="2 3" stroke-width="1"/>' +
      '<circle class="day-dot" cx="18" cy="40" r="4.8" fill="#fff" stroke="' + strokeC + '" stroke-width="2"/>';

    updateReadout(envAirScrubIdx);
    bindSvgScrubber(svg, items.length, 18, stepX, 600, function (idx) {
      if (idx !== envAirScrubIdx) updateReadout(idx);
    });
    svg.onkeydown = function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); updateReadout(envAirScrubIdx + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); updateReadout(envAirScrubIdx - 1); }
    };
  }

  function renderEnvironmentBase() {
    if (!realEl("environment-view")) return;
    const kpiEl = el("env-air-kpi"), gridEl = el("env-air-grid"), timeEl = el("env-air-time"), statusEl = el("env-air-status");
    const rangeEl = el("env-change-range"), dTempEl = el("env-delta-temp"), dPressEl = el("env-delta-pressure");
    if (!weatherCache || !weatherCache.forecast) {
      kpiEl.textContent = emptyStatusText(); gridEl.innerHTML = ""; timeEl.textContent = ""; statusEl.hidden = true;
      if (realEl("env-air-24h")) realEl("env-air-24h").hidden = true;
      if (realEl("env-air-24h-empty")) realEl("env-air-24h-empty").hidden = true;
      rangeEl.textContent = "--"; dTempEl.textContent = "--"; dPressEl.textContent = "--"; return;
    }
    const { forecast, air } = weatherCache, u = getUnits();
    const aqi = air && isNum(air.us_aqi) && air.us_aqi >= 0 ? air.us_aqi : null, inf = getUsAqiInfo(aqi);
    kpiEl.innerHTML = '<p class="metric-big tabular"><span>' + (aqi !== null ? aqi : "--") + '</span><span class="metric-unit">US AQI</span></p><span class="status-pill" style="background:' + inf.color + ";color:" + (isNum(aqi) && aqi > 300 ? "#fff" : "#0b1526") + '">' + escapeHtml(inf.label) + "</span>";
    const errTxt = airErrorText(air); statusEl.textContent = errTxt; statusEl.hidden = !errTxt;
    renderPollutantGrid(gridEl, air);
    timeEl.textContent = air && typeof air.time === "string" ? formatHHMM(forecastCivilDate(air.time, { timezone: air._timezone, utc_offset_seconds: air._utcOffset })) : "";
    renderAir24hScrubber(forecast, air);

    const start = getCurrentHourIndex(forecast), h = forecast.hourly, i24 = start + 24;
    if (start < 0 || i24 >= h.time.length) { rangeEl.textContent = t("noData"); dTempEl.textContent = "--"; dPressEl.textContent = "--"; return; }
    const startDate = forecastCivilDate(h.time[start], forecast), endDate = forecastCivilDate(h.time[i24], forecast);
    rangeEl.textContent = Number.isFinite(startDate.getTime()) && Number.isFinite(endDate.getTime())
      ? formatHHMM(startDate) + " · " + formatShortDate(startDate) + " → " + formatHHMM(endDate) + " · " + formatShortDate(endDate)
      : t("noData");
    const t0 = datum(h.temperature_2m, start), t1 = datum(h.temperature_2m, i24), p0 = datum(h.pressure_msl, start), p1 = datum(h.pressure_msl, i24);
    function fmtD(val, dec, unit) {
      if (!isNum(val)) return { txt: "--", color: "#94a3b8" };
      const r = Math.round(val * Math.pow(10, dec)) / Math.pow(10, dec), c = Object.is(r, -0) ? 0 : r;
      return { txt: (c > 0 ? "+" : "") + fmtNum(c, dec) + " " + unit + (c > 0 ? " ↑" : c < 0 ? " ↓" : " →"), color: c > 0 ? "#fb923c" : c < 0 ? "#38bdf8" : "#e2e8f0" };
    }
    const dtI = fmtD(isNum(t0) && isNum(t1) ? (u.isMetric ? t1 - t0 : (t1 - t0) * 9 / 5) : null, 1, u.tempU);
    const dpI = fmtD(isNum(p0) && isNum(p1) ? (u.isMetric ? p1 - p0 : (p1 - p0) * 0.02953) : null, u.isMetric ? 1 : 2, u.pressU);
    dTempEl.textContent = dtI.txt; dTempEl.style.color = dtI.color; dPressEl.textContent = dpI.txt; dPressEl.style.color = dpI.color;
  }

  function ensurePollen(force) {
    if (!weatherCache || !placeKey(weatherCache.place)) { renderPollen(); return false; }
    const p = weatherCache.place;
    return requestExtra("pollen", placeKey(p), function (signal) {
      const url = new URL(AIR_URL);
      url.searchParams.set("latitude", p.lat); url.searchParams.set("longitude", p.lon);
      url.searchParams.set("current", POLLEN_FIELDS.map(function (x) { return x[0]; }).join(",")); url.searchParams.set("timezone", "auto");
      return fetchJson(url, signal, 12000);
    }, 30 * 60 * 1000, force);
  }

  function renderPollen() {
    if (!realEl("environment-view")) return;
    const statusEl = el("pollen-status"), barsEl = el("pollen-bars"), updEl = el("pollen-updated"), state = extraStates.pollen;
    barsEl.innerHTML = "";
    if (!weatherCache || !placeKey(weatherCache.place)) { statusEl.textContent = emptyStatusText(); updEl.textContent = ""; return; }
    updEl.textContent = state.loadedAt ? t("updatedAt").replace("{time}", formatClockNow(state.loadedAt)) : "";
    if (state.status === "loading") { statusEl.textContent = t("loadingData"); return; }
    if (state.status === "error") { statusEl.textContent = extraErrorText(state); return; }
    if (state.key !== placeKey(weatherCache.place) || !state.data || !state.data.current) { statusEl.textContent = t("pollenNone"); return; }
    const cur = state.data.current, validF = POLLEN_FIELDS.filter(function (f) { return isNum(cur[f[0]]) && cur[f[0]] >= 0; });
    if (!validF.length) { statusEl.textContent = t("pollenNone"); return; }
    statusEl.textContent = "";
    validF.forEach(function (f) {
      const val = cur[f[0]], color = val < 20 ? "#4ade80" : val < 60 ? "#facc15" : "#fb923c";
      const box = document.createElement("div"); box.className = "pollen-item";
      box.innerHTML = '<div class="pollen-head"><span>' + escapeHtml(t(f[1])) + '</span><strong>' + fmtNum(val, 1) + " " + escapeHtml(t("pollenUnits")) + '</strong></div><div class="bar-track"><div class="bar-fill" style="width:' + Math.max(4, Math.min(100, val)) + "%;background:" + color + '"></div></div>';
      barsEl.appendChild(box);
    });
  }

  const marineFields = "wave_height,wave_period,wave_direction,swell_wave_height,sea_surface_temperature,sea_level_height_msl";
  function marineKey(p) { return p && isNum(p.lat) && isNum(p.lon) ? String(p.lat) + "," + String(p.lon) : null; }
  function marineStorageKey(p) { return "skypulse-marine-v3:" + marineKey(p); }
  function readMarineSnapshot(p) {
    try {
      const v = JSON.parse(sessionStorage.getItem(marineStorageKey(p)) || "null");
      const age = v && Date.now() - v.at;
      if (!v || v.version !== 3 || v.lat !== p.lat || v.lon !== p.lon || !isNum(v.at) || age < 0 || age >= 1800000 || v.days !== 8 || v.fields !== marineFields || !v.data || !v.data.current || !v.data.hourly || !Array.isArray(v.data.hourly.time)) return null;
      if (!marineFields.split(",").every(function (k) { return Array.isArray(v.data.hourly[k]); })) return null;
      return v;
    } catch (e) { return null; }
  }
  function writeMarineSnapshot(p, data) {
    try { sessionStorage.setItem(marineStorageKey(p), JSON.stringify({ version: 3, lat: p.lat, lon: p.lon, days: 8, fields: marineFields, at: Date.now(), data: data })); } catch (e) { /* storage is optional */ }
  }
  function ensureMarine(force) {
    if (!weatherCache || !marineKey(weatherCache.place)) { renderMarine(); return false; }
    const p = weatherCache.place, state = extraStates.marine, key = marineKey(p);
    if (!force && state.key !== key) {
      const saved = readMarineSnapshot(p);
      if (saved) { if (state.controller) state.controller.abort(); state.pending = null; state.controller = null; state.key = key; state.status = "ready"; state.data = saved.data; state.loadedAt = saved.at; state.errStatus = null; state.errName = null; renderExtraResource("marine"); return false; }
    }
    return requestExtra("marine", key, function (signal) {
      const url = new URL(MARINE_URL);
      url.searchParams.set("latitude", p.lat); url.searchParams.set("longitude", p.lon);
      url.searchParams.set("current", marineFields);
      url.searchParams.set("hourly", marineFields);
      url.searchParams.set("forecast_days", "8"); url.searchParams.set("timezone", "auto");
      return fetchJson(url, signal, 12000).then(function (data) {
        if (!data || !data.current || !data.hourly || !Array.isArray(data.hourly.time)) throw new Error("Invalid marine response");
        if (!(signal && signal.aborted)) writeMarineSnapshot(p, data);
        return data;
      });
    }, 30 * 60 * 1000, force);
  }

  function renderMarine() {
    if (!realEl("environment-view")) return;
    const statusEl = el("marine-status"), kpisEl = el("marine-kpis"), updEl = el("marine-updated");
    const box24 = realEl("marine-24h"), readoutEl = realEl("marine-readout"), chartEl = realEl("marine-chart");
    const state = extraStates.marine;
    kpisEl.innerHTML = "";
    if (box24) box24.hidden = true;
    if (chartEl) chartEl.innerHTML = "";

    if (!weatherCache || !placeKey(weatherCache.place)) { statusEl.textContent = emptyStatusText(); updEl.textContent = ""; return; }
    updEl.textContent = state.loadedAt ? t("updatedAt").replace("{time}", formatClockNow(state.loadedAt)) : "";
    if (state.status === "loading") { statusEl.textContent = t("loadingData"); return; }
    if (state.status === "error") { statusEl.textContent = extraErrorText(state); return; }

    const data = state.data, c = data && data.current, h = data && data.hourly;
    if (state.key !== marineKey(weatherCache.place) || !data || !c || !isNum(data.latitude) || !isNum(data.longitude)) { statusEl.textContent = t("marineNoData"); return; }
    const km = haversineKm(weatherCache.place.lat, weatherCache.place.lon, data.latitude, data.longitude);
    if (!isNum(km) || km > 30) { const units = getUnits(); statusEl.textContent = t("marineFar").replace("{limit}", fmtNum(units.dist(30), 1) + " " + units.distU); return; }

    const key = typeof c.time === "string" ? c.time.slice(0, 13) + ":00" : null;
    const start = h && Array.isArray(h.time) && key ? h.time.findIndex(function (time) { return typeof time === "string" && time >= key; }) : -1;
    function curOrHourly(field) {
      if (isNum(c[field])) return c[field];
      return start >= 0 ? datum(h[field], start) : null;
    }

    const waveNow = curOrHourly("wave_height"), swellNow = curOrHourly("swell_wave_height"), periodNow = curOrHourly("wave_period");
    const dirNow = curOrHourly("wave_direction"), sstNow = curOrHourly("sea_surface_temperature"), slNow = curOrHourly("sea_level_height_msl");
    if (![waveNow, swellNow, periodNow, dirNow, sstNow, slNow].some(isNum)) { statusEl.textContent = t("marineNoData"); return; }

    const u = getUnits(), curDt = forecastCivilDate(c.time, data);
    statusEl.textContent = t("marineDist").replace("{dist}", fmtNum(u.dist(km), 1) + " " + u.distU) + (Number.isFinite(curDt.getTime()) ? " · " + formatHHMM(curDt) : " · " + t("marineTimeUnknown"));

    function dirTxt(deg) {
      if (!bounded(deg, 0, 360)) return "--";
      const s = getWindDirectionLabel(deg, true);
      return (s ? s + " (" + Math.round(deg) + "°)" : Math.round(deg) + "°");
    }

    kpisEl.innerHTML =
      '<div class="kpi-box"><span>' + escapeHtml(t("marineWaveLabel")) + "</span><strong>" + (isNum(waveNow) && waveNow >= 0 ? fmtNum(u.length(waveNow), 2) + " " + u.lengthU : "--") + "</strong></div>" +
      '<div class="kpi-box"><span>' + escapeHtml(t("marineSwellLabel")) + "</span><strong>" + (isNum(swellNow) && swellNow >= 0 ? fmtNum(u.length(swellNow), 2) + " " + u.lengthU : "--") + "</strong></div>" +
      '<div class="kpi-box"><span>' + escapeHtml(t("marinePeriodLabel")) + "</span><strong>" + (isNum(periodNow) && periodNow >= 0 ? fmtNum(periodNow, 1) + " " + escapeHtml(t("marineSec")) : "--") + "</strong></div>" +
      '<div class="kpi-box"><span>' + escapeHtml(t("marineDirLabel")) + "</span><strong>" + escapeHtml(dirTxt(dirNow)) + "</strong></div>" +
      '<div class="kpi-box"><span>' + escapeHtml(t("marineWater")) + "</span><strong>" + (isNum(sstNow) ? u.temp(sstNow) + u.tempU : "--") + "</strong></div>" +
      '<div class="kpi-box"><span>' + escapeHtml(t("marineSeaLevel")) + "</span><strong>" + (isNum(slNow) ? (Math.abs(u.length(slNow)) < 0.005 ? "0" : (slNow > 0 ? "+" : "") + fmtNum(u.length(slNow), 2)) + " " + u.lengthU : "--") + "</strong></div>";

    if (start < 0 || !box24 || !readoutEl || !chartEl) return;

    const items = [];
    for (let k = 0; k < 24; k++) {
      const i = start + k; if (i >= h.time.length) break;
      const dt = forecastCivilDate(h.time[i], data);
      if (!Number.isFinite(dt.getTime())) continue;
      const w = datum(h.wave_height, i), sw = datum(h.swell_wave_height, i), per = datum(h.wave_period, i);
      const dir = datum(h.wave_direction, i), sst = datum(h.sea_surface_temperature, i), sl = datum(h.sea_level_height_msl, i);
      items.push({
        rawTime: h.time[i], dt: dt,
        w: isNum(w) && w >= 0 ? u.length(w) : null,
        sw: isNum(sw) && sw >= 0 ? u.length(sw) : null,
        per: isNum(per) && per >= 0 ? per : null,
        dir: bounded(dir, 0, 360) ? dir : null,
        sst: isNum(sst) ? sst : null,
        sl: isNum(sl) ? u.length(sl) : null
      });
    }
    markRepeatedCivilHours(items, data);
    if (!items.length) return;

    box24.hidden = false;
    const stepX = 564 / Math.max(1, items.length - 1);
    envMarineScrubIdx = Math.max(0, Math.min(items.length - 1, envMarineScrubIdx));
    let pts = [];

    function updateReadout(idx) {
      envMarineScrubIdx = Math.max(0, Math.min(items.length - 1, idx));
      const p = pts[envMarineScrubIdx]; if (!p) return;
      const it = p.it, guide = chartEl.querySelector(".day-guide"), dot = chartEl.querySelector(".day-dot");
      if (guide) { guide.setAttribute("x1", p.x.toFixed(1)); guide.setAttribute("x2", p.x.toFixed(1)); }
      if (dot) {
        if (p.y !== null) { dot.setAttribute("cx", p.x.toFixed(1)); dot.setAttribute("cy", p.y.toFixed(1)); dot.setAttribute("visibility", "visible"); }
        else dot.setAttribute("visibility", "hidden");
      }
      readoutEl.innerHTML =
        "<strong>" + formatHHMM(it.dt) + it.sup + (it.repeated && it.offsetText ? " (" + escapeHtml(it.offsetText) + ")" : "") + " · " + formatShortDate(it.dt) + "</strong>" +
        "<span>" + escapeHtml(t("marineWaveLabel")) + " <strong>" + (isNum(it.w) ? fmtNum(it.w, 2) + " " + u.lengthU : "--") + "</strong></span>" +
        "<span>" + escapeHtml(t("marineSwellLabel")) + " <strong>" + (isNum(it.sw) ? fmtNum(it.sw, 2) + " " + u.lengthU : "--") + "</strong></span>" +
        "<span>" + escapeHtml(t("marinePeriodLabel")) + " <strong>" + (isNum(it.per) ? fmtNum(it.per, 1) + " " + escapeHtml(t("marineSec")) : "--") + "</strong></span>" +
        "<span>" + escapeHtml(t("marineDirLabel")) + " <strong>" + escapeHtml(dirTxt(it.dir)) + "</strong></span>" +
        "<span>" + escapeHtml(t("marineWater")) + " <strong>" + (isNum(it.sst) ? u.temp(it.sst) + u.tempU : "--") + "</strong></span>" +
        "<span>" + escapeHtml(t("marineSeaLevel")) + " <strong>" + (isNum(it.sl) ? (Math.abs(it.sl) < 0.005 ? "0" : (it.sl > 0 ? "+" : "") + fmtNum(it.sl, 2)) + " " + u.lengthU : "--") + "</strong></span>";
    }

    if (envMarineMetric === "waves") {
      const allVals = items.reduce(function (arr, it) { if (isNum(it.w)) arr.push(it.w); if (isNum(it.sw)) arr.push(it.sw); return arr; }, []);
      const maxW = Math.max(u.isMetric ? 0.5 : 1.5, allVals.length ? Math.max.apply(null, allVals) * 1.15 : 1);
      pts = items.map(function (it, idx) {
        return { x: 18 + idx * stepX, y: isNum(it.w) ? 84 - (it.w / maxW) * 64 : null, it: it };
      });
      const swellPts = items.map(function (it, idx) {
        return isNum(it.sw) ? { x: 18 + idx * stepX, y: 84 - (it.sw / maxW) * 64 } : null;
      });
      const pWave = buildSegmentedPaths(pts, 90, true);
      const pSwell = buildSegmentedPaths(swellPts, 90, true);
      const ticks = pts.filter(function (_, idx) { return idx === pts.length - 1 || (idx % 4 === 0 && pts.length - 1 - idx >= 2); })
        .map(function (p) { return '<text x="' + p.x.toFixed(1) + '" y="106" text-anchor="middle" font-size="10" fill="rgba(226,238,252,0.7)">' + pad2(p.it.dt.getUTCHours()) + "h" + p.it.sup + "</text>"; }).join("");
      chartEl.innerHTML =
        '<defs><linearGradient id="waveGrad24" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.34"/><stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/></linearGradient></defs>' +
        (pWave.dArea ? '<path d="' + pWave.dArea + '" fill="url(#waveGrad24)"/>' : "") +
        (pSwell.dLine ? '<path d="' + pSwell.dLine + '" fill="none" stroke="#2dd4bf" stroke-width="1.8" stroke-dasharray="4 3" stroke-linecap="round"/>' : "") +
        (pWave.dLine ? '<path d="' + pWave.dLine + '" fill="none" stroke="#7dd3fc" stroke-width="2.4" stroke-linecap="round"/>' : "") +
        pWave.isolatedDots.map(function (p) { return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="3" fill="#7dd3fc"/>'; }).join("") +
        pSwell.isolatedDots.map(function (p) { return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="3" fill="#2dd4bf"/>'; }).join("") +
        ticks +
        '<line class="day-guide" x1="18" y1="8" x2="18" y2="90" stroke="rgba(255,255,255,0.55)" stroke-dasharray="2 3" stroke-width="1"/>' +
        '<circle class="day-dot" cx="18" cy="40" r="4.8" fill="#fff" stroke="#7dd3fc" stroke-width="2"/>';
    } else {
      const levels = items.map(function (it) { return it.sl; }).filter(isNum);
      const minL = levels.length ? Math.min(0, Math.min.apply(null, levels)) : -1;
      const maxL = levels.length ? Math.max(0, Math.max.apply(null, levels)) : 1;
      const span = Math.max(0.2, maxL - minL);
      const zeroY = 84 - ((0 - minL) / span) * 64;
      pts = items.map(function (it, idx) {
        return { x: 18 + idx * stepX, y: isNum(it.sl) ? 84 - ((it.sl - minL) / span) * 64 : null, it: it };
      });
      const pLvl = buildSegmentedPaths(pts, 90, true);
      const ticks = pts.filter(function (_, idx) { return idx === pts.length - 1 || (idx % 4 === 0 && pts.length - 1 - idx >= 2); })
        .map(function (p) { return '<text x="' + p.x.toFixed(1) + '" y="106" text-anchor="middle" font-size="10" fill="rgba(226,238,252,0.7)">' + pad2(p.it.dt.getUTCHours()) + "h" + p.it.sup + "</text>"; }).join("");
      chartEl.innerHTML =
        '<line x1="18" x2="582" y1="' + zeroY.toFixed(1) + '" y2="' + zeroY.toFixed(1) + '" stroke="rgba(255,255,255,0.22)" stroke-dasharray="3 3" stroke-width="1"/>' +
        (pLvl.dArea ? '<path d="' + pLvl.dArea + '" fill="rgba(45,212,191,0.2)"/>' : "") +
        (pLvl.dLine ? '<path d="' + pLvl.dLine + '" fill="none" stroke="#2dd4bf" stroke-width="2.4" stroke-linecap="round"/>' : "") +
        pLvl.isolatedDots.map(function (p) { return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="3" fill="#2dd4bf"/>'; }).join("") +
        ticks +
        '<line class="day-guide" x1="18" y1="8" x2="18" y2="90" stroke="rgba(255,255,255,0.55)" stroke-dasharray="2 3" stroke-width="1"/>' +
        '<circle class="day-dot" cx="18" cy="40" r="4.8" fill="#fff" stroke="#2dd4bf" stroke-width="2"/>';
    }

    updateReadout(envMarineScrubIdx);
    bindSvgScrubber(chartEl, items.length, 18, stepX, 600, function (idx) {
      if (idx !== envMarineScrubIdx) updateReadout(idx);
    });
    chartEl.onkeydown = function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); updateReadout(envMarineScrubIdx + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); updateReadout(envMarineScrubIdx - 1); }
    };
  }

  // ===== Tab 4: Bầu trời đêm, Cực quang & Địa từ Kp =====
  function starScoreForHour(h, i, moonIllum) {
    const total = datum(h.cloud_cover, i), low = datum(h.cloud_cover_low, i), mid = datum(h.cloud_cover_mid, i), high = datum(h.cloud_cover_high, i);
    const hum = datum(h.relative_humidity_2m, i), vis = datum(h.visibility, i), day = datum(h.is_day, i);
    if (day !== 0 || ![total, low, mid, high, hum, moonIllum].every(function (v) { return bounded(v, 0, 100); }) || !isNum(vis) || vis < 0) return null;
    const score = clampScore(100 - total * 0.35 - low * 0.2 - mid * 0.12 - high * 0.08 - Math.max(0, hum - 70) * 0.35 - Math.max(0, 10 - vis / 1000) * 2 - moonIllum * 0.1);
    const code = datum(h.weather_code, i), rain = datum(h.precipitation, i);
    if (!isNum(code) || !isNum(rain) || rain < 0) return null;
    const limit = vis < 2000 || [45,48].includes(code) || (isNum(code) && ((code >= 51 && code <= 86) || (code >= 95 && code <= 99))) || (isNum(rain) && rain >= 0.1) ? 20 : 100;
    return Math.min(score, Math.round(100 - total * 0.8), limit);
  }

  function renderNightViewLocal() {
    if (!realEl("night-view")) return;
    const timelineEl = el("night-timeline"), dawnEl = el("photo-dawn-window"), duskEl = el("photo-dusk-window");
    const cloudsEl = el("photo-sunset-clouds"), scoreBadge = el("photo-score-badge");
    const photoCtx = document.querySelector('#night-view [data-i18n="photoCloudContext"]');
    if (!weatherCache || !weatherCache.forecast) {
      timelineEl.innerHTML = '<p class="metric-sub">' + escapeHtml(emptyStatusText()) + "</p>";
      dawnEl.textContent = "--"; duskEl.textContent = "--"; el("night-sunrise").textContent = "--"; el("night-sunset").textContent = "--"; cloudsEl.innerHTML = ""; scoreBadge.hidden = true;
      if (photoCtx) photoCtx.hidden = true;
      return;
    }

    const { forecast } = weatherCache, c = forecast.current, d = forecast.daily, h = forecast.hourly, u = getUnits();
    const todayIdx = getTodayIndex(forecast), start = getCurrentHourIndex(forecast);

    const sun = solarDayInfo(forecast, todayIdx), riseRaw = sun.sunrise, setRaw = sun.sunset;
    const localNow = forecastCivilDate(c.time, forecast), referenceDay = Number.isFinite(localNow.getTime()) ? localNow.toISOString().slice(0, 10) : null;
    const riseCivil = forecastCivilDate(riseRaw, forecast), setCivil = forecastCivilDate(setRaw, forecast);
    el("night-sunrise").textContent = sunTimeWithDate(riseCivil, referenceDay);
    el("night-sunset").textContent = sunTimeWithDate(setCivil, referenceDay);
    dawnEl.textContent = sunWindowText(riseRaw, forecast, referenceDay);
    duskEl.textContent = sunWindowText(setRaw, forecast, referenceDay);

    cloudsEl.innerHTML = ""; scoreBadge.hidden = true;
    if (photoCtx) photoCtx.hidden = true;
    const setDate = parseLocal(setRaw);
    if (Number.isFinite(setDate.getTime()) && Number.isFinite(setCivil.getTime())) {
      let nearest = -1, bestDiff = Infinity;
      h.time.forEach(function (time, idx) { const diff = Math.abs(parseLocal(time).getTime() - setDate.getTime()); if (Number.isFinite(diff) && diff < bestDiff) { bestDiff = diff; nearest = idx; } });
      if (nearest >= 0 && bestDiff <= 30 * 60000) {
        if (photoCtx) photoCtx.hidden = false;
        const low = datum(h.cloud_cover_low, nearest), mid = datum(h.cloud_cover_mid, nearest), high = datum(h.cloud_cover_high, nearest), hum = datum(h.relative_humidity_2m, nearest);
        [[t("cloudLow"), low], [t("cloudMid"), mid], [t("cloudHigh"), high]].forEach(function (pair) {
          const val = bounded(pair[1], 0, 100) ? Math.round(pair[1]) : null, box = document.createElement("div"); box.className = "cloud-layer-box";
          box.innerHTML = "<span><em>" + escapeHtml(pair[0]) + "</em><strong>" + (val !== null ? val + "%" : "--") + '</strong></span><div class="bar-track"><div class="bar-fill bar-cloud" style="width:' + (val || 0) + '%"></div></div>';
          cloudsEl.appendChild(box);
        });
        if ([low, mid, high, hum, datum(h.cloud_cover, nearest)].every(function (v) { return bounded(v, 0, 100); }) && isNum(datum(h.weather_code, nearest)) && isNum(datum(h.precipitation, nearest)) && datum(h.precipitation, nearest) >= 0 && isNum(datum(h.visibility, nearest)) && datum(h.visibility, nearest) >= 0) {
          const sc0 = clampScore(100 - low * 0.45 - Math.abs(mid - 50) * 0.4 - Math.abs(high - 50) * 0.4 - Math.max(0, hum - 70) * 0.35);
          const code = datum(h.weather_code, nearest), rain = datum(h.precipitation, nearest), vis = datum(h.visibility, nearest), total = datum(h.cloud_cover, nearest);
          const adverse = [45,48].includes(code) || (isNum(code) && code >= 51) || (isNum(rain) && rain >= 0.1) || (isNum(vis) && vis < 2000) || (bounded(total, 90, 100));
          const sc = adverse ? Math.min(sc0, 20) : sc0;
          scoreBadge.textContent = sc + "/100"; scoreBadge.style.background = sc >= 70 ? "#4ade80" : sc >= 45 ? "#facc15" : "#fb923c"; scoreBadge.style.color = "#0b1526"; scoreBadge.hidden = false;
        }
      }
    }

    timelineEl.innerHTML = "";
    if (start < 0) { timelineEl.innerHTML = '<p class="metric-sub">' + escapeHtml(t("noData")) + "</p>"; }
    else {
      const nowDate = parseLocal(c.time);
      const moonIllum = isNum(forecast.utc_offset_seconds) && Number.isFinite(nowDate.getTime()) ? getMoonPhase(new Date(nowDate.getTime() - forecast.utc_offset_seconds * 1000)).illumination : null;
      const nightItems = [];
      for (let i = start; i < Math.min(start + 24, h.time.length); i++) {
        const dt = forecastCivilDate(h.time[i], forecast);
        if (Number.isFinite(dt.getTime())) nightItems.push({ i: i, rawTime: h.time[i], dt: dt });
      }
      markRepeatedCivilHours(nightItems, forecast);
      let count = 0;
      nightItems.forEach(function (ni) {
        const i = ni.i, dayVal = datum(h.is_day, i), isNight = dayVal === 0;
        if (stargazingFilter === "night" && !isNight) return;
        const tc = datum(h.cloud_cover, i), low = datum(h.cloud_cover_low, i), mid = datum(h.cloud_cover_mid, i), high = datum(h.cloud_cover_high, i), vis = datum(h.visibility, i);
        const sc = isNight ? starScoreForHour(h, i, moonIllum) : null, color = !isNum(sc) ? "#94a3b8" : sc >= 70 ? "#4ade80" : sc >= 45 ? "#facc15" : "#fb923c";
        const dayStatusLabel = isNum(sc) ? sc + "/100" : (dayVal === 0 ? "--" : dayVal === 1 ? t("nightHourDay") : t("noData"));
        const card = document.createElement("div"); card.className = "strip-card"; card.setAttribute("role", "listitem");
        card.innerHTML =
          '<div class="strip-card-head"><span>' + formatHHMM(ni.dt) + ni.sup + '</span><span style="color:' + color + '">' + escapeHtml(dayStatusLabel) + "</span></div>" +
          (ni.repeated && ni.offsetText ? '<span class="strip-card-meta">' + escapeHtml(ni.offsetText) + "</span>" : "") +
          '<div class="bar-track"><div class="bar-fill bar-cloud" style="width:' + (bounded(tc, 0, 100) ? Math.round(tc) : 0) + '%"></div></div>' +
          '<span class="strip-card-meta">' + escapeHtml(t("cloudTotal")) + ": " + (bounded(tc, 0, 100) ? Math.round(tc) + "%" : "--") + "</span>" +
          '<span class="strip-card-meta">' + escapeHtml(t("cloudLow")) + "/" + escapeHtml(t("cloudMid")) + "/" + escapeHtml(t("cloudHigh")) + ": " + (bounded(low, 0, 100) ? Math.round(low) : "–") + "/" + (bounded(mid, 0, 100) ? Math.round(mid) : "–") + "/" + (bounded(high, 0, 100) ? Math.round(high) : "–") + "%</span>" +
          '<span class="strip-card-meta">' + escapeHtml(t("visibilityTitle")) + ": " + (isNum(vis) && vis >= 0 ? fmtNum(u.dist(vis / 1000), 1) + " " + u.distU : "--") + "</span>";
        timelineEl.appendChild(card); count++;
      });
      if (!count) timelineEl.innerHTML = '<p class="metric-sub">' + escapeHtml(t("noNightHours")) + "</p>";
    }

    const md = typeof c.time === "string" ? c.time.slice(5, 10) : "", mActive = (md >= "07-17" && md <= "08-24") || (md >= "12-04" && md <= "12-17");
    const mBadge = el("cal-meteor-badge"); mBadge.textContent = t(mActive ? "meteorActive" : "meteorInactive"); mBadge.style.background = mActive ? "#4ade80" : "#94a3b8"; mBadge.style.color = "#0b1526";
    el("cal-meteor-dates").textContent = t("meteorDates");
    const todayUtc = new Date().toISOString().slice(0, 10);
    const upcoming = [["2027-02-06", "eclipseAnnular"], ["2027-02-20", "eclipsePenumbral"], ["2027-07-18", "eclipsePenumbral"], ["2027-08-02", "eclipseTotal"], ["2027-08-17", "eclipsePenumbral"]].filter(function (ev) { return ev[0] >= todayUtc; });
    const ecEl = el("cal-eclipse-list"); ecEl.innerHTML = "";
    if (!upcoming.length) ecEl.innerHTML = '<span class="metric-sub">' + escapeHtml(t("eclipseExpired")) + "</span>";
    else upcoming.forEach(function (ev) { const ch = document.createElement("span"); ch.className = "eclipse-chip"; ch.textContent = ev[0] + " · " + t(ev[1]); ecEl.appendChild(ch); });
  }

  if (realEl("stargazing-filter")) {
    realEl("stargazing-filter").addEventListener("click", function (e) {
      const btn = e.target.closest(".tab-btn"); if (!btn) return;
      stargazingFilter = btn.dataset.filter;
      Array.from(realEl("stargazing-filter").querySelectorAll(".tab-btn")).forEach(function (b) { const a = b === btn; b.classList.toggle("is-active", a); b.setAttribute("aria-pressed", String(a)); });
      renderNightViewLocal();
    });
  }

  async function fetchAuroraData(force) {
    const now = Date.now(), maxAge = force ? MANUAL_COOLDOWN_MS : AURORA_CACHE_MS;
    if (auroraCache && now - auroraCache.loadedAt >= 0 && now - auroraCache.loadedAt < maxAge) return auroraCache.data;
    if (auroraFetchPromise) return auroraFetchPromise;
    auroraFetchPromise = (async function () {
      const data = await fetchJson(AURORA_URL, null, 12000);
      if (!data || !Array.isArray(data.coordinates) || !data.coordinates.length) throw new Error("Invalid aurora payload");
      auroraCache = { data: data, loadedAt: Date.now() }; return data;
    })();
    try { return await auroraFetchPromise; } finally { auroraFetchPromise = null; }
  }
  function findAuroraPoint(data, lat, lon) {
    if (!data || !Array.isArray(data.coordinates) || !isNum(lat) || !isNum(lon)) return null;
    const gLat = Math.round(lat), gLon = ((Math.round(lon) % 360) + 360) % 360;
    for (let i = 0; i < data.coordinates.length; i++) {
      const pt = data.coordinates[i];
      if (Array.isArray(pt) && pt[0] === gLon && pt[1] === gLat && isNum(pt[2]) && pt[2] >= 0 && pt[2] <= 100) {
        return { value: pt[2], observationTime: data["Observation Time"], forecastTime: data["Forecast Time"] };
      }
    }
    return null;
  }
  function formatUtcShort(iso) { const ms = Date.parse(iso); return Number.isFinite(ms) ? new Date(ms).toISOString().slice(11, 16) + " UTC" : "--"; }
  function formatLocalFromUtc(iso) {
    const tz = weatherCache && weatherCache.forecast && weatherCache.forecast.timezone, ms = Date.parse(iso);
    if (!tz || !Number.isFinite(ms) || typeof Intl === "undefined") return "";
    try { return new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(ms)); } catch (e) { return ""; }
  }
  function isAuroraStale(pt) {
    const now = Date.now(), obs = Date.parse(pt.observationTime), fc = Date.parse(pt.forecastTime);
    return !Number.isFinite(obs) || !Number.isFinite(fc) || obs < now - 3 * 3600000 || obs > now + 600000 || fc < now || fc > now + 3 * 3600000;
  }
  function getAuroraForecastSky(pt) {
    if (!pt || !weatherCache || !weatherCache.forecast) return null;
    const f = weatherCache.forecast, h = f.hourly, ms = Date.parse(pt.forecastTime);
    if (!Number.isFinite(ms) || !isNum(f.utc_offset_seconds) || !h || !Array.isArray(h.time)) return null;
    const targetLocal = ms + f.utc_offset_seconds * 1000;
    let bestIdx = -1, bestDiff = Infinity;
    h.time.forEach(function (val, idx) { const diff = Math.abs(parseLocal(val).getTime() - targetLocal); if (Number.isFinite(diff) && diff < bestDiff) { bestDiff = diff; bestIdx = idx; } });
    return bestIdx < 0 || bestDiff > 30 * 60000 ? null : { isDay: h.is_day[bestIdx], cloud: h.cloud_cover[bestIdx] };
  }
  function renderAurora() {
    if (!realEl("night-view")) return;
    const statusEl = el("night-aurora-status"), valEl = el("night-aurora-value"), barEl = el("night-aurora-bar");
    const fcEl = el("night-aurora-forecast-time"), obsEl = el("night-aurora-observation-time"), fcSkyEl = el("night-aurora-forecast-weather");
    el("aurora-updated").textContent = auroraCache ? t("updatedAt").replace("{time}", formatClockNow(auroraCache.loadedAt)) : "";
    valEl.textContent = "--"; barEl.style.width = "0%"; fcEl.textContent = "--"; obsEl.textContent = "--"; fcSkyEl.textContent = "--";
    if (auroraViewState.status === "loading") { statusEl.textContent = t("auroraLoading"); statusEl.style.background = "#94a3b8"; statusEl.style.color = "#0b1526"; }
    else if (auroraViewState.status === "error") { statusEl.textContent = t(auroraViewState.errorStatus === 429 ? "auroraRate" : auroraViewState.errorName === "TimeoutError" ? "auroraTimeout" : "auroraError"); statusEl.style.background = "#f87171"; statusEl.style.color = "#fff"; }
    else if (auroraViewState.status === "ready" && auroraViewState.point) {
      const pt = auroraViewState.point, stale = isAuroraStale(pt);
      statusEl.textContent = t(stale ? "auroraStale" : "auroraReady"); statusEl.style.background = stale ? "#fb923c" : "#4ade80"; statusEl.style.color = "#0b1526";
      valEl.textContent = pt.value + "%"; barEl.style.width = pt.value + "%";
      const lFc = formatLocalFromUtc(pt.forecastTime);
      fcEl.textContent = (lFc ? lFc + " · " : "") + formatUtcShort(pt.forecastTime); obsEl.textContent = formatUtcShort(pt.observationTime);
      const sky = getAuroraForecastSky(pt);
      fcSkyEl.textContent = sky ? (sky.isDay === 1 ? t("nightHourDay") : sky.isDay === 0 ? t("nightHourNight") : t("noData")) + " · " + t("cloudTitle") + " " + (bounded(sky.cloud, 0, 100) ? Math.round(sky.cloud) + "%" : t("noData")) : t("noData");
    } else { statusEl.textContent = t(weatherStatus === "loading" ? "loadingData" : "auroraNoLocation"); statusEl.style.background = "#94a3b8"; statusEl.style.color = "#0b1526"; }
  }
  async function loadAurora(force) {
    const myId = ++auroraRequestId;
    if (!weatherCache || !weatherCache.place) { auroraViewState = { status: "noLocation", point: null }; renderAurora(); return; }
    const { lat, lon } = weatherCache.place; auroraLocationKey = placeKey(weatherCache.place);
    auroraViewState = { status: "loading", point: null }; renderAurora();
    try {
      const data = await fetchAuroraData(force); if (myId !== auroraRequestId) return;
      const pt = findAuroraPoint(data, lat, lon); if (!pt) throw new Error("Missing point");
      auroraViewState = { status: "ready", point: pt };
    } catch (err) { if (myId !== auroraRequestId) return; auroraViewState = { status: "error", point: null, errorStatus: err.status, errorName: err.name }; }
    renderAurora();
  }

  function ensureKp(force) { return requestExtra("kp", "global", function (signal) { return fetchJson(KP_URL, signal, 12000); }, 5 * 60 * 1000, force); }
  function renderKp() {
    if (!realEl("night-view")) return;
    const valEl = el("kp-value"), badgeEl = el("kp-badge"), scaleEl = el("kp-scale"), timeEl = el("kp-time"), state = extraStates.kp;
    el("kp-updated").textContent = state.loadedAt ? t("updatedAt").replace("{time}", formatClockNow(state.loadedAt)) : "";
    valEl.textContent = "--"; timeEl.textContent = "--";
    function drawScale(kp) {
      let html = ""; const filled = isNum(kp) ? Math.floor(kp) : 0;
      for (let s = 1; s <= 9; s++) html += '<div class="kp-seg ' + (s <= 3 ? "kp-calm" : s === 4 ? "kp-active" : s <= 6 ? "kp-storm" : "kp-severe") + (s <= filled ? " is-filled" : (s === 1 && kp > 0 && kp < 1 ? " is-partial" : "")) + '">' + s + "</div>";
      scaleEl.innerHTML = html;
    }
    if (state.status === "loading") { badgeEl.textContent = t("loadingData"); badgeEl.style.background = "#94a3b8"; badgeEl.style.color = "#0b1526"; drawScale(0); return; }
    if (state.status === "error") { badgeEl.textContent = extraErrorText(state); badgeEl.style.background = "#f87171"; badgeEl.style.color = "#fff"; drawScale(0); return; }
    const row = Array.isArray(state.data) ? state.data.slice().reverse().find(function (r) { return r && isNum(r.estimated_kp) && r.estimated_kp >= 0 && r.estimated_kp <= 9 && typeof r.time_tag === "string"; }) : null;
    if (!row) { badgeEl.textContent = t("noData"); badgeEl.style.background = "#94a3b8"; badgeEl.style.color = "#0b1526"; drawScale(0); return; }
    const kp = row.estimated_kp, tag = /(?:Z|[+-]\d\d:\d\d)$/.test(row.time_tag) ? row.time_tag : row.time_tag + "Z", ms = Date.parse(tag);
    const stale = !Number.isFinite(ms) || Date.now() - ms > 2 * 3600000 || Date.now() - ms < -600000;
    valEl.textContent = fmtNum(kp, 1); drawScale(kp);
    if (stale) { badgeEl.textContent = t("kpOutdated"); badgeEl.style.background = "#fb923c"; badgeEl.style.color = "#0b1526"; }
    else if (kp >= 5) { badgeEl.textContent = t("kpStorm"); badgeEl.style.background = "#f87171"; badgeEl.style.color = "#fff"; }
    else if (kp >= 4) { badgeEl.textContent = t("kpActive"); badgeEl.style.background = "#facc15"; badgeEl.style.color = "#0b1526"; }
    else { badgeEl.textContent = t("kpCalm"); badgeEl.style.background = "#4ade80"; badgeEl.style.color = "#0b1526"; }
    const lStr = Number.isFinite(ms) ? formatLocalFromUtc(new Date(ms).toISOString()) : "";
    timeEl.textContent = t("kpTime") + ": " + (lStr ? lStr + " · " : "") + formatUtcShort(tag);
  }
  function renderExtraResource(name) { if (name === "pollen") renderPollen(); else if (name === "marine") { renderMarine(); notifyActivity(); } else if (name === "kp") renderKp(); }

  function bindMiniRefresh(btnId, updatedId, fn) {
    const btn = realEl(btnId);
    if (!btn) return;
    btn.addEventListener("click", function () {
      if (btn.disabled) return;
      btn.disabled = true;
      fn(); // Không thông báo đã cập nhật khi không có yêu cầu mới hoặc còn đang tải.
      setTimeout(function () { btn.disabled = false; }, 2500);
    });
  }
  bindMiniRefresh("pollen-refresh", "pollen-updated", function () { return ensurePollen(true); });
  bindMiniRefresh("marine-refresh", "marine-updated", function () { return ensureMarine(true); });
  bindMiniRefresh("kp-refresh", "kp-updated", function () { return ensureKp(true); });
  if (realEl("night-aurora-refresh")) {
    realEl("night-aurora-refresh").addEventListener("click", function () {
      const btn = realEl("night-aurora-refresh"); if (btn.disabled) return;
      btn.disabled = true;
      const age = auroraCache ? Date.now() - auroraCache.loadedAt : -1;
      if (auroraViewState.status !== "loading" && !(auroraViewState.status === "ready" && age >= 0 && age < MANUAL_COOLDOWN_MS)) loadAurora(true);
      setTimeout(function () { btn.disabled = false; }, 2500);
    });
  }
  if (realEl("env-air-tabs")) {
    realEl("env-air-tabs").addEventListener("click", function (e) {
      const btn = e.target.closest("[data-air-metric]"); if (!btn) return;
      envAirMetric = btn.dataset.airMetric;
      Array.from(realEl("env-air-tabs").querySelectorAll(".day-metric-btn")).forEach(function (b) {
        const a = b === btn; b.classList.toggle("is-active", a); b.setAttribute("aria-pressed", String(a));
      });
      if (weatherCache) renderAir24hScrubber(weatherCache.forecast, weatherCache.air);
    });
  }
  if (realEl("marine-metric-tabs")) {
    realEl("marine-metric-tabs").addEventListener("click", function (e) {
      const btn = e.target.closest("[data-marine-metric]"); if (!btn) return;
      envMarineMetric = btn.dataset.marineMetric;
      Array.from(realEl("marine-metric-tabs").querySelectorAll(".day-metric-btn")).forEach(function (b) {
        const a = b === btn; b.classList.toggle("is-active", a); b.setAttribute("aria-pressed", String(a));
      });
      renderMarine();
    });
  }

  // ===== Thành phố & Kiểm tra DST =====
  function renderWorldCities(namesOnly) {
    if (!hasWeatherView || (!worldCitiesCache && !namesOnly)) return;
    const all = worldCitiesCache || WORLD_CITIES.map(function (p) { return { place: p, tempC: null, code: null, isDay: null }; });
    const filtered = worldRegionFilter === "all" ? all : all.filter(function (i) { return i.place.region === worldRegionFilter; });
    const u = getUnits(); worldCitiesGrid.innerHTML = "";
    filtered.forEach(function (item) {
      const wmo = describeWmo(item.code, item.isDay), btn = document.createElement("button");
      btn.type = "button"; btn.className = "city-card" + (weatherCache && isSamePlace(item.place, weatherCache.place) ? " is-current" : "");
      btn.innerHTML = '<span class="city-card-top">' + iconMarkup(item.code, item.isDay) + '<span class="city-card-temp tabular">' + orDash(item.tempC, function (v) { return u.temp(v) + "°"; }) + '</span></span><span class="city-card-name"></span><span class="city-card-desc"></span>';
      const idx = WORLD_CITIES.indexOf(item.place);
      btn.querySelector(".city-card-name").textContent = currentLanguage === "en" && idx >= 0 ? WORLD_CITIES_EN[idx] : item.place.name;
      btn.querySelector(".city-card-desc").textContent = wmo.text;
      btn.addEventListener("click", function () { selectPlaceAndLoad(item.place); });
      worldCitiesGrid.appendChild(btn);
    });
  }
  if (hasWeatherView && realEl("world-region-tabs")) {
    worldRegionTabs.addEventListener("click", function (e) {
      const btn = e.target.closest(".tab-btn"); if (!btn) return;
      worldRegionFilter = btn.dataset.region;
      Array.from(worldRegionTabs.querySelectorAll(".tab-btn")).forEach(function (b) { const a = b === btn; b.classList.toggle("is-active", a); b.setAttribute("aria-pressed", String(a)); });
      renderWorldCities(!worldCitiesCache); renderIcons();
    });
  }

  function updateForecastTimeWarning(forecast) {
    const warning = el("forecast-time-warning");
    let msgKey = null;
    try {
      if (!forecast || !forecast.timezone || !isNum(forecast.utc_offset_seconds) || !forecast.hourly || !Array.isArray(forecast.hourly.time)) throw new Error("Missing tz");
      const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: forecast.timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
      const rawIdx = getCurrentHourIndex(forecast), fromIdx = rawIdx >= 0 ? rawIdx : 0;
      for (let i = fromIdx; i < forecast.hourly.time.length; i++) {
        const local = parseLocal(forecast.hourly.time[i]).getTime(), utc = local - forecast.utc_offset_seconds * 1000, p = {};
        fmt.formatToParts(new Date(utc)).forEach(function (part) { if (part.type !== "literal") p[part.type] = Number(part.value); });
        if (Math.abs(Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - local) > 1000) { msgKey = "timeShiftWarning"; break; }
      }
    } catch (e) { msgKey = "timeUnknownWarning"; }
    warning.hidden = !msgKey; warning.textContent = msgKey ? t(msgKey) : "";
  }

  // ===== Offline Snapshot & Render tổng =====
  const MAX_SNAPSHOT_AGE_MS = 6 * 60 * 60 * 1000;

  function saveOfflineSnapshot() {
    if (!weatherCache || isShowingCachedSnapshot) return;
    try {
      localStorage.setItem(OFFLINE_KEY, JSON.stringify({ place: weatherCache.place, forecast: weatherCache.forecast, air: weatherCache.air, loadedAt: weatherLoadedAt }));
    } catch (e) { /* ignore */ }
  }

  function loadOfflineSnapshot() {
    try {
      const raw = JSON.parse(localStorage.getItem(OFFLINE_KEY));
      if (!raw || !raw.place || !raw.forecast || !raw.forecast.current || typeof raw.forecast.current.time !== "string") return null;
      if (!isNum(raw.loadedAt) || raw.loadedAt <= 0) return null;
      const savedAge = Date.now() - raw.loadedAt;
      const fcLocal = parseLocal(raw.forecast.current.time).getTime();
      const fcUtc = fcLocal - (isNum(raw.forecast.utc_offset_seconds) ? raw.forecast.utc_offset_seconds * 1000 : 0);
      if (savedAge < -5 * 60000 || savedAge > MAX_SNAPSHOT_AGE_MS || !Number.isFinite(fcUtc) || Math.abs(Date.now() - fcUtc) > 12 * 3600000) {
        try { localStorage.removeItem(OFFLINE_KEY); } catch (e) { /* ignore */ }
        return null;
      }
      return raw;
    } catch (e) { return null; }
  }

  function updateOfflineBanner(show, ts, isOfflineReason) {
    const bar = realEl("offline-banner"); if (!bar) return;
    if (!show) { bar.hidden = true; bar.textContent = ""; return; }
    bar.hidden = false;
    const stamp = formatFullDateTime(ts);
    bar.textContent = isOfflineReason ? (ts ? t("offlineBanner").replace("{time}", stamp) : t("offlineOnly")) : t("staleCachedBanner").replace("{time}", stamp);
  }

  window.addEventListener("offline", function () {
    if (hasWeatherView) loadPendingRadar();
    updateOfflineBanner(true, weatherLoadedAt, true);
    notifyActivity();
  });
  window.addEventListener("online", function () {
    if (hasWeatherView) loadPendingRadar();
    if (!isShowingCachedSnapshot) updateOfflineBanner(false);
    if (weatherCache) { retryFailedExtras(); refreshCurrentWeather(true); }
    else {
      Object.keys(extraStates).forEach(function (key) { const st = extraStates[key]; if (st.status === "error" && st.errStatus !== 429) st.status = "idle"; });
      initApp();
    }
    if (hasWeatherView) {
      if (!worldCitiesCache && worldCitiesLazyReady) fetchWorldCities();
      else initWorldCitiesLazy();
      fetchFavoriteTemps();
    }
  });

  function setSavedWeatherStale(stale) { try { if (stale) sessionStorage.setItem("skypulse-weather-stale", "1"); else sessionStorage.removeItem("skypulse-weather-stale"); } catch (e) { /* ignore */ } }
  function savedWeatherWasStale() { try { return sessionStorage.getItem("skypulse-weather-stale") === "1"; } catch (e) { return true; } }

  function updatePlaceLabels() {
    const text = weatherCache && weatherCache.place ? formatPlaceFull(weatherCache.place) : t("noSelectedPlace");
    document.querySelectorAll("[data-place-label]").forEach(function (n) { n.textContent = text; });
  }

  function pageTitleSuffix() {
    if (currentRoute === "#activity-view") return " · " + t("navActivities");
    if (currentRoute === "#environment-view") return " · " + t("navEnvMarine");
    if (currentRoute === "#night-view") return " · " + t("navNightSky");
    return "";
  }

  function refreshCurrentSubViewEmptyState() {
    if (currentRoute === "#activity-view") renderActivityDetailView();
    else if (currentRoute === "#environment-view") { renderEnvironmentBase(); renderPollen(); renderMarine(); }
    else if (currentRoute === "#night-view") { renderMoonSummary(); renderNightViewLocal(); renderAurora(); }
  }

  // Cầu nối chỉ đọc giữa dữ liệu chung và trang Hoạt động.
  const activityListeners = new Set();
  function activityState() {
    return {
      weather: weatherCache,
      weatherStatus: weatherStatus,
      weatherErrorKey: weatherErrorKey,
      loadedAt: weatherLoadedAt,
      stale: isShowingCachedSnapshot || savedWeatherWasStale() || !navigator.onLine,
      units: getUnits(),
      language: currentLanguage,
      marine: extraStates.marine
    };
  }
  function notifyActivity() {
    activityListeners.forEach(function (f) {
      try { f(activityState()); } catch (e) { console.error("Activity render error", e); }
    });
  }
  window.SkyPulseBridge = {
    getState: activityState,
    subscribe: function (f) { activityListeners.add(f); return function () { activityListeners.delete(f); }; },
    ensureMarine: ensureMarine,
    marineKey: marineKey,
    retryWeather: function () {
      if (weatherCache) refreshCurrentWeather(false);
      else initApp();
    },
    helpers: {
      forecastCivilDate: forecastCivilDate,
      civilDateAfterHours: civilDateAfterHours,
      solarEventRaw: solarEventRaw,
      solarDayInfo: solarDayInfo,
      haversineKm: haversineKm,
      evaluateHourlyActivity: evaluateHourlyActivity,
      getHourlyAir: getHourlyAir,
      markRepeatedCivilHours: markRepeatedCivilHours,
      describeWmo: describeWmo,
      getWindDirectionLabel: getWindDirectionLabel,
      formatPlaceFull: formatPlaceFull,
      fmtNum: fmtNum,
      getUvInfo: getUvInfo,
      getUsAqiInfo: getUsAqiInfo,
      getVisDesc: getVisDesc,
      getWindDesc: getWindDesc,
      airErrorText: airErrorText
    }
  };

  function renderAll(keepOpen, updateMap) {
    if (!weatherCache) return;
    if (!isShowingCachedSnapshot) { saveOfflineSnapshot(); if (navigator.onLine) updateOfflineBanner(false); }
    applySkyTheme(); updateForecastTimeWarning(weatherCache.forecast); updatePlaceLabels();

    const u = getUnits(), cur = weatherCache.forecast.current;
    document.title = orDash(cur.temperature_2m, function (v) { return u.temp(v) + u.tempU; }) + " · " + getPlaceName(weatherCache.place) + pageTitleSuffix() + " — SkyPulse";
    favoriteTempsCache.set(placeKey(weatherCache.place), { tempC: cur.temperature_2m, code: cur.weather_code, isDay: toDayState(cur.is_day) });
    if (isBgVideoEnabled) setBgVideoSource(getWeatherVideo(cur.weather_code, toDayState(cur.is_day)));

    updateFavoriteButtonState(); renderFavoritesBar(); renderMoonSummary();

    if (hasWeatherView) {
      renderCurrentAndAdvice(); renderHourlySection(); renderDetailedMetrics();
      renderDailySection(keepOpen); renderActivitiesOverview();
      if (worldCitiesCache) renderWorldCities();
      if (updateMap !== false || !pendingRadarSrc) renderRadar();
      else if (!navigator.onLine) loadPendingRadar();
    }

    if (currentRoute === "#activity-view") renderActivityDetailView();
    if (currentRoute === "#environment-view") { renderEnvironmentBase(); ensurePollen(false); ensureMarine(false); renderPollen(); renderMarine(); }
    if (currentRoute === "#night-view") {
      renderNightViewLocal();
      if (placeKey(weatherCache.place) !== auroraLocationKey) loadAurora(false); else renderAurora();
      ensureKp(false); renderKp();
    }
    renderIcons(); notifyActivity();
  }

  // ===== Tìm kiếm, Làm mới & GPS =====
  function beginWeatherRequest() {
    if (weatherController) weatherController.abort();
    weatherController = new AbortController();
    const id = ++reqId; isSearching = true; setLoading(true);
    return { id: id, signal: weatherController.signal };
  }
  function finishWeatherRequest(id) {
    if (id !== reqId) return;
    isSearching = false; weatherController = null; setLoading(false);
    if (realEl("refresh-weather-btn")) { refreshWeatherBtn.classList.remove("is-spinning"); refreshWeatherBtn.disabled = false; }
  }
  async function executeSearch(selectedPlace, rawQuery, fromSelection) {
    const previousEmptyStatus = weatherStatus === "error" ? "error" : "idle", previousEmptyError = weatherErrorKey;
    const request = beginWeatherRequest(), myId = request.id;
    function restoreEmptyStatus() {
      if (!weatherCache && myId === reqId) { weatherStatus = previousEmptyStatus; weatherErrorKey = previousEmptyError; refreshCurrentSubViewEmptyState(); notifyActivity(); }
    }
    searchErrorDisplay.hidden = true; alertsExpanded = false;
    if (hasWeatherView) weatherResults.classList.remove("is-skeleton");
    if (!weatherCache) { weatherStatus = "loading"; weatherErrorKey = null; refreshCurrentSubViewEmptyState(); notifyActivity(); }
    let place = selectedPlace, results;
    try {
      if (!place) {
        const q = (rawQuery || "").trim(); if (!q) { restoreEmptyStatus(); return; }
        const places = await searchPlaces(q, request.signal); if (myId !== reqId) return;
        if (cityInput.value.trim() !== q) { restoreEmptyStatus(); return; }
        if (!places.length) { restoreEmptyStatus(); showSearchError("errorNotFound", null, { query: q }); return; }
        if (places.length > 1 || places[0].needsChoice) {
          restoreEmptyStatus();
          if (fromSelection) cityInput.value = q;
          cityInput.focus(); renderDropdown(places, "search"); showSearchError("chooseSearchPlace"); return;
        }
        place = places[0]; cityInput.value = "";
      }
      results = await Promise.all([fetchForecast(place.lat, place.lon, request.signal), fetchAir(place.lat, place.lon, request.signal)]);
      if (myId !== reqId) return;
    } catch (err) {
      if (myId !== reqId) return;
      const errKey = err.code === "geoKeyMissing" ? "errorGeoKeyMissing" : err.provider === "geoapify" && (err.status === 401 || err.status === 403) ? "errorGeoKeyDenied" : err.status === 429 ? (err.service === "geocoding" ? "errorGeocodingRateLimit" : "errorRateLimit") : err.service === "geocoding" ? "errorGeocoding" : err.name === "TimeoutError" ? "errorTimeout" : "errorWeather";
      showSearchError(errKey);
      if (!weatherCache) { weatherStatus = "error"; weatherErrorKey = errKey; refreshCurrentSubViewEmptyState(); notifyActivity(); }
      return;
    } finally { finishWeatherRequest(myId); }

    isShowingCachedSnapshot = false; setSavedWeatherStale(false);
    weatherStatus = "ready"; weatherErrorKey = null;
    envAirScrubIdx = 0; envMarineScrubIdx = 0;
    weatherCache = { place: place, forecast: results[0], air: results[1] }; weatherLoadedAt = Date.now();
    try { localStorage.setItem("skypulse-current-place", JSON.stringify(place)); } catch (e) { /* ignore */ }
    try {
      renderAll(false, true);
      if (hasWeatherView) { weatherResults.classList.add("is-visible"); weatherResults.removeAttribute("aria-hidden"); }
      addRecentLocation(place);
      if (hasWeatherView && !worldCitiesCache) initWorldCitiesLazy();
    } catch (err) { console.error("Render error:", err); showSearchError("errorRender"); }
  }
  searchForm.addEventListener("submit", function (e) {
    e.preventDefault(); clearTimeout(suggestionTimer); if (suggestionController) suggestionController.abort(); hideSuggestions();
    const q = cityInput.value.trim(); if (!chosenLocation && !q) return;
    const p = chosenLocation; chosenLocation = null; executeSearch(p, q);
  });

  async function refreshCurrentWeather(silent) {
    if (!weatherCache || isSearching) return;
    const place = weatherCache.place, request = beginWeatherRequest(), myId = request.id;
    if (realEl("refresh-weather-btn")) { refreshWeatherBtn.classList.add("is-spinning"); refreshWeatherBtn.disabled = true; }
    try {
      const results = await Promise.all([fetchForecast(place.lat, place.lon, request.signal), fetchAir(place.lat, place.lon, request.signal)]);
      if (myId !== reqId) return;
      isShowingCachedSnapshot = false; setSavedWeatherStale(false);
      weatherStatus = "ready"; weatherErrorKey = null;
      weatherCache = { place: place, forecast: results[0], air: results[1] }; weatherLoadedAt = Date.now();
      renderAll(true, false);
      if (activeSearchError && (activeSearchError.source === "initialWeather" || activeSearchError.source === "weatherRefresh")) {
        searchErrorDisplay.hidden = true; activeSearchError = null;
      }
    } catch (err) {
      if (myId === reqId) {
        if (weatherLoadedAt && (Date.now() - weatherLoadedAt > MAX_SNAPSHOT_AGE_MS || Date.now() < weatherLoadedAt - 5 * 60000)) {
          weatherCache = null; weatherLoadedAt = 0; isShowingCachedSnapshot = false; setSavedWeatherStale(false);
          weatherStatus = "error"; weatherErrorKey = "errorRefresh";
          auroraRequestId++; auroraLocationKey = null; auroraViewState = { status: "noLocation", point: null };
          try { localStorage.removeItem(OFFLINE_KEY); } catch (e) { /* ignore */ }
          if (hasWeatherView) { if (radarSection.classList.contains("is-fullscreen")) setRadarFullscreen(false); weatherResults.classList.remove("is-visible"); weatherResults.setAttribute("aria-hidden", "true"); }
          updateOfflineBanner(!navigator.onLine, 0, true);
          applyStaticTranslations(); updatePlaceLabels(); refreshCurrentSubViewEmptyState();
          showSearchError("errorRefresh", initApp); activeSearchError.source = "weatherRefresh";
        } else setSavedWeatherStale(true);
        notifyActivity();
      }
      if (myId === reqId && !silent && weatherCache) {
        showSearchError(err.status === 429 ? "errorRateLimit" : err.name === "TimeoutError" ? "errorTimeout" : "errorRefresh");
        activeSearchError.source = "weatherRefresh";
      }
    } finally { finishWeatherRequest(myId); }
  }
  let lastExtraRecoveryAt = 0;
  function retryFailedExtras() {
    if (!weatherCache || Date.now() - lastExtraRecoveryAt < 15000) return;
    lastExtraRecoveryAt = Date.now();
    if (currentRoute === "#environment-view") {
      if (extraStates.pollen.status === "error" && extraStates.pollen.errStatus !== 429) ensurePollen(true);
      if (extraStates.marine.status === "error" && extraStates.marine.errStatus !== 429) ensureMarine(true);
    } else if (currentRoute === "#activity-view") {
      if (extraStates.marine.status === "error" && extraStates.marine.errStatus !== 429) ensureMarine(true);
    } else if (currentRoute === "#night-view") {
      if (extraStates.kp.status === "error" && extraStates.kp.errStatus !== 429) ensureKp(true);
      if (auroraViewState.status === "error" && auroraViewState.errorStatus !== 429) loadAurora(true);
    }
  }
  if (realEl("refresh-weather-btn")) refreshWeatherBtn.addEventListener("click", function () { if (!weatherCache) { if (!isSearching) initApp(); return; } retryFailedExtras(); refreshCurrentWeather(false); if (hasWeatherView && worldCitiesCache) fetchWorldCities(); });
  setInterval(function () { if (weatherCache && !document.hidden) { if (navigator.onLine && currentRoute === "#environment-view") { ensurePollen(false); ensureMarine(false); } refreshCurrentWeather(true); } }, 10 * 60 * 1000);

  currentLocationBtn.addEventListener("click", function () {
    if (isSearching || currentLocationBtn.disabled) return;
    if (!navigator.geolocation) { showSearchError("errorGpsUnsupported"); return; }
    searchErrorDisplay.hidden = true; hideSuggestions();
    const request = beginWeatherRequest();
    navigator.geolocation.getCurrentPosition(
      async function (pos) {
        let place;
        try { place = await reversePlace(pos.coords.latitude, pos.coords.longitude, request.signal); }
        finally { finishWeatherRequest(request.id); }
        if (request.id === reqId && place) selectPlaceAndLoad(place);
      },
      function (err) {
        if (request.id !== reqId) return;
        finishWeatherRequest(request.id);
        showSearchError(err && err.code === 1 ? "errorGpsDenied" : err && err.code === 3 ? "errorGpsTimeout" : "errorGpsUnavailable");
      },
      { timeout: 10000, maximumAge: 300000 }
    );
  });

  // ===== Điều hướng đa trang, Đơn vị, Ngôn ngữ & Modals =====
  function showRoute(rawHash) {
    if (hasWeatherView && radarSection.classList.contains("is-fullscreen")) setRadarFullscreen(false);
    let target = rawHash || "#weather-view", scrollToMarine = false;
    if (target === "#marine-view") { target = "#environment-view"; scrollToMarine = true; }
    if (!ROUTE_VIEWS.includes(target)) target = "#weather-view";
    currentRoute = target;
    ROUTE_VIEWS.forEach(function (id) { const n = realEl(id.slice(1)); if (n) n.hidden = id !== target; });
    Array.from(primaryNav.querySelectorAll(".nav-tab")).forEach(function (l) {
      if (l.dataset.view === target) l.setAttribute("aria-current", "page"); else l.removeAttribute("aria-current");
    });
    shared.centerActiveNav(primaryNav);
    updatePlaceLabels();
    if (target === "#activity-view") { syncActivityTabs(); renderActivityDetailView(); }
    else if (target === "#environment-view") {
      renderEnvironmentBase(); ensurePollen(false); ensureMarine(false); renderPollen(); renderMarine();
      if (scrollToMarine && realEl("marine-card")) realEl("marine-card").scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (target === "#night-view") {
      renderMoonSummary(); renderNightViewLocal();
      if (weatherCache && placeKey(weatherCache.place) !== auroraLocationKey) loadAurora(false); else renderAurora();
      ensureKp(false); renderKp();
    }
    renderIcons();
    if (!scrollToMarine) window.scrollTo({ top: 0, behavior: "auto" });
  }
  const routeFiles = { "#weather-view": "index.html", "#activity-view": "hoatdong.html", "#environment-view": "moitruong.html", "#night-view": "bautroidem.html" };
  function navigateTo(target) { shared.rememberPageNavigation(); window.location.href = routeFiles[target] || routeFiles["#weather-view"]; }

  function syncUnitButtons() {
    Array.from(unitSegmented.querySelectorAll(".seg-btn")).forEach(function (b) { const a = b.dataset.unit === unitSystem; b.classList.toggle("is-active", a); b.setAttribute("aria-pressed", String(a)); });
  }
  unitSegmented.addEventListener("click", function (e) {
    const btn = e.target.closest(".seg-btn"); if (!btn || btn.dataset.unit === unitSystem) return;
    unitSystem = btn.dataset.unit;
    try { localStorage.setItem("skypulse-unit", unitSystem); } catch (err) { /* ignore */ }
    syncUnitButtons();
    if (weatherCache) renderAll(true, true); else if (hasWeatherView && worldCitiesCache) { renderWorldCities(); renderFavoritesBar(); renderIcons(); }
  });

  function syncLangButtons() {
    Array.from(langSegmented.querySelectorAll(".seg-btn")).forEach(function (b) { const a = b.dataset.lang === currentLanguage; b.classList.toggle("is-active", a); b.setAttribute("aria-pressed", String(a)); });
  }
  function applyStaticTranslations() {
    document.documentElement.lang = currentLanguage;
    if (!weatherCache) {
      const k = currentRoute === "#activity-view" ? "activityPageTitle" : currentRoute === "#environment-view" ? "envPageTitle" : currentRoute === "#night-view" ? "nightSkyTitle" : null;
      document.title = k ? t(k) + " — SkyPulse" : t("pageTitle");
      if (hasWeatherView) el("location").textContent = t("noSelectedPlace");
    }
    document.querySelectorAll("[data-i18n]").forEach(function (n) { const v = t(n.dataset.i18n); if (typeof v === "string") n.textContent = v; });
    ["placeholder", "aria-label", "title"].forEach(function (attr) {
      document.querySelectorAll("[data-i18n-" + attr + "]").forEach(function (n) { n.setAttribute(attr, t(n.getAttribute("data-i18n-" + attr))); });
    });
    if (hasWeatherView) radarExpandBtn.textContent = t(radarSection.classList.contains("is-fullscreen") ? "radarCollapse" : "radarExpand");
    if (activeInfoKey && !infoDialog.hidden) populateInfoDialog(activeInfoKey);
  }
  langSegmented.addEventListener("click", function (e) {
    const btn = e.target.closest(".seg-btn"); if (!btn || btn.dataset.lang === currentLanguage) return;
    setLanguage(btn.dataset.lang); syncLangButtons(); applyStaticTranslations(); updateSearchErrorLanguage();
    if (isShowingCachedSnapshot || !navigator.onLine) updateOfflineBanner(true, weatherLoadedAt, !navigator.onLine);
    if (weatherCache) renderAll(true, false);
    else {
      renderFavoritesBar();
      updatePlaceLabels();
      refreshCurrentSubViewEmptyState();
      if (hasWeatherView && (worldCitiesCache || worldCitiesGrid.querySelector(".city-card"))) renderWorldCities(!worldCitiesCache);
      renderIcons();
      notifyActivity();
    }
  });

  function trapFocus(modalEl, event) {
    if (event.key !== "Tab" || modalEl.hidden) return;
    const f = Array.from(modalEl.querySelectorAll('button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'));
    if (!f.length) return;
    if (event.shiftKey && document.activeElement === f[0]) { event.preventDefault(); f[f.length - 1].focus(); }
    else if (!event.shiftKey && document.activeElement === f[f.length - 1]) { event.preventDefault(); f[0].focus(); }
  }
  function closeSettings() { settingsPanel.hidden = true; settingsBackdrop.hidden = true; settingsButton.setAttribute("aria-expanded", "false"); }
  settingsButton.addEventListener("click", function () {
    const open = settingsPanel.hidden; closeInfoDialog();
    settingsPanel.hidden = !open; settingsBackdrop.hidden = !open; settingsButton.setAttribute("aria-expanded", String(open));
    if (open) settingsClose.focus();
  });
  settingsClose.addEventListener("click", function () { closeSettings(); settingsButton.focus(); });
  settingsBackdrop.addEventListener("click", function () { closeSettings(); settingsButton.focus(); });
  settingsPanel.addEventListener("keydown", function (e) { trapFocus(settingsPanel, e); });

  function populateInfoDialog(key) {
    const entry = INFO_MAP[key]; if (!entry) return;
    infoDialogTitle.textContent = t(entry[0]);
    const bullets = t(entry[1]); infoDialogBody.innerHTML = "";
    (Array.isArray(bullets) ? bullets : [bullets]).forEach(function (line) { const li = document.createElement("li"); li.textContent = line; infoDialogBody.appendChild(li); });
  }
  function openInfoDialog(key, trigger) {
    closeSettings(); activeInfoKey = key; activeInfoTrigger = trigger; populateInfoDialog(key);
    infoDialog.hidden = false; infoBackdrop.hidden = false; infoDialogClose.focus();
  }
  function closeInfoDialog() {
    if (infoDialog.hidden) return;
    infoDialog.hidden = true; infoBackdrop.hidden = true; activeInfoKey = null;
    if (activeInfoTrigger) { activeInfoTrigger.focus(); activeInfoTrigger = null; }
  }
  document.addEventListener("click", function (e) { const btn = e.target.closest("[data-info]"); if (btn) openInfoDialog(btn.dataset.info, btn); });
  infoDialogClose.addEventListener("click", closeInfoDialog);
  infoBackdrop.addEventListener("click", closeInfoDialog);
  infoDialog.addEventListener("keydown", function (e) { trapFocus(infoDialog, e); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (hasWeatherView && radarSection.classList.contains("is-fullscreen")) { setRadarFullscreen(false); radarExpandBtn.focus(); }
    else if (!infoDialog.hidden) closeInfoDialog();
    else if (!settingsPanel.hidden) { closeSettings(); settingsButton.focus(); }
  });

  if (realEl("scroll-top-btn")) {
    scrollTopBtn.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reducedMotionQuery.matches ? "auto" : "smooth" }); });
    window.addEventListener("scroll", function () { scrollTopBtn.hidden = window.scrollY < 320; syncMobileHeader(); }, { passive: true });
  }

  let worldCitiesLazyReady = false;
  function initWorldCitiesLazy() {
    if (!hasWeatherView || worldCitiesLazyReady) return;
    worldCitiesLazyReady = true;
    const sec = realEl("world-cities-section");
    if (!("IntersectionObserver" in window) || !sec) { fetchWorldCities(); return; }
    setTimeout(function () {
      if (worldCitiesCache || worldCitiesLoading) return;
      const obs = new IntersectionObserver(function (entries) { if (entries.some(function (en) { return en.isIntersecting; })) { obs.disconnect(); fetchWorldCities(); } }, { rootMargin: "260px 0px" });
      obs.observe(sec);
    }, 500);
  }

  // ===== Khởi tạo =====
  async function initApp() {
    weatherStatus = "loading"; weatherErrorKey = null;
    showRoute(document.body.dataset.view || "#weather-view");
    syncUnitButtons(); syncLangButtons(); syncThemeButtons(); applySkyTheme(); applyStaticTranslations(); syncMobileHeader();
    renderFavoritesBar(); renderIcons();

    const validPlace = function (p) { return p && isNum(p.lat) && isNum(p.lon); };
    let lastPlace = null;
    try { lastPlace = JSON.parse(localStorage.getItem("skypulse-current-place")); } catch (e) { /* ignore */ }
    const initialPlace = validPlace(lastPlace) ? lastPlace : favoriteLocations.find(validPlace) || recentLocations.find(validPlace) || WORLD_CITIES[0];

    let fromPageNavigation = false;
    try {
      fromPageNavigation = sessionStorage.getItem("skypulse-page-navigation") === "1";
      sessionStorage.removeItem("skypulse-page-navigation");
    } catch (e) { /* ignore */ }

    const saved = fromPageNavigation ? loadOfflineSnapshot() : null;
    if (navigator.onLine && !savedWeatherWasStale() && saved && validPlace(saved.place) && Math.abs(saved.place.lat - initialPlace.lat) < 0.000001 && Math.abs(saved.place.lon - initialPlace.lon) < 0.000001 && Date.now() - saved.loadedAt < 5 * 60000 && Date.now() >= saved.loadedAt) {
      weatherStatus = "ready"; weatherErrorKey = null;
      weatherCache = { place: saved.place, forecast: saved.forecast, air: saved.air }; weatherLoadedAt = saved.loadedAt;
      try {
        renderAll(false, true);
        if (hasWeatherView) { weatherResults.classList.add("is-visible"); weatherResults.removeAttribute("aria-hidden"); initWorldCitiesLazy(); }
        fetchFavoriteTemps(); return;
      } catch (e) { weatherCache = null; }
    }

    if (hasWeatherView) { weatherResults.classList.add("is-visible", "is-skeleton"); weatherResults.removeAttribute("aria-hidden"); }
    notifyActivity();

    const request = beginWeatherRequest(), myId = request.id;
    let loaded = false;
    try {
      const results = await Promise.all([fetchForecast(initialPlace.lat, initialPlace.lon, request.signal), fetchAir(initialPlace.lat, initialPlace.lon, request.signal)]);
      if (myId !== reqId) return;
      loaded = true;
      isShowingCachedSnapshot = false; setSavedWeatherStale(false);
      weatherStatus = "ready"; weatherErrorKey = null;
      weatherCache = { place: initialPlace, forecast: results[0], air: results[1] }; weatherLoadedAt = Date.now();
      renderAll(false, true);
      if (activeSearchError && (activeSearchError.source === "initialWeather" || activeSearchError.source === "weatherRefresh")) { searchErrorDisplay.hidden = true; activeSearchError = null; }
      fetchFavoriteTemps();
      if (hasWeatherView) initWorldCitiesLazy();
    } catch (err) {
      if (myId === reqId) {
        const errKey = loaded ? "errorRender" : err.status === 429 ? "errorRateLimit" : err.name === "TimeoutError" ? "errorTimeout" : "errorWeather";
        const snap = !loaded ? loadOfflineSnapshot() : null;
        if (snap && validPlace(snap.place) && Math.abs(snap.place.lat - initialPlace.lat) < 0.000001 && Math.abs(snap.place.lon - initialPlace.lon) < 0.000001) {
          isShowingCachedSnapshot = true; setSavedWeatherStale(true);
          weatherStatus = "ready"; weatherErrorKey = null;
          weatherCache = { place: snap.place, forecast: snap.forecast, air: snap.air }; weatherLoadedAt = snap.loadedAt;
          renderAll(false, false);
          updateOfflineBanner(true, weatherLoadedAt, !navigator.onLine);
          if (navigator.onLine) { showSearchError(errKey, initApp); activeSearchError.source = "initialWeather"; }
        } else {
          isShowingCachedSnapshot = false;
          weatherCache = null; weatherLoadedAt = 0; setSavedWeatherStale(false);
          auroraRequestId++; auroraLocationKey = null; auroraViewState = { status: "noLocation", point: null };
          weatherStatus = "error"; weatherErrorKey = errKey;
          applyStaticTranslations(); updatePlaceLabels();
          updateOfflineBanner(!navigator.onLine, 0, true);
          if (hasWeatherView) {
            weatherResults.classList.remove("is-visible"); weatherResults.setAttribute("aria-hidden", "true");
            if (!worldCitiesCache) { renderWorldCities(true); renderIcons(); }
          }
          refreshCurrentSubViewEmptyState();
          notifyActivity();
          showSearchError(errKey, initApp); activeSearchError.source = "initialWeather";
        }
      }
    } finally {
      if (myId === reqId) { if (hasWeatherView) weatherResults.classList.remove("is-skeleton"); finishWeatherRequest(myId); }
    }
  }

  initApp();
})();