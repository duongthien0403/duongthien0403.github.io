// Hoạt động & Du lịch: hiển thị điều kiện dự báo và lưu ý theo ngữ cảnh,
// không khẳng định an toàn hoặc thay thế cảnh báo của cơ quan chức năng.
(function () {
  "use strict";

  const shared = window.SkyPulseShared;
  const bridge = window.SkyPulseBridge;
  const catalog = window.SkyPulseActivities;
  const app = document.getElementById("travel-app");
  if (!shared || !bridge || !catalog || !app) return;

  const $ = function (id) {
    return document.getElementById(id);
  };

  const RECENT_KEY = "skypulse-recent-activities";
  const MARINE_TTL_MS = 30 * 60 * 1000;
  const MAX_MARINE_KM = 30;
  const SCORED_LEGACY = ["run", "cycle", "picnic", "laundry"];
  const SEVERE_WMO = [56, 57, 65, 66, 67, 71, 73, 75, 77, 82, 85, 86, 95, 96, 99];
  const FOG_WMO = [45, 48];

  const M = {
    vi: {
      eyebrow: "KHÁM PHÁ THEO THỜI TIẾT",
      title: "Bạn muốn làm gì?",
      intro: "Chọn hoạt động, ngày và giờ để xem điều kiện dự báo.",
      date: "Ngày dự định",
      viewingLabel: "Đang xem",
      changeActivityBtn: "Đổi hoạt động (105)",
      closePickerBtn: "Đóng danh sách",
      searchLabel: "Tìm hoạt động",
      searchPlaceholder: "Tìm hải đăng, tắm biển, lái xe, ngắm sao…",
      clearSearch: "Xóa tìm kiếm",
      recentLabel: "Xem gần đây",
      catalog: "Hoạt động",
      searchResults: "Kết quả tìm kiếm",
      more: "Xem thêm",
      less: "Thu gọn",
      empty: "Không tìm thấy hoạt động phù hợp.",
      loading: "Đang tải dữ liệu thời tiết…",
      loadError: "Chưa tải được dữ liệu thời tiết cho địa điểm này.",
      loadingFail: "Thiếu dữ liệu thời gian hoặc múi giờ của dự báo.",
      retry: "Thử lại",
      conditions: "ĐIỀU KIỆN DỰ BÁO",
      changeActivity: "Đổi hoạt động",
      forecastOnly: "Chỉ xem dự báo",
      legacyRated: "Có đánh giá 24g tham khảo",
      notRated: "Hoạt động này chỉ hiển thị dự báo, không chấm điểm an toàn.",
      reference: "Dữ liệu dự báo chỉ mang tính tham khảo, không xác nhận an toàn hay điều kiện thực tế tại mọi điểm.",
      modelHeight: "Độ cao lưới mô hình",
      dayFilter: "Buổi",
      all: "Cả ngày (00–23h)",
      morning: "Sáng (05–10h)",
      noon: "Trưa (11–13h)",
      afternoon: "Chiều (14–17h)",
      evening: "Tối (18–23h)",
      night: "Đêm qua sáng hôm sau (18h–07h)",
      time: "Chọn giờ dự báo",
      scrollLeft: "Cuộn trái",
      scrollRight: "Cuộn phải",
      noneHours: "Không có dữ liệu giờ cho lựa chọn này.",
      partialNight: "Khung đêm hiện chỉ có một phần số giờ dự báo trong nguồn dữ liệu.",
      forecastAt: "Dự báo lúc",
      pastHour: "Giờ đã qua",
      sunrise: "Bình minh",
      sunset: "Hoàng hôn",
      sunWindowLabel: "Khung tham khảo ±60p",
      referenceWindow: "Mốc giờ mặt trời mọc/lặn của ngày đã chọn; bộ chỉ số bên dưới hiển thị theo giờ bạn chọn ở thanh Chọn giờ.",
      notSun: "Không có mốc mọc/lặn trong ngày đã chọn hoặc chưa đủ dữ liệu.",
      feels: "Cảm nhận",
      rain: "Khả năng mưa",
      rainAmount: "Giáng thủy trong giờ trước",
      wind: "Gió",
      gust: "Gió giật",
      visibility: "Tầm nhìn",
      cloud: "Mây tổng",
      dewPoint: "Điểm sương",
      low: "Mây thấp",
      mid: "Mây vừa",
      high: "Mây cao",
      uv: "Chỉ số UV",
      humidity: "Độ ẩm",
      aqi: "US AQI (mô hình CAMS)",
      weatherHeading: "Thời tiết theo giờ",
      cloudsHeading: "Mây theo tầng & độ ẩm",
      marineLabel: "Điều kiện biển mô hình",
      wave: "Sóng có nghĩa",
      period: "Chu kỳ sóng",
      direction: "Hướng sóng đến từ",
      water: "Nhiệt độ nước biển",
      swell: "Sóng lừng",
      level: "Mực nước biển (so với MSL)",
      sec: "giây",
      missing: "Chưa có dữ liệu",
      marineLoading: "Đang tải dữ liệu biển…",
      marineError: "Không tải được dữ liệu biển. Kiểm tra kết nối rồi thử lại.",
      marineRate: "Dịch vụ biển đang giới hạn yêu cầu. Vui lòng thử lại sau.",
      marineNo: "Chưa có dữ liệu biển phù hợp tại mốc giờ này.",
      marineFar: "Điểm dữ liệu biển quá xa địa điểm đã chọn (>{limit}); không hiển thị số liệu.",
      marineDistance: "Cách điểm lưới biển",
      marineLimit: "Số liệu lưới biển mang tính tham khảo (không đại diện bãi biển hay luồng tàu cụ thể). Sóng có nghĩa không phải con sóng lớn nhất; mực nước tính theo mực biển trung bình toàn cầu (MSL), không thay thế bảng triều địa phương.",
      aqiCamsNote: "US AQI lấy từ mô hình CAMS (không phải trạm đo tại chỗ).",
      aqiHorizonNote: "Chưa có AQI cho giờ này; dữ liệu không khí được yêu cầu trong tối đa 5 ngày dự báo.",
      noAqi: "Chưa có AQI hợp lệ tại mốc giờ này.",
      hazardHeading: "Điều kiện cần lưu ý tại mốc giờ này (tham khảo)",
      hazardStorm: "Dự báo có mưa lớn, tuyết, đóng băng hoặc mưa dông.",
      hazardThunder: "Dự báo có dông.",
      hazardFreeze: "Dự báo có giáng thủy đóng băng.",
      hazardSnow: "Dự báo có tuyết.",
      hazardHeavyRain: "Dự báo có mưa lớn.",
      hazardFog: "Dự báo có sương mù, tầm nhìn có thể bị hạn chế.",
      hazardLowVisibility: "Tầm nhìn dự báo dưới {limit}",
      hazardHeavyPrecip: "Lượng giáng thủy dự báo trong giờ cao",
      hazardWind: "Gió duy trì dự báo mạnh",
      filterReset: "Đã chuyển bộ lọc buổi về Cả ngày khi đổi hoạt động.",
      hazardGustHigh: "Gió giật dự báo rất mạnh",
      hazardGustWarn: "Gió giật dự báo mạnh",
      hazardHeat: "Nhiệt độ cảm nhận dự báo rất nóng",
      hazardCold: "Nhiệt độ cảm nhận dự báo rất lạnh",
      hazardUv: "Chỉ số UV dự báo cao",
      hazardCheck: "Kiểm tra thực tế và cảnh báo chính thức trước khi di chuyển hoặc tham gia.",
      stale: "Dữ liệu đang hiển thị có thể đã cũ hoặc đang ngoại tuyến; hãy kiểm tra thời điểm cập nhật.",
      riskHeading: "LƯU Ý QUAN TRỌNG",
      noteHeading: "LƯU Ý THAM KHẢO",
      inland: "Web không theo dõi dòng chảy, nước xoáy, mưa thượng nguồn, lũ quét hay điều kiện cứu hộ. Không dùng dự báo này để xác nhận an toàn.",
      seaRisk: "Đây không phải đánh giá an toàn tắm biển, đi thuyền hay ra khơi. Luôn kiểm tra cảnh báo biển, thủy triều địa phương và đơn vị vận hành.",
      mountain: "Dự báo chỉ tính tại một điểm lưới; không theo dõi sạt lở, lũ quét hay tình trạng đường mòn. Kiểm tra cảnh báo địa phương trước khi đi.",
      aviation: "Không dùng dự báo mặt đất để quyết định an toàn bay hay thả thiết bị bay. Kiểm tra vùng cấm bay, giấy phép, gió thực tế và đơn vị vận hành.",
      road: "Dự báo chỉ tại điểm đã chọn, không đại diện toàn tuyến đường hay độ trơn trượt mặt đường; kiểm tra tình trạng giao thông thực tế.",
      operator: "Web không xác nhận lịch hoạt động hay tình trạng đóng/mở tuyến. Liên hệ đơn vị vận hành trước chuyến đi.",
      winter: "Điều kiện lạnh hoặc băng tuyết có thể gây trơn trượt và hạ thân nhiệt nhanh; kiểm tra cảnh báo thời tiết và tình trạng đường thực tế.",
      kite: "Lưu ý gió giật bất ngờ, mưa dông và giữ khoảng cách an toàn với đường dây điện, khu vực giao thông.",
      season: "Web không xác nhận mùa hoa, mùa quả, độ dày tuyết hay tình trạng thực tế tại điểm tham quan.",
      event: "Web không xác nhận lịch tổ chức, giờ mở cửa hay tình trạng hoạt động của địa điểm.",
      wildlife: "Web không dự báo chắc chắn khả năng gặp động vật; tuân thủ quy định bảo tồn địa phương.",
      phenomenon: "Web không xác nhận thời điểm hay khả năng quan sát được hiện tượng này.",
      photo: "Độ mây và tầm nhìn dự báo không bảo đảm chất lượng ảnh hay màu sắc bầu trời.",
      mist: "Không bảo đảm sẽ xuất hiện sương mù hay biển mây thực tế.",
      stars: "Độ che phủ mây dự báo không bảo đảm quan sát được bầu trời đêm; chưa xét ô nhiễm ánh sáng hay vị trí thiên thể.",
      coast: "Điều kiện dự báo không thay thế tình trạng sóng thực tế tại bờ, thủy triều địa phương hay cảnh báo của cơ quan chức năng.",
      afterRain: "Web không xác nhận mưa đã kết thúc tại địa điểm thực tế.",
      leastRain: "Trong các giờ sắp tới của khung ngày/buổi đang chọn, xác suất mưa thấp nhất là",
      leastRainNote: "Chỉ so sánh xác suất mưa; không xét gió, nắng nóng hay các rủi ro khác và không bảo đảm trời không mưa.",
      legacyScoreLabel: "Đánh giá theo quy tắc tham khảo hiện có",
      legacyCaution: "Không chấm điểm do điều kiện bất lợi — kiểm tra thực tế trước khi ra ngoài.",
      seaLink: "Xem Môi trường & Biển →",
      nightLink: "Xem Bầu trời đêm →",
      legacyLink: "Xem đánh giá 24 giờ hiện có ↓",
      legacy24hNote: " (tính 24g từ hiện tại)",
      carwashLink: "Xem dự báo rửa xe 3 ngày tới ↓",
      official: "Bản tin khí tượng Việt Nam (NCHMF) ↗",
      local: "Kiểm tra cảnh báo từ cơ quan khí tượng địa phương.",
      sourceShort: "Nguồn đầy đủ xem ở chân trang",
      updated: "Tải lúc",
      of: "hoạt động",
      resultsOf: "kết quả",
      todayPrefix: "Hôm nay · ",
      tomorrowPrefix: "Ngày mai · "
    },
    en: {
      eyebrow: "EXPLORE BY WEATHER",
      title: "What would you like to do?",
      intro: "Choose an activity, date and hour to inspect forecast conditions.",
      date: "Planned date",
      viewingLabel: "Viewing",
      changeActivityBtn: "Change activity (105)",
      closePickerBtn: "Close list",
      searchLabel: "Search activities",
      searchPlaceholder: "Search lighthouse, swimming, driving, stargazing…",
      clearSearch: "Clear search",
      recentLabel: "Recently viewed",
      catalog: "Activities",
      searchResults: "Search results",
      more: "Show more",
      less: "Show less",
      empty: "No matching activities found.",
      loading: "Loading weather data…",
      loadError: "Unable to load weather data for this location.",
      loadingFail: "Forecast time or time zone data is unavailable.",
      retry: "Try again",
      conditions: "FORECAST CONDITIONS",
      changeActivity: "Change activity",
      forecastOnly: "Forecast only",
      legacyRated: "Includes 24h rule reference",
      notRated: "Forecast conditions only — this activity is not scored for safety.",
      reference: "Forecasts are for reference only and do not confirm safety or exact conditions everywhere.",
      modelHeight: "Forecast grid elevation",
      dayFilter: "Time of day",
      all: "All day (00–23h)",
      morning: "Morning (05–10h)",
      noon: "Midday (11–13h)",
      afternoon: "Afternoon (14–17h)",
      evening: "Evening (18–23h)",
      night: "Overnight to next morning (18h–07h)",
      time: "Choose forecast hour",
      scrollLeft: "Scroll left",
      scrollRight: "Scroll right",
      noneHours: "No hourly data for this selection.",
      partialNight: "Only part of the overnight window is available in the forecast data.",
      forecastAt: "Forecast for",
      pastHour: "Past hour",
      sunrise: "Sunrise",
      sunset: "Sunset",
      sunWindowLabel: "Reference window ±60m",
      referenceWindow: "Sunrise/sunset time for the selected date; metrics below reflect the hour selected in the hour strip.",
      notSun: "No sunrise/sunset occurs on this date or the data is unavailable.",
      feels: "Feels like",
      rain: "Precipitation probability",
      rainAmount: "Precipitation in preceding hour",
      wind: "Wind",
      gust: "Wind gusts",
      visibility: "Visibility",
      cloud: "Cloud cover",
      dewPoint: "Dew point",
      low: "Low cloud",
      mid: "Mid cloud",
      high: "High cloud",
      uv: "UV index",
      humidity: "Humidity",
      aqi: "US AQI (CAMS model)",
      weatherHeading: "Hourly weather",
      cloudsHeading: "Cloud layers & humidity",
      marineLabel: "Modelled marine conditions",
      wave: "Significant wave height",
      period: "Wave period",
      direction: "Wave direction from",
      water: "Sea surface temperature",
      swell: "Swell height",
      level: "Sea level (vs MSL)",
      sec: "s",
      missing: "Unavailable",
      marineLoading: "Loading marine data…",
      marineError: "Could not load marine data. Check your connection and retry.",
      marineRate: "Marine service rate limit reached. Please try later.",
      marineNo: "No suitable marine data is available for this hour.",
      marineFar: "The marine grid point is too far from this location (>{limit}); values are not shown.",
      marineDistance: "Marine grid distance",
      marineLimit: "Marine grid forecasts are approximate and do not represent a specific beach or channel. Significant wave height is not the largest wave; sea level is relative to global Mean Sea Level (MSL), not local harbor tide tables.",
      aqiCamsNote: "US AQI comes from the CAMS atmospheric model (not a local station sensor).",
      aqiHorizonNote: "AQI is unavailable for this hour; air forecasts are requested for up to 5 days.",
      noAqi: "No valid AQI is available for this hour.",
      hazardHeading: "Notable conditions for this hour (reference)",
      hazardStorm: "Forecast indicates heavy rain, snow, freezing precipitation or thunderstorms.",
      hazardThunder: "Thunderstorms forecast.",
      hazardFreeze: "Freezing precipitation forecast.",
      hazardSnow: "Snow forecast.",
      hazardHeavyRain: "Heavy rain forecast.",
      hazardFog: "Fog is forecast; visibility may be reduced.",
      hazardLowVisibility: "Forecast visibility below {limit}",
      hazardHeavyPrecip: "High forecast precipitation for the hour",
      hazardWind: "Strong forecast sustained wind",
      filterReset: "The time-of-day filter was reset to All day when changing activities.",
      hazardGustHigh: "Very strong wind gusts forecast",
      hazardGustWarn: "Strong wind gusts forecast",
      hazardHeat: "Very hot apparent temperature forecast",
      hazardCold: "Very cold apparent temperature forecast",
      hazardUv: "High forecast UV index",
      hazardCheck: "Verify actual local conditions and official advisories before heading out.",
      stale: "Displayed data may be outdated or offline; check when it was last fetched.",
      riskHeading: "IMPORTANT",
      noteHeading: "REFERENCE NOTES",
      inland: "River currents, upstream rainfall, flash floods and rescue conditions are not monitored. Do not use this to confirm safety.",
      seaRisk: "This is not a swimming, boating or offshore safety assessment. Check official marine warnings, local tides and the operator.",
      mountain: "Forecast is for a single grid point; landslides, flash floods and trail conditions are not monitored. Check local advisories.",
      aviation: "Do not use surface forecasts to decide flight or drone safety. Check airspace restrictions, permits, actual winds and the operator.",
      road: "Forecast covers one selected point, not the entire route or road surface; check actual travel conditions.",
      operator: "Schedules and operating status are not confirmed. Check with the operator before travelling.",
      winter: "Cold or icy conditions can cause slippery surfaces and rapid heat loss; check official advisories and actual ground conditions.",
      kite: "Watch for sudden gusts and thunderstorms, and stay well clear of power lines and traffic.",
      season: "Actual flower, fruit, snow seasons or on-site conditions are not confirmed.",
      event: "Event dates, opening hours and operating status are not confirmed.",
      wildlife: "Wildlife sightings are not predicted; follow local conservation rules.",
      phenomenon: "The timing or visibility of this phenomenon is not confirmed.",
      photo: "Forecast clouds and visibility do not guarantee photo quality or sky colours.",
      mist: "Mist and cloud seas are not guaranteed.",
      stars: "Forecast cloud cover does not guarantee visibility; light pollution and celestial positions are not assessed.",
      coast: "Coastal forecasts do not replace actual shoreline surf, local tides or official warnings.",
      afterRain: "The site does not confirm that rain has stopped at the actual location.",
      leastRain: "Lowest forecast rain probability among upcoming hours in this date/period",
      leastRainNote: "Compares rain probability only; wind, heat and other hazards are not assessed and rain remains possible.",
      legacyScoreLabel: "Existing rule-based assessment",
      legacyCaution: "Not scored due to adverse conditions — check actual conditions before heading out.",
      seaLink: "View Environment & Sea →",
      nightLink: "View Night Sky →",
      legacyLink: "View existing 24-hour assessment ↓",
      legacy24hNote: " (next 24h from now)",
      carwashLink: "View 3-day car wash outlook ↓",
      official: "Vietnam weather advisories (NCHMF) ↗",
      local: "Check official warnings from the local meteorological authority.",
      sourceShort: "Full data providers listed in footer",
      updated: "Fetched",
      of: "activities",
      resultsOf: "results",
      todayPrefix: "Today · ",
      tomorrowPrefix: "Tomorrow · "
    }
  };

  let state = bridge.getState();
  const incomingId = window.skyPulseIncomingActivity || null;
  let selected = catalog.items.find(function (x) { return x.id === incomingId; }) || catalog.items[0];
  let group = selected.group;
  let search = "";
  let expanded = false;
  let day = "";
  let part = "all";
  let hourKey = "";
  let placeKey = "";
  let marineQueued = false;
  let renderedHoursSig = "";
  let renderedHoursData = [];
  let renderedListSig = "";
  let renderedGroupsLang = "";
  let recentIds = loadRecents();
  let announceTimer = null;
  let carwashScrollPending = Boolean(incomingId && selected.legacyCard === "carwash");
  let activitySelectionVersion = 0;
  let isMobilePickerOpen = false;

  const lang = function () { return state.language === "en" ? "en" : "vi"; };
  const t = function (k) { return M[lang()][k] || k; };
  const num = shared.isNum;
  const bounded = shared.bounded;
  const esc = shared.escapeHtml;
  const clean = shared.cleanVi;
  const pad2 = shared.pad2;
  const datum = function (a, i) { return Array.isArray(a) && num(a[i]) ? a[i] : null; };
  const civil = function (v, src) { return bridge.helpers.forecastCivilDate(v, src); };
  const dateOf = function (d) { return d && Number.isFinite(d.getTime()) ? d.toISOString().slice(0, 10) : ""; };
  const addDay = function (d, n) {
    const x = new Date(d + "T00:00:00Z");
    x.setUTCDate(x.getUTCDate() + n);
    return dateOf(x);
  };
  const timeOf = function (d) {
    return d && Number.isFinite(d.getTime()) ? pad2(d.getUTCHours()) + ":" + pad2(d.getUTCMinutes()) : "—";
  };
  const shortDateOf = function (d) {
    if (!d || !Number.isFinite(d.getTime())) return "";
    return pad2(d.getUTCDate()) + "/" + pad2(d.getUTCMonth() + 1);
  };
  const sunWindowTime = function (dt) {
    const date = dateOf(dt);
    return timeOf(dt) + (date && date !== day ? " (" + shortDateOf(dt) + ")" : "");
  };
  const stamp = function (s, src) {
    if (typeof s !== "string" || !src || !num(src.utc_offset_seconds)) return NaN;
    const a = Date.parse(s.length === 10 ? s + "T00:00:00Z" : s + ":00Z");
    return Number.isFinite(a) ? a - src.utc_offset_seconds * 1000 : NaN;
  };
  // Căn mốc giờ hiện tại xuống đầu giờ theo múi giờ của dự báo
  const currentHourStamp = function (f) {
    const raw = f && f.current && f.current.time;
    return typeof raw === "string" && raw.length >= 13 ? stamp(raw.slice(0, 13) + ":00", f) : NaN;
  };
  const isSea = function (item) { return Boolean((item || selected).marine); };
  const fmt = function (val, maxFrac) {
    return typeof bridge.helpers.fmtNum === "function" ? bridge.helpers.fmtNum(val, maxFrac) : String(val);
  };
  const refreshIcons = shared.renderIcons;

  const groupsHints = shared.syncScrollHints($("travel-groups"));
  const hoursHints = shared.syncScrollHints($("travel-hours"));

  function loadRecents() {
    try {
      const raw = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
      if (!Array.isArray(raw)) return [];
      return raw.filter(function (id) {
        return catalog.items.some(function (x) { return x.id === id; });
      }).slice(0, 4);
    } catch (e) {
      return [];
    }
  }

  function rememberActivity(id) {
    recentIds = [id].concat(recentIds.filter(function (x) { return x !== id; })).slice(0, 4);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(recentIds)); } catch (e) { /* ignore */ }
  }

  function announce(msg) {
    const live = $("travel-live");
    if (!live || !msg) return;
    live.textContent = "";
    clearTimeout(announceTimer);
    announceTimer = setTimeout(function () { live.textContent = msg; }, 120);
  }

  function setMobilePickerOpen(open) {
    isMobilePickerOpen = Boolean(open);
    app.classList.toggle("is-mobile-picker-collapsed", !isMobilePickerOpen);
    const toggleBtn = $("travel-picker-toggle");
    const btnText = $("travel-picker-btn-text");
    if (toggleBtn) toggleBtn.setAttribute("aria-expanded", String(isMobilePickerOpen));
    if (btnText) btnText.textContent = t(isMobilePickerOpen ? "closePickerBtn" : "changeActivityBtn");
    if (isMobilePickerOpen) groupsHints.update();
  }

  function updatePickerSummary() {
    const curEl = $("travel-picker-current");
    if (curEl) curEl.textContent = selected[lang()] + " · " + getGroupName(selected.group);
  }

  function hideFilterNotice() {
    const notice = $("travel-filter-notice");
    if (notice) notice.hidden = true;
  }

  function updateStatic() {
    app.querySelectorAll("[data-travel-text]").forEach(function (n) {
      n.textContent = t(n.dataset.travelText);
    });
    app.querySelectorAll("[data-travel-placeholder]").forEach(function (n) {
      n.placeholder = t(n.dataset.travelPlaceholder);
    });
    const btnText = $("travel-picker-btn-text");
    if (btnText) btnText.textContent = t(isMobilePickerOpen ? "closePickerBtn" : "changeActivityBtn");
    updatePickerSummary();

    const filterNotice = $("travel-filter-notice");
    if (filterNotice && !filterNotice.hidden) filterNotice.textContent = t("filterReset");
    const groupsEl = $("travel-groups");
    if (groupsEl) groupsEl.setAttribute("aria-label", lang() === "vi" ? "Nhóm hoạt động" : "Activity categories");
    const searchEl = $("travel-search");
    if (searchEl) searchEl.setAttribute("aria-label", t("searchLabel"));
    const clearBtn = $("travel-search-clear");
    if (clearBtn) clearBtn.setAttribute("aria-label", t("clearSearch"));
    const hours = $("travel-hours");
    if (hours) hours.setAttribute("aria-label", t("time"));
    const prevBtn = $("travel-hours-prev");
    const nextBtn = $("travel-hours-next");
    if (prevBtn) prevBtn.setAttribute("aria-label", t("scrollLeft"));
    if (nextBtn) nextBtn.setAttribute("aria-label", t("scrollRight"));
  }

  function drawRecents() {
    const wrap = $("travel-recents-wrap");
    const box = $("travel-recents");
    if (!wrap || !box) return;
    const items = recentIds
      .map(function (id) { return catalog.items.find(function (x) { return x.id === id; }); })
      .filter(Boolean);
    if (items.length < 2) {
      wrap.hidden = true;
      box.innerHTML = "";
      return;
    }
    wrap.hidden = false;
    box.innerHTML = "";
    items.forEach(function (item) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "travel-recent-chip" + (item.id === selected.id ? " is-active" : "");
      btn.setAttribute("aria-pressed", String(item.id === selected.id));
      btn.textContent = item[lang()];
      btn.addEventListener("click", function () {
        selectActivity(item, true, true);
      });
      box.appendChild(btn);
    });
  }

  function drawGroups() {
    const el = $("travel-groups");
    if (!el) return;
    const isSearching = Boolean(search.trim());
    if (renderedGroupsLang !== lang() || !el.children.length) {
      renderedGroupsLang = lang();
      el.innerHTML = "";
      catalog.groups.forEach(function (g) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "travel-group";
        b.dataset.groupId = g.id;
        b.innerHTML = '<i data-lucide="' + esc(g.icon) + '" aria-hidden="true"></i><span>' + esc(g[lang()]) + "</span>";
        b.addEventListener("click", function () {
          group = g.id;
          search = "";
          const searchInput = $("travel-search");
          if (searchInput) searchInput.value = "";
          const clearBtn = $("travel-search-clear");
          if (clearBtn) clearBtn.hidden = true;
          expanded = false;
          drawGroups();
          drawList();
        });
        el.appendChild(b);
      });
      refreshIcons();
    }
    Array.from(el.children).forEach(function (btn) {
      const active = !isSearching && btn.dataset.groupId === group;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    groupsHints.update();
  }

  function getGroupName(groupId) {
    const g = catalog.groups.find(function (x) { return x.id === groupId; });
    return g ? g[lang()] : "";
  }

  function revealItemIfDeep(item) {
    const listInGroup = catalog.items.filter(function (x) { return x.group === item.group; });
    const idx = listInGroup.findIndex(function (x) { return x.id === item.id; });
    if (idx >= 7) expanded = true;
  }

  function drawList(forceRebuild) {
    const el = $("travel-list");
    const countEl = $("travel-count");
    const titleEl = $("travel-list-title");
    const more = $("travel-more");
    if (!el) return;

    const q = clean(search.trim());
    const list = catalog.items.filter(function (x) {
      if (q) return clean(x.vi + " " + x.en + " " + (x.tags || "")).includes(q);
      return x.group === group;
    });

    if (titleEl) titleEl.textContent = q ? t("searchResults") : t("catalog");
    if (countEl) countEl.textContent = list.length + " " + t(q ? "resultsOf" : "of");

    const visible = q || expanded ? list : list.slice(0, 7);
    const sig = [lang(), group, q, expanded ? 1 : 0, visible.map(function (x) { return x.id; }).join(",")].join("|");

    if (forceRebuild || sig !== renderedListSig) {
      renderedListSig = sig;
      el.innerHTML = "";
      if (!list.length) {
        const p = document.createElement("p");
        p.className = "travel-muted";
        p.textContent = t("empty");
        el.appendChild(p);
      } else {
        visible.forEach(function (item) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "travel-item";
          b.dataset.itemId = item.id;

          const main = document.createElement("span");
          main.className = "travel-item-main";
          const title = document.createElement("span");
          title.className = "travel-item-name";
          title.textContent = item[lang()];
          main.appendChild(title);

          if (q) {
            const sub = document.createElement("span");
            sub.className = "travel-item-group";
            sub.textContent = getGroupName(item.group);
            main.appendChild(sub);
          }

          const badges = document.createElement("span");
          badges.className = "travel-item-badges";
          if (item.marine) badges.innerHTML += '<i data-lucide="waves" aria-hidden="true"></i>';
          if (item.nightLink && item.group === "night") badges.innerHTML += '<i data-lucide="moon" aria-hidden="true"></i>';
          if (item.legacy && SCORED_LEGACY.includes(item.legacy)) badges.innerHTML += '<i data-lucide="sparkles" aria-hidden="true"></i>';
          badges.innerHTML += '<i data-lucide="chevron-right" class="travel-item-arrow" aria-hidden="true"></i>';

          b.append(main, badges);
          b.addEventListener("click", function () {
            selectActivity(item, true, false);
          });
          el.appendChild(b);
        });
        refreshIcons();
      }
    }

    Array.from(el.querySelectorAll(".travel-item")).forEach(function (btn) {
      const active = btn.dataset.itemId === selected.id;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    if (more) {
      more.hidden = Boolean(q) || list.length <= 7;
      more.setAttribute("aria-expanded", String(expanded));
      more.textContent = expanded ? t("less") : t("more") + " (" + (list.length - 7) + ")";
    }
  }

  function selectActivity(item, fromUserClick, expandIfDeep) {
    const prevId = selected.id;
    activitySelectionVersion++;
    carwashScrollPending = false;
    selected = item;
    group = item.group;
    hourKey = "";
    rememberActivity(item.id);

    if (expandIfDeep) revealItemIfDeep(item);

    let filterWasReset = false;
    if (prevId !== item.id && part !== "all") {
      filterWasReset = true;
      part = "all";
      const notice = $("travel-filter-notice");
      if (notice) {
        notice.textContent = t("filterReset");
        notice.hidden = false;
      }
      announce(t("filterReset"));
    } else if (prevId !== item.id) {
      hideFilterNotice();
    }

    updatePickerSummary();
    if (fromUserClick && window.matchMedia("(max-width: 860px)").matches) {
      setMobilePickerOpen(false);
    }

    drawRecents();
    drawGroups();
    drawList();
    syncLegacyTabOnly(item);
    drawDetail(true);
    ensureSea(false);
    if (prevId !== item.id && !filterWasReset) announce(item[lang()]);

    if (fromUserClick && window.matchMedia("(max-width: 860px)").matches) {
      const detailSection = $("travel-detail");
      const titleEl = $("travel-detail-title");
      if (detailSection) {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        detailSection.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      }
      if (titleEl) {
        titleEl.setAttribute("tabindex", "-1");
        titleEl.focus({ preventScroll: true });
      }
    }
  }

  function syncLegacyTabOnly(item) {
    const legacy = $("legacy-activities");
    if (!legacy || !item || !item.legacy || !SCORED_LEGACY.includes(item.legacy)) return;
    const tab = legacy.querySelector('[data-activity="' + item.legacy + '"]');
    if (tab && !tab.classList.contains("is-active")) tab.click();
  }

  function openLegacyFor(item, shouldScroll) {
    const legacy = $("legacy-activities");
    if (!legacy || !item) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (item.legacy && SCORED_LEGACY.includes(item.legacy)) {
      legacy.open = true;
      const tab = legacy.querySelector('[data-activity="' + item.legacy + '"]');
      if (tab) tab.click();
      if (shouldScroll) legacy.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    } else if (item.legacyCard === "carwash") {
      legacy.open = true;
      const card = $("activity-carwash-card");
      if (card && shouldScroll) card.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }
  }

  function updateDates() {
    const f = state.weather && state.weather.forecast;
    const sel = $("travel-date");
    if (!sel) return;
    if (!f || !f.current) {
      sel.innerHTML = "";
      return;
    }
    const today = dateOf(civil(f.current.time, f));
    if (!today) {
      sel.innerHTML = "";
      return;
    }
    const dates = Array.from({ length: 7 }, function (_, i) { return addDay(today, i); });
    if (!dates.includes(day)) day = today;
    const dateSig = today + "|" + lang();
    if (sel.dataset.dateSig === dateSig && sel.options.length === dates.length) {
      sel.value = day;
      if (shared.refreshStyledSelect) shared.refreshStyledSelect(sel);
      return;
    }
    sel.dataset.dateSig = dateSig;
    sel.innerHTML = "";
    dates.forEach(function (d, i) {
      const opt = document.createElement("option");
      opt.value = d;
      const x = new Date(d + "T12:00:00Z");
      const formatted = new Intl.DateTimeFormat(lang() === "vi" ? "vi-VN" : "en-US", {
        weekday: "short",
        day: "2-digit",
        month: "2-digit",
        timeZone: "UTC"
      }).format(x);
      opt.textContent = (i === 0 ? t("todayPrefix") : i === 1 ? t("tomorrowPrefix") : "") + formatted;
      sel.appendChild(opt);
    });
    sel.value = day;
    if (shared.refreshStyledSelect) shared.refreshStyledSelect(sel);
  }

  function ensureSea(force) {
    if (!isSea() || !state.weather || !state.weather.place) return;
    const key = bridge.marineKey(state.weather.place);
    const m = state.marine;
    const fresh =
      m &&
      m.key === key &&
      (m.status === "loading" ||
        m.status === "error" ||
        (m.status === "ready" && num(m.loadedAt) && Date.now() - m.loadedAt >= 0 && Date.now() - m.loadedAt < MARINE_TTL_MS));
    if (!force && fresh) return;
    if (marineQueued) return;
    marineQueued = true;
    setTimeout(function () {
      marineQueued = false;
      if (isSea() && state.weather) bridge.ensureMarine(Boolean(force));
    }, 0);
  }

  function dateHours(f) {
    if (!f.hourly || !Array.isArray(f.hourly.time) || !day) return [];
    const wantedNext = addDay(day, 1);
    const result = [];
    f.hourly.time.forEach(function (raw, i) {
      const dt = civil(raw, f);
      const d = dateOf(dt);
      if (!d) return;
      const h = dt.getUTCHours();
      let ok = part === "night" ? (d === day && h >= 18) || (d === wantedNext && h < 8) : d === day;
      if (ok && part === "morning") ok = h >= 5 && h < 11;
      if (ok && part === "noon") ok = h >= 11 && h < 14;
      if (ok && part === "afternoon") ok = h >= 14 && h < 18;
      if (ok && part === "evening") ok = h >= 18 && h < 24;
      if (ok) result.push({ rawTime: raw, dt: dt, i: i, utc: stamp(raw, f) });
    });
    bridge.helpers.markRepeatedCivilHours(result, f);
    return result;
  }

  function eventFor(f, kind) {
    const a = f.daily && f.daily[kind];
    if (!Array.isArray(a)) return null;
    for (let k = 0; k < a.length; k++) {
      const raw = typeof bridge.helpers.solarEventRaw === "function" ? bridge.helpers.solarEventRaw(f, k, kind) : null;
      const dt = civil(raw, f);
      if (dateOf(dt) === day) return { raw: raw, dt: dt, utc: stamp(raw, f) };
    }
    return null;
  }

  function pickDefaultHour(hours, f) {
    if (!hours.length) return null;
    const nowUtc = currentHourStamp(f);
    const nowCivil = civil(f.current && f.current.time, f);
    const today = dateOf(nowCivil);
    const isToday = day === today;
    const curHourNum = Number.isFinite(nowCivil.getTime()) ? nowCivil.getUTCHours() : 12;

    // 1. Bình minh / Hoàng hôn: ưu tiên giờ gần sự kiện nhất
    if (selected.timeHint === "sunrise" || selected.timeHint === "sunset") {
      let kind = selected.timeHint;
      if (selected.sun === "both" && isToday) {
        const sunrise = eventFor(f, "sunrise");
        if (sunrise && num(sunrise.utc) && num(nowUtc) && nowUtc <= sunrise.utc) kind = "sunrise";
      }
      const ev = eventFor(f, kind);
      if (ev && num(ev.utc)) {
        let best = null;
        let minDiff = Infinity;
        hours.forEach(function (o) {
          const diff = Math.abs(o.utc - ev.utc);
          if (num(diff) && diff < minDiff) {
            minDiff = diff;
            best = o;
          }
        });
        if (best && minDiff <= 2 * 3600000) return best;
      }
    }

    // 2. Hoạt động ban đêm: ưu tiên giờ ban đêm thực tế (is_day === 0); nếu thiếu is_day thì fallback 20h–04h
    if (selected.timeHint === "night" && selected.id !== "moonrise") {
      const nightUpcoming = hours.filter(function (o) {
        const h = o.dt.getUTCHours();
        const daylight = datum(f.hourly.is_day, o.i);
        return (!isToday || o.utc >= nowUtc) && (daylight === 0 || ((daylight !== 0 && daylight !== 1) && (h >= 20 || h < 5)));
      });
      if (nightUpcoming.length) {
        if (isToday && (curHourNum < 5 || curHourNum >= 20)) {
          return nightUpcoming[0];
        }
        const at21 = nightUpcoming.find(function (o) { return o.dt.getUTCHours() === 21; });
        return at21 || nightUpcoming[0];
      }
    }

    // 3. Hôm nay: lấy giờ hiện tại/sắp tới gần nhất
    if (isToday && num(nowUtc)) {
      const upcoming = hours.find(function (o) { return o.utc >= nowUtc; });
      if (upcoming) return upcoming;
    }

    // 4. Ngày tương lai ở chế độ Cả ngày: chọn 08:00 thay vì 00:00 nửa đêm
    if (!isToday && part === "all") {
      const morningPick = hours.find(function (o) { return o.dt.getUTCHours() >= 8; });
      if (morningPick) return morningPick;
    }

    return hours[0];
  }

  function marineAt(utc, p) {
    const m = state.marine;
    if (!isSea() || !m || m.key !== bridge.marineKey(p)) return { status: "loading" };
    if (
      m.status === "loading" ||
      m.status === "idle" ||
      (m.status === "ready" && (!num(m.loadedAt) || Date.now() - m.loadedAt < 0 || Date.now() - m.loadedAt >= MARINE_TTL_MS))
    ) {
      return { status: "loading" };
    }
    if (m.status === "error") return { status: "error", code: m.errStatus };
    const d = m.data;
    if (!d || !num(d.latitude) || !num(d.longitude) || !d.hourly || !Array.isArray(d.hourly.time)) {
      return { status: "none" };
    }
    const dist = bridge.helpers.haversineKm(p.lat, p.lon, d.latitude, d.longitude);
    if (!num(dist) || dist > MAX_MARINE_KM) return { status: "far", distance: dist };
    const ix = d.hourly.time.findIndex(function (v) { return stamp(v, d) === utc; });
    const keys = [
      "wave_height",
      "wave_period",
      "wave_direction",
      "sea_surface_temperature",
      "swell_wave_height",
      "sea_level_height_msl"
    ];
    if (ix < 0 || !keys.some(function (k) { return num(datum(d.hourly[k], ix)); })) {
      return { status: "none", distance: dist };
    }
    return { status: "ready", data: d, idx: ix, distance: dist };
  }

  function metricCard(label, value, sub, tone) {
    const toneClass = tone ? " tone-" + tone : "";
    return (
      '<div class="travel-metric' + toneClass + '">' +
      "<span>" + esc(label) + "</span>" +
      '<strong class="tabular">' + esc(value == null ? t("missing") : value) + "</strong>" +
      (sub ? '<small class="travel-metric-sub">' + esc(sub) + "</small>" : "") +
      "</div>"
    );
  }

  function formatCompass(deg) {
    if (!bounded(deg, 0, 360)) return "";
    const shortDir = typeof bridge.helpers.getWindDirectionLabel === "function"
      ? bridge.helpers.getWindDirectionLabel(deg, true)
      : "";
    return shortDir ? shortDir + " (" + Math.round(deg) + "°)" : Math.round(deg) + "°";
  }

  function isHazardHour(h, i, f, w, hour, p) {
    const code = datum(h.weather_code, i);
    const gust = datum(h.wind_gusts_10m, i);
    const feels = datum(h.apparent_temperature, i);
    const visibility = datum(h.visibility, i);
    const rain = datum(h.precipitation, i);
    const wind = datum(h.wind_speed_10m, i);
    if ((num(visibility) && visibility >= 0 && visibility < 2000) || (num(rain) && rain >= 7) || (num(wind) && wind >= 45)) return true;
    if (SEVERE_WMO.includes(code) || FOG_WMO.includes(code)) return true;
    if (num(gust) && gust >= 40) return true;
    if (num(feels) && (feels >= 35 || feels <= 5)) return true;
    const uv = datum(h.uv_index, i);
    if (datum(h.is_day, i) === 1 && num(uv) && (uv >= 8 || (ADVICE_PROFILE[selected.id] === 'sport' && uv >= 6)) && selected.id !== 'laundry' && selected.id !== 'carwash') return true;
    const a = selected.aqi && bridge.helpers.getHourlyAir(w.air, f, hour.rawTime);
    if (a && num(a.aqi) && a.aqi >= 101) return true;
    const sea = selected.marine ? marineAt(hour.utc, p) : null;
    const wave = sea && sea.status === 'ready' ? datum(sea.data.hourly.wave_height, sea.idx) : null;
    return num(wave) && wave >= 2.5;
  }

  function buildPartOptions() {
    const partEl = $("travel-part");
    if (!partEl) return;
    const keys = ["all", "morning", "noon", "afternoon", "evening", "night"];
    const optionHTML = keys.map(function (k) {
      return '<option value="' + k + '">' + esc(t(k)) + "</option>";
    }).join("");
    if (partEl.dataset.optionLang !== lang() || partEl.options.length !== keys.length) {
      partEl.innerHTML = optionHTML;
      partEl.dataset.optionLang = lang();
    }
    partEl.value = part;
    if (shared.refreshStyledSelect) shared.refreshStyledSelect(partEl);
  }

  function renderDetailHead(f, p, u) {
    const headEl = $("travel-detail-head");
    if (!headEl) return;
    const placeText = typeof bridge.helpers.formatPlaceFull === "function"
      ? bridge.helpers.formatPlaceFull(p)
      : [p.name, p.state, p.country].filter(Boolean).join(", ");
    const isScored = Boolean(selected.legacy && SCORED_LEGACY.includes(selected.legacy));

    let html =
      '<div class="travel-detail-top">' +
      '<div><span class="travel-eyebrow">' + esc(t("conditions")) + "</span>" +
      '<h2 id="travel-detail-title">' + esc(selected[lang()]) + "</h2></div>" +
      '<div class="travel-detail-actions">' +
      '<span class="travel-mode' + (isScored ? " is-scored" : "") + '">' + esc(isScored ? t("legacyRated") : t("forecastOnly")) + "</span>" +
      "</div></div>" +
      '<p class="travel-location"><i data-lucide="map-pin" aria-hidden="true"></i><span>' + esc(placeText) + "</span>" +
      (selected.elevation && num(f.elevation)
        ? '<span class="travel-elev-chip tabular">' +
          esc(t("modelHeight")) + ": " +
          esc(u.isMetric ? Math.round(f.elevation) + " m" : Math.round(f.elevation * 3.28084) + " ft") +
          "</span>"
        : "") +
      "</p>";

    if (state.stale) {
      html += '<div class="travel-warning"><i data-lucide="clock-alert" aria-hidden="true"></i><span>' + esc(t("stale")) + "</span></div>";
    }
    headEl.innerHTML = html;
  }

  function renderSunBox(f) {
    const box = $("travel-sun-box");
    if (!box) return;
    if (!selected.sun) {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }
    box.hidden = false;
    if (selected.sun === "both") {
      const sr = eventFor(f, "sunrise");
      const ss = eventFor(f, "sunset");
      box.innerHTML =
        '<div class="travel-sun-grid">' +
        '<div class="travel-sun-card"><i data-lucide="sunrise" aria-hidden="true"></i><div><span>' + esc(t("sunrise")) + '</span><strong class="tabular">' + esc(sr ? timeOf(sr.dt) : "—") + '</strong><small class="tabular">' +
        esc(sr ? sunWindowTime(bridge.helpers.civilDateAfterHours(sr.raw, f, -1)) + " – " + sunWindowTime(bridge.helpers.civilDateAfterHours(sr.raw, f, 1)) : t("notSun")) + "</small></div></div>" +
        '<div class="travel-sun-card"><i data-lucide="sunset" aria-hidden="true"></i><div><span>' + esc(t("sunset")) + '</span><strong class="tabular">' + esc(ss ? timeOf(ss.dt) : "—") + '</strong><small class="tabular">' +
        esc(ss ? sunWindowTime(bridge.helpers.civilDateAfterHours(ss.raw, f, -1)) + " – " + sunWindowTime(bridge.helpers.civilDateAfterHours(ss.raw, f, 1)) : t("notSun")) + "</small></div></div>" +
        '</div><p class="travel-muted travel-sun-note">' + esc(sr || ss ? t("referenceWindow") : t("notSun")) + "</p>";
      return;
    }

    const ev = eventFor(f, selected.sun);
    const iconName = selected.sun === "sunrise" ? "sunrise" : "sunset";
    box.innerHTML =
      '<div class="travel-sun-card is-single"><i data-lucide="' + iconName + '" aria-hidden="true"></i><div>' +
      '<span>' + esc(t(selected.sun)) + '</span><strong class="tabular">' + esc(ev ? timeOf(ev.dt) : "—") + "</strong>" +
      '<small class="tabular">' +
      esc(
        ev
          ? t("sunWindowLabel") + ": " + sunWindowTime(bridge.helpers.civilDateAfterHours(ev.raw, f, -1)) + " – " + sunWindowTime(bridge.helpers.civilDateAfterHours(ev.raw, f, 1))
          : t("notSun")
      ) +
      "</small></div></div>" +
      '<p class="travel-muted travel-sun-note">' + esc(ev ? t("referenceWindow") : t("notSun")) + "</p>";
  }

  function renderComparison(hours, f) {
    const el = $("travel-comparison");
    if (!el) return;
    const h = f.hourly;
    const eligible =
      !selected.isHighRisk &&
      !selected.legacy &&
      !selected.legacyCard &&
      !selected.marine &&
      selected.id !== "rainphoto" &&
      selected.id !== "moonrise" &&
      !selected.sun;

    if (!eligible || !hours.length) {
      el.hidden = true;
      el.innerHTML = "";
      return;
    }

    const nowUtc = currentHourStamp(f);
    const candidates = hours.filter(function (x) {
      const pop = datum(h.precipitation_probability, x.i);
      const nightOnly = ["stars", "milkyway", "aurora", "fireflies", "moon", "meteor", "planets"].includes(selected.id);
      return (selected.id !== "rainbow" || datum(h.is_day, x.i) === 1) && (!nightOnly || datum(h.is_day, x.i) === 0) && (!num(nowUtc) || x.utc >= nowUtc) && bounded(pop, 0, 100);
    });
    if (!candidates.length) {
      el.hidden = true;
      el.innerHTML = "";
      return;
    }

    const minPop = Math.min.apply(null, candidates.map(function (x) { return datum(h.precipitation_probability, x.i); }));
    const tied = candidates.filter(function (x) { return datum(h.precipitation_probability, x.i) === minPop; });
    const best =
      selected.timeHint !== "night"
        ? tied.find(function (x) { const hr = x.dt.getUTCHours(); return hr >= 6 && hr <= 19; }) || tied[0]
        : tied[0];

    el.hidden = false;
    el.innerHTML =
      "<p>" +
      esc(t("leastRain")) +
      ': <strong class="tabular">' +
      esc(timeOf(best.dt) + (best.sup || "") + " · " + shortDateOf(best.dt) + " · " + Math.round(minPop) + "%") +
      "</strong><br><small>" +
      esc(t("leastRainNote")) +
      "</small></p>";
  }

  function renderHoursStrip(hours, current, f, u, forceCenter) {
    const wrap = $("travel-hours-section");
    const strip = $("travel-hours");
    const emptyEl = $("travel-hours-empty");
    if (!wrap || !strip || !emptyEl) return;

    const h = f.hourly;
    const sig = [
      placeKey,
      day,
      part,
      lang(),
      u.tempU,
      state.loadedAt || 0,
      selected.id,
      state.marine && state.marine.status,
      state.marine && state.marine.loadedAt,
      hours.map(function (o) { return o.utc; }).join(",")
    ].join("|");

    renderedHoursData = hours;

    if (!hours.length) {
      renderedHoursSig = sig;
      strip.innerHTML = "";
      strip.hidden = true;
      emptyEl.hidden = false;
      emptyEl.textContent = t("noneHours");
      hoursHints.update();
      return;
    }

    strip.hidden = false;
    emptyEl.hidden = true;

    const rebuilt = sig !== renderedHoursSig;
    const oldScroll = strip.scrollLeft;
    const focusedKey = strip.contains(document.activeElement) ? document.activeElement.dataset.utc : null;
    if (rebuilt) {
      renderedHoursSig = sig;
      strip.innerHTML = hours
        .map(function (o) {
          const code = datum(h.weather_code, o.i);
          const isDayVal = datum(h.is_day, o.i);
          const isDay = isDayVal === 1 ? true : isDayVal === 0 ? false : null;
          const wmo = typeof bridge.helpers.describeWmo === "function"
            ? bridge.helpers.describeWmo(code, isDay)
            : { icon: "cloud", text: "" };
          const tempVal = datum(h.temperature_2m, o.i);
          const popVal = datum(h.precipitation_probability, o.i);
          const hazardWeather = state.weather;
          const hasHazard = hazardWeather && isHazardHour(h, o.i, f, hazardWeather, o, hazardWeather.place);
          const dateLabel = shortDateOf(o.dt) + (o.offsetText ? " · " + o.offsetText : "");

          return (
            '<button type="button" role="option" class="travel-hour tabular" data-utc="' + esc(o.utc) + '">' +
            '<span class="travel-hour-top"><span>' + esc(timeOf(o.dt) + (o.sup || "")) + "</span>" +
            (hasHazard ? '<span class="travel-hour-dot" aria-hidden="true"></span>' : "") +
            "</span>" +
            '<span class="travel-hour-icon"><i data-lucide="' + esc(wmo.icon) + '" aria-hidden="true"></i></span>' +
            '<strong class="travel-hour-temp">' + esc(num(tempVal) ? u.temp(tempVal) + "°" : "--") + "</strong>" +
            '<span class="travel-hour-rain">' + esc(bounded(popVal, 0, 100) ? Math.round(popVal) + "%" : "—") + "</span>" +
            "<small>" + esc(dateLabel) + "</small>" +
            "</button>"
          );
        })
        .join("");
      refreshIcons();
      if (!forceCenter) strip.scrollLeft = oldScroll;
      if (focusedKey) {
        const focusTarget = Array.from(strip.querySelectorAll("button")).find(function (b) { return b.dataset.utc === focusedKey; });
        if (focusTarget) focusTarget.focus({ preventScroll: true });
      }
    }

    let activeBtn = null;
    Array.from(strip.querySelectorAll(".travel-hour")).forEach(function (btn) {
      const isSelected = Boolean(current && btn.dataset.utc === String(current.utc));
      btn.classList.toggle("is-active", isSelected);
      btn.setAttribute("aria-selected", String(isSelected));
      btn.tabIndex = isSelected ? 0 : -1;
      if (isSelected) activeBtn = btn;
    });

    if (forceCenter && activeBtn) {
      const targetLeft = Math.max(0, activeBtn.offsetLeft - (strip.clientWidth - activeBtn.offsetWidth) / 2);
      strip.scrollLeft = targetLeft;
    }
    hoursHints.update();
  }

  function buildMetricByKey(key, h, i, u, w, f, current) {
    const fmtSpeed = function (x) { return fmt(u.wind(x), 1) + " " + u.windU; };
    const fmtPct = function (x) { return Math.round(x) + "%"; };

    if (key === "rainAmount") {
      const amt = datum(h.precipitation, i);
      const val = num(amt) && amt >= 0 ? fmt(u.precip(amt), u.isMetric ? 1 : 2) + " " + u.precipU : null;
      const tone = num(amt) && amt >= 7 ? "danger" : num(amt) && amt >= 2.5 ? "warn" : "";
      return metricCard(t("rainAmount"), val, "", tone);
    }
    if (key === "wind") {
      const spd = datum(h.wind_speed_10m, i);
      const dir = datum(h.wind_direction_10m, i);
      const desc = num(spd) && spd >= 0 && typeof bridge.helpers.getWindDesc === "function"
        ? bridge.helpers.getWindDesc(spd)
        : "";
      const dirTxt = formatCompass(dir);
      const sub = [dirTxt, desc].filter(Boolean).join(" · ");
      const tone = num(spd) && spd >= 45 ? "danger" : num(spd) && spd >= 29 ? "warn" : "";
      return metricCard(t("wind"), num(spd) && spd >= 0 ? fmtSpeed(spd) : null, sub, tone);
    }
    if (key === "gust") {
      const g = datum(h.wind_gusts_10m, i);
      const tone = num(g) && g >= 60 ? "danger" : num(g) && g >= 40 ? "warn" : "";
      return metricCard(t("gust"), num(g) && g >= 0 ? fmtSpeed(g) : null, "", tone);
    }
    if (key === "visibility") {
      const v = datum(h.visibility, i);
      const km = num(v) && v >= 0 ? v / 1000 : null;
      const sub = km !== null && typeof bridge.helpers.getVisDesc === "function" ? bridge.helpers.getVisDesc(km) : "";
      const tone = km !== null && km < 2 ? "danger" : km !== null && km < 5 ? "warn" : "";
      return metricCard(t("visibility"), km !== null ? fmt(u.dist(km), 1) + " " + u.distU : null, sub, tone);
    }
    if (key === "cloud") {
      const v = datum(h.cloud_cover, i);
      return metricCard(t("cloud"), bounded(v, 0, 100) ? fmtPct(v) : null);
    }
    if (key === "dewPoint") {
      const v = datum(h.dew_point_2m, i);
      return metricCard(t("dewPoint"), num(v) ? u.temp(v) + u.tempU : null);
    }
    if (key === "uv") {
      const v = datum(h.uv_index, i);
      const inf = num(v) && v >= 0 && typeof bridge.helpers.getUvInfo === "function" ? bridge.helpers.getUvInfo(v) : null;
      const tone = num(v) && v >= 8 ? "danger" : num(v) && v >= 6 ? "warn" : "";
      return metricCard(t("uv"), num(v) && v >= 0 ? fmt(v, 1) : null, inf ? inf.level : "", tone);
    }
    if (key === "humidity") {
      const v = datum(h.relative_humidity_2m, i);
      return metricCard(t("humidity"), bounded(v, 0, 100) ? fmtPct(v) : null);
    }
    if (key === "aqi") {
      const aq = bridge.helpers.getHourlyAir(w.air, f, current.rawTime);
      const val = aq && num(aq.aqi) && aq.aqi >= 0 ? Math.round(aq.aqi) : null;
      const inf = val !== null && typeof bridge.helpers.getUsAqiInfo === "function" ? bridge.helpers.getUsAqiInfo(val) : null;
      const tone = val !== null && val >= 151 ? "danger" : val !== null && val >= 101 ? "warn" : "";
      return metricCard(t("aqi"), val !== null ? String(val) : null, inf ? inf.label : "", tone);
    }
    return "";
  }

  // Luôn trả về đúng 6 chỉ số (3x2 trên desktop, 2x3 trên mobile) — không lặp thông số của Snapshot Header hay khối Mây 3 tầng
  function getOrderedKeys() {
    const p = selected.priority || "general";
    if (selected.id === "laundry") return ["humidity", "rainAmount", "wind", "gust", "uv", "cloud"];
    if (p === "night") {
      return ["cloud", "visibility", "dewPoint", "rainAmount", "wind", "gust"];
    }
    if (p === "photo") {
      return ["cloud", "visibility", "rainAmount", "wind", "gust", "uv"];
    }
    if (p === "road") {
      return selected.aqi ? ["visibility", "dewPoint", "rainAmount", "wind", "gust", "aqi"] : ["visibility", "dewPoint", "rainAmount", "wind", "gust", "cloud"];
    }
    if (p === "air") {
      return selected.aqi
        ? ["wind", "gust", "visibility", "rainAmount", "uv", "aqi"]
        : ["wind", "gust", "visibility", "rainAmount", "cloud", "uv"];
    }
    if (p === "mountain") {
      return selected.aqi
        ? ["rainAmount", "wind", "gust", "visibility", "uv", "aqi"]
        : ["rainAmount", "wind", "gust", "visibility", "uv", "humidity"];
    }
    if (p === "sea") {
      return selected.aqi
        ? ["wind", "gust", "rainAmount", "uv", "visibility", "aqi"]
        : ["wind", "gust", "rainAmount", "uv", "visibility", "cloud"];
    }
    if (p === "exercise") {
      return ["rainAmount", "wind", "gust", "uv", "humidity", "aqi"];
    }
    return selected.aqi
      ? ["rainAmount", "wind", "gust", "visibility", "uv", "aqi"]
      : ["rainAmount", "wind", "gust", "visibility", "uv", "cloud"];
  }

  function renderMarineBlock(current, p, u) {
    if (!isSea()) return "";
    const m = marineAt(current.utc, p);
    let html = '<div class="travel-subblock"><div class="travel-subblock-head"><h3 class="travel-hours-title"><i data-lucide="waves" aria-hidden="true"></i><span>' + esc(t("marineLabel")) + "</span></h3>";
    if (m.status === "ready" && num(m.distance)) {
      html += '<span class="travel-elev-chip tabular">' + esc(t("marineDistance")) + ": " + esc(fmt(u.dist(m.distance), 1) + " " + u.distU) + "</span>";
    }
    html += "</div>";

    if (m.status === "loading") {
      html += '<p class="travel-muted">' + esc(t("marineLoading")) + '</p><div class="travel-skeleton-grid"><span></span><span></span><span></span></div>';
    } else if (m.status === "error") {
      html +=
        '<div class="travel-warning"><i data-lucide="wifi-off" aria-hidden="true"></i><span>' +
        esc(m.code === 429 ? t("marineRate") : t("marineError")) +
        ' <button type="button" id="travel-marine-retry">' + esc(t("retry")) + "</button></span></div>";
    } else if (m.status === "none") {
      html += '<p class="travel-muted">' + esc(t("marineNo")) + "</p>";
    } else if (m.status === "far") {
      html +=
        '<div class="travel-warning"><i data-lucide="map-pin-off" aria-hidden="true"></i><span>' +
        esc(t("marineFar").replace("{limit}", fmt(u.dist(30), 1) + " " + u.distU)) +
        (num(m.distance) ? " (" + esc(fmt(u.dist(m.distance), 1) + " " + u.distU) + ")" : "") +
        "</span></div>";
    } else if (m.status === "ready") {
      const a = m.data.hourly;
      const j = m.idx;
      const wave = datum(a.wave_height, j);
      const period = datum(a.wave_period, j);
      const dir = datum(a.wave_direction, j);
      const sst = datum(a.sea_surface_temperature, j);
      const swell = datum(a.swell_wave_height, j);
      const level = datum(a.sea_level_height_msl, j);

      const waveTone = num(wave) && wave >= 2.5 ? "danger" : num(wave) && wave >= 1.5 ? "warn" : "";
      const swellTone = num(swell) && swell >= 2.0 ? "warn" : "";
      const levelVal = num(level)
        ? (Math.abs(u.length(level)) < 0.005 ? "0" : (level > 0 ? "+" : "") + fmt(u.length(level), 2)) + " " + u.lengthU
        : null;

      html +=
        '<div class="travel-metrics">' +
        metricCard(t("wave"), num(wave) && wave >= 0 ? fmt(u.length(wave), 2) + " " + u.lengthU : null, "", waveTone) +
        metricCard(t("period"), num(period) && period >= 0 ? fmt(period, 1) + " " + t("sec") : null) +
        metricCard(t("direction"), bounded(dir, 0, 360) ? formatCompass(dir) : null) +
        metricCard(t("water"), num(sst) ? u.temp(sst) + u.tempU : null) +
        metricCard(t("swell"), num(swell) && swell >= 0 ? fmt(u.length(swell), 2) + " " + u.lengthU : null, "", swellTone) +
        metricCard(t("level"), levelVal) +
        '</div><p class="travel-muted">' + esc(t("marineLimit")) + "</p>";
    }

    html += "</div>";
    return html;
  }

  // Lời khuyên theo giờ: thông tin tham khảo, không phải đánh giá an toàn.
  const ADVICE_GROUPS = {
    sport: 'run cycle walk football volleyball badminton tennis golf skating yoga team picnic',
    laundry: 'laundry', carwash: 'carwash',
    outdoor: 'city park landmark historic religious garden teahill waterpark',
    event: 'market festival amusement craft', road: 'drive motorbike roadcycle roadcoast',
    transit: 'train cable', mountain: 'climb-sport viewpoint skywalk trek forestwalk cave trail',
    air: 'kite balloon paraglide aircraft drone', sunphoto: 'sunrise sunset seasun',
    cloudphoto: 'clearphoto cloudphoto', afterrain: 'rainphoto', mist: 'fogphoto cloudhunt',
    rainbow: 'rainbow', photography: 'seaphoto mountainphoto lighthouse architecture streetphoto flowerphoto video',
    coast: 'beachwalk beachplay fishingvillage coastmarket coastcafe beachvolley rocks', swimming: 'swimsea',
    vessel: 'island boat ferry glassboat dolphin turtle', watersport: 'kayak sup sail surf fishing',
    diving: 'snorkel dive', inland: 'lake-swim waterfall-swim rafting watercave waterfall mangrove',
    camping: 'camp nightcamp', seasonal: 'rice flowers leaves fruit snow',
    wildlife: 'birds wildlifepark farm', fireflies: 'fireflies',
    nightsky: 'stars moon moonrise meteor milkyway planets', aurora: 'aurora'
  };
  const ADVICE_PROFILE = Object.create(null);
  Object.keys(ADVICE_GROUPS).forEach(function (name) {
    ADVICE_GROUPS[name].split(' ').forEach(function (id) { ADVICE_PROFILE[id] = name; });
  });

  function activityAdvice(current, f, w, p, u) {
    const en = lang() === 'en', h = f.hourly, i = current.i;
    const profile = ADVICE_PROFILE[selected.id] || 'outdoor';
    const val = function (key) { return datum(h[key], i); };
    const tr = function (vi, english) { return en ? english : vi; };
    const code = val('weather_code'), pop = val('precipitation_probability');
    const amount = val('precipitation'), gust = val('wind_gusts_10m'), wind = val('wind_speed_10m');
    const vis = val('visibility'), cloud = val('cloud_cover'), uv = val('uv_index'), daylight = val('is_day'), feels = val('apparent_temperature');
    const air = selected.aqi && typeof bridge.helpers.getHourlyAir === 'function' ? bridge.helpers.getHourlyAir(w.air, f, current.rawTime) : null;
    const aqi = air && num(air.aqi) && air.aqi >= 0 ? air.aqi : null;
    const windText = function (x) { return fmt(u.wind(x), 1) + ' ' + u.windU; };
    const visText = function (x) { return fmt(u.dist(x / 1000), 1) + ' ' + u.distU; };
    const seaProfiles = ['coast','swimming','vessel','watersport','diving'];
    const seaData = selected.marine ? marineAt(current.utc, p) : null;
    const seaWave = seaData && seaData.status === 'ready' ? datum(seaData.data.hourly.wave_height, seaData.idx) : null;
    const skyProfiles = ['nightsky','aurora'];
    const isSkyActivity = (skyProfiles.includes(profile) && selected.id !== 'moonrise') || selected.id === 'nightcamp';
    const isRainCode = num(code) && ((code >= 51 && code <= 55) || (code >= 61 && code <= 65) || (code >= 80 && code <= 82));
    const isFreezingCode = [56, 57, 66, 67].includes(code);
    let title = '', message = '', kind = 'info';
    let note = tr('Dự báo tham khảo, không xác nhận điều kiện thực tế.', 'Forecast for reference; actual conditions can differ.');
    if (selected.id === 'rocks') note = tr('Sóng mô hình không đại diện sát bờ; web không xác nhận thủy triều hay độ an toàn của ghềnh đá.', 'Modelled waves may differ at the shore; the site does not establish local tides or rocky shore safety.');
    else if (selected.id === 'waterpark') note = tr('Dự báo không xác nhận công viên đang mở cửa.', 'The forecast does not confirm that the park is open.');
    else if (profile === 'swimming') note = tr('Dự báo không xác nhận an toàn bãi tắm hay dòng chảy.', 'The forecast does not establish beach or current safety.');
    else if (profile === 'vessel') note = tr('Số liệu biển mô hình không xác nhận điều kiện tại vị trí tàu.', 'Marine model data does not establish conditions at the vessel.');
    else if (profile === 'watersport' || profile === 'diving') note = tr('Dự báo không xác nhận điều kiện an toàn trên biển.', 'The forecast does not establish marine safety.');
    else if (profile === 'coast') note = tr('Số liệu biển mô hình không đại diện chính xác điều kiện tại bờ.', 'Marine model data may not represent conditions at the shore.');
    else if (selected.marine && ['sunphoto','photography'].includes(profile)) note = tr('Mây không đảm bảo chất lượng ảnh; dữ liệu biển không đại diện chính xác tại bờ.', 'Cloud cover does not guarantee photo quality; marine data may not represent the shore.');
    else if (profile === 'inland') note = tr('Web không theo dõi dòng chảy, lũ thượng nguồn hoặc điều kiện cứu hộ.', 'River flow, upstream flooding and rescue conditions are not monitored.');
    else if (profile === 'air') note = selected.id === 'kite' ? tr('Dự báo không phản ánh chướng ngại vật hay gió tức thời tại chỗ.', 'The forecast does not reflect obstacles or moment-to-moment wind at the site.') : tr('Dự báo mặt đất không xác nhận an toàn bay hoặc điều kiện trên cao.', 'A surface forecast does not establish flight safety or conditions aloft.');
    else if (profile === 'road') note = tr('Dự báo tại một điểm không đại diện toàn tuyến hoặc độ trơn mặt đường.', 'A single-point forecast does not represent the whole route or road traction.');
    else if (['mountain','camping'].includes(profile) || (selected.isHighRisk && ['mist','photography','seasonal'].includes(profile))) note = tr('Dự báo không theo dõi sạt lở, lũ quét hay tình trạng đường.', 'The forecast does not monitor landslides, flash floods or trail conditions.');
    else if (profile === 'transit') note = tr('Dự báo không xác nhận lịch vận hành thực tế.', 'The forecast does not confirm the actual operating schedule.');
    else if (profile === 'aurora') note = tr('Độ mây không dự báo khả năng có cực quang; xem thêm mục Bầu trời đêm.', 'Cloud cover does not predict aurora occurrence; see the Night Sky page.');
    else if (profile === 'nightsky') note = tr('Chưa xét ô nhiễm ánh sáng hay vị trí thiên thể; không đảm bảo quan sát được.', 'Light pollution and celestial position are not assessed; visibility is not guaranteed.');
    else if (profile === 'fireflies' || profile === 'wildlife') note = tr('Dự báo không xác nhận khả năng gặp động vật hay sinh vật.', 'The forecast does not confirm wildlife sightings.');
    else if (profile === 'seasonal') note = tr('Dự báo không xác nhận mùa hoa, quả hay tình trạng thực tế tại điểm đến.', 'The forecast does not confirm seasonal conditions at the destination.');
    else if (profile === 'rainbow') note = tr('Dự báo không xác nhận cầu vồng sẽ xuất hiện.', 'The forecast does not confirm a rainbow will appear.');
    else if (profile === 'mist') note = tr('Dự báo không xác nhận sương hay biển mây thực tế.', 'The forecast does not confirm mist or a sea of clouds.');
    else if (profile === 'afterrain') note = tr('Dự báo không xác nhận mưa đã kết thúc tại điểm chụp.', 'The forecast does not confirm rain has ended at the location.');
    else if (profile === 'event') note = tr('Dự báo không xác nhận sự kiện có diễn ra hay không.', 'The forecast does not confirm whether the event will take place.');
    else if (profile === 'laundry') note = tr('Chỉ xét mốc giờ này, chưa đảm bảo đồ sẽ khô.', 'This hour alone does not guarantee clothes will dry.');
    else if (profile === 'carwash') note = tr('Mốc giờ này không đại diện cho dự báo mưa nhiều ngày tới.', 'This hour does not represent rain over the following days.');
    else if (['sunphoto','photography','cloudphoto'].includes(profile)) note = tr('Mây dự báo không đảm bảo ánh sáng hay chất lượng ảnh thực tế.', 'Forecast clouds do not guarantee actual lighting or photo quality.');

    // Rủi ro dự báo được ưu tiên trước chỉ số đặc thù. Không dùng ngưỡng sóng để xác nhận an toàn.
    if (num(code) && code >= 95 && code <= 99) {
      title = tr('Dự báo có dông','Thunderstorms forecast'); message = tr('Kiểm tra cảnh báo địa phương và tránh phơi mình ngoài trời khi có dông.','Check local warnings and avoid exposed outdoor locations during thunderstorms.'); kind = 'warning';
    } else if (isFreezingCode) {
      title = tr('Có giáng thủy đóng băng','Freezing precipitation forecast'); message = tr('Kiểm tra cảnh báo và điều kiện trơn trượt thực tế.','Check warnings and actual slippery conditions.'); kind = 'warning';
    } else if ([71,73,75,77,85,86].includes(code)) {
      title = tr('Dự báo có tuyết','Snow forecast'); message = tr('Kiểm tra điều kiện thực tế và cảnh báo địa phương.','Check actual conditions and local warnings.'); kind = 'warning';
    } else if ([65,82].includes(code) || (num(amount) && amount >= 7)) {
      title = tr('Chú ý giáng thủy lớn','Heavy precipitation to note');
      message = num(amount) && amount >= 7 ? tr('Giáng thủy trong giờ trước: ','Precipitation in the preceding hour: ') + fmt(u.precip(amount), u.isMetric ? 1 : 2) + ' ' + u.precipU + '.' : tr('Mã thời tiết dự báo mưa lớn; kiểm tra cảnh báo tại chỗ.','The weather code indicates heavy rain; check local warnings.'); kind = 'warning';
    } else if (num(gust) && gust >= 40) {
      title = tr('Chú ý gió giật','Watch for gusts'); message = tr('Gió giật dự báo ','Forecast gusts: ') + windText(gust) + tr('; kiểm tra điều kiện thực tế.','; check actual conditions.'); kind = 'warning';
    } else if (num(wind) && wind >= 45) {
      title = tr('Chú ý gió mạnh','Strong wind to note'); message = tr('Gió dự báo ','Forecast wind: ') + windText(wind) + '.'; kind = 'warning';
    } else if ((num(vis) && vis >= 0 && vis < 2000) || [45,48].includes(code)) {
      title = tr('Sương mù hoặc tầm nhìn hạn chế','Fog or limited visibility'); message = num(vis) && vis >= 0 ? tr('Tầm nhìn dự báo ','Forecast visibility: ') + visText(vis) + tr('; kiểm tra điều kiện tại chỗ.','; check actual conditions.') : tr('Dự báo có sương mù; kiểm tra điều kiện tại chỗ.','Fog is forecast; check conditions at the location.'); kind = 'warning';
    } else if (num(feels) && (feels >= 35 || feels <= 5)) {
      title = feels >= 35 ? tr('Chú ý nhiệt độ cảm nhận cao','High apparent temperature') : tr('Chú ý nhiệt độ cảm nhận thấp','Low apparent temperature');
      message = tr('Nhiệt độ cảm nhận dự báo ','Forecast apparent temperature: ') + u.temp(feels) + u.tempU + tr('; chuẩn bị phù hợp với điều kiện thực tế.','; prepare for actual conditions.'); kind = 'warning';
    } else if (aqi !== null && aqi >= 101 && selected.aqi) {
      title = tr('Chú ý chất lượng không khí','Air quality to note');
      message = tr('US AQI mô hình ','Modelled US AQI: ') + Math.round(aqi) + (aqi >= 151
        ? tr('; mọi người nên cân nhắc giảm vận động kéo dài ngoài trời, nhất là nhóm nhạy cảm.', '; consider reducing prolonged outdoor exertion, especially for sensitive groups.')
        : tr('; người nhạy cảm nên kiểm tra khuyến cáo phù hợp.', '; sensitive groups should check relevant guidance.'));
      kind = 'warning';
    } else if (num(seaWave) && seaWave >= 2.5) {
      const wave = seaWave;
      title = tr('Chú ý sóng lớn theo mô hình','High modelled waves'); message = tr('Sóng có nghĩa dự báo: ','Modelled significant wave height: ') + fmt(u.length(wave), 2) + ' ' + u.lengthU + tr('; kiểm tra cảnh báo biển địa phương.','; check local marine warnings.'); kind = 'warning';
    } else if (bounded(pop, 65, 100) || (num(amount) && amount >= 0.5) || isRainCode) {
      title = tr('Chú ý mưa','Rain to note');
      message = bounded(pop, 65, 100)
        ? tr('Xác suất mưa tại giờ này: ','Rain probability for this hour: ') + Math.round(pop) + '%.'
        : num(amount) && amount >= 0.5
          ? tr('Giáng thủy trong giờ trước: ','Precipitation in the preceding hour: ') + fmt(u.precip(amount), u.isMetric ? 1 : 2) + ' ' + u.precipU + '.'
          : tr('Dự báo có mưa tại giờ này.','Rain is forecast for this hour.');
      kind = 'warning';
    } else if (profile === 'rainbow' && daylight === 0) {
      title = tr('Giờ được chọn là ban đêm','The selected hour is at night'); message = tr('Cầu vồng thông thường cần ánh sáng Mặt trời; chọn giờ ban ngày để xem dự báo.','Ordinary rainbows need sunlight; choose a daytime hour to inspect the forecast.'); kind = 'warning';
    } else if (profile === 'laundry' && daylight === 0) {
      title = tr('Giờ được chọn là ban đêm','The selected hour is at night'); message = tr('Kiểm tra độ ẩm và các giờ ban ngày trước khi phơi.','Check humidity and daytime hours before hanging laundry.'); kind = 'warning';
    } else if (profile === 'laundry' && num(val('temperature_2m')) && val('temperature_2m') < 20) {
      title = tr('Nhiệt độ dưới ngưỡng phơi tham khảo','Below the reference drying temperature'); message = tr('Nhiệt độ dự báo: ','Forecast temperature: ') + u.temp(val('temperature_2m')) + u.tempU + '.'; kind = 'warning';
    } else if (daylight === 1 && num(uv) && (uv >= 8 || (profile === 'sport' && uv >= 6)) && profile !== 'laundry' && profile !== 'carwash') {
      title = tr('Chú ý tia UV','UV exposure to note'); message = tr('Chỉ số UV dự báo ','Forecast UV index: ') + fmt(uv, 1) + tr('; cân nhắc chống nắng khi ở ngoài trời.','; consider sun protection outdoors.'); kind = 'warning';
    } else if (seaProfiles.includes(profile)) {
      const m = seaData;
      const wave = seaWave;
      if (num(wave) && wave >= 0) {
        title = tr('Xem điều kiện sóng','Review wave conditions'); message = tr('Sóng có nghĩa theo mô hình: ','Modelled significant wave height: ') + fmt(u.length(wave), 2) + ' ' + u.lengthU + '.';
      } else {
        title = m.status === 'loading' ? tr('Đang tải dữ liệu sóng','Loading wave data') : tr('Chưa có dữ liệu sóng phù hợp','Suitable wave data unavailable');
        message = m.status === 'loading' ? tr('Vui lòng chờ dữ liệu biển cho giờ đã chọn.','Waiting for marine data for the selected hour.') : tr('Kiểm tra thông tin biển địa phương trước khi quyết định.','Check local marine information before deciding.'); kind = 'missing';
      }
    } else if ((isSkyActivity || profile === 'fireflies') && daylight === 1) {
      title = tr('Giờ được chọn là ban ngày','The selected hour is daytime'); message = tr('Chọn giờ tối để xem dự báo cho thời điểm quan sát.','Choose an evening hour to inspect viewing conditions.');
    } else if (isSkyActivity || profile === 'nightsky' || ['sunphoto','cloudphoto','photography'].includes(profile)) {
      if (!bounded(cloud, 0, 100)) { title = tr('Chưa có dữ liệu mây','Cloud data unavailable'); message = tr('Chưa thể nhận xét độ che phủ mây tại giờ này.','Cloud cover cannot be assessed for this hour.'); kind = 'missing'; }
      else {
        title = tr('Xem độ che phủ mây','Review cloud cover');
        message = tr('Mây tổng dự báo ','Forecast total cloud cover: ') + Math.round(cloud) + '%' + (cloud >= 70 && (isSkyActivity || profile === 'nightsky' || profile === 'sunphoto') ? tr('; mây nhiều có thể che khuất tầm nhìn.','; extensive cloud may obstruct the view.') : '.');
      }
    } else if (profile === 'mist' || profile === 'road' || profile === 'transit') {
      if (!num(vis) || vis < 0) { title = tr('Chưa có tầm nhìn dự báo','Visibility data unavailable'); message = tr('Kiểm tra điều kiện thực tế tại địa điểm.','Check actual conditions at the location.'); kind = 'missing'; }
      else { title = tr('Xem tầm nhìn','Review visibility'); message = tr('Tầm nhìn dự báo tại điểm đã chọn: ','Forecast visibility at the selected point: ') + visText(vis) + '.'; }
    } else if (profile === 'air') {
      if (!num(gust) || gust < 0) { title = tr('Chưa có dữ liệu gió giật','Gust data unavailable'); message = tr('Kiểm tra gió thực tế tại nơi hoạt động.','Check actual wind at the activity site.'); kind = 'missing'; }
      else { title = tr('Xem gió giật','Review gusts'); message = tr('Gió giật dự báo ','Forecast gusts: ') + windText(gust) + '.'; }
    } else {
      if (!bounded(pop, 0, 100)) { title = tr('Chưa có xác suất mưa','Rain probability unavailable'); message = tr('Kiểm tra dự báo và điều kiện thực tế trước khi tham gia.','Check forecasts and actual conditions before participating.'); kind = 'missing'; }
      else {
        title = pop >= 65 ? tr('Chú ý khả năng mưa','Rain probability to note') : tr('Xem khả năng mưa','Review rain probability');
        message = tr('Xác suất mưa tại giờ này: ','Rain probability for this hour: ') + Math.round(pop) + '%.';
        if (profile === 'laundry') message += pop >= 65 ? tr(' Cân nhắc che hoặc mang đồ vào.', ' Consider covering or bringing laundry indoors.') : tr(' Kiểm tra các giờ tiếp theo trước khi phơi.', ' Check the following hours before hanging laundry.');
        else if (profile === 'carwash') message += tr(' Xem thêm dự báo rửa xe 3 ngày bên dưới.', ' See the three-day car wash outlook below.');
        else if (profile === 'sport' && pop >= 65) message += tr(' Chuẩn bị phương án vận động trong nhà.', ' Consider an indoor exercise alternative.');
        else if (['outdoor','event','seasonal','wildlife'].includes(profile) && pop >= 65) message += tr(' Chuẩn bị phương án tránh mưa.', ' Prepare shelter from rain.');
        if (pop >= 65) kind = 'warning';
      }
    }
    // Gợi ý nói về hành động; khung cảnh báo và các thẻ chỉ số giữ số liệu.
    // Không lặp lại cùng một con số đã có ở phần dự báo hoặc điều kiện bất lợi.
    const originalTitle = title;
    const titleIs = function (vi, english) { return originalTitle === tr(vi, english); };
    const prep = function () {
      if (selected.id === 'rocks') return tr('Kiểm tra thủy triều, lối vào và điều kiện thực tế; tránh đến sát mép đá khi không bảo đảm.', 'Check local tides, access and conditions; stay away from exposed rock edges when conditions are uncertain.');
      if (selected.id === 'waterpark') return tr('Kiểm tra giờ mở cửa và tình trạng hoạt động trước khi đến.', 'Check opening times and operating status before visiting.');
      if (profile === 'vessel') return tr('Liên hệ đơn vị vận hành để kiểm tra lịch và điều kiện trước khi khởi hành.', 'Contact the operator about the schedule and conditions before departure.');
      if (profile === 'swimming') return tr('Hỏi nhân viên cứu hộ và chỉ xuống nước tại khu vực được phép.', 'Ask lifeguards and enter the water only in permitted areas.');
      if (profile === 'watersport' || profile === 'diving') return tr('Kiểm tra điều kiện tại chỗ và trao đổi với người hướng dẫn trước khi tham gia.', 'Check local conditions and consult an instructor before taking part.');
      if (profile === 'coast') return tr('Kiểm tra tình trạng bãi và lối tiếp cận trước khi đến gần mép nước.', 'Check shore conditions and access before approaching the water.');
      if (profile === 'inland') return tr('Hỏi người quản lý địa điểm về dòng chảy và điều kiện cứu hộ trước khi tham gia.', 'Ask the site operator about currents and rescue provision before taking part.');
      if (profile === 'air') return selected.id === 'kite' ? tr('Chọn nơi rộng, tránh đường dây điện và kiểm tra điều kiện tại chỗ.', 'Choose an open area away from power lines and check local conditions.') : tr('Kiểm tra quy định, điều kiện tại chỗ và hướng dẫn của đơn vị vận hành.', 'Check regulations, local conditions and operator guidance.');
      if (profile === 'road') return tr('Kiểm tra tình trạng toàn tuyến và chuẩn bị phương án điều chỉnh hành trình.', 'Check conditions along the whole route and prepare to adjust the journey.');
      if (profile === 'transit') return tr('Kiểm tra lịch và thông báo vận hành trước khi đi.', 'Check schedules and operator notices before travelling.');
      if (profile === 'mountain' || profile === 'camping') return tr('Kiểm tra đường đi, cảnh báo địa phương và chuẩn bị phương án quay lại.', 'Check the route and local warnings, and plan a way back.');
      if (profile === 'laundry') return tr('Xem các giờ tiếp theo và chọn nơi phơi có thể che chắn.', 'Check the following hours and choose a place where laundry can be sheltered.');
      if (profile === 'carwash') return tr('Xem dự báo rửa xe nhiều ngày bên dưới trước khi chọn thời điểm.', 'Check the multi-day car wash outlook below before choosing a time.');
      if (profile === 'sport') return tr('Chọn thời gian và cường độ phù hợp; chuẩn bị nước uống và chỗ nghỉ.', 'Choose a suitable time and intensity; bring water and plan breaks.');
      if (profile === 'event') return tr('Kiểm tra lịch và chuẩn bị phương án trú hoặc đổi giờ nếu cần.', 'Check the schedule and plan shelter or an alternative time if needed.');
      if (profile === 'rainbow') return tr('Chọn giờ ban ngày và kiểm tra điều kiện ánh sáng tại điểm chụp.', 'Choose a daytime hour and check light at the location.');
      if (profile === 'fireflies' || profile === 'wildlife') return tr('Kiểm tra thời gian phù hợp và quy định quan sát tại địa điểm.', 'Check suitable viewing times and local rules.');
      if (profile === 'seasonal') return tr('Kiểm tra mùa và tình trạng thực tế tại điểm đến trước khi đi.', 'Check the season and actual conditions at the destination before travelling.');
      if (profile === 'nightsky' || profile === 'aurora' || isSkyActivity) return tr('Chọn điểm quan sát phù hợp, tránh ánh đèn và xem thêm thông tin thiên văn.', 'Choose a suitable viewing location away from bright lights and check the astronomy information.');
      if (['sunphoto','cloudphoto','photography','afterrain','mist'].includes(profile)) return tr('Chuẩn bị thời điểm và vị trí chụp linh hoạt theo ánh sáng thực tế.', 'Keep the shooting time and location flexible for actual lighting.');
      return tr('Chuẩn bị phương án điều chỉnh thời gian hoặc địa điểm nếu điều kiện thay đổi.', 'Be prepared to adjust the time or location if conditions change.');
    };
    const weatherHazard = SEVERE_WMO.includes(code) || (num(code) && code >= 95 && code <= 99) || FOG_WMO.includes(code) ||
      (num(vis) && vis >= 0 && vis < 2000) || (num(amount) && amount >= 7) ||
      (num(wind) && wind >= 45) || (num(gust) && gust >= 40) || (num(feels) && (feels >= 35 || feels <= 5));
    const hasNonTempHazard = (num(gust) && gust >= 40) || (num(wind) && wind >= 45) || FOG_WMO.includes(code) ||
      (num(vis) && vis >= 0 && vis < 2000) || [65,82].includes(code) || (num(amount) && amount >= 7);
    const hasHighWave = selected.marine && num(seaWave) && seaWave >= 2.5;
    let waveInMainMessage = titleIs('Chú ý sóng lớn theo mô hình', 'High modelled waves');

    if (weatherHazard && kind === 'warning') {
      title = tr('Điều kiện bất lợi cần lưu ý', 'Adverse conditions to consider');
      if (num(code) && code >= 95 && code <= 99) {
        message = tr('Tránh nơi trống trải và tìm nơi trú an toàn; không ra ngoài chỉ để tiếp tục hoạt động.', 'Avoid exposed areas and find suitable shelter; do not go outdoors just to continue the activity.');
      } else if ([56,57,66,67,71,73,75,77,85,86].includes(code)) {
        message = tr('Cân nhắc đổi kế hoạch và kiểm tra đường đi, bề mặt trơn trượt tại chỗ.', 'Consider changing plans and check routes and slippery surfaces locally.');
      } else if (hasHighWave && !hasNonTempHazard) {
        waveInMainMessage = true;
        message = profile === 'vessel'
          ? tr('Sóng lớn theo mô hình: cân nhắc hoãn và liên hệ đơn vị vận hành trước khi khởi hành.', 'High modelled waves: consider postponing and contact the operator before departure.')
          : tr('Sóng lớn theo mô hình: tránh xuống nước hoặc đến sát mép nước; kiểm tra cảnh báo địa phương.', 'High modelled waves: stay out of the water and away from the water’s edge; check local warnings.');
        if (num(feels) && feels >= 35) message += tr(' Trời rất nóng: tìm bóng mát và chuẩn bị nước uống.', ' It is very hot: seek shade and bring drinking water.');
        else if (num(feels) && feels <= 5) message += tr(' Trời lạnh: giữ ấm và hạn chế ở ngoài lâu.', ' It is cold: dress warmly and limit time outdoors.');
      } else if (profile === 'laundry') {
        message = hasNonTempHazard
          ? tr('Cân nhắc chuyển đồ vào nơi có mái che khi điều kiện thực tế cho phép.', 'Consider moving laundry under shelter when actual conditions permit.')
          : tr('Kiểm tra điều kiện phơi và dự báo các giờ tiếp theo.', 'Check drying conditions and the forecast for the following hours.');
      } else if (profile === 'carwash') {
        message = hasNonTempHazard
          ? tr('Cân nhắc đổi giờ và xem dự báo rửa xe nhiều ngày bên dưới.', 'Consider another time and check the multi-day car wash outlook below.')
          : tr('Đánh giá riêng giờ đã chọn; xem thêm dự báo rửa xe nhiều ngày bên dưới.', 'This assessment covers the selected hour; see the multi-day car wash outlook below.');
      } else if (num(feels) && feels >= 35 && !hasNonTempHazard) {
        message = tr('Giảm hoạt động ngoài trời kéo dài, tìm bóng mát và chuẩn bị nước uống.', 'Reduce prolonged outdoor activity, seek shade and bring drinking water.');
      } else if (num(feels) && feels <= 5 && !hasNonTempHazard) {
        message = tr('Giữ ấm và cân nhắc rút ngắn thời gian ở ngoài trời.', 'Dress warmly and consider spending less time outdoors.');
      } else if (profile === 'swimming' || profile === 'watersport' || profile === 'diving') {
        message = tr('Cân nhắc hoãn xuống nước; hỏi nhân viên cứu hộ hoặc người hướng dẫn về điều kiện tại chỗ.', 'Consider postponing entering the water; ask lifeguards or instructors about local conditions.');
      } else if (profile === 'air') {
        message = tr('Cân nhắc hoãn hoạt động; kiểm tra điều kiện thực tế và quy định tại chỗ.', 'Consider postponing the activity; check actual conditions and local rules.');
      } else if (profile === 'road') {
        message = tr('Kiểm tra tình trạng toàn tuyến; cân nhắc điều chỉnh hoặc hoãn chuyến nếu điều kiện thực tế không phù hợp.', 'Check conditions along the route; consider changing or postponing the journey if actual conditions are unsuitable.');
      } else if (profile === 'sport') {
        message = tr('Cân nhắc đổi giờ hoặc chuyển vào trong nhà nếu điều kiện thực tế không phù hợp.', 'Consider changing the time or moving indoors if actual conditions are unsuitable.');
      } else {
        message = tr('Cân nhắc hoãn hoặc thay đổi kế hoạch; kiểm tra điều kiện và cảnh báo tại chỗ.', 'Consider postponing or changing plans; check conditions and local warnings.');
      }
    } else if (kind !== 'missing') {
      if (titleIs('Chú ý chất lượng không khí','Air quality to note')) message = aqi >= 151 ? tr('Cân nhắc giảm vận động ngoài trời kéo dài, đặc biệt với người nhạy cảm.', 'Consider reducing prolonged outdoor exertion, especially for sensitive groups.') : tr('Người nhạy cảm nên cân nhắc giảm vận động ngoài trời kéo dài.', 'Sensitive groups should consider reducing prolonged outdoor exertion.');
      else if (titleIs('Chú ý sóng lớn theo mô hình','High modelled waves')) {
        message = profile === 'vessel' ? tr('Cân nhắc hoãn và liên hệ đơn vị vận hành trước khi khởi hành.', 'Consider postponing and contact the operator before departure.') : tr('Tránh xuống nước hoặc đến sát mép nước; kiểm tra cảnh báo địa phương.', 'Stay out of the water and away from the water’s edge; check local warnings.');
      }
      else if (titleIs('Chú ý mưa','Rain to note')) message = profile === 'laundry' ? tr('Cân nhắc che hoặc chuyển đồ vào nơi có mái che.', 'Consider covering laundry or moving it under shelter.') : profile === 'carwash' ? tr('Cân nhắc đổi giờ rửa xe và xem dự báo mưa nhiều ngày bên dưới.', 'Consider washing the car at another time and check the multi-day rain outlook below.') : profile === 'sport' ? tr('Chuẩn bị phương án tập trong nhà hoặc đổi giờ.', 'Prepare an indoor alternative or change the time.') : ['vessel','swimming','watersport','diving','road','transit','air','mountain','camping','inland'].includes(profile) ? prep() : tr('Chuẩn bị phương án tránh mưa hoặc điều chỉnh thời gian.', 'Prepare shelter from rain or adjust the time.');
      else if (titleIs('Chú ý tia UV','UV exposure to note')) { title = tr('Chuẩn bị cho hoạt động','Prepare for the activity'); message = tr('Cân nhắc chống nắng, tìm bóng râm và hạn chế phơi nắng kéo dài.', 'Consider sun protection, shade and limiting prolonged exposure.'); }
      else if (titleIs('Nhiệt độ dưới ngưỡng phơi tham khảo','Below the reference drying temperature')) message = tr('Đồ có thể lâu khô hơn; xem thêm các giờ tiếp theo trước khi phơi.', 'Laundry may take longer to dry; check later hours before hanging it.');
      else if (titleIs('Xem điều kiện sóng','Review wave conditions') || titleIs('Xem tầm nhìn','Review visibility') || titleIs('Xem gió giật','Review gusts') || titleIs('Xem khả năng mưa','Review rain probability') || titleIs('Chú ý khả năng mưa','Rain probability to note')) {
        title = tr('Chuẩn bị cho hoạt động','Prepare for the activity'); message = prep();
      } else if (titleIs('Xem độ che phủ mây','Review cloud cover')) {
        title = tr('Chuẩn bị quan sát hoặc chụp ảnh','Prepare to observe or photograph');
        message = cloud >= 70 && (isSkyActivity || profile === 'nightsky' || profile === 'sunphoto') ? tr('Mây nhiều có thể che khuất; cân nhắc thời điểm khác.', 'Extensive cloud may obstruct the view; consider another time.') : prep();
      }
    }
    // Nếu chỉ số không có trong lưới của hoạt động này, giữ giá trị tại đây thay vì làm mất thông tin.
    const displayedKeys = getOrderedKeys();
    if (titleIs('Xem tầm nhìn','Review visibility') && !displayedKeys.includes('visibility')) message += tr(' Tầm nhìn dự báo: ', ' Forecast visibility: ') + visText(vis) + '.';
    if (titleIs('Xem gió giật','Review gusts') && !displayedKeys.includes('gust')) message += tr(' Gió giật dự báo: ', ' Forecast gusts: ') + windText(gust) + '.';
    if (titleIs('Xem độ che phủ mây','Review cloud cover') && !displayedKeys.includes('cloud')) message += tr(' Mây tổng dự báo: ', ' Forecast total cloud cover: ') + Math.round(cloud) + '%.';
    // Giữ nội dung giới hạn dữ liệu tại một chỗ khi khối lưu ý bên dưới đã có cùng thông tin.
    const risks = selected.risks || [];
    const noteAlreadyInRisks = [
      ['road', tr('Dự báo tại một điểm không đại diện toàn tuyến hoặc độ trơn mặt đường.', 'A single-point forecast does not represent the whole route or road traction.')],
      ['mountain', tr('Dự báo không theo dõi sạt lở, lũ quét hay tình trạng đường.', 'The forecast does not monitor landslides, flash floods or trail conditions.')],
      ['inland', tr('Web không theo dõi dòng chảy, lũ thượng nguồn hoặc điều kiện cứu hộ.', 'River flow, upstream flooding and rescue conditions are not monitored.')],
      ['aviation', tr('Dự báo mặt đất không xác nhận an toàn bay hoặc điều kiện trên cao.', 'A surface forecast does not establish flight safety or conditions aloft.')],
      ['season', tr('Dự báo không xác nhận mùa hoa, quả hay tình trạng thực tế tại điểm đến.', 'The forecast does not confirm seasonal conditions at the destination.')],
      ['event', tr('Dự báo không xác nhận sự kiện có diễn ra hay không.', 'The forecast does not confirm whether the event will take place.')],
      ['wildlife', tr('Dự báo không xác nhận khả năng gặp động vật hay sinh vật.', 'The forecast does not confirm wildlife sightings.')],
      ['phenomenon', tr('Dự báo không xác nhận cầu vồng sẽ xuất hiện.', 'The forecast does not confirm a rainbow will appear.')],
      ['mist', tr('Dự báo không xác nhận sương hay biển mây thực tế.', 'The forecast does not confirm mist or a sea of clouds.')],
      ['afterRain', tr('Dự báo không xác nhận mưa đã kết thúc tại điểm chụp.', 'The forecast does not confirm rain has ended at the location.')],
      ['stars', tr('Chưa xét ô nhiễm ánh sáng hay vị trí thiên thể; không đảm bảo quan sát được.', 'Light pollution and celestial position are not assessed; visibility is not guaranteed.')],
      ['photo', tr('Mây dự báo không đảm bảo ánh sáng hay chất lượng ảnh thực tế.', 'Forecast clouds do not guarantee actual lighting or photo quality.')],
      ['event', tr('Dự báo không xác nhận công viên đang mở cửa.', 'The forecast does not confirm that the park is open.')],
      ['operator', tr('Dự báo không xác nhận lịch vận hành thực tế.', 'The forecast does not confirm the actual operating schedule.')]
    ];
    if (noteAlreadyInRisks.some(function (pair) { return risks.includes(pair[0]) && note === pair[1]; }) ||
        (!risks.length && note === tr('Dự báo tham khảo, không xác nhận điều kiện thực tế.', 'Forecast for reference; actual conditions can differ.'))) note = '';
    // Tình huống riêng không bị mất chỉ vì mưa hay rủi ro khác được ưu tiên trước.
    if (profile === 'rainbow' && daylight === 0 && !titleIs('Giờ được chọn là ban đêm','The selected hour is at night')) {
      note += message.includes(tr('Chọn giờ ban ngày', 'Choose a daytime hour'))
        ? tr(' Cầu vồng thông thường cần ánh sáng Mặt trời.', ' Ordinary rainbows need sunlight.')
        : tr(' Cầu vồng thông thường cần ánh sáng Mặt trời; chọn giờ ban ngày để xem dự báo.', ' Ordinary rainbows need sunlight; choose a daytime hour to inspect the forecast.');
    }
    if (selected.id === 'moonrise') note += tr(' Trang web chưa tính giờ trăng mọc hoặc lặn; hãy kiểm tra nguồn thiên văn địa phương.', ' Moonrise and moonset times are not calculated here; consult a local astronomy source.');
    if (hasHighWave && !waveInMainMessage) note += tr(' Sóng mô hình cao: tránh sát mép nước và liên hệ đơn vị vận hành nếu đi tàu.', ' High modelled waves: stay away from the water’s edge and contact the operator for boat trips.');
    const wet = isRainCode || (num(amount) && amount >= 0.5) || bounded(pop, 65, 100);
    if (wet && !isFreezingCode && !titleIs('Chú ý mưa','Rain to note') && !titleIs('Chú ý giáng thủy lớn','Heavy precipitation to note')) note += profile === 'laundry' ? tr(' Có mưa dự báo: cân nhắc che hoặc mang đồ vào.', ' Rain is forecast: consider covering or bringing laundry indoors.') : profile === 'carwash' ? tr(' Có mưa dự báo: cân nhắc đổi giờ rửa xe.', ' Rain is forecast: consider washing the car at another time.') : tr(' Có mưa dự báo; chuẩn bị phương án tránh mưa.', ' Rain is forecast; prepare shelter.');
    if (profile === 'laundry' && daylight === 0 && !titleIs('Giờ được chọn là ban đêm','The selected hour is at night')) note += tr(' Đây là giờ ban đêm; kiểm tra độ ẩm và giờ ban ngày.', ' This hour is at night; check humidity and daytime hours.');
    if ((isSkyActivity || profile === 'fireflies') && daylight === 1 && !titleIs('Giờ được chọn là ban ngày','The selected hour is daytime')) note += tr(' Hoạt động quan sát này cần chờ trời tối.', ' This observation requires darkness.');
    // Các lưu ý và tình trạng thiếu dữ liệu được giữ lại, không xem dự báo là xác nhận an toàn.
    if (seaData && (!num(seaWave) || seaWave < 0) && kind !== 'missing') note += seaData.status === 'loading' ? tr(' Đang tải dữ liệu sóng.', ' Loading wave data.') : tr(' Chưa có dữ liệu sóng phù hợp.', ' Suitable wave data is unavailable.');
    const now = currentHourStamp(f);
    if (num(now) && current.utc < now) note = tr('Giờ đã qua: đây là dự báo, không phải quan sát. ','Past hour: this is a forecast, not an observation. ') + note;
    if (state.stale) note = tr('Dữ liệu có thể đã cũ. ','Data may be stale. ') + note;
    const missing = [];
    if (!num(code)) missing.push(tr('mã thời tiết','weather code'));
    if (!bounded(pop, 0, 100) && title !== tr('Chưa có xác suất mưa','Rain probability unavailable')) missing.push(tr('xác suất mưa','rain probability'));
    if ((selected.isHighRisk || seaProfiles.includes(profile) || ['air','sport','road','transit','mountain','camping'].includes(profile)) && (!num(gust) || gust < 0) && !(profile === 'air' && kind === 'missing')) missing.push(tr('gió giật','gusts'));
    if (!num(feels)) missing.push(tr('nhiệt độ cảm nhận','apparent temperature'));
    if (selected.aqi && aqi === null) missing.push('AQI');
    if (profile === 'laundry' && !bounded(val('relative_humidity_2m'), 0, 100)) missing.push(tr('độ ẩm','humidity'));
    if (profile === 'laundry' && !num(val('temperature_2m'))) missing.push(tr('nhiệt độ','temperature'));
    if ((profile === 'laundry' || profile === 'rainbow' || isSkyActivity || profile === 'fireflies') && daylight !== 0 && daylight !== 1) missing.push(tr('trạng thái ngày/đêm','day/night status'));
    if (missing.length) note += tr(' Chưa có: ', ' Missing: ') + missing.join(', ') + '.';
    return '<section class="travel-insight is-' + kind + '" aria-label="' + esc(tr('Gợi ý theo hoạt động','Activity guidance')) + '">' +
      '<span class="travel-insight-label">' + esc(tr('GỢI Ý THEO GIỜ','HOURLY GUIDANCE')) + '</span>' +
      '<h3>' + esc(title) + '</h3><p>' + esc(message) + '</p>' + (note.trim() ? '<p class="travel-insight-note">' + esc(note.trim()) + '</p>' : '') + '</section>';
  }

  function renderDetailBody(hours, current, w, f, p, u) {
    const bodyEl = $("travel-detail-body");
    if (!bodyEl) return;
    const h = f.hourly;
    let html = "";
    const todayStr = dateOf(civil(f.current && f.current.time, f));

    if (current) {
      const i = current.i;
      const nowUtc = currentHourStamp(f);
      const isPast = num(nowUtc) && current.utc < nowUtc;
      const code = datum(h.weather_code, i);
      const isDayVal = datum(h.is_day, i);
      const isDay = isDayVal === 1 ? true : isDayVal === 0 ? false : null;
      const wmo = typeof bridge.helpers.describeWmo === "function"
        ? bridge.helpers.describeWmo(code, isDay)
        : { text: t("missing"), icon: "cloud" };

      const tempVal = datum(h.temperature_2m, i);
      const feelsVal = datum(h.apparent_temperature, i);
      const popVal = datum(h.precipitation_probability, i);
      const amtVal = datum(h.precipitation, i);
      const gustVal = datum(h.wind_gusts_10m, i);

      const feelsTone = num(feelsVal) && (feelsVal >= 39 || feelsVal <= 0) ? "is-danger" : num(feelsVal) && (feelsVal >= 35 || feelsVal <= 5) ? "is-warn" : "";
      const rainTone = (bounded(popVal, 65, 100) || (num(amtVal) && amtVal >= 4)) ? "is-warn" : "";

      const adviceHtml = activityAdvice(current, f, w, p, u);
      html += adviceHtml;

      // 1. Tóm tắt khung giờ đang chọn (Snapshot Header)
      const timeLabel =
        timeOf(current.dt) +
        (current.sup || "") +
        (current.offsetText ? " (" + current.offsetText + ")" : "") +
        " · " +
        shortDateOf(current.dt);

      html +=
        '<div class="travel-snapshot">' +
        '<div class="travel-snapshot-main">' +
        '<span class="travel-snapshot-icon"><i data-lucide="' + esc(wmo.icon) + '" aria-hidden="true"></i></span>' +
        '<div>' +
        '<div class="travel-snapshot-time tabular"><span>' + esc(t("forecastAt") + " " + timeLabel) + "</span>" +
        (isPast ? '<span class="travel-past-badge">' + esc(t("pastHour")) + "</span>" : "") +
        "</div>" +
        '<p class="travel-snapshot-desc">' + esc(wmo.text) + "</p>" +
        "</div></div>" +
        '<div class="travel-snapshot-temps tabular">' +
        '<strong>' + esc(num(tempVal) ? u.temp(tempVal) + u.tempU : "--") + "</strong>" +
        '<div class="travel-snapshot-pills">' +
        '<span class="travel-snapshot-pill ' + feelsTone + '">' + esc(t("feels")) + " " + esc(num(feelsVal) ? u.temp(feelsVal) + "°" : "--") + "</span>" +
        '<span class="travel-snapshot-pill ' + rainTone + '">' + esc(t("rain")) + " " + esc(bounded(popVal, 0, 100) ? Math.round(popVal) + "%" : "—") + "</span>" +
        "</div></div></div>";

      // 2. Cảnh báo điều kiện bất lợi khách quan (nếu có)
      const hazards = [];
      if (num(code) && code >= 95 && code <= 99) hazards.push(t("hazardThunder"));
      else if ([56,57,66,67].includes(code)) hazards.push(t("hazardFreeze"));
      else if ([71,73,75,77,85,86].includes(code)) hazards.push(t("hazardSnow"));
      else if ([65,82].includes(code)) hazards.push(t("hazardHeavyRain"));
      if (FOG_WMO.includes(code)) hazards.push(t("hazardFog"));
      const visVal = datum(h.visibility, i), windVal = datum(h.wind_speed_10m, i);
      if (num(visVal) && visVal >= 0 && visVal < 2000) hazards.push(t("hazardLowVisibility").replace("{limit}", fmt(u.dist(2), 1) + " " + u.distU) + " (" + fmt(u.dist(visVal / 1000), 1) + " " + u.distU + ").");
      if (num(amtVal) && amtVal >= 7) hazards.push(t("hazardHeavyPrecip") + " (" + fmt(u.precip(amtVal), u.isMetric ? 1 : 2) + " " + u.precipU + ").");
      if (num(windVal) && windVal >= 45) hazards.push(t("hazardWind") + " (" + fmt(u.wind(windVal), 1) + " " + u.windU + ").");
      if (num(gustVal) && gustVal >= 60) hazards.push(t("hazardGustHigh") + " (" + fmt(u.wind(gustVal), 1) + " " + u.windU + ").");
      else if (num(gustVal) && gustVal >= 40) hazards.push(t("hazardGustWarn") + " (" + fmt(u.wind(gustVal), 1) + " " + u.windU + ").");
      if (num(feelsVal) && feelsVal >= 35) hazards.push(t("hazardHeat") + " (" + u.temp(feelsVal) + u.tempU + ").");
      else if (num(feelsVal) && feelsVal <= 5) hazards.push(t("hazardCold") + " (" + u.temp(feelsVal) + u.tempU + ").");
      // UV là cảnh báo độc lập, không bị che bởi gió, mưa hoặc AQI ưu tiên hơn.
      const uvVal = datum(h.uv_index, i);
      const adviceProfile = ADVICE_PROFILE[selected.id] || 'outdoor';
      if (isDayVal === 1 && num(uvVal) && (uvVal >= 8 || (adviceProfile === 'sport' && uvVal >= 6)) && adviceProfile !== 'laundry' && adviceProfile !== 'carwash') {
        hazards.push(t("hazardUv") + " (" + fmt(uvVal, 1) + ").");
      }

      const hourAir = selected.aqi && bridge.helpers.getHourlyAir(w.air, f, current.rawTime);
      if (hourAir && num(hourAir.aqi) && hourAir.aqi >= 101 && !adviceHtml.includes(lang() === 'en' ? 'Air quality to note' : 'Chú ý chất lượng không khí')) {
        hazards.push((lang() === 'en' ? 'Modelled US AQI: ' : 'US AQI mô hình: ') + Math.round(hourAir.aqi) + '.');
      }
      const sea = selected.marine ? marineAt(current.utc, p) : null;
      const wave = sea && sea.status === 'ready' ? datum(sea.data.hourly.wave_height, sea.idx) : null;
      if (num(wave) && wave >= 2.5 && !adviceHtml.includes(lang() === 'en' ? 'High modelled waves' : 'Chú ý sóng lớn theo mô hình')) {
        hazards.push((lang() === 'en' ? 'High modelled significant waves: ' : 'Sóng có nghĩa theo mô hình cao: ') + fmt(u.length(wave), 2) + ' ' + u.lengthU + '.');
      }
      if (hazards.length) {
        html +=
          '<div class="travel-warning travel-hazard-box">' +
          '<div class="travel-warning-head"><i data-lucide="alert-triangle" aria-hidden="true"></i><strong>' + esc(t("hazardHeading")) + "</strong></div>" +
          "<ul>" + hazards.map(function (line) { return "<li>" + esc(line) + "</li>"; }).join("") + "</ul>" +
          '<p class="travel-warning-foot">' + esc(t("hazardCheck")) + "</p></div>";
      }

      // 3. Khối Biển lên trên cho các hoạt động ưu tiên biển
      const marineHtml = renderMarineBlock(current, p, u);
      if (selected.priority === "sea" && marineHtml) html += marineHtml;

      // 4. Lưới 6 chỉ số thời tiết sắp xếp theo ngữ cảnh
      const keys = getOrderedKeys();
      html +=
        '<div class="travel-subblock"><h3 class="travel-hours-title"><i data-lucide="gauge" aria-hidden="true"></i><span>' +
        esc(t("weatherHeading")) +
        '</span></h3><div class="travel-metrics">' +
        keys.map(function (k) { return buildMetricByKey(k, h, i, u, w, f, current); }).join("") +
        "</div>";

      if (selected.aqi) {
        const aq = bridge.helpers.getHourlyAir(w.air, f, current.rawTime);
        const hasValidAqi = aq && num(aq.aqi) && aq.aqi >= 0;
        const airErr = typeof bridge.helpers.airErrorText === "function" ? bridge.helpers.airErrorText(w.air) : "";
        const currentDay = dateOf(current.dt);
        const dayDiff = todayStr && currentDay ? Math.round((Date.parse(currentDay + "T00:00:00Z") - Date.parse(todayStr + "T00:00:00Z")) / 86400000) : 0;
        if (hasValidAqi) {
          html += '<p class="travel-muted">' + esc(t("aqiCamsNote")) + "</p>";
        } else if (airErr) {
          html += '<p class="travel-muted">' + esc(airErr) + "</p>";
        } else if (dayDiff >= 5) {
          html += '<p class="travel-muted">' + esc(t("aqiHorizonNote")) + "</p>";
        } else {
          html += '<p class="travel-muted">' + esc(t("noAqi")) + "</p>";
        }
      }
      html += "</div>";

      // 5. Mây theo tầng & độ ẩm (4 ô 4x1 / 2x2)
      if (selected.clouds) {
        const low = datum(h.cloud_cover_low, i);
        const mid = datum(h.cloud_cover_mid, i);
        const high = datum(h.cloud_cover_high, i);
        const hum = datum(h.relative_humidity_2m, i);
        html +=
          '<div class="travel-subblock"><h3 class="travel-hours-title"><i data-lucide="cloud" aria-hidden="true"></i><span>' +
          esc(t("cloudsHeading")) +
          '</span></h3><div class="travel-metrics travel-metrics-4">' +
          metricCard(t("low"), bounded(low, 0, 100) ? Math.round(low) + "%" : null) +
          metricCard(t("mid"), bounded(mid, 0, 100) ? Math.round(mid) + "%" : null) +
          metricCard(t("high"), bounded(high, 0, 100) ? Math.round(high) + "%" : null) +
          metricCard(t("humidity"), bounded(hum, 0, 100) ? Math.round(hum) + "%" : null) +
          "</div></div>";
      }

      if (selected.priority !== "sea" && marineHtml) html += marineHtml;

      // 6. Đánh giá theo quy tắc hiện có (chỉ 4 hoạt động đã có quy tắc 24h)
      if (selected.legacy && SCORED_LEGACY.includes(selected.legacy)) {
        const e = bridge.helpers.evaluateHourlyActivity(f, w.air, i, selected.legacy);
        html +=
          '<div class="travel-existing"><strong>' + esc(t("legacyScoreLabel")) + ":</strong> " +
          '<span class="travel-existing-badge">' + esc(e.status) + (num(e.score) ? " (" + e.score + "/100)" : "") + "</span>" +
          (e.reason ? " · " + esc(e.reason) : "") +
          (e.caution ? '<p class="travel-muted">' + esc(t("legacyCaution")) + "</p>" : "") +
          "</div>";
      }
    }

    // Kiểm tra tính đầy đủ khung đêm qua sáng hôm sau theo mốc civil + bước UTC 1 giờ (chịu được đêm DST 13g/15g)
    if (part === "night" && hours.length > 0) {
      const first = hours[0], last = hours[hours.length - 1];
      const complete =
        dateOf(first.dt) === day &&
        first.dt.getUTCHours() === 18 &&
        dateOf(last.dt) === addDay(day, 1) &&
        last.dt.getUTCHours() === 7 &&
        hours.every(function (v, idx) { return idx === 0 || v.utc - hours[idx - 1].utc === 3600000; });
      if (!complete) html += '<p class="travel-muted">' + esc(t("partialNight")) + "</p>";
    }

    // 7. Một khối lưu ý rủi ro / tham khảo duy nhất
    const uniqueRisks = [];
    (selected.risks || []).forEach(function (rk) {
      if (rk && !uniqueRisks.includes(rk)) uniqueRisks.push(rk);
    });
    if (!uniqueRisks.length) uniqueRisks.push("reference");

    html +=
      '<div class="travel-advice' + (selected.isHighRisk ? " is-risk" : "") + '">' +
      '<div class="travel-advice-head"><i data-lucide="' + (selected.isHighRisk ? "shield-alert" : "info") + '" aria-hidden="true"></i>' +
      "<strong>" + esc(selected.isHighRisk ? t("riskHeading") : t("noteHeading")) + "</strong></div>" +
      (uniqueRisks.length === 1
        ? "<p>" + esc(t(uniqueRisks[0])) + "</p>"
        : "<ul>" + uniqueRisks.map(function (rk) { return "<li>" + esc(t(rk)) + "</li>"; }).join("") + "</ul>") +
      "</div>";

    const scored = selected.legacy && SCORED_LEGACY.includes(selected.legacy);
    if (!scored || !uniqueRisks.includes("reference")) {
      html += '<p class="travel-muted">' + esc(scored ? t("reference") : t("notRated")) + "</p>";
    }

    // 8. Liên kết điều hướng phù hợp ngữ cảnh
    html += '<div class="travel-links">';
    if (isSea()) html += '<a href="moitruong.html">' + esc(t("seaLink")) + "</a>";
    if (selected.nightLink) html += '<a href="bautroidem.html">' + esc(t("nightLink")) + "</a>";
    if (selected.legacy && SCORED_LEGACY.includes(selected.legacy)) {
      const legacyNote = todayStr && day !== todayStr ? t("legacy24hNote") : "";
      html += '<a href="#legacy-activities" id="travel-legacy-link">' + esc(t("legacyLink") + legacyNote) + "</a>";
    } else if (selected.legacyCard === "carwash") {
      html += '<a href="#activity-carwash-card" id="travel-carwash-link">' + esc(t("carwashLink")) + "</a>";
    }
    const country = clean(p.country || "");
    if (selected.isHighRisk || isSea()) {
      html +=
        country === "viet nam" || country === "vietnam"
          ? '<a href="https://www.nchmf.gov.vn/kttv/" target="_blank" rel="noopener noreferrer">' + esc(t("official")) + "</a>"
          : "<span>" + esc(t("local")) + "</span>";
    }
    html += "</div>";

    // 9. Ghi chú thời điểm tải gọn gàng (không lặp dãy link đã có ngay bên dưới trong footer)
    const sourceMeta = [
      state.loadedAt ? t("updated") + ": " + new Date(state.loadedAt).toLocaleString(lang() === "vi" ? "vi-VN" : "en-US") : "",
      isSea() ? "Copernicus Marine / Météo-France" : "",
      t("sourceShort")
    ].filter(Boolean).join(" · ");
    html += '<div class="travel-source">' + esc(sourceMeta) + "</div>";

    bodyEl.innerHTML = html;
    refreshIcons();

    const retryMarine = $("travel-marine-retry");
    if (retryMarine) retryMarine.addEventListener("click", function () { ensureSea(true); });

    const legacyLink = $("travel-legacy-link");
    if (legacyLink) {
      legacyLink.addEventListener("click", function (ev) {
        ev.preventDefault();
        openLegacyFor(selected, true);
      });
    }
    const carwashLink = $("travel-carwash-link");
    if (carwashLink) {
      carwashLink.addEventListener("click", function (ev) {
        ev.preventDefault();
        openLegacyFor(selected, true);
      });
    }
  }

  function setDetailVisibility(ready) {
    const controls = $("travel-controls");
    const hoursSec = $("travel-hours-section");
    const sunBox = $("travel-sun-box");
    if (controls) controls.hidden = !ready;
    if (hoursSec) hoursSec.hidden = !ready;
    if (sunBox && !ready) sunBox.hidden = true;
  }

  function drawDetail(forceCenterHour) {
    const headEl = $("travel-detail-head");
    const bodyEl = $("travel-detail-body");
    if (!headEl || !bodyEl) return;

    const w = state.weather;
    const isScored = Boolean(selected.legacy && SCORED_LEGACY.includes(selected.legacy));

    if (!w || !w.forecast) {
      setDetailVisibility(false);
      headEl.innerHTML =
        '<div class="travel-detail-top"><div><span class="travel-eyebrow">' + esc(t("conditions")) + "</span>" +
        '<h2 id="travel-detail-title">' + esc(selected[lang()]) + "</h2></div>" +
        '<span class="travel-mode' + (isScored ? " is-scored" : "") + '">' + esc(isScored ? t("legacyRated") : t("forecastOnly")) + "</span></div>";

      if (state.weatherStatus === "error") {
        bodyEl.innerHTML =
          '<div class="travel-warning"><i data-lucide="alert-circle" aria-hidden="true"></i><span>' +
          esc(t("loadError")) +
          ' <button type="button" id="travel-weather-retry">' + esc(t("retry")) + "</button></span></div>";
        const retryBtn = $("travel-weather-retry");
        if (retryBtn && typeof bridge.retryWeather === "function") {
          retryBtn.addEventListener("click", function () { bridge.retryWeather(); });
        }
      } else {
        bodyEl.innerHTML =
          '<p class="travel-muted">' + esc(t("loading")) + '</p>' +
          '<div class="travel-skeleton-grid"><span></span><span></span><span></span><span></span></div>';
      }
      refreshIcons();
      return;
    }

    const f = w.forecast;
    const h = f.hourly;
    const p = w.place;
    const u = state.units;

    if (!f.timezone || !num(f.utc_offset_seconds) || !h || !Array.isArray(h.time)) {
      setDetailVisibility(false);
      renderDetailHead(f, p, u);
      bodyEl.innerHTML = '<p class="travel-muted">' + esc(t("loadingFail")) + "</p>";
      refreshIcons();
      return;
    }

    setDetailVisibility(true);
    renderDetailHead(f, p, u);
    renderSunBox(f);
    buildPartOptions();

    const hours = dateHours(f);
    let current = hours.find(function (x) { return String(x.utc) === hourKey; });
    if (!current) {
      current = pickDefaultHour(hours, f);
      hourKey = current ? String(current.utc) : "";
    }

    renderComparison(hours, f);
    renderHoursStrip(hours, current, f, u, Boolean(forceCenterHour));
    renderDetailBody(hours, current, w, f, p, u);
  }

  // ===== Gắn sự kiện cố định =====
  const pickerToggle = $("travel-picker-toggle");
  if (pickerToggle) {
    pickerToggle.addEventListener("click", function () {
      setMobilePickerOpen(!isMobilePickerOpen);
      if (isMobilePickerOpen) {
        const s = $("travel-search");
        if (s) s.focus();
      }
    });
  }

  const searchInput = $("travel-search");
  const searchClear = $("travel-search-clear");
  if (searchInput) {
    searchInput.addEventListener("focus", function () {
      if (window.matchMedia("(max-width: 860px)").matches && !isMobilePickerOpen) {
        setMobilePickerOpen(true);
      }
    });
    searchInput.addEventListener("input", function (e) {
      search = e.target.value;
      if (searchClear) searchClear.hidden = !search.trim();
      expanded = false;
      drawGroups();
      drawList();
    });
  }
  if (searchClear) {
    searchClear.addEventListener("click", function () {
      search = "";
      if (searchInput) {
        searchInput.value = "";
        searchInput.focus();
      }
      searchClear.hidden = true;
      expanded = false;
      drawGroups();
      drawList();
    });
  }

  const moreBtn = $("travel-more");
  if (moreBtn) {
    moreBtn.addEventListener("click", function () {
      expanded = !expanded;
      drawList();
    });
  }

  const dateSel = $("travel-date");
  if (dateSel) {
    dateSel.addEventListener("change", function (e) {
      day = e.target.value;
      hourKey = "";
      hideFilterNotice();
      drawDetail(true);
      ensureSea(false);
    });
  }

  const partSel = $("travel-part");
  if (partSel) {
    partSel.addEventListener("change", function (e) {
      part = e.target.value;
      hourKey = "";
      hideFilterNotice();
      drawDetail(true);
      ensureSea(false);
    });
  }

  function activateHour(utcStr, shouldFocus) {
    if (!state.weather || !state.weather.forecast) return;
    hourKey = utcStr;
    const current = renderedHoursData.find(function (x) { return String(x.utc) === hourKey; });
    if (!current) return;
    renderHoursStrip(renderedHoursData, current, state.weather.forecast, state.units, false);
    renderDetailBody(renderedHoursData, current, state.weather, state.weather.forecast, state.weather.place, state.units);
    if (shouldFocus) {
      const strip = $("travel-hours");
      const targetBtn = strip && Array.from(strip.querySelectorAll(".travel-hour[data-utc]")).find(function (b) { return b.dataset.utc === hourKey; });
      if (targetBtn) {
        targetBtn.focus();
        const btnLeft = targetBtn.offsetLeft;
        const btnRight = btnLeft + targetBtn.offsetWidth;
        if (btnLeft < strip.scrollLeft) strip.scrollLeft = Math.max(0, btnLeft - 12);
        else if (btnRight > strip.scrollLeft + strip.clientWidth) {
          strip.scrollLeft = btnRight - strip.clientWidth + 12;
        }
        hoursHints.update();
      }
    }
    announce(t("forecastAt") + " " + timeOf(current.dt) + (current.sup || "") + (current.offsetText ? " " + current.offsetText : "") + " · " + shortDateOf(current.dt));
    ensureSea(false);
  }

  const hoursStrip = $("travel-hours");
  if (hoursStrip) {
    hoursStrip.addEventListener("click", function (e) {
      const btn = e.target.closest(".travel-hour[data-utc]");
      if (btn) activateHour(btn.dataset.utc, false);
    });

    hoursStrip.addEventListener("keydown", function (e) {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
      const btns = Array.from(hoursStrip.querySelectorAll(".travel-hour[data-utc]"));
      if (!btns.length) return;
      let idx = btns.findIndex(function (b) { return b.dataset.utc === hourKey; });
      if (e.key === "Home") idx = 0;
      else if (e.key === "End") idx = btns.length - 1;
      else idx = Math.max(0, Math.min(btns.length - 1, idx + (e.key === "ArrowRight" ? 1 : -1)));
      const targetBtn = btns[idx];
      if (!targetBtn) return;
      e.preventDefault();
      activateHour(targetBtn.dataset.utc, true);
    });
  }

  const prevBtn = $("travel-hours-prev");
  const nextBtn = $("travel-hours-next");
  if (prevBtn && hoursStrip) {
    prevBtn.addEventListener("click", function () {
      hoursStrip.scrollBy({ left: -240, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
  }
  if (nextBtn && hoursStrip) {
    nextBtn.addEventListener("click", function () {
      hoursStrip.scrollBy({ left: 240, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
  }

  bridge.subscribe(function (next) {
    const prevLang = state.language;
    const prevUnits = state.units && state.units.tempU;
    const prevLoaded = state.loadedAt;
    const pk = next.weather && next.weather.place ? bridge.marineKey(next.weather.place) : "";
    const placeChanged = pk !== placeKey;
    if (placeChanged) {
      placeKey = pk;
      day = "";
      hourKey = "";
      hideFilterNotice();
    }
    const onlyMarineChanged =
      !placeChanged &&
      next.language === prevLang &&
      next.units &&
      next.units.tempU === prevUnits &&
      next.loadedAt === prevLoaded &&
      next.weatherStatus === state.weatherStatus &&
      next.stale === state.stale &&
      Boolean(next.weather) === Boolean(state.weather);

    state = next;

    if (onlyMarineChanged && state.weather && state.weather.forecast) {
      const current = renderedHoursData.find(function (x) { return String(x.utc) === hourKey; }) || renderedHoursData[0];
      if (current) {
        renderHoursStrip(renderedHoursData, current, state.weather.forecast, state.units, false);
        renderDetailBody(renderedHoursData, current, state.weather, state.weather.forecast, state.weather.place, state.units);
      }
      return;
    }

    updateStatic();
    drawRecents();
    drawGroups();
    drawList(next.language !== prevLang);
    updateDates();
    drawDetail(placeChanged);
    ensureSea(false);
    scrollToIncomingCarwash();
  });

  function scrollToIncomingCarwash() {
    if (!carwashScrollPending || !state.weather || !state.weather.forecast) return;
    carwashScrollPending = false;
    const version = activitySelectionVersion;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (version !== activitySelectionVersion || selected.legacyCard !== "carwash") return;
        const card = $("activity-carwash-card");
        if (card) {
          card.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
        }
      });
    });
  }

  if (incomingId) {
    rememberActivity(selected.id);
    revealItemIfDeep(selected);
    if (selected.legacy && SCORED_LEGACY.includes(selected.legacy)) {
      openLegacyFor(selected, false);
    } else if (selected.legacyCard === "carwash") {
      const legacyBox = $("legacy-activities");
      if (legacyBox) legacyBox.open = true;
    }
  }

  setMobilePickerOpen(false);
  updateStatic();
  drawRecents();
  drawGroups();
  drawList(true);
  updateDates();
  drawDetail(true);
  ensureSea(false);
  scrollToIncomingCarwash();

  setInterval(function () {
    if (
      !document.hidden &&
      isSea() &&
      state.marine &&
      state.marine.status === "ready" &&
      (!num(state.marine.loadedAt) || Date.now() - state.marine.loadedAt < 0 || Date.now() - state.marine.loadedAt >= MARINE_TTL_MS)
    ) {
      const current = renderedHoursData.find(function (x) { return String(x.utc) === hourKey; });
      if (current && state.weather && state.weather.forecast) {
        renderHoursStrip(renderedHoursData, current, state.weather.forecast, state.units, false);
        renderDetailBody(renderedHoursData, current, state.weather, state.weather.forecast, state.weather.place, state.units);
      }
      ensureSea(false);
    }
  }, 30000);
})();