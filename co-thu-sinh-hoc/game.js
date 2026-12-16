/**
 * BÓNG CÂY TUỔI THƠ — GAME CONTROLLER & PERSISTENCE (game.js)
 * - Bản Mobile-First: 3 môi trường nối ngang trượt mượt (BV <-> Cây & Lô Đất <-> Thú)
 * - 2 góc nhìn camera trong khu trung tâm: Ngắm Cây <-> Xem Vườn (2 lô đất + Nhà Kho Mỹ)
 * - Đồng bộ giờ thực & thời tiết thực tế Bắc Ninh (21.1861, 106.0763) — Nắng là chủ đạo
 * - Strict No-Repeat Question Engine: mỗi câu hỏi trong 631 câu chỉ xuất hiện duy nhất 1 lần
 * - Nhà Kho (American Red Barn 4 góc), Ghi chú Nông trại (70 ý), Note Hôm Nay 4 phân khu (reset 00:00),
 *   và Chuỗi Lửa Sinh Học (Bio-Flame Streak kiểu TikTok).
 */

(function () {
  if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      const radius = Math.min(typeof r === "number" ? r : 6, w / 2, h / 2);
      this.moveTo(x + radius, y);
      this.arcTo(x + w, y, x + w, y + h, radius);
      this.arcTo(x + w, y + h, x, y + h, radius);
      this.arcTo(x, y + h, x, y, radius);
      this.arcTo(x, y, x + w, y, radius);
      this.closePath();
      return this;
    };
  }

  const STORAGE_KEY = "BONG_CAY_SINH_HOC_THPT_SAVE_V1";
  const WILT_THRESHOLD_MS = 24 * 3600 * 1000;
  const DEAD_THRESHOLD_MS = 48 * 3600 * 1000;
  const HARVEST_MATURE_MS = 7 * 24 * 3600 * 1000;
  const WATER_BOOST_MS = 4 * 3600 * 1000;
  const EVENT_2027_MS = Date.parse("2027-01-12T18:00:00+07:00");

  const BAC_NINH_WEATHER_URL =
    "https://api.open-meteo.com/v1/forecast?latitude=21.1861&longitude=106.0763&current=weather_code,precipitation,rain,temperature_2m&timezone=Asia%2FHo_Chi_Minh";
  const WEATHER_CACHE_MS = 30 * 60 * 1000;
  const WEATHER_STALE_LIMIT_MS = 3 * 3600 * 1000;
  const HEAVY_RAIN_CODES = new Set([61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99]);

  const audio = {
    init: () => window.audioEngine && window.audioEngine.init(),
    setEnabled: (f) => window.audioEngine && window.audioEngine.setEnabled(f),
    playClick: () => window.audioEngine && window.audioEngine.playClick(),
    playCorrect: () => window.audioEngine && window.audioEngine.playCorrect(),
    playWrong: () => window.audioEngine && window.audioEngine.playWrong(),
    playLevelUp: () => window.audioEngine && window.audioEngine.playLevelUp(),
    updateAmbience: (o) => window.audioEngine && window.audioEngine.updateAmbience(o),
    fadeOutAmbience: () => window.audioEngine && typeof window.audioEngine.fadeOutAmbience === "function" && window.audioEngine.fadeOutAmbience()
  };

  // ===========================================================================
  // THÀNH TỰU LỬA CHUỖI SINH HỌC (BIO-FLAME STREAK TIERS)
  // ===========================================================================
  const STREAK_TIERS = [
    {
      days: 1,
      id: "chlorophyll",
      icon: "🌱",
      name: "Tia Lửa Diệp Lục",
      bioTag: "Khởi sinh Quang hợp",
      color: "#43a047",
      glow: "#8ce99a",
      core: "#e8ffdc",
      desc: "Bắt đầu chuỗi online tích lũy sắc tố xanh đầu tiên."
    },
    {
      days: 3,
      id: "atp",
      icon: "⚡",
      name: "Ngọn Lửa ATP",
      bioTag: "Đường Phân Bền Bỉ",
      color: "#f08c00",
      glow: "#ffd43b",
      core: "#fff9db",
      desc: "3 ngày liên tiếp thắp sáng năng lượng chuyển hóa tế bào."
    },
    {
      days: 7,
      id: "dna",
      icon: "🧬",
      name: "Lửa Xoắn Kép",
      bioTag: "Chu Kỳ 7 Ngày Di Truyền",
      color: "#e8590c",
      glow: "#ff922b",
      core: "#fff0e6",
      desc: "7 ngày bền bỉ — nhân đôi tri thức theo nguyên tắc bán bảo toàn."
    },
    {
      days: 14,
      id: "biolum",
      icon: "🦠",
      name: "Lửa Phát Quang",
      bioTag: "Sinh Vật Phát Quang",
      color: "#0099cc",
      glow: "#4dd9ff",
      core: "#e6fcff",
      desc: "14 ngày liên tục — tỏa sáng rực rỡ như vi khuẩn phát quang biển sâu."
    },
    {
      days: 30,
      id: "violet",
      icon: "🌸",
      name: "Lửa Đột Biến Tím",
      bioTag: "Cổ Thụ Truyền Nhân",
      color: "#7950f2",
      glow: "#c084fc",
      core: "#f5edff",
      desc: "30 ngày liên tiếp — vươn tầm bậc thầy sinh lí & di truyền."
    },
    {
      days: 100,
      id: "spectrum",
      icon: "👑",
      name: "Quang Phổ Huyền Thoại",
      bioTag: "Bậc Thầy Sinh Học THPT",
      color: "#e6a100",
      glow: "#ffe066",
      core: "#ffffff",
      desc: "100 ngày rực cháy không gián đoạn — huyền thoại HSG Sinh học!"
    }
  ];

  // Danh mục hạt giống Nông Trại
  const SEED_CATALOG = [
    {
      id: "bokchoy",
      name: "Cải ngọt quê",
      emoji: "🥬",
      quizCost: 1,
      goldReward: 130,
      desc: "Rau cải xanh mướt dễ trồng, lá non mọng nước giàu vitamin và khoáng chất."
    },
    {
      id: "carrot",
      name: "Cà rốt đất cát",
      emoji: "🥕",
      quizCost: 2,
      goldReward: 220,
      desc: "Rễ củ tích lũy giàu beta-carotene (tiền vitamin A), chịu hạn nhẹ khá tốt."
    },
    {
      id: "rice",
      name: "Lúa nước trĩu bông",
      emoji: "🌾",
      quizCost: 2,
      goldReward: 290,
      desc: "Thực vật C3 gắn liền hồn quê Việt Nam; khi chín rộ bông lúa uốn câu vàng óng."
    },
    {
      id: "corn",
      name: "Ngô nếp bãi bồi",
      emoji: "🌽",
      quizCost: 3,
      goldReward: 390,
      desc: "Thực vật C4 quang hợp năng suất cao, không có hô hấp sáng, hạt dẻo thơm."
    },
    {
      id: "tomato",
      name: "Cà chua chín mọng",
      emoji: "🍅",
      quizCost: 3,
      goldReward: 460,
      desc: "Quả mọng giàu lycopene đỏ thắm, mang lại nguồn Vàng dồi dào nhất cho quỹ Nuôi Pet."
    }
  ];
  const SEED_MAP = Object.fromEntries(SEED_CATALOG.map((s) => [s.id, s]));

  // Danh mục Thú Cưng Vườn Thú (Giá vừa phải để nuôi ngay từ đầu) & Phòng Khám
  const PET_CATALOG = {
    bird: {
      id: "bird",
      name: "Chim Sẻ Đồng",
      taxonomy: "Lớp Chim (Aves) • Động vật hằng nhiệt",
      cost: 30,
      room: "pet_bird_resp_circ",
      emoji: "🐦",
      anatomySummary: "Phổi thông với hệ thống 9 túi khí giúp dòng khí giàu O₂ đi 1 chiều liên tục (không có khí cặn); tim 4 ngăn tách biệt máu giàu/nghèo O₂.",
      diseaseSummary: "Bài tiết nitơ dạng acid uric ít độc, tiết kiệm nước tối đa; dễ nhạy cảm với bụi mịn, khí độc và thiếu oxy khi mật độ nuôi cao.",
      geneticsSummary: "Xác định giới tính theo kiểu ZZ (chim trống) – ZW (chim mái); tính trạng màu lông liên kết NST Z di truyền chéo."
    },
    dog: {
      id: "dog",
      name: "Chó Cỏ Vàng",
      taxonomy: "Lớp Thú (Mammalia) • Thú ăn thịt",
      cost: 45,
      room: "pet_dog_digest",
      emoji: "🐕",
      anatomySummary: "Răng nanh nhọn xé thịt, dạ dày đơn tiết HCl & pepsin mạnh, ruột non ngắn nhưng hấp thụ nhanh; tim 4 ngăn giữ thân nhiệt ổn định.",
      diseaseSummary: "Hệ miễn dịch đặc hiệu (lympho B, T-CD4+, T-CD8+) tạo trí nhớ miễn dịch bền vững khi tiêm phòng vaccine nhắc lại.",
      geneticsSummary: "Ứng dụng lai kinh tế, ưu thế lai F₁ và chọn lọc các allele quy định sức đề kháng, tập tính phản xạ có điều kiện."
    },
    cat: {
      id: "cat",
      name: "Mèo Tam Thể",
      taxonomy: "Lớp Thú (Mammalia) • Di truyền NST X",
      cost: 60,
      room: "pet_cat_mendel_morgan",
      emoji: "🐈",
      anatomySummary: "Thú ăn thịt hoàn toàn với tuần hoàn kép áp lực cao, thận có quai Henle dài giúp cô đặc nước tiểu hiệu quả.",
      diseaseSummary: "Đáp ứng miễn dịch dịch thể (IgM, IgG) và miễn dịch tế bào bảo vệ cơ thể trước virus, vi khuẩn xâm nhập.",
      geneticsSummary: "Màu lông tam thể là minh họa kinh điển cho sự bất hoạt ngẫu nhiên 1 NST X (thể Barr) ở mèo cái dị hợp tử X^O X^o."
    },
    turtle: {
      id: "turtle",
      name: "Rùa Ao Làng",
      taxonomy: "Lớp Bò sát (Reptilia) • Động vật biến nhiệt",
      cost: 75,
      room: "pet_turtle_mol_pop",
      emoji: "🐢",
      anatomySummary: "Tim 3 ngăn có vách ngăn tâm thất chưa hoàn chỉnh (máu pha nhẹ), hô hấp bằng phổi và trao đổi chất chậm thích nghi biến nhiệt.",
      diseaseSummary: "Cân bằng áp suất thẩm thấu nhờ thận bài tiết acid uric và tái hấp thu nước theo hormone; dễ bị stress khi môi trường ô nhiễm.",
      geneticsSummary: "Nhiệt độ môi trường ấp trứng ảnh hưởng đến biểu hiện giới tính (thường biến / mức phản ứng của kiểu gene)."
    }
  };

  const CLINIC_CATALOG = {
    cardio: { id: "cardio", name: "Tim Mạch & Huyết Áp", desc: "Chẩn đoán chu kì tim, điện tâm đồ ECG, huyết áp & thông khí phế nang.", room: "clinic_cardio_resp", emoji: "❤️‍🩹" },
    renal: { id: "renal", name: "Đường Huyết & Thận", desc: "Xét nghiệm Insulin–Glucagon, lọc cầu thận nephron, ADH & hệ đệm pH máu.", room: "clinic_renal_digest", emoji: "🧪" },
    immune: { id: "immune", name: "Miễn Dịch & Tiêm Chủng", desc: "Phân tích đáp ứng nguyên phát – thứ phát, vaccine, T-CD4+ & bệnh tự miễn.", room: "clinic_immune", emoji: "🛡️" },
    genetics: { id: "genetics", name: "Di Truyền & Phả Hệ", desc: "Lập phả hệ gia đình, xác suất bệnh lặn, lệch bội NST & công nghệ gene.", room: "clinic_genetics", emoji: "🧬" }
  };

  const SECTION_META = {
    tree: { id: "tree", label: "Cây Cổ Thụ", short: "🌿 Cây", icon: "🌿" },
    farm: { id: "farm", label: "Trồng Cây", short: "🌾 Trồng Cây", icon: "🌾" },
    pet: { id: "pet", label: "Vườn thú", short: "🐾 Vườn thú", icon: "🐾" },
    clinic: { id: "clinic", label: "Bệnh viện", short: "🩺 Bệnh viện", icon: "🩺" }
  };

  const AFTERNOON_GAMES_POOL = ["da_cau", "ban_bi", "nhay_day", "lia_lon"];
  const MORNING_EVENTS_POOL = ["jogger_elder", "jogger_youth", "villager_hat"];
  const EVENING_EVENTS_POOL = ["evening_students_phone", "evening_tea_elders", "evening_dog_walk"];

  // ===========================================================================
  // TIỆN ÍCH NGÀY GIỜ BẮC NINH (ASIA/HO_CHI_MINH) & YÊU CẦU TIẾN HÓA CÂY
  // ===========================================================================
  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  let vnFormatter = null;
  try {
    vnFormatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    });
  } catch (e) {
    vnFormatter = null;
  }

  function getBacNinhRealDateParts(dateObj) {
    if (vnFormatter) {
      try {
        const parts = vnFormatter.formatToParts(dateObj);
        const map = {};
        parts.forEach((p) => {
          if (p.type !== "literal") map[p.type] = Number(p.value);
        });
        if (!Number.isNaN(map.year) && !Number.isNaN(map.hour)) {
          return {
            year: map.year,
            month: map.month,
            day: map.day,
            hour: map.hour === 24 ? 0 : map.hour,
            minute: map.minute,
            second: map.second
          };
        }
      } catch (e) {
        // Fallback bên dưới
      }
    }
    return {
      year: dateObj.getFullYear(),
      month: dateObj.getMonth() + 1,
      day: dateObj.getDate(),
      hour: dateObj.getHours(),
      minute: dateObj.getMinutes(),
      second: dateObj.getSeconds()
    };
  }

  function getDateKeyFromParts(parts) {
    return `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`;
  }

  function dateKeyToDayNum(key) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ""));
    if (!m) return null;
    return Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000);
  }

  function formatDateFromParts(parts) {
    return `${pad2(parts.day)}/${pad2(parts.month)}/${parts.year}`;
  }

  function formatDateKeyVN(key) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ""));
    return m ? `${m[3]}/${m[2]}/${m[1]}` : String(key || "");
  }

  function formatTimeFromParts(parts) {
    return `${pad2(parts.hour)}:${pad2(parts.minute)}:${pad2(parts.second)}`;
  }

  function formatDateTimeFromParts(parts) {
    return `${formatTimeFromParts(parts)} - ${formatDateFromParts(parts)}`;
  }

  function getTreeRequiredCorrect(level) {
    if (level <= 10) return 7;
    if (level <= 15) return 10;
    if (level <= 20) return 14;
    if (level <= 25) return 18;
    return 22;
  }

  function getTreeStageLabel(level, chopped) {
    if (chopped) return "Gốc cây hồi ức";
    if (level === 1) return "Hạt giống nứt mầm";
    if (level === 2) return "Mầm non nhú vỏ";
    if (level === 3) return "Mầm xanh 2 lá";
    if (level <= 6) return "Cây non thân mảnh";
    if (level <= 10) return "Cây non phân nhánh";
    if (level <= 15) return "Cây trưởng thành";
    if (level <= 20) return "Cây xum xuê rễ nổi";
    if (level <= 25) return "Cây đa đại thụ";
    if (level < 30) return "Cổ thụ rễ chằng chịt";
    return "Đại cổ thụ che rợp trời";
  }

  function getStreakTier(days) {
    const d = Math.max(1, Number(days) || 1);
    let tier = STREAK_TIERS[0];
    for (let i = 0; i < STREAK_TIERS.length; i++) {
      if (d >= STREAK_TIERS[i].days) tier = STREAK_TIERS[i];
    }
    return tier;
  }

  function getNextStreakTier(days) {
    const d = Math.max(1, Number(days) || 1);
    for (let i = 0; i < STREAK_TIERS.length; i++) {
      if (d < STREAK_TIERS[i].days) return STREAK_TIERS[i];
    }
    return null;
  }

  // ===========================================================================
  // KHỞI TẠO & TẢI DỮ LIỆU BỀN VỮNG LOCALSTORAGE
  // ===========================================================================
  function createEmptyPlot() {
    return {
      cropId: null,
      plantedAt: 0,
      lastWateredAt: 0,
      lastUpdatedAt: 0,
      growthMs: 0,
      moisture: 0,
      stage: 0,
      status: "empty"
    };
  }

  function createEmptyDailyNotes(dateKey) {
    return {
      dateKey: dateKey || getDateKeyFromParts(getBacNinhRealDateParts(new Date())),
      tree: [],
      farm: [],
      pet: [],
      clinic: []
    };
  }

  function createDefaultState() {
    const nowParts = getBacNinhRealDateParts(new Date());
    const todayKey = getDateKeyFromParts(nowParts);
    const initialSchedule = generateDailySchedule(null, []);

    return {
      version: 4,
      lastDateKey: todayKey,
      gold: 30,
      soundEnabled: true,
      showBioCaption: false,
      treeChopped: false,
      treeChoppedAt: null,
      tree: {
        level: 1,
        dailyAnswered: 0,
        dailyCorrect: 0,
        milestoneCorrect: 0,
        growthsToday: 0,
        pendingMidnightEvo: false
      },
      plots: [createEmptyPlot(), createEmptyPlot()],
      harvestInventory: { bokchoy: 0, carrot: 0, rice: 0, corn: 0, tomato: 0 },
      weatherHistory: [initialSchedule.weather],
      liveWeather: null,
      yesterdaySchedule: null,
      todaySchedule: initialSchedule,
      answerHistory: [],
      usedQuestionIds: [],
      dailyNotes: createEmptyDailyNotes(todayKey),
      streak: {
        current: 1,
        best: 1,
        lastOnlineDateKey: todayKey,
        totalDaysOnline: 1,
        historyDates: [todayKey],
        litToday: false
      },
      adoptedPets: [],
      petNames: { dog: "Chó Cỏ Vàng", cat: "Mèo Tam Thể", bird: "Chim Sẻ Đồng", turtle: "Rùa Ao Làng" },
      petCareCount: { dog: 0, cat: 0, bird: 0, turtle: 0 },
      clinicCaseCount: { cardio: 0, renal: 0, immune: 0, genetics: 0 },
      clinicDiaryNotes: []
    };
  }

  function generateDailySchedule(prevSchedule, weatherHistory) {
    const recent = Array.isArray(weatherHistory) ? weatherHistory.slice(-4) : [];
    const lastWasRainy = recent.length >= 1 && recent[recent.length - 1] === "rainy";

    let weather = "sunny";
    if (!lastWasRainy && Math.random() < 0.10) {
      weather = "rainy";
    }

    const prevMorning = prevSchedule ? prevSchedule.morningEvent : null;
    const morningChoices = MORNING_EVENTS_POOL.filter((m) => m !== prevMorning);
    const morningEvent = morningChoices[Math.floor(Math.random() * morningChoices.length)];

    const prevGames = prevSchedule && Array.isArray(prevSchedule.afternoonGames) ? prevSchedule.afternoonGames : [];
    const availableGames = AFTERNOON_GAMES_POOL.filter((g) => !prevGames.includes(g));
    const pool = availableGames.length > 0 ? [...availableGames] : [...AFTERNOON_GAMES_POOL];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const gameCount = Math.random() < 0.55 && pool.length >= 2 ? 2 : 1;
    const afternoonGames = pool.slice(0, gameCount);

    const prevEvening = prevSchedule ? prevSchedule.eveningEvent : null;
    const eveningChoices = EVENING_EVENTS_POOL.filter((e) => e !== prevEvening);
    const eveningEvent = eveningChoices[Math.floor(Math.random() * eveningChoices.length)];

    return { weather, morningEvent, afternoonGames, eveningEvent };
  }

  function lookupQuestionById(qid) {
    const bank = window.QUESTION_BANK || [];
    for (let i = 0; i < bank.length; i++) {
      if (bank[i].id === qid) return bank[i];
    }
    return null;
  }

  function inferCornerFallback(item) {
    if (item.barnCorner) return item.barnCorner;
    const q = lookupQuestionById(item.questionId);
    if (q && q.barnCorner) return q.barnCorner;
    if (String(item.topic) === "12") return "chrom_pop";
    return "plant";
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const def = createDefaultState();
      const treeRaw = parsed.tree || {};
      const clampInt = (val, fb, min, max) => {
        const n = Number(val);
        return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : fb;
      };

      const historyRaw = Array.isArray(parsed.answerHistory) ? parsed.answerHistory : [];
      const normalizedHistory = historyRaw.map((h) => ({
        ...h,
        barnCorner: inferCornerFallback(h),
        section: h.section || "tree",
        format: h.format || "mcq",
        code: h.code || h.questionId || ""
      }));

      // Hợp nhất usedQuestionIds từ danh sách đã lưu và toàn bộ answerHistory
      const usedSet = new Set(Array.isArray(parsed.usedQuestionIds) ? parsed.usedQuestionIds : []);
      normalizedHistory.forEach((h) => {
        if (h.questionId) usedSet.add(h.questionId);
      });

      const rawDaily = parsed.dailyNotes && typeof parsed.dailyNotes === "object"
        ? parsed.dailyNotes
        : createEmptyDailyNotes(def.lastDateKey);

      const dailyNotes = {
        dateKey: rawDaily.dateKey || parsed.lastDateKey || def.lastDateKey,
        tree: Array.isArray(rawDaily.tree) ? rawDaily.tree : [],
        farm: Array.isArray(rawDaily.farm) ? rawDaily.farm : [],
        pet: Array.isArray(rawDaily.pet) ? rawDaily.pet : [],
        clinic: Array.isArray(rawDaily.clinic) ? rawDaily.clinic : []
      };

      const rawStreak = parsed.streak && typeof parsed.streak === "object" ? parsed.streak : {};
      const streak = {
        current: clampInt(rawStreak.current, 1, 1, 99999),
        best: clampInt(rawStreak.best, 1, 1, 99999),
        lastOnlineDateKey: rawStreak.lastOnlineDateKey || parsed.lastDateKey || def.lastDateKey,
        totalDaysOnline: clampInt(rawStreak.totalDaysOnline, 1, 1, 99999),
        historyDates: Array.isArray(rawStreak.historyDates) && rawStreak.historyDates.length
          ? rawStreak.historyDates.slice(-14)
          : [def.lastDateKey],
        litToday: !!rawStreak.litToday
      };
      streak.best = Math.max(streak.best, streak.current);

      return {
        ...def,
        ...parsed,
        version: 4,
        gold: clampInt(parsed.gold, def.gold, 0, 9999999),
        showBioCaption: typeof parsed.showBioCaption === "boolean" && parsed.version >= 2 ? parsed.showBioCaption : false,
        tree: {
          ...def.tree,
          ...treeRaw,
          level: clampInt(treeRaw.level, 1, 1, 30),
          dailyAnswered: clampInt(treeRaw.dailyAnswered, 0, 0, 30),
          dailyCorrect: clampInt(treeRaw.dailyCorrect, 0, 0, 30),
          milestoneCorrect: clampInt(treeRaw.milestoneCorrect, 0, 0, 30),
          growthsToday: clampInt(treeRaw.growthsToday, 0, 0, 2)
        },
        plots: Array.isArray(parsed.plots) && parsed.plots.length === 2
          ? parsed.plots.map((p) => ({ ...createEmptyPlot(), ...p }))
          : def.plots,
        harvestInventory: { ...def.harvestInventory, ...(parsed.harvestInventory || {}) },
        answerHistory: normalizedHistory,
        usedQuestionIds: Array.from(usedSet),
        dailyNotes,
        streak,
        adoptedPets: Array.isArray(parsed.adoptedPets) ? parsed.adoptedPets : [],
        petNames: { ...def.petNames, ...(parsed.petNames || {}) },
        petCareCount: { ...def.petCareCount, ...(parsed.petCareCount || {}) },
        clinicCaseCount: { ...def.clinicCaseCount, ...(parsed.clinicCaseCount || {}) },
        clinicDiaryNotes: Array.isArray(parsed.clinicDiaryNotes) ? parsed.clinicDiaryNotes : [],
        weatherHistory: Array.isArray(parsed.weatherHistory) ? parsed.weatherHistory : def.weatherHistory,
        todaySchedule: parsed.todaySchedule || def.todaySchedule,
        liveWeather: parsed.liveWeather || null
      };
    } catch (e) {
      return createDefaultState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Bỏ qua nếu bộ nhớ trình duyệt bị khóa
    }
  }

  // ===========================================================================
  // ĐỒNG BỘ THỜI TIẾT THỰC TẾ BẮC NINH & QUẢN LÝ THỜI GIAN
  // ===========================================================================
  const devOverrides = {
    dayOffset: 0,
    fixedHour: null,
    forcedWeather: null,
    forcePreviewScene: false
  };

  let isFetchingWeather = false;

  async function fetchBacNinhWeather(force = false) {
    if (isFetchingWeather || typeof fetch !== "function") return;
    const nowMs = Date.now();
    if (!force && state.liveWeather && nowMs - state.liveWeather.fetchedAt < WEATHER_CACHE_MS) {
      return;
    }

    isFetchingWeather = true;
    try {
      const res = await fetch(BAC_NINH_WEATHER_URL, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      const cur = data && data.current;
      if (!cur) return;

      const weatherCode = Number(cur.weather_code ?? 0);
      const rain = Number(cur.rain ?? 0);
      const precipitation = Number(cur.precipitation ?? 0);
      const tempC = typeof cur.temperature_2m === "number" ? Math.round(cur.temperature_2m * 10) / 10 : null;
      const isActualRain = rain >= 0.4 || precipitation >= 0.5 || HEAVY_RAIN_CODES.has(weatherCode);

      state.liveWeather = {
        weather: isActualRain ? "rainy" : "sunny",
        tempC,
        weatherCode,
        precipitation,
        fetchedAt: nowMs,
        source: "bacninh_live"
      };
      saveState();
      refreshAllUI();
    } catch (e) {
      // Offline -> dùng lịch fallback
    } finally {
      isFetchingWeather = false;
    }
  }

  function getEffectiveNowMs() {
    return Date.now() + devOverrides.dayOffset * 24 * 3600 * 1000;
  }

  function getEffectiveNowParts() {
    const baseDate = new Date(getEffectiveNowMs());
    const parts = getBacNinhRealDateParts(baseDate);
    if (devOverrides.fixedHour !== null) {
      const hrs = Math.floor(devOverrides.fixedHour);
      const mins = Math.floor((devOverrides.fixedHour - hrs) * 60);
      parts.hour = hrs;
      parts.minute = mins;
    }
    return parts;
  }

  function getEffectiveHourFloat(parts) {
    return parts.hour + parts.minute / 60 + parts.second / 3600;
  }

  function getActiveWeather() {
    if (devOverrides.forcedWeather) return devOverrides.forcedWeather;
    if (state.liveWeather && Date.now() - state.liveWeather.fetchedAt < WEATHER_STALE_LIMIT_MS) {
      return state.liveWeather.weather;
    }
    return (state.todaySchedule && state.todaySchedule.weather) || "sunny";
  }

  // ===========================================================================
  // CHUỖI NGÀY ONLINE LIÊN TIẾP (BIO-FLAME STREAK) & RESET NOTE MỖI NGÀY
  // ===========================================================================
  function syncOnlineStreak(nowParts, silentToast = false) {
    const currentKey = getDateKeyFromParts(nowParts);
    const prevKey = state.streak.lastOnlineDateKey;
    if (!prevKey) {
      state.streak.lastOnlineDateKey = currentKey;
      if (!state.streak.historyDates.includes(currentKey)) state.streak.historyDates.push(currentKey);
      return;
    }
    if (currentKey === prevKey) return;

    const prevNum = dateKeyToDayNum(prevKey);
    const curNum = dateKeyToDayNum(currentKey);
    const diff = prevNum !== null && curNum !== null ? curNum - prevNum : 1;

    const oldTier = getStreakTier(state.streak.current);
    if (diff === 1) {
      state.streak.current += 1;
      state.streak.totalDaysOnline += 1;
    } else if (diff > 1) {
      state.streak.current = 1;
      state.streak.totalDaysOnline += 1;
    } else {
      // Nếu ngày đồng hồ lùi lại, giữ nguyên streak
      state.streak.lastOnlineDateKey = currentKey;
      return;
    }

    state.streak.best = Math.max(state.streak.best, state.streak.current);
    state.streak.lastOnlineDateKey = currentKey;
    state.streak.litToday = false;
    if (!state.streak.historyDates.includes(currentKey)) {
      state.streak.historyDates.push(currentKey);
      if (state.streak.historyDates.length > 14) state.streak.historyDates.shift();
    }

    const newTier = getStreakTier(state.streak.current);
    if (!silentToast && newTier.days > oldTier.days) {
      showToast(`🔥 Đạt chuỗi ${state.streak.current} ngày! Mở khóa ${newTier.icon} ${newTier.name}!`, 4800);
      audio.playLevelUp();
    }
  }

  function ensureDailyNotesFresh(nowParts) {
    const currentKey = getDateKeyFromParts(nowParts);
    if (!state.dailyNotes || state.dailyNotes.dateKey !== currentKey) {
      state.dailyNotes = createEmptyDailyNotes(currentKey);
      saveState();
    }
  }

  function checkMidnightRollover(nowParts, silentToast = false) {
    const currentKey = getDateKeyFromParts(nowParts);
    if (currentKey === state.lastDateKey) {
      ensureDailyNotesFresh(nowParts);
      return;
    }

    let evolvedMsg = null;
    if (state.tree.pendingMidnightEvo && state.tree.level < 30 && !state.treeChopped) {
      state.tree.level = Math.min(30, state.tree.level + 1);
      evolvedMsg = `🌅 Đã bước qua 00:00 ngày mới! Cây Cổ Thụ lớn lên Cấp ${state.tree.level}/30!`;
      audio.playLevelUp();
    }

    state.tree.dailyAnswered = 0;
    state.tree.dailyCorrect = 0;
    state.tree.milestoneCorrect = 0;
    state.tree.growthsToday = 0;
    state.tree.pendingMidnightEvo = false;

    // Reset Note ghi lại câu đã trả lời trong hôm nay của cả 4 phần
    state.dailyNotes = createEmptyDailyNotes(currentKey);

    // Cập nhật chuỗi ngày online liên tiếp
    syncOnlineStreak(nowParts, silentToast);

    state.yesterdaySchedule = state.todaySchedule;
    const nextSched = generateDailySchedule(state.yesterdaySchedule, state.weatherHistory);
    state.todaySchedule = nextSched;
    state.weatherHistory.push(nextSched.weather);
    if (state.weatherHistory.length > 14) state.weatherHistory.shift();

    state.lastDateKey = currentKey;
    saveState();

    if (!silentToast) {
      if (evolvedMsg) {
        showToast(`${evolvedMsg} 🔥 Chuỗi: ${state.streak.current} ngày!`, 4800);
      } else {
        showToast(
          `🌅 Ngày mới (${formatDateFromParts(nowParts)}) • Chuỗi ${state.streak.current} ngày! Sổ Note hôm nay đã được làm mới.`,
          4000
        );
      }
    }
  }

  // ===========================================================================
  // MÔ PHỎNG NÔNG TRẠI THỜI GIAN THỰC & OFFLINE
  // ===========================================================================
  function updateFarmPlots(nowMs) {
    let changed = false;
    state.plots.forEach((plot) => {
      if (!plot.cropId) {
        plot.status = "empty";
        return;
      }

      if (!plot.lastUpdatedAt) plot.lastUpdatedAt = nowMs;
      if (!plot.lastWateredAt) plot.lastWateredAt = nowMs;

      if (plot.growthMs >= HARVEST_MATURE_MS) {
        if (plot.status !== "ripe" || plot.stage !== 4) {
          plot.status = "ripe";
          plot.stage = 4;
          plot.moisture = Math.max(plot.moisture, 65);
          changed = true;
        }
        plot.lastUpdatedAt = nowMs;
        return;
      }

      const wiltAt = plot.lastWateredAt + WILT_THRESHOLD_MS;
      const deadAt = plot.lastWateredAt + DEAD_THRESHOLD_MS;

      if (nowMs > plot.lastUpdatedAt) {
        const healthyUntil = Math.min(nowMs, wiltAt);
        const healthyDelta = Math.max(0, healthyUntil - plot.lastUpdatedAt);
        if (healthyDelta > 0) {
          plot.growthMs = Math.min(HARVEST_MATURE_MS, plot.growthMs + healthyDelta);
          changed = true;
        }
        plot.lastUpdatedAt = nowMs;
      }

      if (plot.growthMs >= HARVEST_MATURE_MS) {
        plot.status = "ripe";
        plot.stage = 4;
        plot.moisture = 80;
        changed = true;
        return;
      }

      const unwateredMs = Math.max(0, nowMs - plot.lastWateredAt);
      if (unwateredMs > DEAD_THRESHOLD_MS || nowMs > deadAt) {
        if (plot.status !== "dead") changed = true;
        plot.status = "dead";
        plot.moisture = 0;
      } else if (unwateredMs > WILT_THRESHOLD_MS || nowMs > wiltAt) {
        if (plot.status !== "wilted") changed = true;
        plot.status = "wilted";
        plot.moisture = 0;
      } else {
        if (plot.status !== "healthy") changed = true;
        plot.status = "healthy";
        plot.moisture = Math.max(1, Math.round(100 * (1 - unwateredMs / WILT_THRESHOLD_MS)));
      }

      const ratio = plot.growthMs / HARVEST_MATURE_MS;
      const newStage = ratio >= 1 ? 4 : ratio >= 0.68 ? 3 : ratio >= 0.36 ? 2 : ratio >= 0.12 ? 1 : 0;
      if (newStage !== plot.stage) {
        plot.stage = newStage;
        changed = true;
      }
    });

    if (changed) saveState();
  }

  // ===========================================================================
  // QUẢN LÝ 3 MÔI TRƯỜNG TRƯỢT NGANG (BỆNH VIỆN <-> CÂY <-> VƯỜN THÚ) & CẢNH 3D
  // ===========================================================================
  const canvas = document.getElementById("world-canvas");
  const renderer = new window.WorldRenderer(canvas);
  const barnCanvas = document.getElementById("barn-canvas");
  const barnRenderer = barnCanvas && window.BarnInteriorRenderer ? new window.BarnInteriorRenderer(barnCanvas) : null;
  const clinicCanvas = document.getElementById("clinic-3d-canvas");
  const clinicRenderer = clinicCanvas && window.Clinic3DRenderer ? new window.Clinic3DRenderer(clinicCanvas) : null;

  let activeEnvIndex = 1;
  let activePage = "main";
  let mainViewMode = "tree";
  let barnSceneOpen = false;

  function setActiveEnv(idx, optionalViewMode = null) {
    activeEnvIndex = Math.max(0, Math.min(2, idx));
    activePage = activeEnvIndex === 0 ? "clinic" : activeEnvIndex === 1 ? "main" : "pet";

    const track = document.getElementById("env-track");
    track.style.transform = `translate3d(-${activeEnvIndex * 33.333333}%, 0, 0)`;

    if (activeEnvIndex === 1) {
      if (optionalViewMode) mainViewMode = optionalViewMode;
      renderer.resize();
    } else if (activeEnvIndex === 0 && clinicRenderer) {
      clinicRenderer.resize();
    }
    refreshAllUI();
  }

  function setMainViewMode(mode) {
    mainViewMode = mode === "farm" ? "farm" : "tree";
    refreshAllUI();
  }

  window.addEventListener("pointerdown", () => {
    audio.init();
    audio.setEnabled(state.soundEnabled);
  }, { once: true });

  canvas.addEventListener("pointermove", (e) => {
    const hit = renderer.hitTest(e.clientX, e.clientY);
    renderer.hoverTarget = hit;
    canvas.style.cursor = hit ? "pointer" : "default";
  });

  canvas.addEventListener("click", (e) => {
    if (renderer.cutscene.active) return;
    const hit = renderer.hitTest(e.clientX, e.clientY);
    if (!hit) return;

    audio.playClick();
    if (hit.type === "stump") {
      openMemoryModal();
    } else if (hit.type === "barn") {
      openBarnScene();
    } else if (hit.type === "plot") {
      if (mainViewMode !== "farm") {
        setMainViewMode("farm");
      } else {
        handlePlotClick(hit.index);
      }
    } else if (hit.type === "tree") {
      if (mainViewMode === "farm") {
        setMainViewMode("tree");
      } else if (state.treeChopped) {
        openMemoryModal();
      } else {
        startTreeCareQuiz();
      }
    }
  });

  // Tương tác trong Nhà Kho Mỹ toàn màn hình
  if (barnCanvas && barnRenderer) {
    barnCanvas.addEventListener("pointermove", (e) => {
      const rect = barnCanvas.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      barnRenderer.setParallax(nx);
      const hit = barnRenderer.hitTest(e.clientX, e.clientY);
      barnRenderer.hoverId = hit;
      barnCanvas.style.cursor = hit ? "pointer" : "default";
    });

    barnCanvas.addEventListener("click", (e) => {
      const hit = barnRenderer.hitTest(e.clientX, e.clientY);
      if (!hit) return;
      audio.playClick();
      handleBarnSpotClick(hit);
    });
  }

  // Tương tác trong Bệnh viện 3D góc nhìn bác sĩ
  if (clinicCanvas && clinicRenderer) {
    clinicCanvas.addEventListener("pointermove", (e) => {
      const rect = clinicCanvas.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      clinicRenderer.setPan(nx);
      const hit = clinicRenderer.hitTest(e.clientX, e.clientY);
      clinicRenderer.hoverId = hit;
      clinicCanvas.style.cursor = hit ? "pointer" : "default";
    });

    clinicCanvas.addEventListener("click", (e) => {
      const hit = clinicRenderer.hitTest(e.clientX, e.clientY);
      if (!hit) return;
      audio.playClick();
      handleClinicSpotClick(hit);
    });
  }

  // Vuốt ngang trên điện thoại
  const envViewport = document.getElementById("env-viewport");
  let touchStartX = 0;
  let touchStartY = 0;
  let touchTracking = false;

  function hasAnyModalOpen() {
    if (barnSceneOpen) return true;
    const modalIds = [
      "quiz-modal",
      "seed-modal",
      "memory-modal",
      "barn-modal",
      "farm-notes-modal",
      "daily-note-modal",
      "streak-modal",
      "clinic-consult-modal",
      "clinic-human-book-modal",
      "clinic-diary-modal",
      "pet-profile-modal"
    ];
    return modalIds.some((id) => {
      const el = document.getElementById(id);
      return el && !el.classList.contains("hidden");
    });
  }

  envViewport.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) return;
    if (!document.getElementById("biovalley-app").classList.contains("hidden")) {
      touchTracking = false;
      return;
    }
    if (hasAnyModalOpen() || e.target.closest("#dev-drawer") || e.target.closest("input") || e.target.closest("select")) {
      touchTracking = false;
      return;
    }
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    touchTracking = true;
  }, { passive: true });

  envViewport.addEventListener("touchend", (e) => {
    if (!touchTracking || e.changedTouches.length !== 1) return;
    touchTracking = false;

    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.4) return;

    audio.playClick();
    if (dx > 0) {
      if (activeEnvIndex === 1 && mainViewMode === "farm") {
        setActiveEnv(0);
      } else {
        setActiveEnv(activeEnvIndex - 1);
      }
    } else {
      if (activeEnvIndex === 1 && mainViewMode === "farm") {
        setMainViewMode("tree");
      } else {
        setActiveEnv(activeEnvIndex + 1);
      }
    }
  }, { passive: true });

  window.addEventListener("resize", () => {
    const track = document.getElementById("env-track");
    if (track) track.style.transform = `translate3d(-${activeEnvIndex * 33.333333}%, 0, 0)`;
    if (barnRenderer && barnSceneOpen) barnRenderer.resize();
    if (clinicRenderer && activeEnvIndex === 0) clinicRenderer.resize();
  });

  window.addEventListener("keydown", (e) => {
    if (e.altKey && (e.key === "d" || e.key === "D")) {
      e.preventDefault();
      document.getElementById("dev-drawer").classList.toggle("hidden");
      return;
    }
    if (!document.getElementById("biovalley-app").classList.contains("hidden")) return;
    if (hasAnyModalOpen()) return;

    if (e.key === "ArrowLeft") {
      setActiveEnv(activeEnvIndex - 1);
    } else if (e.key === "ArrowRight") {
      setActiveEnv(activeEnvIndex + 1);
    }
  });

  // ===========================================================================
  // HỆ THỐNG CÂU HỎI SINH HỌC STRICT NO-REPEAT (4 ĐỊNH DẠNG)
  // ===========================================================================
  let activeQuizSession = null;

  function pickNextQuestion(spec, sessionExcludeIds = []) {
    if (window.QuestionRouter && typeof window.QuestionRouter.pick === "function") {
      return window.QuestionRouter.pick(spec || {}, state.usedQuestionIds, sessionExcludeIds);
    }
    const bank = window.QUESTION_BANK || [];
    const used = new Set([...(state.usedQuestionIds || []), ...sessionExcludeIds]);
    const avail = bank.filter((q) => !used.has(q.id));
    if (avail.length === 0) return null;
    return avail[Math.floor(Math.random() * avail.length)];
  }

  function shuffleQuestionOptions(questionObj) {
    const tagged = (questionObj.options || []).map((text, idx) => ({
      text,
      isCorrect: idx === questionObj.correctIndex
    }));
    for (let i = tagged.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
    }
    return tagged;
  }

  function getSpecForSession(session) {
    if (typeof session.specFactory === "function") {
      return session.specFactory(session.currentStep);
    }
    return session.spec || {};
  }

  function openQuizSession(config) {
    activeQuizSession = {
      mode: config.mode,
      section: config.section || "tree",
      title: config.title,
      totalQuestions: config.totalQuestions || 1,
      requiredCorrect: config.requiredCorrect || 1,
      plotIndex: config.plotIndex ?? null,
      seedId: config.seedId ?? null,
      petId: config.petId ?? null,
      clinicKey: config.clinicKey ?? null,
      spec: config.spec || null,
      specFactory: config.specFactory || null,
      currentStep: 1,
      correctCount: 0,
      usedIds: [],
      currentQuestion: null,
      shuffledOptions: [],
      tf4Selections: {},
      answeredCurrent: false
    };

    const ok = loadCurrentQuizStep();
    if (ok) {
      document.getElementById("quiz-modal").classList.remove("hidden");
    } else {
      activeQuizSession = null;
    }
  }

  function loadCurrentQuizStep() {
    if (!activeQuizSession) return false;
    const spec = getSpecForSession(activeQuizSession);
    const q = pickNextQuestion(spec, activeQuizSession.usedIds);
    if (!q) {
      closeQuizModal();
      showToast("🏆 Bạn đã hoàn thành toàn bộ câu hỏi không lặp lại! Mở Nhà Kho để ôn tập lại nhé.", 5000);
      return false;
    }

    activeQuizSession.usedIds.push(q.id);
    activeQuizSession.currentQuestion = q;
    activeQuizSession.shuffledOptions = (q.format === "mcq" || q.format === "tf") ? shuffleQuestionOptions(q) : [];
    activeQuizSession.tf4Selections = {};
    activeQuizSession.answeredCurrent = false;

    document.getElementById("quiz-context-badge").textContent = activeQuizSession.title;
    document.getElementById("quiz-grade-pill").textContent = `Sinh học ${q.topic}`;
    document.getElementById("quiz-category-pill").textContent = q.category || "Chuyên đề HSG";

    const fmtMeta = (window.FORMAT_META && window.FORMAT_META[q.format]) || { shortLabel: q.format };
    const diffMeta = (window.DIFFICULTY_META && window.DIFFICULTY_META[q.difficulty]) || { label: q.difficulty || "HSG", cssClass: "diff-hsg" };
    const fmtPill = document.getElementById("quiz-format-pill");
    const diffPill = document.getElementById("quiz-diff-pill");
    if (fmtPill) fmtPill.textContent = `${q.code || q.id} • ${fmtMeta.shortLabel}`;
    if (diffPill) {
      diffPill.textContent = diffMeta.label;
      diffPill.className = `diff-pill ${diffMeta.cssClass}`;
    }

    document.getElementById("quiz-step-counter").textContent =
      `Câu ${activeQuizSession.currentStep}/${activeQuizSession.totalQuestions}`;

    const reviveBanner = document.getElementById("quiz-revive-banner");
    if (activeQuizSession.mode === "revive_plot") {
      reviveBanner.classList.remove("hidden");
      document.getElementById("quiz-revive-score").textContent =
        `Đúng ${activeQuizSession.correctCount} / ${activeQuizSession.currentStep - 1}`;
    } else {
      reviveBanner.classList.add("hidden");
    }

    document.getElementById("quiz-question-text").textContent = q.question;

    const listEl = document.getElementById("quiz-options-list");
    listEl.innerHTML = "";

    if (q.format === "tf4" && Array.isArray(q.statements)) {
      renderTf4Inputs(listEl, q);
    } else if (q.format === "short_calc") {
      renderShortCalcInput(listEl, q);
    } else {
      const letters = ["A", "B", "C", "D"];
      activeQuizSession.shuffledOptions.forEach((opt, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "quiz-option-btn";
        btn.innerHTML = `
          <span class="opt-letter">${letters[idx]}</span>
          <span class="opt-content">${escapeHtml(opt.text)}</span>
        `;
        btn.addEventListener("click", () => handleMcqOrTfAnswer(idx));
        listEl.appendChild(btn);
      });
    }

    document.getElementById("quiz-feedback-box").classList.add("hidden");
    document.getElementById("btn-quiz-next").classList.add("hidden");
    return true;
  }

  function renderTf4Inputs(container, q) {
    const wrap = document.createElement("div");
    wrap.className = "tf4-list";

    q.statements.forEach((st) => {
      const row = document.createElement("div");
      row.className = "tf4-row";
      row.dataset.tf4Key = st.key;
      row.innerHTML = `
        <div class="tf4-stmt-text"><strong>${escapeHtml(st.key)})</strong> ${escapeHtml(st.text)}</div>
        <div class="tf4-toggle-group">
          <button type="button" class="tf4-toggle-btn" data-val="true">Đúng</button>
          <button type="button" class="tf4-toggle-btn" data-val="false">Sai</button>
        </div>
      `;
      row.querySelectorAll(".tf4-toggle-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (activeQuizSession.answeredCurrent) return;
          audio.playClick();
          const val = btn.dataset.val === "true";
          activeQuizSession.tf4Selections[st.key] = val;
          row.querySelectorAll(".tf4-toggle-btn").forEach((b) => b.classList.remove("selected"));
          btn.classList.add("selected");
          const submitBtn = document.getElementById("btn-submit-tf4");
          if (submitBtn) {
            submitBtn.disabled = Object.keys(activeQuizSession.tf4Selections).length < q.statements.length;
          }
        });
      });
      wrap.appendChild(row);
    });

    const submitWrap = document.createElement("div");
    submitWrap.className = "tf4-submit-wrap";
    submitWrap.innerHTML = `
      <small>Chọn Đúng hoặc Sai cho cả 4 ý để chấm điểm</small>
      <button type="button" class="retro-btn btn-primary" id="btn-submit-tf4" disabled>✅ Chấm điểm 4 ý</button>
    `;
    submitWrap.querySelector("#btn-submit-tf4").addEventListener("click", handleTf4Submit);

    container.appendChild(wrap);
    container.appendChild(submitWrap);
  }

  function renderShortCalcInput(container) {
    const box = document.createElement("div");
    box.className = "short-calc-box";
    box.innerHTML = `
      <label class="short-calc-label" for="short-calc-input">✍️ Nhập đáp số (dùng dấu phẩy hoặc dấu chấm, vd: 12,5 hoặc 480):</label>
      <div class="short-calc-row">
        <input type="text" id="short-calc-input" inputmode="decimal" autocomplete="off" placeholder="Nhập đáp số của bạn..." />
        <button type="button" class="retro-btn btn-primary" id="btn-submit-short">🎯 Kiểm tra</button>
      </div>
    `;
    const inputEl = box.querySelector("#short-calc-input");
    const submitBtn = box.querySelector("#btn-submit-short");
    submitBtn.addEventListener("click", handleShortCalcSubmit);
    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleShortCalcSubmit();
      }
    });
    container.appendChild(box);
    setTimeout(() => {
      try { inputEl.focus(); } catch (e) {}
    }, 60);
  }

  function normalizeNumberString(raw) {
    let s = String(raw || "").trim().toLowerCase();
    s = s.replace(/\s+/g, "");
    // Loại bỏ đơn vị thường gặp ở cuối
    s = s.replace(/(%|mg\/phút|ml\/phút|lít\/phút|mm\/s|mmhg|kcal|mpa|cm|nm|kb|mg|kg|ml|lít|l|g|tạ|tấn|phút|giờ)$/i, "");
    s = s.replace(",", ".");
    return s;
  }

  function isNumericAnswerCorrect(userRaw, targetRaw) {
    const uNorm = normalizeNumberString(userRaw);
    const tNorm = normalizeNumberString(targetRaw);
    if (!uNorm || !tNorm) return false;
    if (uNorm === tNorm) return true;
    const uNum = Number(uNorm);
    const tNum = Number(tNorm);
    if (!Number.isFinite(uNum) || !Number.isFinite(tNum)) return false;
    const tol = Math.max(0.02, Math.abs(tNum) * 0.006);
    return Math.abs(uNum - tNum) <= tol;
  }

  function recordQuestionOutcome(q, isCorrect, chosenAnswer, correctAnswer) {
    const nowParts = getEffectiveNowParts();
    const todayKey = getDateKeyFromParts(nowParts);
    ensureDailyNotesFresh(nowParts);

    if (isCorrect) {
      activeQuizSession.correctCount++;
      audio.playCorrect();
    } else {
      audio.playWrong();
    }

    // Đảm bảo câu hỏi này không bao giờ lặp lại trong suốt cả quá trình chơi
    if (!state.usedQuestionIds.includes(q.id)) {
      state.usedQuestionIds.push(q.id);
    }

    const section = activeQuizSession.section || "tree";
    const entry = {
      uid: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      questionId: q.id,
      code: q.code || q.id,
      format: q.format || "mcq",
      difficulty: q.difficulty || "HSG",
      topic: String(q.topic),
      category: q.category || `Sinh học ${q.topic}`,
      barnCorner: q.barnCorner || inferCornerFallback({ questionId: q.id, topic: q.topic }),
      section,
      dateKey: todayKey,
      question: q.question,
      chosenAnswer,
      correctAnswer,
      explanation: q.explanation,
      isCorrect,
      timestamp: getEffectiveNowMs(),
      timeText: formatDateTimeFromParts(nowParts)
    };

    state.answerHistory.unshift(entry);
    if (!Array.isArray(state.dailyNotes[section])) state.dailyNotes[section] = [];
    state.dailyNotes[section].unshift(entry);
    state.streak.litToday = true;

    let extraNote = "";
    if (activeQuizSession.mode === "tree") {
      extraNote = applyTreeQuizOutcome(isCorrect);
    } else if (activeQuizSession.mode === "pet") {
      const petId = activeQuizSession.petId;
      if (petId && state.petCareCount[petId] !== undefined) {
        state.petCareCount[petId]++;
      }
      if (isCorrect) {
        const isAdopted = petId && state.adoptedPets.includes(petId);
        const bonus = isAdopted ? 20 : 15;
        state.gold += bonus;
        extraNote = `• +${bonus} Vàng chăm thú!`;
      }
    } else if (activeQuizSession.mode === "clinic") {
      const cKey = activeQuizSession.clinicKey;
      if (cKey && state.clinicCaseCount[cKey] !== undefined) {
        state.clinicCaseCount[cKey]++;
      }
      if (isCorrect) {
        state.gold += 15;
        extraNote = "• +15 Vàng thù lao bác sĩ!";
      }
    }

    saveState();
    refreshAllUI();
    showQuizFeedback(q, isCorrect, extraNote);
  }

  function showQuizFeedback(q, isCorrect, extraNote) {
    if (activeQuizSession.mode === "revive_plot") {
      document.getElementById("quiz-revive-score").textContent =
        `Đúng ${activeQuizSession.correctCount} / ${activeQuizSession.currentStep}`;
    }

    const fbBox = document.getElementById("quiz-feedback-box");
    const fbTitle = document.getElementById("quiz-feedback-title");
    const fbExp = document.getElementById("quiz-feedback-explanation");

    fbBox.classList.remove("hidden", "wrong-fb");
    if (!isCorrect) fbBox.classList.add("wrong-fb");

    fbTitle.textContent = isCorrect
      ? `✅ Chính xác! ${extraNote}`
      : `❌ Chưa chính xác! ${extraNote}`;
    fbExp.textContent = `Giải thích bản chất: ${q.explanation}`;

    const nextBtn = document.getElementById("btn-quiz-next");
    nextBtn.classList.remove("hidden");

    if (activeQuizSession.currentStep < activeQuizSession.totalQuestions) {
      nextBtn.textContent = "Câu tiếp theo →";
    } else if (activeQuizSession.mode === "tree" && state.tree.dailyAnswered < 30 && !state.treeChopped) {
      nextBtn.textContent = "🌿 Câu chăm cây tiếp theo →";
    } else if (activeQuizSession.mode === "clinic" || activeQuizSession.mode === "pet") {
      nextBtn.textContent = "Tiếp tục luyện ca mới →";
    } else {
      nextBtn.textContent = "Hoàn thành ✓";
    }
  }

  function handleMcqOrTfAnswer(selectedIdx) {
    if (!activeQuizSession || activeQuizSession.answeredCurrent) return;
    activeQuizSession.answeredCurrent = true;

    const q = activeQuizSession.currentQuestion;
    const chosenOpt = activeQuizSession.shuffledOptions[selectedIdx];
    const isCorrect = chosenOpt.isCorrect;
    const correctText = q.options[q.correctIndex];

    const optionButtons = document.querySelectorAll("#quiz-options-list .quiz-option-btn");
    optionButtons.forEach((btn, idx) => {
      btn.disabled = true;
      const opt = activeQuizSession.shuffledOptions[idx];
      if (opt.isCorrect) btn.classList.add("correct");
      else if (idx === selectedIdx && !isCorrect) btn.classList.add("wrong");
    });

    recordQuestionOutcome(q, isCorrect, chosenOpt.text, correctText);
  }

  function handleTf4Submit() {
    if (!activeQuizSession || activeQuizSession.answeredCurrent) return;
    const q = activeQuizSession.currentQuestion;
    if (!q || !Array.isArray(q.statements)) return;
    if (Object.keys(activeQuizSession.tf4Selections).length < q.statements.length) return;

    activeQuizSession.answeredCurrent = true;
    let rightCount = 0;
    const chosenParts = [];
    const correctParts = [];

    document.querySelectorAll("#quiz-options-list .tf4-row").forEach((row) => {
      const key = row.dataset.tf4Key;
      const st = q.statements.find((s) => s.key === key);
      if (!st) return;
      const userVal = activeQuizSession.tf4Selections[key];
      const ok = userVal === st.isTrue;
      if (ok) rightCount++;
      row.classList.add(ok ? "tf4-row-correct" : "tf4-row-wrong");
      row.querySelectorAll(".tf4-toggle-btn").forEach((btn) => {
        btn.disabled = true;
        const bVal = btn.dataset.val === "true";
        if (bVal === st.isTrue) btn.classList.add("ans-right");
        else if (bVal === userVal && !ok) btn.classList.add("ans-wrong");
      });
      chosenParts.push(`${key}-${userVal ? "Đ" : "S"}`);
      correctParts.push(`${key}-${st.isTrue ? "Đ" : "S"}`);
    });

    const submitBtn = document.getElementById("btn-submit-tf4");
    if (submitBtn) submitBtn.disabled = true;

    const isCorrect = rightCount === q.statements.length;
    recordQuestionOutcome(
      q,
      isCorrect,
      `(${rightCount}/4 ý): ${chosenParts.join(", ")}`,
      correctParts.join(", ")
    );
  }

  function handleShortCalcSubmit() {
    if (!activeQuizSession || activeQuizSession.answeredCurrent) return;
    const q = activeQuizSession.currentQuestion;
    const inputEl = document.getElementById("short-calc-input");
    const submitBtn = document.getElementById("btn-submit-short");
    if (!inputEl || !q) return;

    const rawVal = inputEl.value.trim();
    if (!rawVal) {
      showToast("✍️ Vui lòng nhập đáp số trước khi kiểm tra!", 2200);
      inputEl.focus();
      return;
    }

    activeQuizSession.answeredCurrent = true;
    inputEl.disabled = true;
    if (submitBtn) submitBtn.disabled = true;

    const isCorrect = isNumericAnswerCorrect(rawVal, q.numericAnswer);
    inputEl.classList.add(isCorrect ? "short-correct" : "short-wrong");

    recordQuestionOutcome(q, isCorrect, rawVal, String(q.numericAnswer));
  }

  function advanceQuizSession() {
    if (!activeQuizSession) return;
    audio.playClick();

    if (activeQuizSession.currentStep < activeQuizSession.totalQuestions) {
      activeQuizSession.currentStep++;
      loadCurrentQuizStep();
      return;
    }

    if (activeQuizSession.mode === "tree") {
      if (state.tree.dailyAnswered < 30 && !state.treeChopped) {
        activeQuizSession.currentStep = 1;
        loadCurrentQuizStep();
      } else {
        closeQuizModal();
        showToast("📖 Bạn đã hoàn thành đủ 30/30 câu hỏi chăm sóc Cây Cổ Thụ hôm nay!", 3800);
      }
      return;
    }

    if (activeQuizSession.mode === "clinic" || activeQuizSession.mode === "pet") {
      activeQuizSession.currentStep = 1;
      loadCurrentQuizStep();
      return;
    }

    const session = activeQuizSession;
    closeQuizModal();
    finalizeFarmQuizSession(session);
  }

  function closeQuizModal() {
    activeQuizSession = null;
    document.getElementById("quiz-modal").classList.add("hidden");
  }

  // ===========================================================================
  // LUẬT TIẾN HÓA CÂY CỔ THỤ
  // ===========================================================================
  function startTreeCareQuiz() {
    if (state.treeChopped) {
      openMemoryModal();
      return;
    }
    checkMidnightRollover(getEffectiveNowParts());
    if (state.tree.dailyAnswered >= 30) {
      showToast("⏳ Hôm nay bạn đã trả lời tối đa 30/30 câu chăm Cây. Hãy quay lại sau 00:00 nhé!", 4000);
      return;
    }

    openQuizSession({
      mode: "tree",
      section: "tree",
      title: `🌳 Chăm sóc Cây Cổ Thụ (Cấp ${state.tree.level}/30)`,
      totalQuestions: 1,
      requiredCorrect: 1,
      specFactory: () => (window.QuestionRouter ? window.QuestionRouter.getTreeSpec(state.tree.level) : {})
    });
  }

  function applyTreeQuizOutcome(isCorrect) {
    state.tree.dailyAnswered = Math.min(30, state.tree.dailyAnswered + 1);
    if (!isCorrect) return `(Hôm nay: ${state.tree.dailyAnswered}/30 câu)`;

    renderer.triggerTreeCelebration();
    state.tree.dailyCorrect++;
    state.tree.milestoneCorrect++;
    state.gold += 15;

    if (state.tree.level >= 30) {
      return "• +15🪙! Cây Đại Cổ Thụ Cấp 30 tỏa bóng rợp trời!";
    }

    if (state.tree.level <= 5) {
      if (state.tree.growthsToday < 2 && state.tree.milestoneCorrect >= 7) {
        state.tree.milestoneCorrect -= 7;
        state.tree.level++;
        state.tree.growthsToday++;
        audio.playLevelUp();
        showToast(`🌱 Kỳ diệu! Cây đã lớn ngay lên Cấp ${state.tree.level}/30 (+15 Vàng)!`, 4500);
        return `• +15🪙 • Cây tiến hóa lên Cấp ${state.tree.level}/30!`;
      }
      if (state.tree.level >= 6 && state.tree.milestoneCorrect >= getTreeRequiredCorrect(state.tree.level)) {
        state.tree.pendingMidnightEvo = true;
        return "• +15🪙 • Đã đạt mốc tiến hóa vào 00:00 sáng mai!";
      }
      return `• +15🪙 (Mốc lớn: ${state.tree.milestoneCorrect}/7 câu đúng)`;
    }

    const req = getTreeRequiredCorrect(state.tree.level);
    if (state.tree.dailyCorrect >= req && !state.tree.pendingMidnightEvo) {
      state.tree.pendingMidnightEvo = true;
      showToast(`✨ Đã đạt ${state.tree.dailyCorrect}/${req} câu đúng! Cây sẽ tiến hóa lên Cấp ${state.tree.level + 1} vào đúng 00:00 sáng mai.`, 4600);
      return "• +15🪙 • Đủ điều kiện tiến hóa lúc 00:00 sáng mai!";
    }

    return `• +15🪙 (Tiến độ hôm nay: ${state.tree.dailyCorrect}/${req} câu đúng)`;
  }

  // ===========================================================================
  // HỆ THỐNG NÔNG TRẠI (2 LÔ ĐẤT)
  // ===========================================================================
  function handlePlotClick(plotIndex) {
    const nowMs = getEffectiveNowMs();
    updateFarmPlots(nowMs);
    const plot = state.plots[plotIndex];

    if (!plot.cropId || plot.status === "empty") {
      openSeedShopModal(plotIndex);
    } else if (plot.status === "ripe") {
      harvestPlot(plotIndex);
    } else if (plot.status === "dead") {
      startRevivePlotQuiz(plotIndex);
    } else {
      startWaterPlotQuiz(plotIndex);
    }
  }

  function openSeedShopModal(plotIndex) {
    document.getElementById("seed-modal-title").textContent = `Chọn giống cây trồng cho Lô ruộng ${plotIndex + 1}`;
    const grid = document.getElementById("seed-shop-grid");
    grid.innerHTML = "";

    SEED_CATALOG.forEach((seed) => {
      const card = document.createElement("div");
      card.className = "seed-item-card";
      card.innerHTML = `
        <div class="seed-item-top">
          <div class="seed-emoji">${seed.emoji}</div>
          <div>
            <h3>${seed.name}</h3>
            <small>Chu kỳ thu hoạch: 7 ngày thực</small>
          </div>
        </div>
        <div class="seed-stats">
          <span>📖 Giá mua: <strong>${seed.quizCost} câu đúng</strong></span>
          <span>🪙 Thu: <strong>+${seed.goldReward} Vàng</strong></span>
        </div>
        <p class="seed-desc">${seed.desc}</p>
        <button class="retro-btn btn-primary btn-sm" type="button">
          🌱 Trả lời ${seed.quizCost} câu để gieo hạt
        </button>
      `;
      card.querySelector("button").addEventListener("click", () => {
        audio.playClick();
        document.getElementById("seed-modal").classList.add("hidden");
        openQuizSession({
          mode: "buy_seed",
          section: "farm",
          title: `🌾 Mua giống ${seed.name} (Lô ruộng ${plotIndex + 1})`,
          totalQuestions: seed.quizCost,
          requiredCorrect: seed.quizCost,
          plotIndex,
          seedId: seed.id,
          specFactory: (step) => (window.QuestionRouter ? window.QuestionRouter.getSeedSpec(seed.id, step) : {})
        });
      });
      grid.appendChild(card);
    });

    document.getElementById("seed-modal").classList.remove("hidden");
  }

  function startWaterPlotQuiz(plotIndex) {
    const plot = state.plots[plotIndex];
    const seed = SEED_MAP[plot.cropId];
    if (!seed) return;

    openQuizSession({
      mode: "water_plot",
      section: "farm",
      title: `💧 Tưới nước cho ${seed.name} (Lô ruộng ${plotIndex + 1})`,
      totalQuestions: 1,
      requiredCorrect: 1,
      plotIndex,
      spec: window.QuestionRouter ? window.QuestionRouter.getWaterSpec(plot.status === "wilted") : {}
    });
  }

  function startRevivePlotQuiz(plotIndex) {
    const plot = state.plots[plotIndex];
    const seed = SEED_MAP[plot.cropId];
    if (!seed) return;

    openQuizSession({
      mode: "revive_plot",
      section: "farm",
      title: `❤️‍🩹 Khôi phục ${seed.name} bị khô chết (Lô ruộng ${plotIndex + 1})`,
      totalQuestions: 15,
      requiredCorrect: 10,
      plotIndex,
      specFactory: (step) => (window.QuestionRouter ? window.QuestionRouter.getReviveSpec(step) : {})
    });
  }

  function finalizeFarmQuizSession(session) {
    const nowMs = getEffectiveNowMs();
    const idx = session.plotIndex;
    if (idx === null || idx < 0 || idx > 1) return;

    if (session.mode === "buy_seed") {
      const seed = SEED_MAP[session.seedId];
      if (!seed) return;
      if (session.correctCount >= session.requiredCorrect) {
        state.plots[idx] = {
          cropId: seed.id,
          plantedAt: nowMs,
          lastWateredAt: nowMs,
          lastUpdatedAt: nowMs,
          growthMs: 0,
          moisture: 100,
          stage: 0,
          status: "healthy"
        };
        saveState();
        updateFarmPlots(nowMs);
        refreshAllUI();
        audio.playLevelUp();
        showToast(`🌱 Đã gieo hạt ${seed.name} vào Lô ruộng ${idx + 1}! Hãy tưới nước giữ cây sống đủ 7 ngày nhé.`, 4400);
      } else {
        showToast(`❌ Bạn trả lời đúng ${session.correctCount}/${session.requiredCorrect} câu nên chưa nhận được hạt giống ${seed.name}.`, 4200);
      }
    } else if (session.mode === "water_plot") {
      const plot = state.plots[idx];
      const seed = SEED_MAP[plot.cropId];
      if (!seed) return;
      if (session.correctCount >= 1) {
        const wasWilted = plot.status === "wilted";
        plot.lastWateredAt = nowMs;
        plot.lastUpdatedAt = nowMs;
        plot.moisture = 100;
        plot.status = "healthy";
        plot.growthMs = Math.min(HARVEST_MATURE_MS, plot.growthMs + WATER_BOOST_MS);
        updateFarmPlots(nowMs);
        saveState();
        refreshAllUI();
        showToast(
          wasWilted
            ? `💧 ${seed.name} ở Lô ${idx + 1} đã tươi tỉnh trở lại, đầy 100% độ ẩm!`
            : `💧 Đã tưới mát 100% độ ẩm và thúc đẩy sinh trưởng cho ${seed.name} (Lô ${idx + 1})!`,
          4000
        );
      } else {
        showToast("💧 Trả lời chưa đúng nên chưa tưới được nước. Hãy thử lại nhé!", 3800);
      }
    } else if (session.mode === "revive_plot") {
      const plot = state.plots[idx];
      const seed = SEED_MAP[plot.cropId];
      if (!seed) return;
      if (session.correctCount >= 10) {
        plot.status = "healthy";
        plot.lastWateredAt = nowMs;
        plot.lastUpdatedAt = nowMs;
        plot.moisture = 100;
        updateFarmPlots(nowMs);
        saveState();
        refreshAllUI();
        audio.playLevelUp();
        showToast(`🎉 Xuất sắc (${session.correctCount}/15 câu đúng)! ${seed.name} ở Lô ${idx + 1} đã hồi sinh xanh tươi!`, 5000);
      } else {
        showToast(`❤️‍🩹 Bạn đạt ${session.correctCount}/15 câu (cần ≥ 10 câu đúng) nên cây chưa hồi sinh.`, 4800);
      }
    }
  }

  function harvestPlot(plotIndex) {
    const plot = state.plots[plotIndex];
    if (!plot || plot.status !== "ripe") return;
    const seed = SEED_MAP[plot.cropId];
    const reward = seed ? seed.goldReward : 150;
    const cropName = seed ? seed.name : "Nông sản";

    const cropId = plot.cropId;
    if (cropId && state.harvestInventory && state.harvestInventory[cropId] !== undefined) {
      state.harvestInventory[cropId] += 1;
    }

    state.gold += reward;
    state.plots[plotIndex] = createEmptyPlot();
    saveState();
    refreshAllUI();
    audio.playLevelUp();
    showToast(`🌾 Thu hoạch ${cropName} thành công! Nhận +${reward} Vàng & đã cất nông sản vào Nhà Kho!`, 4600);
  }

  function clearDeadPlot(plotIndex) {
    state.plots[plotIndex] = createEmptyPlot();
    saveState();
    refreshAllUI();
    showToast(`🧹 Đã dọn sạch Lô ruộng ${plotIndex + 1} để gieo vụ mới.`, 3000);
  }

  // ===========================================================================
  // BỆNH VIỆN 3D (GHẾ KHÁM, 2 GIƯỜNG, SỔ NGƯỜI, NHẬT KÝ) & VƯỜN THÚ (TRANG CÁ NHÂN)
  // ===========================================================================
  let activePetProfileId = null;
  let activeHumanBookTab = "phys";
  let activeDiaryTab = "personal";

  function startClinicRoom(clinicKey) {
    const info = CLINIC_CATALOG[clinicKey];
    const room = info && window.QuestionRouter && window.QuestionRouter.PRACTICE_ROOMS[info.room];
    if (!info || !room) return;
    document.getElementById("clinic-consult-modal").classList.add("hidden");
    openQuizSession({
      mode: "clinic",
      section: "clinic",
      clinicKey,
      title: `🩺 ${room.title}`,
      totalQuestions: 1,
      requiredCorrect: 1,
      spec: room
    });
  }

  function handleClinicSpotClick(spotId) {
    if (spotId === "human_book") {
      openHumanBookModal("phys");
    } else if (spotId === "diary") {
      openClinicDiaryModal("personal");
    } else if (spotId === "bed_1") {
      openClinicConsultModal("bed_1");
    } else if (spotId === "bed_2") {
      openClinicConsultModal("bed_2");
    } else {
      openClinicConsultModal("patient_chair");
    }
  }

  function openClinicConsultModal(spotId) {
    const badge = document.getElementById("clinic-consult-badge");
    const title = document.getElementById("clinic-consult-title");
    const desc = document.getElementById("clinic-consult-desc");
    const listEl = document.getElementById("clinic-consult-list");

    let keys = ["cardio", "renal", "immune", "genetics"];
    if (spotId === "bed_1") {
      badge.textContent = "🛏️ GIƯỜNG BỆNH SỐ 1 • THEO DÕI ECG & NỘI KHOA";
      title.textContent = "Giường Bệnh 1: Tim Mạch – Thận – Nội Môi";
      desc.textContent = "Bệnh nhân đang mắc điện cực ECG và truyền dịch theo dõi chức năng tim phổi – lọc cầu thận.";
      keys = ["cardio", "renal"];
    } else if (spotId === "bed_2") {
      badge.textContent = "🛏️ GIƯỜNG BỆNH SỐ 2 • CÁCH LY MIỄN DỊCH & DI TRUYỀN";
      title.textContent = "Giường Bệnh 2: Miễn Dịch – Di Truyền Y Học";
      desc.textContent = "Theo dõi đáp ứng kháng thể, tiêm chủng và tư vấn di truyền phả hệ cho bệnh nhân.";
      keys = ["immune", "genetics"];
    } else {
      badge.textContent = "🪑 GHẾ KHÁM ĐỐI DIỆN BÁC SĨ";
      title.textContent = "Tiếp Nhận & Khám Bệnh Nhân";
      desc.textContent = "Chọn chuyên khoa phù hợp để chẩn đoán ca lâm sàng và nhận +15 Vàng mỗi câu đúng.";
    }

    listEl.innerHTML = keys.map((key) => {
      const c = CLINIC_CATALOG[key];
      const done = state.clinicCaseCount[key] || 0;
      const rem = window.QuestionRouter ? window.QuestionRouter.getRoomUnusedCount(c.room, state.usedQuestionIds) : 0;
      return `
        <div class="clinic-consult-card">
          <div>
            <h4>${c.emoji} ${escapeHtml(c.name)}</h4>
            <p>${escapeHtml(c.desc)} <small>(Đã khám: ${done} • Còn ${rem} câu)</small></p>
          </div>
          <button type="button" class="retro-btn btn-primary btn-sm" data-launch-clinic="${key}">🩺 Khám (+15🪙)</button>
        </div>
      `;
    }).join("");

    document.getElementById("clinic-consult-modal").classList.remove("hidden");
  }

  function openHumanBookModal(tab = "phys") {
    activeHumanBookTab = tab === "gen" ? "gen" : "phys";
    const sEl = document.getElementById("human-book-search");
    if (sEl) sEl.value = "";
    renderHumanBookModal();
    document.getElementById("clinic-human-book-modal").classList.remove("hidden");
  }

  function renderHumanBookModal() {
    document.querySelectorAll("[data-hb-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.hbTab === activeHumanBookTab);
    });
    const notesObj = window.FARM_KNOWLEDGE_NOTES || {};
    const source = activeHumanBookTab === "gen" ? (notesObj.chrom_pop || []) : (notesObj.animal || []);
    const q = (document.getElementById("human-book-search").value || "").trim().toLowerCase();
    const filtered = source.filter((n) => !q || n.title.toLowerCase().includes(q) || n.summary.toLowerCase().includes(q));
    const listEl = document.getElementById("human-book-list");
    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="memory-empty">Không tìm thấy nội dung nào khớp từ khóa.</div>`;
      return;
    }
    listEl.innerHTML = filtered.map((n) => `
      <article class="knowledge-note-card">
        <div class="kn-meta">
          <span class="kn-ref">📘 ${escapeHtml(n.questionRef)}</span>
          <span class="kn-corner">${activeHumanBookTab === "gen" ? "Di Truyền Người & Phả Hệ" : "Sinh Lý Động Vật & Người"}</span>
        </div>
        <h4>${escapeHtml(n.title)}</h4>
        <p>${escapeHtml(n.summary)}</p>
      </article>
    `).join("");
  }

  function openClinicDiaryModal(tab = "personal") {
    activeDiaryTab = tab === "today" ? "today" : "personal";
    renderClinicDiaryModal();
    document.getElementById("clinic-diary-modal").classList.remove("hidden");
  }

  function renderClinicDiaryModal() {
    const isPersonal = activeDiaryTab === "personal";
    document.getElementById("diary-tab-personal").classList.toggle("active", isPersonal);
    document.getElementById("diary-tab-today").classList.toggle("active", !isPersonal);
    document.getElementById("diary-personal-pane").classList.toggle("hidden", !isPersonal);
    document.getElementById("diary-today-pane").classList.toggle("hidden", isPersonal);

    if (isPersonal) {
      const listEl = document.getElementById("clinic-diary-list");
      const notes = state.clinicDiaryNotes || [];
      if (notes.length === 0) {
        listEl.innerHTML = `<div class="memory-empty">Chưa có ghi chú riêng nào. Hãy tự ghi lại những vấn đề, công thức hoặc lỗi sai bạn gặp phải khi khám bệnh ở ô phía trên!</div>`;
      } else {
        listEl.innerHTML = notes.map((n) => `
          <article class="diary-entry-card">
            <div class="diary-entry-head">
              <h4>${escapeHtml(n.title)}</h4>
              <div class="diary-entry-btns">
                <button type="button" class="retro-btn btn-sm" data-diary-edit="${escapeHtml(n.id)}" title="Sửa">✏️</button>
                <button type="button" class="retro-btn btn-sm" data-diary-del="${escapeHtml(n.id)}" title="Xóa">🗑️</button>
              </div>
            </div>
            <div class="diary-entry-meta">
              <span class="kn-ref">${escapeHtml(n.tag)}</span>
              <span>🕒 ${escapeHtml(n.updatedAt || n.createdAt)}</span>
            </div>
            <p class="diary-entry-body">${escapeHtml(n.content)}</p>
          </article>
        `).join("");
      }
    } else {
      ensureDailyNotesFresh(getEffectiveNowParts());
      const list = state.dailyNotes.clinic || [];
      const correct = list.filter((e) => e.isCorrect).length;
      const evalInfo = getDailyEvaluationBadge(list.length, correct);
      document.getElementById("diary-today-eval").innerHTML = `
        <div class="dn-counts">
          <span>Khám hôm nay: <strong>${list.length}</strong></span>
          <span class="dn-ok">✅ Đúng: <strong>${correct}</strong></span>
          <span class="dn-bad">❌ Sai: <strong>${list.length - correct}</strong></span>
        </div>
        <span class="dn-eval-pill ${evalInfo.cls}">${evalInfo.text}</span>
      `;
      const tList = document.getElementById("diary-today-list");
      tList.innerHTML = list.length === 0
        ? `<div class="memory-empty">Hôm nay bạn chưa khám ca bệnh nào. Bấm vào Ghế khám hoặc 2 Giường bệnh để bắt đầu!</div>`
        : list.map((item) => renderHistoryCardHtml(item, false)).join("");
    }
  }

  function handlePetAction(petId) {
    const pet = PET_CATALOG[petId];
    if (!pet) return;
    if (state.adoptedPets.includes(petId)) {
      openPetProfile(petId);
      return;
    }
    if (state.gold < pet.cost) {
      showToast(`🪙 Cần ${pet.cost} Vàng để mua ${pet.name} (Hiện có ${state.gold} Vàng). Hãy Chăm Cây hoặc Khám Bệnh để kiếm thêm!`, 3800);
      return;
    }
    state.gold -= pet.cost;
    state.adoptedPets.push(petId);
    saveState();
    refreshAllUI();
    audio.playLevelUp();
    showToast(`🎉 Chúc mừng! Bạn đã sở hữu ${pet.emoji} ${pet.name}! Đang mở Trang Cá Nhân...`, 3800);
    openPetProfile(petId);
  }

  function openPetProfile(petId) {
    const pet = PET_CATALOG[petId];
    if (!pet) return;
    activePetProfileId = petId;
    renderPetProfileModal();
    document.getElementById("pet-profile-modal").classList.remove("hidden");
  }

  function renderPetProfileModal() {
    const pet = PET_CATALOG[activePetProfileId];
    if (!pet) return;
    const customName = (state.petNames && state.petNames[pet.id]) || pet.name;
    const care = state.petCareCount[pet.id] || 0;

    document.getElementById("pet-prof-emoji").textContent = pet.emoji;
    document.getElementById("pet-prof-tax").textContent = pet.taxonomy;
    document.getElementById("pet-prof-name").textContent = customName;

    document.getElementById("pet-prof-stats").innerHTML = `
      <span class="pet-prof-stat-pill">🍖 Đã học cùng bé: ${care} lượt</span>
      <span class="pet-prof-stat-pill">🪙 Thù lao: +20 Vàng/câu đúng</span>
    `;

    document.getElementById("pet-prof-dossier").innerHTML = `
      <p><strong>🦴 Cấu tạo &amp; Sinh lý:</strong> ${escapeHtml(pet.anatomySummary)}</p>
      <p><strong>🩺 Bệnh lý &amp; Miễn dịch:</strong> ${escapeHtml(pet.diseaseSummary)}</p>
      <p><strong>🧬 Di truyền &amp; Loài:</strong> ${escapeHtml(pet.geneticsSummary)}</p>
    `;

    const cats = [
      { key: "anatomy", icon: "🦴", label: "Cấu tạo, Giải phẫu & Sinh lý", desc: "Cơ quan hô hấp, tuần hoàn, tiêu hóa đặc trưng của loài" },
      { key: "disease", icon: "🩺", label: "Bệnh lý, Miễn dịch & Sức khỏe", desc: "Phòng bệnh, bài tiết, nội môi & miễn dịch động vật" },
      { key: "genetics", icon: "🧬", label: "Di truyền & Vấn đề liên quan", desc: "Quy luật di truyền, giới tính, chọn giống & môi trường" }
    ];

    document.getElementById("pet-categories-grid").innerHTML = cats.map((c) => {
      const rem = window.QuestionRouter ? window.QuestionRouter.getPetCategoryUnusedCount(pet.id, c.key, state.usedQuestionIds) : 0;
      return `
        <div class="pet-cat-card">
          <div>
            <h4>${c.icon} ${c.label}</h4>
            <small>${c.desc} • Còn ${rem} câu</small>
          </div>
          <button type="button" class="retro-btn btn-primary btn-sm" data-pet-cat="${c.key}">📖 Hỏi đáp (+20🪙)</button>
        </div>
      `;
    }).join("");
  }

  function startPetCategoryQuiz(petId, categoryKey) {
    const pet = PET_CATALOG[petId];
    if (!pet) return;
    const customName = (state.petNames && state.petNames[petId]) || pet.name;
    const spec = window.QuestionRouter ? window.QuestionRouter.getPetCategorySpec(petId, categoryKey) : {};
    document.getElementById("pet-profile-modal").classList.add("hidden");
    openQuizSession({
      mode: "pet",
      section: "pet",
      petId,
      title: `${pet.emoji} ${customName} • ${spec.title || "Sinh học loài"}`,
      totalQuestions: 1,
      requiredCorrect: 1,
      spec
    });
  }

  // ===========================================================================
  // NHÀ KHO (AMERICAN RED BARN — CẢNH BÊN TRONG + 4 GÓC LƯU TRỮ TOÀN THỜI GIAN)
  // ===========================================================================
  let activeBarnCorner = null; // null | 'all' | 'plant' | 'animal' | 'mol_gene' | 'chrom_pop' | 'medical_book'
  let activeBarnInnerTab = "questions";
  let activeBarnResultFilter = "all";

  function openBarnScene() {
    barnSceneOpen = true;
    document.getElementById("barn-scene").classList.remove("hidden");
    if (barnRenderer) barnRenderer.resize();
    refreshAllUI();
  }

  function closeBarnScene() {
    barnSceneOpen = false;
    document.getElementById("barn-scene").classList.add("hidden");
  }

  function handleBarnSpotClick(spotId) {
    if (spotId === "harvest") {
      openBarnModal("plant");
    } else if (spotId === "window") {
      openBarnModal("mol_gene");
    } else if (spotId === "zoo") {
      openBarnModal("animal");
    } else if (spotId === "medical_book") {
      openBarnModal("medical_book");
    } else {
      openBarnModal(null);
    }
  }

  function openBarnModal(cornerId = null) {
    activeBarnCorner = cornerId;
    activeBarnInnerTab = "questions";
    activeBarnResultFilter = "all";
    const searchEl = document.getElementById("barn-search-input");
    if (searchEl) searchEl.value = "";
    renderBarnModal();
    document.getElementById("barn-modal").classList.remove("hidden");
  }

  function renderBarnModal() {
    const totalBank = (window.QUESTION_BANK || []).length;
    const totalAnswered = state.answerHistory.length;
    const totalCorrect = state.answerHistory.filter((h) => h.isCorrect).length;
    const acc = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;
    const unusedCount = window.QuestionRouter ? window.QuestionRouter.getUnusedCount(state.usedQuestionIds) : Math.max(0, totalBank - state.usedQuestionIds.length);

    document.getElementById("barn-stat-answered").textContent = `${totalAnswered} lượt (${state.usedQuestionIds.length}/${totalBank} câu duy nhất)`;
    document.getElementById("barn-stat-acc").textContent = `${acc}% (${totalCorrect} đúng)`;
    document.getElementById("barn-stat-left").textContent = `${unusedCount} câu chưa gặp`;

    const overviewEl = document.getElementById("barn-overview-view");
    const detailEl = document.getElementById("barn-detail-view");

    if (!activeBarnCorner) {
      overviewEl.classList.remove("hidden");
      detailEl.classList.add("hidden");
      renderBarnCornerGrid();
    } else {
      overviewEl.classList.add("hidden");
      detailEl.classList.remove("hidden");
      renderBarnDetailView();
    }
  }

  function renderBarnCornerGrid() {
    const grid = document.getElementById("barn-corners-grid");
    const corners = window.BARN_CORNERS || {};
    const cornerBankCounts = window.QuestionRouter ? window.QuestionRouter.getCornerCounts() : {};
    const notesData = window.FARM_KNOWLEDGE_NOTES || {};

    grid.innerHTML = Object.keys(corners).map((cid) => {
      const c = corners[cid];
      const items = state.answerHistory.filter((h) => (h.barnCorner || inferCornerFallback(h)) === cid);
      const correct = items.filter((h) => h.isCorrect).length;
      const total = items.length;
      const acc = total > 0 ? Math.round((correct / total) * 100) : 0;
      const noteCount = Array.isArray(notesData[cid]) ? notesData[cid].length : 0;
      const bankCount = cornerBankCounts[cid] || 0;

      return `
        <article class="barn-stall-card" data-barn-corner="${cid}" style="--stall-accent:${c.accentColor}">
          <div class="barn-stall-head">
            <span class="barn-stall-icon">${c.icon}</span>
            <div>
              <small class="barn-crate-tag">${escapeHtml(c.crateLabel)}</small>
              <h3>${escapeHtml(c.title)}</h3>
            </div>
          </div>
          <p class="barn-stall-desc">${escapeHtml(c.subtitle)}</p>
          <div class="barn-stall-stats">
            <span>📚 Đã làm: <strong>${total}</strong> (${correct}✅ • ${acc}%)</span>
            <span>📘 Sổ góc: <strong>${noteCount} ý</strong> • Kho đề: ${bankCount}</span>
          </div>
          <button type="button" class="retro-btn btn-sm barn-enter-btn" data-open-corner="${cid}">
            🪵 Mở Góc Nhà Kho →
          </button>
        </article>
      `;
    }).join("");
  }

  function renderBarnDetailView() {
    const corners = window.BARN_CORNERS || {};
    const isAll = activeBarnCorner === "all";
    const isMedBook = activeBarnCorner === "medical_book";
    const meta = isAll
      ? { icon: "🏚️", title: "Toàn Bộ Kho Lưu Trữ (4 Góc)", subtitle: "Toàn bộ câu hỏi đã trả lời từ khi bắt đầu chơi" }
      : isMedBook
      ? { icon: "📖", title: "Quyển Sách Lịch Sử Khám Bệnh", subtitle: "Hồ sơ các ca bệnh đã khám & kiến thức Di truyền Người" }
      : corners[activeBarnCorner];

    document.getElementById("barn-detail-title").textContent = `${meta.icon} ${meta.title}`;
    document.getElementById("barn-detail-sub").textContent = meta.subtitle;

    // Banner bối cảnh riêng cho từng góc bên trong Nhà Kho Mỹ
    const bannerEl = document.getElementById("barn-context-banner");
    if (bannerEl) {
      if (activeBarnCorner === "plant") {
        const inv = state.harvestInventory || {};
        bannerEl.classList.remove("hidden");
        bannerEl.innerHTML = `
          <strong>🌾 Sản phẩm thu hoạch đang cất trong thùng gỗ:</strong>
          <div class="barn-harvest-chips">
            ${SEED_CATALOG.map((s) => `<span class="barn-harvest-chip">${s.emoji} ${s.name}: <strong>${inv[s.id] || 0}</strong></span>`).join("")}
          </div>
        `;
      } else if (activeBarnCorner === "mol_gene") {
        const wText = getActiveWeather() === "rainy" ? "🌧️ Mưa dịu" : "☀️ Nắng";
        bannerEl.classList.remove("hidden");
        bannerEl.innerHTML = `
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
            <span>🪟 <strong>Cửa sổ nhìn ra Cây Cổ Thụ:</strong> Cấp ${state.tree.level}/30 (${getTreeStageLabel(state.tree.level, state.treeChopped)}) • Thời tiết ${wText}</span>
            <button type="button" class="retro-btn btn-sm btn-primary" id="btn-barn-jump-tree">👀 Ra Ngắm Cây →</button>
          </div>
        `;
      } else if (activeBarnCorner === "animal") {
        const owned = state.adoptedPets || [];
        const ownedStr = owned.length
          ? owned.map((pid) => {
              const p = PET_CATALOG[pid];
              const nm = (state.petNames && state.petNames[pid]) || (p && p.name);
              return p ? `${p.emoji} ${escapeHtml(nm)}` : "";
            }).join(" • ")
          : "Chưa nhận nuôi loài nào (Chỉ từ 30 Vàng!)";
        bannerEl.classList.remove("hidden");
        bannerEl.innerHTML = `
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
            <span>🐾 <strong>Động vật Vườn Thú (${owned.length}/4):</strong> ${ownedStr}</span>
            <button type="button" class="retro-btn btn-sm btn-primary" id="btn-barn-jump-zoo">🐾 Qua Vườn thú →</button>
          </div>
        `;
      } else if (isMedBook || activeBarnCorner === "chrom_pop") {
        const medDone = state.answerHistory.filter((h) => h.section === "clinic").length;
        bannerEl.classList.remove("hidden");
        bannerEl.innerHTML = `
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
            <span>📖 <strong>Sổ Y Bạ Bệnh Viện:</strong> Đã ghi nhận ${medDone} lượt khám lâm sàng &amp; ${(state.clinicDiaryNotes || []).length} nhật ký bác sĩ.</span>
            <button type="button" class="retro-btn btn-sm btn-primary" id="btn-barn-jump-clinic">🩺 Vào Bệnh viện →</button>
          </div>
        `;
      } else {
        bannerEl.classList.add("hidden");
        bannerEl.innerHTML = "";
      }
    }

    const tabQ = document.getElementById("barn-tab-questions");
    const tabN = document.getElementById("barn-tab-notes");
    tabQ.classList.toggle("active", activeBarnInnerTab === "questions");
    tabN.classList.toggle("active", activeBarnInnerTab === "notes");
    tabN.classList.toggle("hidden", isAll);

    const filterRow = document.getElementById("barn-filter-row");
    filterRow.classList.toggle("hidden", activeBarnInnerTab !== "questions");

    document.querySelectorAll("[data-barn-res]").forEach((b) => {
      b.classList.toggle("active", b.dataset.barnRes === activeBarnResultFilter);
    });

    const query = (document.getElementById("barn-search-input").value || "").trim().toLowerCase();
    const listEl = document.getElementById("barn-detail-list");

    if (activeBarnInnerTab === "notes" && !isAll) {
      const notesObj = window.FARM_KNOWLEDGE_NOTES || {};
      const notes = isMedBook
        ? [...(notesObj.animal || []), ...(notesObj.chrom_pop || [])]
        : (notesObj[activeBarnCorner] || []);
      const filteredNotes = notes.filter((n) =>
        !query || n.title.toLowerCase().includes(query) || n.summary.toLowerCase().includes(query)
      );
      if (filteredNotes.length === 0) {
        listEl.innerHTML = `<div class="memory-empty">Không tìm thấy ghi chú kiến thức nào khớp từ khóa.</div>`;
        return;
      }
      listEl.innerHTML = filteredNotes.map((n) => `
        <article class="knowledge-note-card">
          <div class="kn-meta">
            <span class="kn-ref">📘 ${escapeHtml(n.questionRef)}</span>
            <span class="kn-corner">${escapeHtml(meta.title)}</span>
          </div>
          <h4>${escapeHtml(n.title)}</h4>
          <p>${escapeHtml(n.summary)}</p>
        </article>
      `).join("");
      return;
    }

    const base = isAll
      ? state.answerHistory
      : isMedBook
      ? state.answerHistory.filter((h) => h.section === "clinic" || (h.barnCorner || inferCornerFallback(h)) === "chrom_pop")
      : state.answerHistory.filter((h) => (h.barnCorner || inferCornerFallback(h)) === activeBarnCorner);

    const filtered = base.filter((item) => {
      if (activeBarnResultFilter === "correct" && !item.isCorrect) return false;
      if (activeBarnResultFilter === "wrong" && item.isCorrect) return false;
      if (query) {
        const hay = `${item.question} ${item.category} ${item.code} ${item.explanation}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="memory-empty">
          ${base.length === 0
            ? "Góc Nhà Kho này chưa có câu hỏi nào được lưu. Hãy chơi và trả lời câu hỏi để lấp đầy thùng gỗ!"
            : "Không có câu hỏi nào khớp với bộ lọc hiện tại."}
        </div>
      `;
      return;
    }

    listEl.innerHTML = filtered.slice(0, 150).map((item) => renderHistoryCardHtml(item, true)).join("");
  }

  function renderHistoryCardHtml(item, showSectionTag = false) {
    const secInfo = SECTION_META[item.section] || SECTION_META.tree;
    const fmtMeta = (window.FORMAT_META && window.FORMAT_META[item.format]) || { shortLabel: item.format || "TN" };
    return `
      <article class="memory-item ${item.isCorrect ? "correct-item" : "wrong-item"}">
        <div class="memory-item-meta">
          <span>
            <strong>${escapeHtml(item.code || item.questionId || "Sinh học")}</strong> •
            Sinh học ${escapeHtml(item.topic)} • ${escapeHtml(item.category)}
            ${showSectionTag ? `• <em>${escapeHtml(secInfo.short)}</em>` : ""}
            • <small>${escapeHtml(fmtMeta.shortLabel)}</small>
          </span>
          <span>🕒 ${escapeHtml(item.timeText || "")}</span>
        </div>
        <div class="memory-q">${escapeHtml(item.question)}</div>
        <div class="memory-ans-row">
          ${item.isCorrect ? "✅" : "❌"} <strong>Bạn đã trả lời:</strong> ${escapeHtml(item.chosenAnswer)}
        </div>
        ${!item.isCorrect ? `
          <div class="memory-ans-row" style="color: #21662b;">
            🎯 <strong>Đáp án chuẩn:</strong> ${escapeHtml(item.correctAnswer)}
          </div>
        ` : ""}
        <div class="memory-exp">
          <strong>💡 Bản chất Sinh học:</strong> ${escapeHtml(item.explanation)}
        </div>
      </article>
    `;
  }

  // ===========================================================================
  // SỔ KIẾN THỨC NÔNG TRẠI (70 Ý CỐT LÕI Ở CUỐI 4 FILE)
  // ===========================================================================
  let activeFarmNoteCorner = "plant";

  function openFarmNotesModal(cornerId = "plant") {
    activeFarmNoteCorner = cornerId || "plant";
    const searchEl = document.getElementById("farm-notes-search");
    if (searchEl) searchEl.value = "";
    renderFarmNotesModal();
    document.getElementById("farm-notes-modal").classList.remove("hidden");
  }

  function renderFarmNotesModal() {
    document.querySelectorAll("[data-fn-corner]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.fnCorner === activeFarmNoteCorner);
    });

    const notes = (window.FARM_KNOWLEDGE_NOTES && window.FARM_KNOWLEDGE_NOTES[activeFarmNoteCorner]) || [];
    const query = (document.getElementById("farm-notes-search").value || "").trim().toLowerCase();
    const filtered = notes.filter((n) =>
      !query || n.title.toLowerCase().includes(query) || n.summary.toLowerCase().includes(query)
    );

    const listEl = document.getElementById("farm-notes-list");
    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="memory-empty">Không tìm thấy mục kiến thức nào khớp từ khóa.</div>`;
      return;
    }

    const cornerMeta = (window.BARN_CORNERS && window.BARN_CORNERS[activeFarmNoteCorner]) || { title: "Kiến thức" };
    listEl.innerHTML = filtered.map((n) => `
      <article class="knowledge-note-card">
        <div class="kn-meta">
          <span class="kn-ref">🌾 ${escapeHtml(n.questionRef)}</span>
          <span class="kn-corner">${escapeHtml(cornerMeta.title)}</span>
        </div>
        <h4>${escapeHtml(n.title)}</h4>
        <p>${escapeHtml(n.summary)}</p>
      </article>
    `).join("");
  }

  // ===========================================================================
  // SỔ NOTE HÔM NAY CHO 4 PHẦN (CÂY, TRỒNG CÂY, ĐỘNG VẬT, KHÁM BỆNH — RESET 00:00)
  // ===========================================================================
  let activeDailySection = "tree";
  let activeDailyFilter = "all";

  function openDailyNoteModal(sectionId = "tree") {
    ensureDailyNotesFresh(getEffectiveNowParts());
    activeDailySection = SECTION_META[sectionId] ? sectionId : "tree";
    activeDailyFilter = "all";
    renderDailyNoteModal();
    document.getElementById("daily-note-modal").classList.remove("hidden");
  }

  function getDailyEvaluationBadge(total, correct) {
    if (total === 0) return { cls: "eval-empty", text: "📝 Chưa có câu hỏi hôm nay" };
    const pct = Math.round((correct / total) * 100);
    if (pct >= 85) return { cls: "eval-great", text: `🌟 Xuất sắc (${pct}%)` };
    if (pct >= 65) return { cls: "eval-good", text: `👍 Khá tốt (${pct}%)` };
    return { cls: "eval-need", text: `📖 Cần ôn kỹ hơn (${pct}%)` };
  }

  function renderDailyNoteModal() {
    const nowParts = getEffectiveNowParts();
    ensureDailyNotesFresh(nowParts);

    document.getElementById("daily-note-date-label").textContent =
      `📅 Hôm nay: ${formatDateFromParts(nowParts)} • 🔄 Reset lúc 00:00`;

    document.querySelectorAll("[data-dn-sec]").forEach((btn) => {
      const sec = btn.dataset.dnSec;
      const cnt = (state.dailyNotes[sec] || []).length;
      const meta = SECTION_META[sec];
      btn.textContent = `${meta.short} (${cnt})`;
      btn.classList.toggle("active", sec === activeDailySection);
    });

    document.querySelectorAll("[data-dn-filter]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.dnFilter === activeDailyFilter);
    });

    const entries = state.dailyNotes[activeDailySection] || [];
    const total = entries.length;
    const correct = entries.filter((e) => e.isCorrect).length;
    const wrong = total - correct;
    const evalInfo = getDailyEvaluationBadge(total, correct);

    const summaryEl = document.getElementById("daily-note-eval-bar");
    summaryEl.innerHTML = `
      <div class="dn-counts">
        <span>Tổng hôm nay: <strong>${total}</strong></span>
        <span class="dn-ok">✅ Đúng: <strong>${correct}</strong></span>
        <span class="dn-bad">❌ Sai: <strong>${wrong}</strong></span>
      </div>
      <span class="dn-eval-pill ${evalInfo.cls}">${evalInfo.text}</span>
    `;

    const filtered = entries.filter((e) => {
      if (activeDailyFilter === "correct") return e.isCorrect;
      if (activeDailyFilter === "wrong") return !e.isCorrect;
      return true;
    });

    const listEl = document.getElementById("daily-note-list");
    if (filtered.length === 0) {
      const secLabel = SECTION_META[activeDailySection].label;
      listEl.innerHTML = `
        <div class="memory-empty">
          ${total === 0
            ? `Hôm nay bạn chưa trả lời câu hỏi nào ở mục <strong>${escapeHtml(secLabel)}</strong>. Hãy tham gia trả lời để tự động ghi chú &amp; đánh giá Đúng/Sai!`
            : "Không có câu hỏi nào thuộc bộ lọc này trong hôm nay."}
        </div>
      `;
      return;
    }

    listEl.innerHTML = filtered.map((item) => renderHistoryCardHtml(item, false)).join("");
  }

  // ===========================================================================
  // GIAO DIỆN LỬA CHUỖI SINH HỌC (BIO-FLAME STREAK MODAL)
  // ===========================================================================
  function buildBioFlameSvg(tier, isLit) {
    const outer = tier.color;
    const mid = tier.glow;
    const core = tier.core;
    const opacity = isLit ? "1" : "0.86";
    return `
      <svg class="bio-flame-svg" viewBox="0 0 64 76" aria-hidden="true" style="opacity:${opacity}">
        <defs>
          <radialGradient id="flameGlowGrad" cx="50%" cy="62%" r="52%">
            <stop offset="0%" stop-color="${mid}" stop-opacity="0.65"/>
            <stop offset="100%" stop-color="${outer}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <circle cx="32" cy="44" r="28" fill="url(#flameGlowGrad)"/>
        <path class="flame-outer" d="M32 6 C40 19, 54 29, 52 47 C51 60, 42 69, 32 69 C22 69, 13 60, 12 47 C10 30, 23 20, 26 13 C27 18, 30 16, 32 6 Z" fill="${outer}"/>
        <path class="flame-mid" d="M32 21 C38 30, 46 37, 45 49 C44 58, 39 64, 32 64 C25 64, 20 58, 19 49 C18 38, 26 30, 32 21 Z" fill="${mid}"/>
        <path class="flame-core" d="M32 37 C36 43, 39 48, 38 55 C37 60, 35 63, 32 63 C29 63, 27 60, 26 55 C25 48, 28 43, 32 37 Z" fill="${core}"/>
        <circle cx="22" cy="22" r="2.2" fill="${mid}" class="flame-spark"/>
        <circle cx="44" cy="18" r="1.8" fill="${core}" class="flame-spark"/>
      </svg>
    `;
  }

  function openStreakModal() {
    renderStreakModal();
    document.getElementById("streak-modal").classList.remove("hidden");
  }

  function renderStreakModal() {
    const days = state.streak.current;
    const tier = getStreakTier(days);
    const nextTier = getNextStreakTier(days);

    const heroCard = document.getElementById("streak-hero-card");
    heroCard.style.setProperty("--flame-color", tier.color);
    heroCard.style.setProperty("--flame-glow", tier.glow);

    document.getElementById("streak-flame-art").innerHTML = buildBioFlameSvg(tier, state.streak.litToday);
    document.getElementById("streak-days-big").textContent = `${days} ngày`;
    document.getElementById("streak-tier-title").textContent = `${tier.icon} ${tier.name}`;
    document.getElementById("streak-tier-sub").textContent = `${tier.bioTag} • ${state.streak.litToday ? "🔥 Đã giữ lửa hôm nay!" : "⏳ Trả lời 1 câu để giữ lửa rực sáng hôm nay"}`;

    document.getElementById("streak-best-val").textContent = `${state.streak.best} ngày`;
    document.getElementById("streak-total-val").textContent = `${state.streak.totalDaysOnline} ngày`;

    const progFill = document.getElementById("streak-next-fill");
    const progLabel = document.getElementById("streak-next-label");
    if (nextTier) {
      const pct = Math.min(100, Math.round((days / nextTier.days) * 100));
      progFill.style.width = `${pct}%`;
      progFill.style.background = `linear-gradient(90deg, ${tier.color}, ${nextTier.color})`;
      progLabel.textContent = `Còn ${nextTier.days - days} ngày tới mốc ${nextTier.icon} ${nextTier.name} (${nextTier.days} ngày)`;
    } else {
      progFill.style.width = "100%";
      progFill.style.background = `linear-gradient(90deg, #ff922b, #ffe066)`;
      progLabel.textContent = "👑 Đã đạt cấp độ Lửa Quang Phổ Huyền Thoại tối thượng!";
    }

    // 7 ngày gần nhất
    const nowParts = getEffectiveNowParts();
    const todayNum = dateKeyToDayNum(getDateKeyFromParts(nowParts));
    const histSet = new Set(state.streak.historyDates || []);
    const weekStrip = document.getElementById("streak-week-strip");
    const cells = [];
    for (let offset = -6; offset <= 0; offset++) {
      const d = new Date((todayNum + offset) * 86400000);
      const k = `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
      const label = `${pad2(d.getUTCDate())}/${pad2(d.getUTCMonth() + 1)}`;
      const active = histSet.has(k);
      const isToday = offset === 0;
      cells.push(`
        <div class="streak-day-dot ${active ? "lit" : ""} ${isToday ? "today" : ""}">
          <span>${active ? "🔥" : "•"}</span>
          <small>${isToday ? "Nay" : label}</small>
        </div>
      `);
    }
    weekStrip.innerHTML = cells.join("");

    // 6 Thành tựu Lửa Sinh Học
    const grid = document.getElementById("streak-achievements-grid");
    grid.innerHTML = STREAK_TIERS.map((t) => {
      const unlocked = state.streak.best >= t.days || state.streak.current >= t.days;
      return `
        <article class="streak-ach-card ${unlocked ? "unlocked" : "locked"}" style="--ach-color:${t.color}; --ach-glow:${t.glow}">
          <div class="ach-icon">${t.icon}</div>
          <div class="ach-body">
            <div class="ach-top">
              <strong>${escapeHtml(t.name)}</strong>
              <span class="ach-days-badge">${t.days} ngày</span>
            </div>
            <small class="ach-bio-tag">${escapeHtml(t.bioTag)}</small>
            <p>${escapeHtml(t.desc)}</p>
          </div>
          <span class="ach-status">${unlocked ? "✅ Đã đạt" : "🔒 Chưa mở"}</span>
        </article>
      `;
    }).join("");
  }

  // ===========================================================================
  // SỰ KIỆN ĐẶC BIỆT CỐ ĐỊNH: TỐI NGÀY 12/01/2027 (TỪ 18:00 GIỜ BẮC NINH)
  // ===========================================================================
  function checkAndTrigger2027Event(nowMs, forceCutscene = false) {
    const shouldTrigger = forceCutscene || (nowMs >= EVENT_2027_MS && !state.treeChopped);
    if (!shouldTrigger || renderer.cutscene.active) return;

    state.treeChopped = true;
    state.treeChoppedAt = new Date(nowMs).toISOString();
    saveState();

    closeQuizModal();
    document.getElementById("seed-modal").classList.add("hidden");
    setActiveEnv(1, "tree");

    if (forceCutscene && getEffectiveHourFloat(getEffectiveNowParts()) < 18) {
      devOverrides.fixedHour = 19.2;
    }

    audio.init();
    showToast("🕯️ Tối 12/01/2027... Một hội thợ cưa lặng lẽ kéo đến dưới gốc cây cổ thụ...", 6500);

    renderer.start2027Cutscene(() => {
      refreshAllUI();
      showToast("🪵 Cây cổ thụ đã ngã xuống... Chạm vào gốc cây trơ trọi để mở 'Hồi ức của Cây'.", 6500);
    });
    refreshAllUI();
  }

  // ===========================================================================
  // GIAO DIỆN "HỒI ỨC CỦA CÂY"
  // ===========================================================================
  let activeMemoryTab = "correct";

  function openMemoryModal() {
    populateMemoryCategoryFilter();
    renderMemoryList();
    document.getElementById("memory-modal").classList.remove("hidden");
  }

  function populateMemoryCategoryFilter() {
    const select = document.getElementById("mem-filter-category");
    const currentVal = select.value;
    const cats = new Set();

    (window.QUESTION_BANK || []).forEach((q) => {
      if (q.category) cats.add(q.category);
    });
    state.answerHistory.forEach((h) => {
      if (h.category) cats.add(h.category);
    });

    select.innerHTML = `<option value="all">Tất cả chuyên đề</option>`;
    Array.from(cats).sort((a, b) => a.localeCompare(b, "vi")).forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c;
      opt.textContent = c;
      select.appendChild(opt);
    });

    if (Array.from(cats).includes(currentVal)) {
      select.value = currentVal;
    }
  }

  function renderMemoryList() {
    const gradeFilter = document.getElementById("mem-filter-grade").value;
    const catFilter = document.getElementById("mem-filter-category").value;

    const allCorrect = state.answerHistory.filter((h) => h.isCorrect);
    const allWrong = state.answerHistory.filter((h) => !h.isCorrect);

    document.getElementById("mem-count-correct").textContent = allCorrect.length;
    document.getElementById("mem-count-wrong").textContent = allWrong.length;

    const baseList = activeMemoryTab === "correct" ? allCorrect : allWrong;
    const filtered = baseList.filter((item) => {
      if (gradeFilter !== "all" && String(item.topic) !== gradeFilter) return false;
      if (catFilter !== "all" && item.category !== catFilter) return false;
      return true;
    });

    const container = document.getElementById("memory-list");
    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="memory-empty">
          Chưa có câu hỏi nào trong mục <strong>${activeMemoryTab === "correct" ? "Đã trả lời Đúng" : "Đã trả lời Sai"}</strong>
          khớp với bộ lọc hiện tại.
        </div>
      `;
      return;
    }

    container.innerHTML = filtered.map((item) => renderHistoryCardHtml(item, true)).join("");
  }

  // ===========================================================================
  // CẬP NHẬT GIAO DIỆN TOÀN BỘ MÀN HÌNH
  // ===========================================================================
  let toastTimeout = null;
  function showToast(msg, durationMs = 3600) {
    const el = document.getElementById("scene-toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      el.classList.add("hidden");
    }, durationMs);
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderSectionMiniNotePreview(sectionId, containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const list = (state.dailyNotes && state.dailyNotes[sectionId]) || [];
    const correct = list.filter((x) => x.isCorrect).length;
    const wrong = list.length - correct;
    const evalInfo = getDailyEvaluationBadge(list.length, correct);

    if (list.length === 0) {
      el.innerHTML = `
        <div class="mini-note-head">
          <strong>📝 Note Hôm Nay (Reset 00:00)</strong>
          <button type="button" class="retro-btn btn-sm" data-open-daily-note="${sectionId}">Mở Sổ Note</button>
        </div>
        <p class="mini-note-empty">Hôm nay chưa có câu hỏi nào trong mục này. Hãy chọn 1 thẻ phía trên để bắt đầu!</p>
      `;
      return;
    }

    el.innerHTML = `
      <div class="mini-note-head">
        <div>
          <strong>📝 Note Hôm Nay (${list.length} câu: ✅ ${correct} • ❌ ${wrong})</strong>
          <span class="dn-eval-pill ${evalInfo.cls}">${evalInfo.text}</span>
        </div>
        <button type="button" class="retro-btn btn-sm" data-open-daily-note="${sectionId}">Xem tất cả →</button>
      </div>
      <div class="mini-note-items">
        ${list.slice(0, 3).map((item) => `
          <div class="mini-note-row ${item.isCorrect ? "ok" : "bad"}">
            <span>${item.isCorrect ? "✅" : "❌"}</span>
            <span class="mini-note-q">${escapeHtml(item.question)}</span>
          </div>
        `).join("")}
      </div>
    `;
  }

  function refreshAllUI() {
    const nowParts = getEffectiveNowParts();
    ensureDailyNotesFresh(nowParts);
    const hour = getEffectiveHourFloat(nowParts);
    const weather = getActiveWeather();
    const isDaytime = hour >= 6 && hour < 18;
    const totalBank = (window.QUESTION_BANK || []).length;

    // 1. Nút icon góc trên phải & HUD trái (Lửa Chuỗi + Nhà Kho)
    const soundBtn = document.getElementById("btn-toggle-sound");
    soundBtn.textContent = state.soundEnabled ? "🔊" : "🔇";
    soundBtn.classList.toggle("muted", !state.soundEnabled);

    const bioBtn = document.getElementById("btn-toggle-bio");
    bioBtn.classList.toggle("muted", !state.showBioCaption);

    const tier = getStreakTier(state.streak.current);
    const streakBtn = document.getElementById("btn-open-streak");
    if (streakBtn) {
      streakBtn.style.setProperty("--flame-color", tier.color);
      streakBtn.style.setProperty("--flame-glow", tier.glow);
      streakBtn.classList.toggle("is-lit", !!state.streak.litToday);
      document.getElementById("hud-streak-icon").textContent = tier.icon;
      document.getElementById("hud-streak-days").textContent = `${state.streak.current}ng`;
      document.getElementById("hud-streak-tier").textContent = tier.name;
    }

    const barnHudBtn = document.getElementById("btn-open-barn");
    if (barnHudBtn) {
      document.getElementById("hud-barn-count").textContent = `${state.usedQuestionIds.length}/${totalBank}`;
    }

    // 2. Bảng chú thích Mô phỏng Quang hợp / Hô hấp
    const bioBadge = document.getElementById("bio-sim-badge");
    if (!state.showBioCaption || state.treeChopped || renderer.cutscene.active || activeEnvIndex !== 1) {
      bioBadge.classList.add("hidden");
    } else {
      bioBadge.classList.remove("hidden");
      const dot = document.getElementById("bio-sim-dot");
      const title = document.getElementById("bio-sim-title");
      const formula = document.getElementById("bio-sim-formula");
      const legend = document.getElementById("bio-sim-legend");

      if (isDaytime) {
        dot.classList.remove("night");
        title.textContent = "Quang hợp thực vật (06:00 – 17:59)";
        formula.innerHTML = `6CO₂ + 12H₂O <span class="arrow">→</span> C₆H₁₂O₆ + 6O₂↑ + 6H₂O`;
        legend.innerHTML = `
          <span><i class="orb orb-co2"></i> Hạt CO₂ xám nhạt khuếch tán vào lá</span>
          <span><i class="orb orb-o2"></i> Hạt O₂ xanh sáng giải phóng từ lá</span>
        `;
      } else {
        dot.classList.add("night");
        title.textContent = "Hô hấp thực vật (18:00 – 05:59)";
        formula.innerHTML = `C₆H₁₂O₆ + 6O₂ <span class="arrow">→</span> 6CO₂↑ + 6H₂O + Năng lượng (ATP)`;
        legend.innerHTML = `
          <span><i class="orb orb-o2"></i> Hạt O₂ thấm nhẹ vào lá và thân cây</span>
          <span><i class="orb orb-co2"></i> Hạt CO₂ thải dịu nhẹ ra màn đêm</span>
        `;
      }
    }

    // 3. Chế độ Ngắm Cây <-> Xem Vườn
    const isFarmView = mainViewMode === "farm";
    document.getElementById("farm-overlay-panel").classList.toggle("hidden", !isFarmView);
    document.getElementById("btn-view-farm").classList.toggle("hidden", isFarmView);
    const treeNoteBtn = document.getElementById("btn-tree-note");
    if (treeNoteBtn) {
      treeNoteBtn.classList.toggle("hidden", isFarmView);
      const treeToday = (state.dailyNotes.tree || []).length;
      const treeOk = (state.dailyNotes.tree || []).filter((x) => x.isCorrect).length;
      treeNoteBtn.textContent = `📝 Note Cây (${treeToday}${treeToday ? ` • ${treeOk}✅` : ""})`;
    }
    document.getElementById("btn-tree-quiz").classList.toggle("hidden", isFarmView);
    document.getElementById("farm-gold-badge").textContent = `🪙 ${state.gold.toLocaleString("vi-VN")} Vàng`;

    const farmTodayCount = (state.dailyNotes.farm || []).length;
    const farmNoteBtn = document.getElementById("btn-farm-daily-note");
    if (farmNoteBtn) {
      farmNoteBtn.textContent = `📝 Note (${farmTodayCount})`;
    }

    // Cập nhật 1 dòng ghi chú nhanh Nông trại
    const tipEl = document.getElementById("farm-quick-tip");
    if (tipEl && window.FARM_KNOWLEDGE_NOTES) {
      const pNotes = window.FARM_KNOWLEDGE_NOTES.plant || [];
      if (pNotes.length > 0) {
        const idx = Math.floor((nowParts.hour * 60 + nowParts.minute) / 5) % pNotes.length;
        tipEl.textContent = `💡 Mẹo Sinh học (${pNotes[idx].questionRef}): ${pNotes[idx].title}`;
      }
    }

    const hasAlert = state.plots.some((p) => p.cropId && (p.status === "ripe" || p.status === "wilted" || p.status === "dead"));
    document.getElementById("farm-alert-dot").classList.toggle("hidden", !hasAlert);

    // 4. Cập nhật 2 Lô Đất Nông Trại
    for (let i = 0; i < 2; i++) {
      const plot = state.plots[i];
      const titleEl = document.getElementById(`plot-title-${i}`);
      const badgeEl = document.getElementById(`plot-badge-${i}`);
      const barsEl = document.getElementById(`plot-bars-${i}`);
      const actionsEl = document.getElementById(`plot-actions-${i}`);

      badgeEl.className = "plot-state-badge";

      if (!plot.cropId || plot.status === "empty") {
        titleEl.textContent = `Lô ${i + 1}: Đất trống`;
        badgeEl.textContent = "Trống";
        barsEl.classList.add("hidden");
        actionsEl.innerHTML = `
          <button class="retro-btn btn-sm btn-seed" type="button" data-plot-act="plant" data-idx="${i}">
            🌱 Mua giống
          </button>
        `;
      } else {
        const seed = SEED_MAP[plot.cropId];
        const stageNames = ["Hạt giống", "Nảy mầm", "Ra lá", "Trổ bông", "Chín rộ"];
        titleEl.textContent = `Lô ${i + 1}: ${seed.emoji} ${seed.name}`;
        barsEl.classList.remove("hidden");

        const daysFloat = Math.min(7, plot.growthMs / (24 * 3600 * 1000));
        const growthPct = Math.min(100, Math.round((plot.growthMs / HARVEST_MATURE_MS) * 100));

        document.getElementById(`plot-moisture-${i}`).style.width = `${plot.moisture}%`;
        document.getElementById(`plot-moisture-text-${i}`).textContent = `${plot.moisture}%`;
        document.getElementById(`plot-growth-${i}`).style.width = `${growthPct}%`;
        document.getElementById(`plot-growth-text-${i}`).textContent = `${daysFloat.toFixed(1)}/7ng`;

        if (plot.status === "ripe") {
          badgeEl.classList.add("ripe");
          badgeEl.textContent = "✨ Chín";
          actionsEl.innerHTML = `
            <button class="retro-btn btn-sm btn-harvest" type="button" data-plot-act="harvest" data-idx="${i}">
              🌾 Thu (+${seed.goldReward}🪙)
            </button>
          `;
        } else if (plot.status === "dead") {
          badgeEl.classList.add("dead");
          badgeEl.textContent = "💀 Chết";
          actionsEl.innerHTML = `
            <button class="retro-btn btn-sm btn-revive" type="button" data-plot-act="revive" data-idx="${i}">
              ❤️‍🩹 Hồi (15 câu)
            </button>
            <button class="retro-btn btn-sm" type="button" data-plot-act="clear" data-idx="${i}" title="Dọn bỏ cây chết">
              🧹
            </button>
          `;
        } else if (plot.status === "wilted") {
          badgeEl.classList.add("wilted");
          badgeEl.textContent = "🥀 Héo";
          actionsEl.innerHTML = `
            <button class="retro-btn btn-sm btn-primary" type="button" data-plot-act="water" data-idx="${i}">
              💧 Tưới cứu héo
            </button>
          `;
        } else {
          badgeEl.classList.add("healthy");
          badgeEl.textContent = stageNames[plot.stage] || "Tươi tốt";
          actionsEl.innerHTML = `
            <button class="retro-btn btn-sm" type="button" data-plot-act="water" data-idx="${i}">
              💧 Tưới nước
            </button>
          `;
        }
      }
    }

    // 5. Nút chính Chăm Cây / Hồi ức của Cây
    const treeBtn = document.getElementById("btn-tree-quiz");
    const treeLabel = document.getElementById("tree-btn-label");
    const treeMeta = document.getElementById("tree-mini-meta");

    if (state.treeChopped) {
      treeBtn.className = "retro-btn btn-memory tree-main-btn";
      treeBtn.disabled = false;
      treeLabel.textContent = "🪵 Hồi ức của Cây";
      treeMeta.textContent = `${state.answerHistory.length} câu đã lưu`;
    } else {
      const lv = state.tree.level;
      treeBtn.className = "retro-btn btn-primary tree-main-btn";
      if (state.tree.dailyAnswered >= 30) {
        treeLabel.textContent = "⏳ Xong 30/30 hôm nay";
        treeBtn.disabled = true;
      } else {
        treeLabel.textContent = "🌿 Chăm Cây";
        treeBtn.disabled = false;
      }

      if (lv >= 30) {
        treeMeta.textContent = `Cấp 30/30 • ${state.tree.dailyAnswered}/30 câu`;
      } else if (lv <= 5) {
        treeMeta.textContent = `Cấp ${lv}/30 • ${state.tree.milestoneCorrect}/7 đúng`;
      } else {
        const req = getTreeRequiredCorrect(lv);
        treeMeta.textContent = state.tree.pendingMidnightEvo
          ? `Cấp ${lv}/30 • Chờ 00:00 lên cấp!`
          : `Cấp ${lv}/30 • ${state.tree.dailyCorrect}/${req} đúng`;
      }
    }

    // 6. Đồng bộ Bắc Ninh trong Dev Drawer
    const devStatusEl = document.getElementById("dev-bacninh-status");
    const weatherText = weather === "rainy" ? "🌧️ Mưa" : "☀️ Nắng";
    const tempPart = state.liveWeather && state.liveWeather.tempC !== null ? ` • ${state.liveWeather.tempC}°C` : "";
    const srcText = devOverrides.forcedWeather
      ? "Ép kiểm thử"
      : state.liveWeather && Date.now() - state.liveWeather.fetchedAt < WEATHER_STALE_LIMIT_MS
      ? "Bắc Ninh thực tế"
      : "Fallback nắng chủ đạo";
    devStatusEl.textContent = `📍 Bắc Ninh (${formatTimeFromParts(nowParts)} • ${formatDateFromParts(nowParts)}) | ${weatherText}${tempPart} [${srcText}]`;

    // 7. Đồng bộ môi trường Vườn Thú & Bệnh Viện 3D + Sổ Kho
    const barnAllBtn = document.getElementById("btn-barn-all-drawer");
    if (barnAllBtn) {
      barnAllBtn.textContent = `📚 Kho (${state.usedQuestionIds.length}/${totalBank})`;
    }

    document.getElementById("pet-page-gold").textContent = `${state.gold.toLocaleString("vi-VN")} Vàng`;
    const clinicEntries = state.answerHistory.filter((h) => h.section === "clinic");
    const clinicTotal = clinicEntries.length;
    const clinicCor = clinicEntries.filter((h) => h.isCorrect).length;
    const clinicAcc = clinicTotal > 0 ? Math.round((clinicCor / clinicTotal) * 100) : 0;
    document.getElementById("clinic-total-answered").textContent = `${clinicTotal} ca (${clinicCor} đúng)`;
    document.getElementById("clinic-accuracy").textContent = `${clinicAcc}%`;

    // Cập nhật trạng thái các thẻ Động Vật Vườn Thú (Mua trước bằng Vàng -> Mở Trang Cá Nhân)
    Object.keys(PET_CATALOG).forEach((pid) => {
      const info = PET_CATALOG[pid];
      const adopted = state.adoptedPets.includes(pid);
      const customName = (state.petNames && state.petNames[pid]) || info.name;
      const actionBtn = document.querySelector(`[data-pet-action="${pid}"]`);
      const badgeEl = document.getElementById(`pet-status-${pid}`);
      const remEl = document.getElementById(`pet-rem-${pid}`);
      const cardEl = document.querySelector(`[data-pet-card="${pid}"]`);
      const titleEl = cardEl && cardEl.querySelector("h3");

      if (titleEl) titleEl.textContent = customName;
      if (remEl && window.QuestionRouter) {
        const rem = window.QuestionRouter.getRoomUnusedCount(info.room, state.usedQuestionIds);
        const care = state.petCareCount[pid] || 0;
        remEl.textContent = adopted ? `${care} lượt • Còn ${rem} câu` : `Cần ${info.cost}🪙`;
      }
      if (actionBtn) {
        if (adopted) {
          actionBtn.textContent = "📖 Trang Cá Nhân & Hỏi Đáp";
          actionBtn.className = "retro-btn btn-primary btn-sm";
        } else {
          actionBtn.textContent = `🪙 Mua (${info.cost} Vàng)`;
          actionBtn.className = "retro-btn btn-sm";
        }
      }
      if (badgeEl) {
        badgeEl.textContent = adopted ? "💖 Đã sở hữu" : `🪙 ${info.cost} Vàng`;
      }
    });

    if (activePetProfileId && !document.getElementById("pet-profile-modal").classList.contains("hidden")) {
      renderPetProfileModal();
    }

    renderSectionMiniNotePreview("pet", "pet-daily-note-preview");
  }

  // ===========================================================================
  // SỰ KIỆN NÚT BẤM ĐIỀU HƯỚNG, NÔNG TRẠI, MODALS & BẢNG DEV
  // ===========================================================================
  document.querySelectorAll("[data-go-env]").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.playClick();
      const targetEnv = Number(btn.dataset.goEnv);
      const wantFarm = btn.dataset.goFarm === "1";
      setActiveEnv(targetEnv, wantFarm ? "farm" : "tree");
    });
  });

  document.getElementById("btn-view-farm").addEventListener("click", () => {
    audio.playClick();
    setMainViewMode("farm");
  });

  document.getElementById("btn-view-tree").addEventListener("click", () => {
    audio.playClick();
    setMainViewMode("tree");
  });

  document.querySelector(".farm-plots-strip").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-plot-act]");
    if (!btn) return;
    audio.playClick();
    const act = btn.dataset.plotAct;
    const idx = Number(btn.dataset.idx);
    if (act === "plant") openSeedShopModal(idx);
    else if (act === "water") startWaterPlotQuiz(idx);
    else if (act === "harvest") harvestPlot(idx);
    else if (act === "revive") startRevivePlotQuiz(idx);
    else if (act === "clear") clearDeadPlot(idx);
  });

  document.getElementById("btn-tree-quiz").addEventListener("click", () => {
    audio.playClick();
    startTreeCareQuiz();
  });

  // Bệnh viện 3D: Hotspots, Chọn Ca Khám, Sổ Kiến Thức Người & Nhật Ký Tự Note
  document.querySelectorAll("[data-clinic-spot]").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.playClick();
      handleClinicSpotClick(btn.dataset.clinicSpot);
    });
  });

  document.getElementById("clinic-consult-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-launch-clinic]");
    if (!btn) return;
    audio.playClick();
    startClinicRoom(btn.dataset.launchClinic);
  });
  document.getElementById("btn-close-consult").addEventListener("click", () => {
    audio.playClick();
    document.getElementById("clinic-consult-modal").classList.add("hidden");
  });

  document.getElementById("btn-close-human-book").addEventListener("click", () => {
    audio.playClick();
    document.getElementById("clinic-human-book-modal").classList.add("hidden");
  });
  document.querySelectorAll("[data-hb-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.playClick();
      activeHumanBookTab = btn.dataset.hbTab;
      renderHumanBookModal();
    });
  });
  document.getElementById("human-book-search").addEventListener("input", renderHumanBookModal);

  document.getElementById("btn-close-diary").addEventListener("click", () => {
    audio.playClick();
    document.getElementById("clinic-diary-modal").classList.add("hidden");
  });
  document.getElementById("diary-tab-personal").addEventListener("click", () => {
    audio.playClick();
    activeDiaryTab = "personal";
    renderClinicDiaryModal();
  });
  document.getElementById("diary-tab-today").addEventListener("click", () => {
    audio.playClick();
    activeDiaryTab = "today";
    renderClinicDiaryModal();
  });

  document.getElementById("clinic-diary-form").addEventListener("submit", (e) => {
    e.preventDefault();
    audio.playClick();
    const editId = document.getElementById("diary-edit-id").value.trim();
    const title = document.getElementById("diary-title-input").value.trim();
    const tag = document.getElementById("diary-tag-input").value;
    const content = document.getElementById("diary-content-input").value.trim();
    if (!title || !content) return;

    const nowText = formatDateTimeFromParts(getEffectiveNowParts());
    if (editId) {
      const idx = state.clinicDiaryNotes.findIndex((n) => n.id === editId);
      if (idx !== -1) {
        state.clinicDiaryNotes[idx] = { ...state.clinicDiaryNotes[idx], title, tag, content, updatedAt: nowText };
      }
      showToast("💾 Đã cập nhật ghi chú Nhật Ký Bác Sĩ!", 2600);
    } else {
      state.clinicDiaryNotes.unshift({
        id: `DIARY_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title,
        tag,
        content,
        createdAt: nowText,
        updatedAt: nowText
      });
      showToast("📓 Đã lưu ghi chú mới vào Nhật Ký Bác Sĩ!", 2600);
    }

    document.getElementById("diary-edit-id").value = "";
    document.getElementById("diary-title-input").value = "";
    document.getElementById("diary-content-input").value = "";
    document.getElementById("btn-diary-cancel-edit").classList.add("hidden");
    saveState();
    renderClinicDiaryModal();
  });

  document.getElementById("btn-diary-cancel-edit").addEventListener("click", () => {
    audio.playClick();
    document.getElementById("diary-edit-id").value = "";
    document.getElementById("diary-title-input").value = "";
    document.getElementById("diary-content-input").value = "";
    document.getElementById("btn-diary-cancel-edit").classList.add("hidden");
  });

  document.getElementById("clinic-diary-list").addEventListener("click", (e) => {
    const editBtn = e.target.closest("[data-diary-edit]");
    if (editBtn) {
      audio.playClick();
      const note = state.clinicDiaryNotes.find((n) => n.id === editBtn.dataset.diaryEdit);
      if (!note) return;
      document.getElementById("diary-edit-id").value = note.id;
      document.getElementById("diary-title-input").value = note.title;
      document.getElementById("diary-tag-input").value = note.tag;
      document.getElementById("diary-content-input").value = note.content;
      document.getElementById("btn-diary-cancel-edit").classList.remove("hidden");
      return;
    }
    const delBtn = e.target.closest("[data-diary-del]");
    if (delBtn) {
      audio.playClick();
      state.clinicDiaryNotes = state.clinicDiaryNotes.filter((n) => n.id !== delBtn.dataset.diaryDel);
      saveState();
      renderClinicDiaryModal();
      showToast("🗑️ Đã xóa ghi chú khỏi Nhật Ký.", 2200);
    }
  });

  // Vườn Thú: Mua động vật & Trang Cá Nhân Động Vật
  document.querySelectorAll("[data-pet-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.playClick();
      handlePetAction(btn.dataset.petAction);
    });
  });

  document.getElementById("btn-close-pet-profile").addEventListener("click", () => {
    audio.playClick();
    document.getElementById("pet-profile-modal").classList.add("hidden");
  });

  document.getElementById("btn-rename-pet").addEventListener("click", () => {
    if (!activePetProfileId) return;
    audio.playClick();
    const cur = (state.petNames && state.petNames[activePetProfileId]) || PET_CATALOG[activePetProfileId].name;
    const next = window.prompt("Đặt tên mới cho bạn thú cưng này:", cur);
    if (next && next.trim()) {
      state.petNames[activePetProfileId] = next.trim().slice(0, 28);
      saveState();
      refreshAllUI();
      renderPetProfileModal();
    }
  });

  document.getElementById("pet-categories-grid").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-pet-cat]");
    if (!btn || !activePetProfileId) return;
    audio.playClick();
    startPetCategoryQuiz(activePetProfileId, btn.dataset.petCat);
  });

  // Nhà Kho Mỹ toàn màn hình & Sổ Lưu Trữ
  document.getElementById("btn-open-barn").addEventListener("click", () => {
    audio.playClick();
    openBarnScene();
  });
  document.getElementById("btn-farm-barn").addEventListener("click", () => {
    audio.playClick();
    openBarnScene();
  });
  document.getElementById("btn-exit-barn-scene").addEventListener("click", () => {
    audio.playClick();
    closeBarnScene();
  });
  document.getElementById("btn-barn-all-drawer").addEventListener("click", () => {
    audio.playClick();
    openBarnModal(null);
  });
  document.querySelectorAll("[data-barn-spot]").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.playClick();
      handleBarnSpotClick(btn.dataset.barnSpot);
    });
  });
  document.getElementById("barn-context-banner").addEventListener("click", (e) => {
    if (e.target.closest("#btn-barn-jump-tree")) {
      audio.playClick();
      document.getElementById("barn-modal").classList.add("hidden");
      closeBarnScene();
      setActiveEnv(1, "tree");
    } else if (e.target.closest("#btn-barn-jump-zoo")) {
      audio.playClick();
      document.getElementById("barn-modal").classList.add("hidden");
      closeBarnScene();
      setActiveEnv(2);
    } else if (e.target.closest("#btn-barn-jump-clinic")) {
      audio.playClick();
      document.getElementById("barn-modal").classList.add("hidden");
      closeBarnScene();
      setActiveEnv(0);
    }
  });
  document.getElementById("btn-close-barn").addEventListener("click", () => {
    audio.playClick();
    document.getElementById("barn-modal").classList.add("hidden");
  });
  document.getElementById("btn-barn-back").addEventListener("click", () => {
    audio.playClick();
    activeBarnCorner = null;
    renderBarnModal();
  });
  document.getElementById("btn-barn-view-all").addEventListener("click", () => {
    audio.playClick();
    activeBarnCorner = "all";
    activeBarnInnerTab = "questions";
    renderBarnModal();
  });
  document.getElementById("barn-corners-grid").addEventListener("click", (e) => {
    const card = e.target.closest("[data-barn-corner]");
    if (!card) return;
    audio.playClick();
    activeBarnCorner = card.dataset.barnCorner;
    activeBarnInnerTab = "questions";
    renderBarnModal();
  });
  document.getElementById("barn-tab-questions").addEventListener("click", () => {
    audio.playClick();
    activeBarnInnerTab = "questions";
    renderBarnDetailView();
  });
  document.getElementById("barn-tab-notes").addEventListener("click", () => {
    audio.playClick();
    activeBarnInnerTab = "notes";
    renderBarnDetailView();
  });
  document.querySelectorAll("[data-barn-res]").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.playClick();
      activeBarnResultFilter = btn.dataset.barnRes;
      renderBarnDetailView();
    });
  });
  document.getElementById("barn-search-input").addEventListener("input", renderBarnDetailView);

  // Ghi chú kiến thức Nông trại (70 ý cuối file)
  document.getElementById("btn-farm-notes").addEventListener("click", () => {
    audio.playClick();
    openFarmNotesModal("plant");
  });
  document.getElementById("farm-quick-tip").addEventListener("click", () => {
    audio.playClick();
    openFarmNotesModal("plant");
  });
  document.getElementById("btn-close-farm-notes").addEventListener("click", () => {
    audio.playClick();
    document.getElementById("farm-notes-modal").classList.add("hidden");
  });
  document.querySelectorAll("[data-fn-corner]").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.playClick();
      activeFarmNoteCorner = btn.dataset.fnCorner;
      renderFarmNotesModal();
    });
  });
  document.getElementById("farm-notes-search").addEventListener("input", renderFarmNotesModal);

  // Sổ Note Hôm Nay (4 phần, reset mỗi ngày)
  document.body.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-open-daily-note]");
    if (!btn) return;
    audio.playClick();
    openDailyNoteModal(btn.dataset.openDailyNote);
  });
  document.getElementById("btn-tree-note").addEventListener("click", () => {
    audio.playClick();
    openDailyNoteModal("tree");
  });
  document.getElementById("btn-farm-daily-note").addEventListener("click", () => {
    audio.playClick();
    openDailyNoteModal("farm");
  });
  document.getElementById("btn-close-daily-note").addEventListener("click", () => {
    audio.playClick();
    document.getElementById("daily-note-modal").classList.add("hidden");
  });
  document.querySelectorAll("[data-dn-sec]").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.playClick();
      activeDailySection = btn.dataset.dnSec;
      renderDailyNoteModal();
    });
  });
  document.querySelectorAll("[data-dn-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.playClick();
      activeDailyFilter = btn.dataset.dnFilter;
      renderDailyNoteModal();
    });
  });

  // Lửa Chuỗi Sinh Học
  document.getElementById("btn-open-streak").addEventListener("click", () => {
    audio.playClick();
    openStreakModal();
  });
  document.getElementById("btn-close-streak").addEventListener("click", () => {
    audio.playClick();
    document.getElementById("streak-modal").classList.add("hidden");
  });

  // Quiz / Seed / Memory
  document.getElementById("btn-quiz-next").addEventListener("click", advanceQuizSession);
  document.getElementById("btn-close-quiz").addEventListener("click", () => {
    audio.playClick();
    closeQuizModal();
  });
  document.getElementById("btn-close-seed").addEventListener("click", () => {
    audio.playClick();
    document.getElementById("seed-modal").classList.add("hidden");
  });
  document.getElementById("btn-close-memory").addEventListener("click", () => {
    audio.playClick();
    document.getElementById("memory-modal").classList.add("hidden");
  });

  document.querySelectorAll(".mem-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      audio.playClick();
      activeMemoryTab = tab.dataset.memTab;
      document.querySelectorAll(".mem-tab").forEach((t) => t.classList.toggle("active", t === tab));
      renderMemoryList();
    });
  });
  document.getElementById("mem-filter-grade").addEventListener("change", renderMemoryList);
  document.getElementById("mem-filter-category").addEventListener("change", renderMemoryList);

  document.getElementById("btn-toggle-sound").addEventListener("click", () => {
    audio.init();
    state.soundEnabled = !state.soundEnabled;
    audio.setEnabled(state.soundEnabled);
    if (state.soundEnabled) audio.playClick();
    saveState();
    refreshAllUI();
  });

  document.getElementById("btn-toggle-bio").addEventListener("click", () => {
    audio.playClick();
    state.showBioCaption = !state.showBioCaption;
    saveState();
    refreshAllUI();
  });
  document.getElementById("btn-hide-bio").addEventListener("click", () => {
    state.showBioCaption = false;
    saveState();
    refreshAllUI();
  });

  // Bảng Dev / Time-Travel
  const devDrawer = document.getElementById("dev-drawer");
  document.getElementById("btn-toggle-dev").addEventListener("click", () => {
    audio.playClick();
    devDrawer.classList.toggle("hidden");
  });
  document.getElementById("btn-close-dev").addEventListener("click", () => {
    devDrawer.classList.add("hidden");
  });

  const hourSlider = document.getElementById("dev-hour-slider");
  hourSlider.addEventListener("input", () => {
    devOverrides.fixedHour = parseFloat(hourSlider.value);
    refreshAllUI();
  });

  devDrawer.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-dev]");
    if (!btn) return;
    audio.playClick();
    const cmd = btn.dataset.dev;
    const nowMs = getEffectiveNowMs();

    if (cmd === "view-tree") {
      setActiveEnv(1, "tree");
    } else if (cmd === "view-farm") {
      setActiveEnv(1, "farm");
    } else if (cmd.startsWith("env-")) {
      setActiveEnv(Number(cmd.replace("env-", "")));
    } else if (cmd.startsWith("hour-")) {
      const h = parseFloat(cmd.replace("hour-", ""));
      devOverrides.fixedHour = h;
      hourSlider.value = h;
      showToast(`🕒 [Dev] Đã chỉnh giờ kiểm thử sang ${pad2(Math.floor(h))}:${pad2(Math.round((h % 1) * 60))}`);
    } else if (cmd === "real-time") {
      devOverrides.fixedHour = null;
      devOverrides.forcePreviewScene = false;
      showToast("⏱️ [Dev] Đã đồng bộ lại theo giờ thực Bắc Ninh.");
    } else if (cmd === "weather-sunny") {
      devOverrides.forcedWeather = "sunny";
      showToast("☀️ [Dev] Đã ép thời tiết: Nắng ấm.");
    } else if (cmd === "weather-rainy") {
      devOverrides.forcedWeather = "rainy";
      showToast("🌧️ [Dev] Đã ép thời tiết: Mưa rào dịu.");
    } else if (cmd === "weather-auto") {
      devOverrides.forcedWeather = null;
      fetchBacNinhWeather(true);
      showToast("📍 [Dev] Đang đồng bộ thời tiết thực tế tại Bắc Ninh...");
    } else if (cmd === "next-midnight") {
      devOverrides.dayOffset += 1;
      devOverrides.fixedHour = 0.05;
      hourSlider.value = 0;
      checkMidnightRollover(getEffectiveNowParts(), false);
    } else if (cmd === "streak-plus-1") {
      state.streak.current += 1;
      state.streak.totalDaysOnline += 1;
      state.streak.best = Math.max(state.streak.best, state.streak.current);
      state.streak.litToday = true;
      saveState();
      const t = getStreakTier(state.streak.current);
      showToast(`🔥 [Dev] Chuỗi hiện tại: ${state.streak.current} ngày (${t.icon} ${t.name})!`);
    } else if (cmd === "streak-7" || cmd === "streak-14" || cmd === "streak-30") {
      const target = Number(cmd.replace("streak-", ""));
      state.streak.current = target;
      state.streak.best = Math.max(state.streak.best, target);
      state.streak.totalDaysOnline = Math.max(state.streak.totalDaysOnline, target);
      state.streak.litToday = true;
      saveState();
      openStreakModal();
    } else if (cmd === "open-barn") {
      openBarnScene();
    } else if (cmd === "open-daily-note") {
      openDailyNoteModal("tree");
    } else if (cmd === "open-farm-notes") {
      openFarmNotesModal("plant");
    } else if (cmd === "run-selftest") {
      runInAppSelfTest();
    } else if (cmd === "qualify-today") {
      if (state.tree.level <= 5) {
        if (state.tree.growthsToday < 2) {
          state.tree.level++;
          state.tree.growthsToday++;
          audio.playLevelUp();
          showToast(`🌱 [Dev] Đã cộng đủ 7 câu đúng -> Cây lớn ngay lên Cấp ${state.tree.level}/30!`);
        } else {
          showToast("ℹ️ Hôm nay cây Cấp 1-5 đã lớn đủ 2 lần. Hãy bấm 'Tua sang 00:00 hôm sau'!");
        }
      } else if (state.tree.level < 30) {
        const req = getTreeRequiredCorrect(state.tree.level);
        state.tree.dailyCorrect = req;
        state.tree.dailyAnswered = Math.max(state.tree.dailyAnswered, req);
        state.tree.pendingMidnightEvo = true;
        showToast(`✅ [Dev] Đã đạt ${req}/${req} câu đúng! Bấm 'Tua sang 00:00 hôm sau' để xem cây tiến hóa.`);
      }
      saveState();
    } else if (cmd.startsWith("tree-lv-")) {
      const targetLv = parseInt(cmd.replace("tree-lv-", ""), 10);
      state.treeChopped = false;
      state.tree.level = targetLv;
      saveState();
      setActiveEnv(1, "tree");
      showToast(`🌳 [Dev] Đã chuyển Cây Cổ Thụ sang Cấp ${targetLv}/30 (${getTreeStageLabel(targetLv, false)}).`);
    } else if (cmd === "tree-plus-1" || cmd === "tree-plus-5") {
      const add = cmd === "tree-plus-5" ? 5 : 1;
      state.treeChopped = false;
      state.tree.level = Math.min(30, state.tree.level + add);
      saveState();
      setActiveEnv(1, "tree");
      showToast(`🌳 [Dev] Cây Cổ Thụ hiện ở Cấp ${state.tree.level}/30.`);
    } else if (cmd.startsWith("play-")) {
      const gameId = cmd.replace("play-", "");
      devOverrides.fixedHour = 17.0;
      devOverrides.forcedWeather = "sunny";
      devOverrides.forcePreviewScene = true;
      state.todaySchedule.afternoonGames = [gameId];
      hourSlider.value = 17;
      setActiveEnv(1, "tree");
      const names = { da_cau: "Đá cầu", ban_bi: "Bắn bi", nhay_day: "Nhảy dây", lia_lon: "Lia lon (Tạt lon)" };
      showToast(`🪁 [Dev] Hoạt cảnh chiều hoàng hôn: Trẻ em chơi ${names[gameId]}.`);
    } else if (cmd.startsWith("eve-")) {
      const map = {
        "eve-phone": "evening_students_phone",
        "eve-tea": "evening_tea_elders",
        "eve-dog": "evening_dog_walk"
      };
      devOverrides.fixedHour = 20.2;
      devOverrides.forcedWeather = "sunny";
      devOverrides.forcePreviewScene = true;
      state.todaySchedule.eveningEvent = map[cmd];
      hourSlider.value = 20.25;
      setActiveEnv(1, "tree");
      showToast("🌙 [Dev] Hoạt cảnh sinh hoạt buổi tối dưới ánh đèn vàng.");
    } else if (cmd === "farm-wilt" || cmd === "farm-dead" || cmd === "farm-ripe") {
      if (!state.plots[0].cropId && !state.plots[1].cropId) {
        state.plots[0] = {
          cropId: "rice",
          plantedAt: nowMs,
          lastWateredAt: nowMs,
          lastUpdatedAt: nowMs,
          growthMs: HARVEST_MATURE_MS * 0.45,
          moisture: 100,
          stage: 2,
          status: "healthy"
        };
        state.plots[1] = {
          cropId: "carrot",
          plantedAt: nowMs,
          lastWateredAt: nowMs,
          lastUpdatedAt: nowMs,
          growthMs: HARVEST_MATURE_MS * 0.5,
          moisture: 100,
          stage: 2,
          status: "healthy"
        };
      }
      state.plots.forEach((p) => {
        if (!p.cropId) return;
        if (cmd === "farm-wilt") {
          p.growthMs = Math.min(HARVEST_MATURE_MS * 0.65, Math.max(p.growthMs, HARVEST_MATURE_MS * 0.4));
          p.lastWateredAt = nowMs - 26 * 3600 * 1000;
          p.lastUpdatedAt = nowMs;
        } else if (cmd === "farm-dead") {
          p.growthMs = Math.min(HARVEST_MATURE_MS * 0.65, Math.max(p.growthMs, HARVEST_MATURE_MS * 0.4));
          p.lastWateredAt = nowMs - 52 * 3600 * 1000;
          p.lastUpdatedAt = nowMs;
        } else if (cmd === "farm-ripe") {
          p.growthMs = HARVEST_MATURE_MS;
          p.lastWateredAt = nowMs;
          p.lastUpdatedAt = nowMs;
        }
      });
      updateFarmPlots(nowMs);
      saveState();
      setActiveEnv(1, "farm");
      const msgMap = {
        "farm-wilt": "🥀 [Dev] Đã tua >24h không tưới: Cây chuyển sang trạng thái Héo!",
        "farm-dead": "💀 [Dev] Đã tua >48h không tưới: Cây đã Chết! Hãy bấm Hồi (15 câu).",
        "farm-ripe": "🌾 [Dev] Đã tua đủ 7 ngày chăm sóc: Cây Chín rộ sẵn sàng thu hoạch Vàng!"
      };
      showToast(msgMap[cmd], 4200);
    } else if (cmd === "add-gold") {
      state.gold += 500;
      saveState();
      showToast("🪙 [Dev] Đã cộng +500 Vàng vào Kho Vàng!");
    } else if (cmd === "trigger-2027") {
      checkAndTrigger2027Event(getEffectiveNowMs(), true);
    } else if (cmd === "reset-2027") {
      renderer.cutscene.active = false;
      state.treeChopped = false;
      state.treeChoppedAt = null;
      devOverrides.fixedHour = null;
      saveState();
      setActiveEnv(1, "tree");
      showToast("🌱 [Dev] Đã khôi phục Cây Cổ Thụ trở lại trạng thái bình thường trước 12/01/2027.");
    } else if (cmd === "open-memory") {
      openMemoryModal();
    } else if (cmd === "hard-reset") {
      if (window.confirm("Bạn có chắc muốn xóa toàn bộ dữ liệu lưu để bắt đầu lại từ đầu?")) {
        localStorage.removeItem(STORAGE_KEY);
        state = createDefaultState();
        devOverrides.dayOffset = 0;
        devOverrides.fixedHour = null;
        devOverrides.forcedWeather = null;
        devOverrides.forcePreviewScene = false;
        renderer.cutscene.active = false;
        setActiveEnv(1, "tree");
        fetchBacNinhWeather(true);
        showToast("🗑️ Đã đặt lại toàn bộ dữ liệu game về mặc định.");
      }
    }

    refreshAllUI();
  });

  // ===========================================================================
  // CẦU NỐI ĐỒNG BỘ VỚI BIOVALLEY: TRANG TRẠI SỰ SỐNG
  // ===========================================================================
  let bioValleyOpen = false;

  window.BongCayBridge = {
    getGold() {
      return state.gold;
    },
    addGold(amount) {
      state.gold = Math.max(0, state.gold + Math.round(amount || 0));
      saveState();
      refreshAllUI();
      return state.gold;
    },
    isSoundEnabled() {
      return !!state.soundEnabled;
    },
    setSoundEnabled(flag) {
      state.soundEnabled = !!flag;
      audio.setEnabled(state.soundEnabled);
      saveState();
      refreshAllUI();
    },
    isBioValleyOpen() {
      return bioValleyOpen;
    },
    setBioValleyOpen(flag) {
      bioValleyOpen = !!flag;
      const appEl = document.getElementById("biovalley-app");
      appEl.classList.toggle("hidden", !bioValleyOpen);
      if (bioValleyOpen) {
        audio.fadeOutAmbience();
      } else {
        renderer.resize();
        refreshAllUI();
      }
    }
  };

  function runInAppSelfTest() {
    const outEl = document.getElementById("dev-selftest-result");
    const bank = window.QUESTION_BANK || [];
    const notesObj = window.FARM_KNOWLEDGE_NOTES || {};

    const uniqueIds = new Set(bank.map((q) => q.id));
    const invalidAnswers = [];
    const latexArtifacts = [];

    bank.forEach((q) => {
      if (q.format === "mcq") {
        if (!Array.isArray(q.options) || q.options.length !== 4 || typeof q.correctIndex !== "number" || q.correctIndex < 0 || q.correctIndex > 3) {
          invalidAnswers.push(q.id);
        }
      } else if (q.format === "tf") {
        if (!Array.isArray(q.options) || q.options.length !== 2 || typeof q.correctIndex !== "number" || q.correctIndex < 0 || q.correctIndex > 1) {
          invalidAnswers.push(q.id);
        }
      } else if (q.format === "tf4") {
        if (!Array.isArray(q.statements) || q.statements.length !== 4 || q.statements.some((s) => typeof s.isTrue !== "boolean")) {
          invalidAnswers.push(q.id);
        }
      } else if (q.format === "short_calc") {
        if (!q.numericAnswer || String(q.numericAnswer).trim() === "") {
          invalidAnswers.push(q.id);
        }
      } else {
        invalidAnswers.push(q.id);
      }
      const blob = JSON.stringify(q);
      if (blob.includes("$") || blob.includes("\\text")) latexArtifacts.push(q.id);
    });

    const noteCounts = {
      plant: Array.isArray(notesObj.plant) ? notesObj.plant.length : 0,
      animal: Array.isArray(notesObj.animal) ? notesObj.animal.length : 0,
      mol_gene: Array.isArray(notesObj.mol_gene) ? notesObj.mol_gene.length : 0,
      chrom_pop: Array.isArray(notesObj.chrom_pop) ? notesObj.chrom_pop.length : 0
    };
    const totalNotes = noteCounts.plant + noteCounts.animal + noteCounts.mol_gene + noteCounts.chrom_pop;
    Object.values(notesObj).forEach((arr) => {
      if (Array.isArray(arr)) {
        arr.forEach((n) => {
          const blob = JSON.stringify(n);
          if (blob.includes("$") || blob.includes("\\text")) latexArtifacts.push(n.id);
        });
      }
    });

    // Strict No-Repeat 635-pick stress test
    const pickedIds = [];
    let nullTailCount = 0;
    const pickedSet = new Set();
    let repeats = 0;
    for (let i = 0; i < 635; i++) {
      const q = window.QuestionRouter ? window.QuestionRouter.pick({}, pickedIds, []) : null;
      if (!q) {
        nullTailCount++;
      } else {
        if (pickedSet.has(q.id)) repeats++;
        pickedSet.add(q.id);
        pickedIds.push(q.id);
      }
    }

    const noOverflow = document.documentElement.scrollWidth <= window.innerWidth;
    const passed =
      bank.length === 631 &&
      uniqueIds.size === 631 &&
      invalidAnswers.length === 0 &&
      latexArtifacts.length === 0 &&
      noteCounts.plant === 10 &&
      noteCounts.animal === 20 &&
      noteCounts.mol_gene === 20 &&
      noteCounts.chrom_pop === 20 &&
      totalNotes === 70 &&
      pickedSet.size === 631 &&
      repeats === 0 &&
      nullTailCount === 4 &&
      noOverflow;

    if (outEl) {
      outEl.classList.remove("hidden");
      outEl.innerHTML =
        `<strong>${passed ? "✅ PASS" : "❌ FAIL"}</strong> • Bank: ${bank.length}/631 (${uniqueIds.size} unique) • ` +
        `Invalid: ${invalidAnswers.length} • Artifacts: ${latexArtifacts.length} • ` +
        `Notes: ${totalNotes} (${noteCounts.plant}+${noteCounts.animal}+${noteCounts.mol_gene}+${noteCounts.chrom_pop}) • ` +
        `635-pick No-Repeat: ${pickedSet.size} unique, ${repeats} repeats, ${nullTailCount} nulls • ` +
        `Overflow: ${noOverflow ? "0px OK" : `${document.documentElement.scrollWidth}>${window.innerWidth}`}`;
    }
    showToast(passed ? "✅ Self-test PASS: 631/631 câu No-Repeat & 70 ghi chú chuẩn!" : "❌ Self-test phát hiện lỗi — xem chi tiết trong Dev!", 4000);
    return passed;
  }

  document.querySelectorAll("[data-open-biovalley]").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.playClick();
      const zone = btn.dataset.openBiovalley || "hydro";
      if (window.BioValleyApp && typeof window.BioValleyApp.open === "function") {
        window.BioValleyApp.open(zone);
      } else {
        window.BongCayBridge.setBioValleyOpen(true);
      }
    });
  });

  // ===========================================================================
  // KHỞI ĐỘNG & VÒNG LẶP CHÍNH 60FPS
  // ===========================================================================
  const bootNowMs = getEffectiveNowMs();
  const bootParts = getEffectiveNowParts();
  syncOnlineStreak(bootParts, true);
  checkMidnightRollover(bootParts, true);
  updateFarmPlots(bootNowMs);
  checkAndTrigger2027Event(bootNowMs, false);
  setActiveEnv(1, "tree");
  fetchBacNinhWeather(false);

  let lastFrameMs = performance.now();
  let uiSyncAccum = 0;
  let weatherSyncAccum = 0;

  function mainLoop(nowPerf) {
    const dt = Math.min(0.05, Math.max(0.001, (nowPerf - lastFrameMs) / 1000));
    lastFrameMs = nowPerf;

    const effNowMs = getEffectiveNowMs();
    const effParts = getEffectiveNowParts();
    const hour = getEffectiveHourFloat(effParts);
    const weather = getActiveWeather();

    uiSyncAccum += dt;
    if (uiSyncAccum >= 1.0) {
      uiSyncAccum = 0;
      checkMidnightRollover(effParts, false);
      updateFarmPlots(effNowMs);
      checkAndTrigger2027Event(effNowMs, false);
      refreshAllUI();
    }

    weatherSyncAccum += dt;
    if (weatherSyncAccum >= 1800) {
      weatherSyncAccum = 0;
      fetchBacNinhWeather(false);
    }

    if (!bioValleyOpen) {
      audio.updateAmbience({
        weather,
        hour,
        treeLevel: state.tree.level,
        treeChopped: state.treeChopped,
        activePage
      });

      if (barnSceneOpen && barnRenderer) {
        barnRenderer.render(dt, {
          hour,
          weather,
          treeLevel: state.tree.level,
          treeChopped: state.treeChopped,
          harvestInventory: state.harvestInventory,
          adoptedPets: state.adoptedPets,
          clinicTotal: state.answerHistory.filter((h) => h.section === "clinic").length
        });
      } else if (activeEnvIndex === 0 && clinicRenderer) {
        clinicRenderer.render(dt, {
          hour,
          diaryCount: (state.clinicDiaryNotes || []).length
        });
      } else if (activeEnvIndex === 1) {
        renderer.render(dt, {
          hour,
          weather,
          treeLevel: state.tree.level,
          treeChopped: state.treeChopped,
          plots: state.plots,
          dailyEvents: state.todaySchedule,
          forcePreviewScene: devOverrides.forcePreviewScene,
          viewMode: mainViewMode
        });
      }
    }

    requestAnimationFrame(mainLoop);
  }

  requestAnimationFrame(mainLoop);
})();
