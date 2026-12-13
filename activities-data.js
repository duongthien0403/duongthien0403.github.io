// Danh mục 105 hoạt động thuộc 6 nhóm kèm thuộc tính ngữ cảnh và rủi ro.
// Không coi đây là đánh giá an toàn hay xác nhận điều kiện thực tế tại điểm đến.
(function () {
  "use strict";

  const groups = [
    { id: "life", vi: "Sinh hoạt & thể thao", en: "Daily life & sport", icon: "activity" },
    { id: "explore", vi: "Tham quan & di chuyển", en: "Sightseeing & travel", icon: "compass" },
    { id: "photo", vi: "Chụp ảnh & ngắm cảnh", en: "Photography & views", icon: "camera" },
    { id: "sea", vi: "Biển & mặt nước", en: "Sea & water", icon: "waves" },
    { id: "nature", vi: "Núi rừng & thiên nhiên", en: "Nature & mountains", icon: "mountain" },
    { id: "night", vi: "Bầu trời đêm", en: "Night sky", icon: "moon-star" }
  ];

  const items = [];
  function add(id, group, vi, en, extra) {
    items.push(
      Object.assign(
        {
          id: id,
          group: group,
          vi: vi,
          en: en,
          priority: "general",
          risks: [],
          tags: ""
        },
        extra || {}
      )
    );
  }

  // ===== 1. Sinh hoạt & thể thao (15 hoạt động) =====
  add("run", "life", "Chạy bộ", "Running", {
    legacy: "run",
    aqi: true,
    priority: "exercise",
    tags: "jogging tap the duc the thao"
  });
  add("cycle", "life", "Đạp xe", "Cycling", {
    legacy: "cycle",
    aqi: true,
    priority: "exercise",
    tags: "xe dap bicycle bike"
  });
  add("laundry", "life", "Phơi đồ", "Laundry drying", {
    legacy: "laundry",
    timeHint: "day",
    tags: "giat giu quan ao"
  });
  add("carwash", "life", "Rửa xe", "Car washing", {
    legacyCard: "carwash",
    timeHint: "day",
    tags: "o to xe may car wash"
  });
  add("walk", "life", "Đi bộ", "Walking", {
    aqi: true,
    priority: "exercise",
    tags: "dao bo tan bo"
  });
  add("football", "life", "Bóng đá", "Football", {
    aqi: true,
    priority: "exercise",
    tags: "da banh soccer"
  });
  add("volleyball", "life", "Bóng chuyền", "Volleyball", {
    aqi: true,
    priority: "exercise"
  });
  add("badminton", "life", "Cầu lông", "Badminton", {
    aqi: true,
    priority: "exercise"
  });
  add("tennis", "life", "Tennis", "Tennis", {
    aqi: true,
    priority: "exercise",
    tags: "quan vot"
  });
  add("golf", "life", "Chơi golf", "Golf", {
    aqi: true,
    priority: "exercise"
  });
  add("skating", "life", "Patin và trượt ván", "Skating and skateboarding", {
    aqi: true,
    priority: "exercise",
    tags: "truot patin skateboard"
  });
  add("yoga", "life", "Yoga và tập ngoài trời", "Outdoor yoga and exercise", {
    aqi: true,
    priority: "exercise",
    tags: "the duc cong vien"
  });
  add("team", "life", "Team building ngoài trời", "Outdoor team building", {
    aqi: true,
    priority: "exercise",
    tags: "hoat dong tap the"
  });
  add("climb-sport", "life", "Leo núi thể thao", "Sport climbing", {
    aqi: true,
    elevation: true,
    isHighRisk: true,
    risks: ["mountain"],
    priority: "mountain",
    tags: "leo vach da climbing"
  });
  add("kite", "life", "Thả diều", "Kite flying", {
    aqi: true,
    timeHint: "day",
    risks: ["kite"],
    priority: "air",
    tags: "tha dieu gio bai co cong vien"
  });

  // ===== 2. Tham quan & di chuyển (21 hoạt động) =====
  add("city", "explore", "Dạo phố và tham quan thành phố", "City walks and sightseeing", {
    aqi: true,
    tags: "du lich thanh pho pho di bo"
  });
  add("park", "explore", "Công viên và quảng trường", "Parks and public squares", {
    aqi: true,
    tags: "di choi dao mat"
  });
  add("landmark", "explore", "Danh lam thắng cảnh", "Scenic attractions", {
    aqi: true,
    tags: "diem du lich tham quan"
  });
  add("historic", "explore", "Di tích và công trình lịch sử", "Historic sites and landmarks", {
    aqi: true,
    tags: "bao tang thanh co"
  });
  add("religious", "explore", "Chùa và nhà thờ", "Temples and churches", {
    aqi: true,
    tags: "den mieu du lich tam linh"
  });
  add("market", "explore", "Chợ nổi và chợ đêm", "Floating and night markets", {
    aqi: true,
    risks: ["event"],
    tags: "cho am thuc mua sam"
  });
  add("festival", "explore", "Lễ hội và hội chợ", "Festivals and fairs", {
    aqi: true,
    risks: ["event"],
    tags: "su kien ngoai troi"
  });
  add("amusement", "explore", "Công viên giải trí và sở thú", "Amusement parks and zoos", {
    aqi: true,
    risks: ["event"],
    tags: "khu vui choi thao cam vien"
  });
  add("garden", "explore", "Vườn thực vật", "Botanical gardens", {
    aqi: true,
    tags: "vuon cay hoa"
  });
  add("picnic", "explore", "Picnic và dã ngoại", "Picnics and outings", {
    legacy: "picnic",
    aqi: true,
    priority: "exercise",
    tags: "da ngoai cam trai trong ngay"
  });
  add("viewpoint", "explore", "Đài quan sát và điểm ngắm cảnh", "Observation decks and viewpoints", {
    elevation: true,
    isHighRisk: true,
    risks: ["mountain"],
    priority: "mountain",
    tags: "dinh nui diem cao"
  });
  add("skywalk", "explore", "Cầu kính và điểm cao", "Glass bridges and high viewpoints", {
    elevation: true,
    isHighRisk: true,
    risks: ["mountain", "operator"],
    priority: "mountain"
  });
  add("drive", "explore", "Lái xe đường bộ", "Road driving", {
    isHighRisk: true,
    risks: ["road"],
    priority: "road",
    tags: "lai xe o to oto di chuyen"
  });
  add("motorbike", "explore", "Du lịch bằng xe máy", "Motorbike travel", {
    isHighRisk: true,
    risks: ["road"],
    priority: "road",
    tags: "di phuot xe gan may"
  });
  add("roadcycle", "explore", "Đạp xe đường dài", "Long-distance cycling", {
    aqi: true,
    isHighRisk: true,
    risks: ["road"],
    priority: "road",
    tags: "xe dap touring"
  });
  add("train", "explore", "Đi tàu hỏa ngắm cảnh", "Scenic train travel", {
    isHighRisk: true,
    risks: ["operator"],
    priority: "road",
    tags: "xe lua duong sat"
  });
  add("cable", "explore", "Đi cáp treo", "Cable cars", {
    elevation: true,
    isHighRisk: true,
    risks: ["operator"],
    priority: "mountain",
    tags: "cap treo len nui"
  });
  add("roadcoast", "explore", "Lái xe ven biển hoặc đường núi", "Coastal and mountain drives", {
    isHighRisk: true,
    risks: ["road"],
    priority: "road",
    tags: "duong deo cung duong bien"
  });
  add("balloon", "explore", "Khinh khí cầu", "Hot-air ballooning", {
    isHighRisk: true,
    risks: ["aviation"],
    priority: "air"
  });
  add("paraglide", "explore", "Dù lượn", "Paragliding", {
    isHighRisk: true,
    risks: ["aviation"],
    priority: "air",
    tags: "bay du luon"
  });
  add("aircraft", "explore", "Bay tham quan", "Sightseeing flights", {
    isHighRisk: true,
    risks: ["aviation"],
    priority: "air",
    tags: "truc thang thuy phi co"
  });

  // ===== 3. Chụp ảnh & ngắm cảnh (15 hoạt động) =====
  add("sunrise", "photo", "Ngắm và chụp bình minh", "Sunrise viewing and photography", {
    sun: "sunrise",
    clouds: true,
    nightLink: true,
    risks: ["photo"],
    priority: "photo",
    timeHint: "sunrise",
    tags: "mat troi moc sang som"
  });
  add("sunset", "photo", "Ngắm và chụp hoàng hôn", "Sunset viewing and photography", {
    sun: "sunset",
    clouds: true,
    nightLink: true,
    risks: ["photo"],
    priority: "photo",
    timeHint: "sunset",
    tags: "mat troi lan chieu ta"
  });
  add("clearphoto", "photo", "Chụp trời trong", "Clear-sky photography", {
    clouds: true,
    risks: ["photo"],
    priority: "photo",
    tags: "chup anh phong canh"
  });
  add("cloudphoto", "photo", "Chụp mây và trời nhiều mây", "Cloud photography", {
    clouds: true,
    risks: ["photo"],
    priority: "photo"
  });
  add("rainphoto", "photo", "Chụp ảnh sau mưa", "Photography after rain", {
    clouds: true,
    risks: ["photo", "afterRain"],
    priority: "photo"
  });
  add("fogphoto", "photo", "Chụp sương mù", "Fog photography", {
    clouds: true,
    elevation: true,
    risks: ["mist", "photo"],
    priority: "photo",
    timeHint: "sunrise"
  });
  add("rainbow", "photo", "Chụp cầu vồng", "Rainbow photography", {
    clouds: true,
    nightLink: true,
    risks: ["phenomenon", "photo"],
    priority: "photo"
  });
  add("seaphoto", "photo", "Chụp cảnh biển", "Seascape photography", {
    marine: true,
    clouds: true,
    risks: ["coast", "photo"],
    priority: "photo"
  });
  add("mountainphoto", "photo", "Chụp cảnh núi, hồ và thác", "Mountain, lake and waterfall photography", {
    clouds: true,
    elevation: true,
    isHighRisk: true,
    risks: ["mountain", "photo"],
    priority: "photo"
  });
  add("lighthouse", "photo", "Ngắm và chụp hải đăng", "Lighthouse viewing and photography", {
    marine: true,
    clouds: true,
    risks: ["coast", "photo"],
    priority: "photo",
    tags: "ngon hai dang bo bien"
  });
  add("architecture", "photo", "Chụp kiến trúc và công trình", "Architecture photography", {
    clouds: true,
    risks: ["photo"],
    priority: "photo"
  });
  add("streetphoto", "photo", "Chụp ảnh đường phố", "Street photography", {
    clouds: true,
    risks: ["photo"],
    priority: "photo"
  });
  add("flowerphoto", "photo", "Chụp vườn hoa và cánh đồng", "Flower and field photography", {
    clouds: true,
    risks: ["season", "photo"],
    priority: "photo"
  });
  add("video", "photo", "Quay video ngoài trời", "Outdoor video", {
    clouds: true,
    risks: ["photo"],
    priority: "photo",
    tags: "quay phim vlog"
  });
  add("drone", "photo", "Quay flycam", "Drone photography", {
    clouds: true,
    isHighRisk: true,
    risks: ["aviation", "photo"],
    priority: "air",
    tags: "flycam uav"
  });

  // ===== 4. Biển & mặt nước (25 hoạt động) =====
  add("beachwalk", "sea", "Dạo biển và ngắm biển", "Beach walks and sea views", {
    marine: true,
    aqi: true,
    risks: ["coast"],
    priority: "sea",
    tags: "bo bien bai bien"
  });
  add("seasun", "sea", "Bình minh và hoàng hôn trên biển", "Sunrise and sunset by the sea", {
    marine: true,
    clouds: true,
    sun: "both",
    nightLink: true,
    risks: ["coast", "photo"],
    priority: "photo",
    timeHint: "sunset"
  });
  add("beachplay", "sea", "Vui chơi trên bãi cát", "Beach recreation", {
    marine: true,
    aqi: true,
    risks: ["coast"],
    priority: "sea"
  });
  add("island", "sea", "Tham quan đảo", "Island sightseeing", {
    marine: true,
    isHighRisk: true,
    risks: ["seaRisk", "operator"],
    priority: "sea",
    tags: "du lich dao cano tau"
  });
  add("fishingvillage", "sea", "Tham quan làng chài", "Fishing village visits", {
    marine: true,
    risks: ["coast"],
    priority: "sea"
  });
  add("coastmarket", "sea", "Chợ hải sản ven biển", "Coastal seafood markets", {
    marine: true,
    risks: ["coast", "event"],
    priority: "sea"
  });
  add("coastcafe", "sea", "Ngắm biển từ quán cà phê", "Sea-view cafés", {
    marine: true,
    risks: ["coast"],
    priority: "sea"
  });
  add("beachvolley", "sea", "Bóng chuyền bãi biển", "Beach volleyball", {
    marine: true,
    aqi: true,
    risks: ["coast"],
    priority: "sea"
  });
  add("rocks", "sea", "Ghềnh đá và hang ven biển", "Rocky shores and sea caves", {
    marine: true,
    isHighRisk: true,
    risks: ["seaRisk"],
    priority: "sea",
    tags: "bai da ghenh bien"
  });
  add("swimsea", "sea", "Tắm biển", "Sea swimming", {
    marine: true,
    isHighRisk: true,
    risks: ["seaRisk"],
    priority: "sea",
    tags: "boi bien bai tam"
  });
  add("boat", "sea", "Tàu thuyền tham quan", "Sightseeing boats", {
    marine: true,
    isHighRisk: true,
    risks: ["seaRisk", "operator"],
    priority: "sea",
    tags: "cano du ngoan vinh"
  });
  add("ferry", "sea", "Đi phà và du thuyền", "Ferries and cruises", {
    marine: true,
    isHighRisk: true,
    risks: ["seaRisk", "operator"],
    priority: "sea",
    tags: "tau cao toc ra dao"
  });
  add("kayak", "sea", "Chèo kayak", "Kayaking", {
    marine: true,
    isHighRisk: true,
    risks: ["seaRisk"],
    priority: "sea"
  });
  add("sup", "sea", "Chèo SUP", "Stand-up paddleboarding", {
    marine: true,
    isHighRisk: true,
    risks: ["seaRisk"],
    priority: "sea",
    tags: "van cheo dung"
  });
  add("sail", "sea", "Thuyền buồm và lướt ván buồm", "Sailing and windsurfing", {
    marine: true,
    isHighRisk: true,
    risks: ["seaRisk"],
    priority: "sea"
  });
  add("surf", "sea", "Lướt sóng và mô tô nước", "Surfing and jet skiing", {
    marine: true,
    isHighRisk: true,
    risks: ["seaRisk"],
    priority: "sea"
  });
  add("fishing", "sea", "Câu cá và đánh bắt", "Fishing and offshore fishing", {
    marine: true,
    isHighRisk: true,
    risks: ["seaRisk"],
    priority: "sea",
    tags: "cau muc cau ca bien"
  });
  add("glassboat", "sea", "Thuyền đáy kính", "Glass-bottom boat tours", {
    marine: true,
    isHighRisk: true,
    risks: ["seaRisk", "operator"],
    priority: "sea"
  });
  add("snorkel", "sea", "Lặn ống thở và ngắm san hô", "Snorkelling and coral viewing", {
    marine: true,
    isHighRisk: true,
    risks: ["seaRisk"],
    priority: "sea"
  });
  add("dive", "sea", "Lặn biển", "Scuba diving", {
    marine: true,
    isHighRisk: true,
    risks: ["seaRisk"],
    priority: "sea"
  });
  add("lake-swim", "sea", "Bơi hồ hoặc sông", "Lake or river swimming", {
    isHighRisk: true,
    risks: ["inland"],
    priority: "general",
    tags: "tam song tam ho"
  });
  add("waterpark", "sea", "Công viên nước", "Water parks", {
    risks: ["event"],
    priority: "general"
  });
  add("waterfall-swim", "sea", "Tắm thác và tắm suối", "Waterfall and stream bathing", {
    isHighRisk: true,
    risks: ["inland"],
    priority: "mountain"
  });
  add("rafting", "sea", "Chèo bè và vượt thác", "Rafting and whitewater", {
    isHighRisk: true,
    risks: ["inland"],
    priority: "mountain"
  });
  add("watercave", "sea", "Hang động có nước", "Water-filled caves", {
    isHighRisk: true,
    risks: ["inland", "mountain"],
    priority: "mountain"
  });

  // ===== 5. Núi rừng & thiên nhiên (21 hoạt động) =====
  add("trek", "nature", "Leo núi và trekking", "Mountain hiking and trekking", {
    aqi: true,
    elevation: true,
    isHighRisk: true,
    risks: ["mountain"],
    priority: "mountain",
    tags: "hiking di bo duong nui"
  });
  add("forestwalk", "nature", "Đi bộ đường dài trong rừng", "Forest hiking", {
    aqi: true,
    elevation: true,
    isHighRisk: true,
    risks: ["mountain"],
    priority: "mountain"
  });
  add("camp", "nature", "Cắm trại qua đêm", "Overnight camping", {
    elevation: true,
    isHighRisk: true,
    risks: ["mountain"],
    priority: "mountain",
    timeHint: "night",
    tags: "leu trai glamping"
  });
  add("cloudhunt", "nature", "Săn mây và ngắm sương sớm", "Cloud and morning mist viewing", {
    clouds: true,
    elevation: true,
    isHighRisk: true,
    risks: ["mist", "mountain"],
    priority: "photo",
    timeHint: "sunrise",
    tags: "bien may sang som"
  });
  add("teahill", "nature", "Tham quan đồi chè", "Tea plantation visits", {
    aqi: true,
    elevation: true
  });
  add("rice", "nature", "Ruộng lúa và ruộng bậc thang", "Rice fields and terraces", {
    aqi: true,
    elevation: true,
    risks: ["season"],
    tags: "mua lua chin"
  });
  add("cave", "nature", "Khám phá hang động", "Cave exploration", {
    elevation: true,
    isHighRisk: true,
    risks: ["mountain"],
    priority: "mountain"
  });
  add("waterfall", "nature", "Ngắm thác nước, hồ và sông", "Waterfall, lake and river visits", {
    isHighRisk: true,
    risks: ["inland"],
    priority: "mountain"
  });
  add("mangrove", "nature", "Rừng ngập mặn", "Mangrove visits", {
    isHighRisk: true,
    risks: ["inland"],
    priority: "general"
  });
  add("trail", "nature", "Đường mòn và cầu treo", "Trails and suspension bridges", {
    elevation: true,
    isHighRisk: true,
    risks: ["mountain"],
    priority: "mountain"
  });
  add("flowers", "nature", "Ngắm mùa hoa", "Seasonal flower viewing", {
    aqi: true,
    risks: ["season"]
  });
  add("leaves", "nature", "Ngắm mùa lá đổi màu", "Autumn foliage viewing", {
    aqi: true,
    risks: ["season"],
    tags: "la do mua thu"
  });
  add("fruit", "nature", "Vườn trái cây và nông trại", "Fruit farms and orchards", {
    aqi: true,
    risks: ["season"]
  });
  add("craft", "nature", "Làng nghề và phiên chợ", "Craft villages and local markets", {
    aqi: true,
    risks: ["event"]
  });
  add("snow", "nature", "Ngắm tuyết và du lịch mùa đông", "Snow and winter travel", {
    elevation: true,
    isHighRisk: true,
    risks: ["winter", "season"],
    priority: "mountain",
    tags: "bang gia mua dong"
  });
  add("birds", "nature", "Ngắm và chụp ảnh chim", "Birdwatching and bird photography", {
    aqi: true,
    risks: ["wildlife"]
  });
  add("wildlifepark", "nature", "Khu bảo tồn và vườn quốc gia", "Nature reserves and national parks", {
    aqi: true,
    risks: ["wildlife"]
  });
  add("dolphin", "nature", "Ngắm cá heo và cá voi", "Dolphin and whale watching", {
    marine: true,
    isHighRisk: true,
    risks: ["seaRisk", "wildlife"],
    priority: "sea"
  });
  add("turtle", "nature", "Ngắm rùa biển và sinh vật biển", "Sea turtle and marine wildlife viewing", {
    marine: true,
    isHighRisk: true,
    risks: ["seaRisk", "wildlife"],
    priority: "sea"
  });
  add("farm", "nature", "Tham quan trang trại và đồng cỏ", "Farm and pasture visits", {
    aqi: true,
    risks: ["wildlife"]
  });
  add("fireflies", "nature", "Ngắm đom đóm", "Firefly viewing", {
    clouds: true,
    risks: ["wildlife"],
    priority: "night",
    timeHint: "night"
  });

  // ===== 6. Bầu trời đêm (8 hoạt động) =====
  add("stars", "night", "Ngắm sao và chụp trời đêm", "Stargazing and night photography", {
    clouds: true,
    nightLink: true,
    risks: ["stars"],
    priority: "night",
    timeHint: "night",
    tags: "thien van sao dem"
  });
  add("moon", "night", "Ngắm và chụp Mặt Trăng", "Moon viewing and photography", {
    clouds: true,
    nightLink: true,
    risks: ["stars"],
    priority: "night",
    timeHint: "night",
    tags: "trang tron nguyet thuc"
  });
  add("moonrise", "night", "Ngắm trăng mọc và trăng lặn", "Moonrise and moonset viewing", {
    clouds: true,
    nightLink: true,
    risks: ["phenomenon", "stars"],
    priority: "night",
    timeHint: "night"
  });
  add("meteor", "night", "Quan sát mưa sao băng", "Meteor showers", {
    clouds: true,
    nightLink: true,
    risks: ["phenomenon", "stars"],
    priority: "night",
    timeHint: "night"
  });
  add("milkyway", "night", "Ngắm Dải Ngân Hà", "Milky Way viewing", {
    clouds: true,
    nightLink: true,
    risks: ["phenomenon", "stars"],
    priority: "night",
    timeHint: "night",
    tags: "ngan ha thien ha"
  });
  add("planets", "night", "Quan sát hành tinh", "Planet viewing", {
    clouds: true,
    nightLink: true,
    risks: ["phenomenon", "stars"],
    priority: "night",
    timeHint: "night"
  });
  add("aurora", "night", "Ngắm cực quang", "Aurora viewing", {
    clouds: true,
    nightLink: true,
    risks: ["phenomenon", "stars"],
    priority: "night",
    timeHint: "night"
  });
  add("nightcamp", "night", "Cắm trại ngắm trời đêm", "Camping under the night sky", {
    clouds: true,
    elevation: true,
    nightLink: true,
    isHighRisk: true,
    risks: ["mountain", "stars"],
    priority: "night",
    timeHint: "night",
    tags: "cam trai dem leu trai"
  });

  window.SkyPulseActivities = { groups: groups, items: items };
})();