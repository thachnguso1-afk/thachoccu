/**
 * HỆ THỐNG TỔNG HỢP & ĐỊNH TUYẾN NGÂN HÀNG 631+ CÂU HỎI HSG SINH HỌC THPT (BẮC NINH 2026–2027)
 * Kết hợp:
 *  - window.QUESTION_BANK_MCQ         (200 câu Trắc nghiệm 4 lựa chọn: Câu 001–200)
 *  - window.QUESTION_BANK_TF          (100 câu Đúng / Sai 1 ý: Câu 201–300)
 *  - window.QUESTION_BANK_EXTRA       (331 câu từ 4 bộ đề HSG mới: 151 MCQ + 90 Đ/S 4 ý + 90 Trả lời ngắn)
 *  - window.QUESTION_BANK_WRITTEN     (200 câu Trả lời ngắn & Tự luận gốc)
 *  - window.QUESTION_BANK_EXTRA_ESSAY (90 câu Tự luận HSG bổ sung)
 * Cung cấp:
 *  - window.CHAPTER_META, window.DIFFICULTY_META, window.FORMAT_META, window.BARN_CORNERS
 *  - window.QUESTION_BANK (631 câu chấm tự động: mcq, tf, tf4, short_calc)
 *  - window.ALL_QUESTIONS / window.ALL_500_QUESTIONS
 *  - window.QuestionRouter (Strict No-Repeat: mỗi câu hỏi chỉ xuất hiện duy nhất 1 lần)
 */
(function () {
  window.CHAPTER_META = {
    thuc_vat: {
      id: "thuc_vat",
      number: 1,
      name: "Chương 1. Thực Vật",
      shortName: "Ch.1 Thực Vật",
      grade: "11",
      icon: "🌿"
    },
    dong_vat: {
      id: "dong_vat",
      number: 2,
      name: "Chương 2. Động Vật",
      shortName: "Ch.2 Động Vật",
      grade: "11",
      icon: "🐾"
    },
    phan_bon: {
      id: "phan_bon",
      number: 3,
      name: "Chương 3. Phân Bón & Nông Nghiệp Sạch",
      shortName: "Ch.3 Nông Nghiệp Sạch",
      grade: "11",
      icon: "🌾"
    },
    di_truyen: {
      id: "di_truyen",
      number: 4,
      name: "Chương 4. Con Người & Di Truyền Học",
      shortName: "Ch.4 Di Truyền Học",
      grade: "12",
      icon: "🧬"
    }
  };

  window.BARN_CORNERS = {
    plant: {
      id: "plant",
      icon: "🌾",
      title: "Góc Nông Sản & Thực Vật",
      crateLabel: "Thùng Nông Sản Thu Hoạch",
      subtitle: "Nước, khoáng, quang hợp C3/C4/CAM, hô hấp & phân bón sạch",
      accentColor: "#3b7a45"
    },
    animal: {
      id: "animal",
      icon: "🐾",
      title: "Góc Vườn Thú & Động Vật",
      crateLabel: "Chuồng Thú & Sinh Lý Động Vật",
      subtitle: "Tiêu hóa, hô hấp, tuần hoàn, miễn dịch, bài tiết & cân bằng nội môi",
      accentColor: "#b85a35"
    },
    mol_gene: {
      id: "mol_gene",
      icon: "🪟",
      title: "Cửa Sổ Cây & DT Phân Tử",
      crateLabel: "Khung Cửa Nhìn Ra Cây Cổ Thụ",
      subtitle: "DNA, phiên mã, dịch mã, Operon Lac, đột biến & công nghệ gene",
      accentColor: "#2f6e8c"
    },
    chrom_pop: {
      id: "chrom_pop",
      icon: "📖",
      title: "Sổ Bệnh Viện & Di Truyền Người",
      crateLabel: "Sổ Lịch Sử Khám Bệnh",
      subtitle: "Lịch sử khám bệnh, Mendel, Morgan, ĐB NST, Hardy–Weinberg & phả hệ",
      accentColor: "#7e4a8c"
    }
  };

  window.DIFFICULTY_META = {
    "Vận dụng": {
      label: "Vận dụng",
      cssClass: "diff-vd",
      goldReward: 10
    },
    "HSG": {
      label: "HSG",
      cssClass: "diff-hsg",
      goldReward: 15
    },
    "HSG tỉnh": {
      label: "HSG tỉnh",
      cssClass: "diff-hsgt",
      goldReward: 25
    }
  };

  window.FORMAT_META = {
    mcq: { label: "Trắc nghiệm", shortLabel: "4 lựa chọn" },
    tf: { label: "Đúng / Sai", shortLabel: "Đúng/Sai" },
    tf4: { label: "Đúng/Sai 4 ý", shortLabel: "Đ/S 4 ý" },
    short_calc: { label: "Trả lời ngắn", shortLabel: "Tính toán" },
    short: { label: "Trả lời ngắn", shortLabel: "Ngắn/Tính toán" },
    essay: { label: "Tự luận HSG", shortLabel: "Tự luận" }
  };

  var MOL_DOMAINS = new Set(["mol_dna_rna_trans", "gene_regulation", "gene_mutation", "gene_tech_molbio"]);

  function inferBarnCorner(q) {
    if (q.barnCorner && window.BARN_CORNERS[q.barnCorner]) return q.barnCorner;
    if (q.chapter === "dong_vat") return "animal";
    if (q.chapter === "di_truyen") {
      return MOL_DOMAINS.has(q.domain) ? "mol_gene" : "chrom_pop";
    }
    return "plant";
  }

  function normalizeQuestion(q) {
    if (!q || typeof q !== "object") return q;
    q.barnCorner = inferBarnCorner(q);
    if (!q.code) q.code = q.id || ("Câu " + (q.num || ""));
    return q;
  }

  var mcq = Array.isArray(window.QUESTION_BANK_MCQ) ? window.QUESTION_BANK_MCQ : [];
  var tf = Array.isArray(window.QUESTION_BANK_TF) ? window.QUESTION_BANK_TF : [];
  var extra = Array.isArray(window.QUESTION_BANK_EXTRA) ? window.QUESTION_BANK_EXTRA : [];
  var written = Array.isArray(window.QUESTION_BANK_WRITTEN) ? window.QUESTION_BANK_WRITTEN : [];
  var extraEssay = Array.isArray(window.QUESTION_BANK_EXTRA_ESSAY) ? window.QUESTION_BANK_EXTRA_ESSAY : [];

  window.QUESTION_BANK = mcq.concat(tf, extra).map(normalizeQuestion);
  window.ALL_QUESTIONS = window.QUESTION_BANK
    .concat(written.map(normalizeQuestion), extraEssay.map(normalizeQuestion))
    .slice()
    .sort(function (a, b) { return (a.num || 0) - (b.num || 0); });
  window.ALL_500_QUESTIONS = window.ALL_QUESTIONS;

  var PLAYABLE_FORMATS = ["mcq", "tf", "tf4", "short_calc"];

  function filterQuestions(spec) {
    var s = spec || {};
    var pool = s.includeWritten === true ? window.ALL_QUESTIONS : window.QUESTION_BANK;
    var exSet = s.excludeSet instanceof Set
      ? s.excludeSet
      : new Set(Array.isArray(s.excludeIds) ? s.excludeIds : []);

    return pool.filter(function (q) {
      if (exSet.has(q.id)) return false;
      if (s.formats && s.formats.length > 0 && s.formats.indexOf(q.format) === -1) return false;
      if (s.chapters && s.chapters.length > 0 && s.chapters.indexOf(q.chapter) === -1) return false;
      if (s.domains && s.domains.length > 0 && s.domains.indexOf(q.domain) === -1) return false;
      if (s.difficulties && s.difficulties.length > 0 && s.difficulties.indexOf(q.difficulty) === -1) return false;
      if (s.barnCorner && q.barnCorner !== s.barnCorner) return false;
      if (s.topic && String(q.topic) !== String(s.topic)) return false;
      if (s.keywords && s.keywords.length > 0) {
        var hay = (
          (q.question || "") + " " +
          (q.category || "") + " " +
          (q.explanation || "")
        ).toLowerCase();
        var matched = s.keywords.some(function (kw) {
          return hay.indexOf(String(kw).toLowerCase()) !== -1;
        });
        if (!matched) return false;
      }
      return true;
    });
  }

  function pickRandom(candidates) {
    if (!candidates || candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  /**
   * STRICT NO-REPEAT PICKER:
   * Mọi ID trong usedIds và sessionExcludeIds bị loại tuyệt đối ở tất cả các tầng.
   * Khi hết sạch 631/631 câu hỏi chưa làm, trả về null (không bao giờ lặp lại câu cũ).
   */
  function pick(spec, usedIds, sessionExcludeIds) {
    var s = Object.assign({}, spec || {});
    var forbidden = new Set();
    if (Array.isArray(usedIds)) {
      usedIds.forEach(function (id) { forbidden.add(id); });
    } else if (usedIds instanceof Set) {
      usedIds.forEach(function (id) { forbidden.add(id); });
    }
    if (Array.isArray(sessionExcludeIds)) {
      sessionExcludeIds.forEach(function (id) { forbidden.add(id); });
    }

    var formats = s.formats && s.formats.length ? s.formats : PLAYABLE_FORMATS;

    // Tầng 0 (nếu có keywords đặc thù loài): chapters + domains + keywords + formats
    if (s.keywords && s.keywords.length > 0) {
      var kwCands = filterQuestions({
        chapters: s.chapters,
        domains: s.domains,
        difficulties: s.difficulties,
        formats: formats,
        topic: s.topic,
        keywords: s.keywords,
        excludeSet: forbidden
      });
      if (kwCands.length > 0) return pickRandom(kwCands);
    }

    // Tầng 1: Khớp chính xác chapters + domains + difficulties + formats
    var cands = filterQuestions({
      chapters: s.chapters,
      domains: s.domains,
      difficulties: s.difficulties,
      formats: formats,
      topic: s.topic,
      excludeSet: forbidden
    });
    if (cands.length > 0) return pickRandom(cands);

    // Tầng 2: Nới lỏng độ khó, giữ nguyên chapters + domains + formats
    if (s.difficulties && s.difficulties.length > 0) {
      cands = filterQuestions({
        chapters: s.chapters,
        domains: s.domains,
        formats: formats,
        topic: s.topic,
        excludeSet: forbidden
      });
      if (cands.length > 0) return pickRandom(cands);
    }

    // Tầng 3: Nới lỏng domains, giữ nguyên chapters + formats
    if (s.domains && s.domains.length > 0) {
      cands = filterQuestions({
        chapters: s.chapters,
        difficulties: s.difficulties,
        formats: formats,
        topic: s.topic,
        excludeSet: forbidden
      });
      if (cands.length > 0) return pickRandom(cands);

      cands = filterQuestions({
        chapters: s.chapters,
        formats: formats,
        topic: s.topic,
        excludeSet: forbidden
      });
      if (cands.length > 0) return pickRandom(cands);
    }

    // Tầng 4: Giữ đúng chương, mở rộng toàn bộ 4 định dạng chấm tự động
    if (s.chapters && s.chapters.length > 0) {
      cands = filterQuestions({
        chapters: s.chapters,
        formats: PLAYABLE_FORMATS,
        excludeSet: forbidden
      });
      if (cands.length > 0) return pickRandom(cands);
    }

    // Tầng 5: Bất kỳ câu chưa trả lời nào còn lại trong toàn bộ 631 câu
    cands = filterQuestions({
      formats: PLAYABLE_FORMATS,
      excludeSet: forbidden
    });
    if (cands.length > 0) return pickRandom(cands);

    // Đã hoàn thành 100% ngân hàng câu hỏi — không lặp lại
    return null;
  }

  function getTreeSpec(level) {
    var lv = Number(level) || 1;
    if (lv <= 5) {
      return {
        chapters: ["thuc_vat", "phan_bon"],
        difficulties: ["Vận dụng"],
        formats: PLAYABLE_FORMATS,
        label: "Cấp 1–5 • Vận dụng (Thực Vật)"
      };
    }
    if (lv <= 10) {
      return {
        chapters: ["thuc_vat", "phan_bon"],
        difficulties: Math.random() < 0.45 ? ["Vận dụng"] : ["HSG"],
        formats: PLAYABLE_FORMATS,
        label: "Cấp 6–10 • Vận dụng / HSG"
      };
    }
    if (lv <= 15) {
      return {
        chapters: [Math.random() < 0.6 ? "thuc_vat" : "di_truyen"],
        difficulties: ["HSG"],
        formats: PLAYABLE_FORMATS,
        label: "Cấp 11–15 • HSG (Thực Vật & Di Truyền)"
      };
    }
    if (lv <= 20) {
      return {
        chapters: [Math.random() < 0.5 ? "thuc_vat" : "di_truyen"],
        difficulties: Math.random() < 0.45 ? ["HSG tỉnh"] : ["HSG"],
        formats: PLAYABLE_FORMATS,
        label: "Cấp 16–20 • HSG / HSG tỉnh"
      };
    }
    return {
      chapters: ["thuc_vat", "di_truyen", "phan_bon", "dong_vat"],
      difficulties: Math.random() < 0.7 ? ["HSG tỉnh"] : ["HSG"],
      formats: PLAYABLE_FORMATS,
      label: "Cấp 21–30 • Tổng hợp HSG"
    };
  }

  function getSeedSpec(seedId, stepIdx) {
    var step = Number(stepIdx) || 1;
    var farmFormats = ["mcq", "tf", "tf4", "short_calc"];
    if (seedId === "bokchoy") {
      return {
        chapters: ["phan_bon", "thuc_vat"],
        domains: ["fertilizer_clean_ag", "water_mineral"],
        difficulties: ["Vận dụng"],
        formats: farmFormats
      };
    }
    if (seedId === "carrot") {
      return {
        chapters: ["phan_bon", "thuc_vat"],
        domains: ["fertilizer_clean_ag", "water_mineral", "plant_respiration"],
        difficulties: step === 1 ? ["Vận dụng"] : ["HSG"],
        formats: farmFormats
      };
    }
    if (seedId === "rice") {
      return {
        chapters: ["phan_bon", "thuc_vat"],
        domains: ["fertilizer_clean_ag", "photosynthesis", "water_mineral"],
        difficulties: ["HSG"],
        formats: farmFormats
      };
    }
    if (seedId === "corn") {
      return {
        chapters: ["thuc_vat", "phan_bon"],
        domains: ["photosynthesis", "fertilizer_clean_ag"],
        difficulties: step < 3 ? ["HSG"] : ["HSG tỉnh"],
        formats: farmFormats
      };
    }
    return {
      chapters: ["phan_bon", "di_truyen", "thuc_vat"],
      domains: ["fertilizer_clean_ag", "gene_env_breeding", "chromosome_mut", "gene_tech_molbio", "photosynthesis"],
      difficulties: step < 3 ? ["HSG"] : ["HSG tỉnh"],
      formats: farmFormats
    };
  }

  function getWaterSpec(isWilted) {
    if (isWilted) {
      return {
        chapters: ["phan_bon", "thuc_vat"],
        domains: ["water_mineral", "fertilizer_clean_ag"],
        difficulties: ["HSG", "HSG tỉnh"],
        formats: PLAYABLE_FORMATS
      };
    }
    return {
      chapters: ["phan_bon", "thuc_vat"],
      domains: ["fertilizer_clean_ag", "water_mineral"],
      difficulties: ["Vận dụng", "HSG"],
      formats: PLAYABLE_FORMATS
    };
  }

  function getReviveSpec(stepIdx) {
    var step = Number(stepIdx) || 1;
    var diff = step <= 4 ? ["Vận dụng"] : step <= 10 ? ["HSG"] : ["HSG tỉnh"];
    return {
      chapters: ["phan_bon", "thuc_vat"],
      difficulties: diff,
      formats: PLAYABLE_FORMATS
    };
  }

  var PRACTICE_ROOMS = {
    clinic_cardio_resp: {
      title: "❤️‍🩹 Tim Mạch, Hô Hấp & Huyết Áp",
      chapters: ["dong_vat"],
      domains: ["animal_circulation", "animal_respiration", "animal_health"],
      formats: PLAYABLE_FORMATS
    },
    clinic_renal_digest: {
      title: "🧪 Đường Huyết, Thận & Tiêu Hóa",
      chapters: ["dong_vat"],
      domains: ["animal_homeostasis", "animal_digestion"],
      formats: PLAYABLE_FORMATS
    },
    clinic_immune: {
      title: "🛡️ Miễn Dịch & Tiêm Chủng",
      chapters: ["dong_vat"],
      domains: ["animal_immunity"],
      formats: PLAYABLE_FORMATS
    },
    clinic_genetics: {
      title: "🧬 Tư Vấn Di Truyền, Phả Hệ & Công Nghệ Gene",
      chapters: ["di_truyen"],
      domains: ["human_genetics", "sex_inheritance", "population_genetics", "gene_tech_molbio"],
      formats: PLAYABLE_FORMATS
    },
    pet_dog_digest: {
      title: "🐕 Chó Cỏ Vàng • Dinh Dưỡng & Tiêu Hóa Động Vật",
      chapters: ["dong_vat"],
      domains: ["animal_digestion", "animal_health"],
      formats: PLAYABLE_FORMATS
    },
    pet_cat_mendel_morgan: {
      title: "🐈 Mèo Tam Thể • Di Truyền NST, Mendel, Morgan & Giới Tính",
      chapters: ["di_truyen"],
      domains: ["sex_inheritance", "mendel_prob", "morgan_linkage", "chromosome_mut", "extranuclear"],
      formats: PLAYABLE_FORMATS
    },
    pet_bird_resp_circ: {
      title: "🐦 Chim Sẻ Đồng • Hô Hấp & Tuần Hoàn Động Vật",
      chapters: ["dong_vat"],
      domains: ["animal_respiration", "animal_circulation"],
      formats: PLAYABLE_FORMATS
    },
    pet_turtle_mol_pop: {
      title: "🐢 Rùa Ao Làng • Di Truyền Phân Tử, Quần Thể & Chọn Giống",
      chapters: ["di_truyen"],
      domains: ["mol_dna_rna_trans", "gene_regulation", "gene_mutation", "gene_env_breeding", "population_genetics"],
      formats: PLAYABLE_FORMATS
    },
    bv_hydro: {
      title: "💧 BioValley Thủy Canh • Phân Bón & Nước Khoáng",
      chapters: ["phan_bon", "thuc_vat"],
      domains: ["fertilizer_clean_ag", "water_mineral"],
      formats: PLAYABLE_FORMATS
    },
    bv_animal: {
      title: "🐑 BioValley Chăn Nuôi • Sinh Lý Động Vật Toàn Chương 2",
      chapters: ["dong_vat"],
      domains: ["animal_digestion", "animal_respiration", "animal_circulation", "animal_immunity", "animal_homeostasis", "animal_health"],
      formats: PLAYABLE_FORMATS
    },
    bv_lab_cross: {
      title: "🌸 Lab Lai Tạo • Mendel, Morgan & Ngoài Nhân",
      chapters: ["di_truyen"],
      domains: ["mendel_prob", "morgan_linkage", "extranuclear", "sex_inheritance"],
      formats: PLAYABLE_FORMATS
    },
    bv_lab_operon: {
      title: "🦠 Lab Operon Lac • Di Truyền Phân Tử & Điều Hòa Gene",
      chapters: ["di_truyen"],
      domains: ["gene_regulation", "mol_dna_rna_trans"],
      formats: PLAYABLE_FORMATS
    },
    bv_lab_mutation: {
      title: "🍉 Lab Đột Biến • Đột Biến Gene, NST & Môi Trường",
      chapters: ["di_truyen"],
      domains: ["chromosome_mut", "gene_mutation", "gene_env_breeding"],
      formats: PLAYABLE_FORMATS
    },
    bv_lab_genetech: {
      title: "🧬 Lab Công Nghệ Gene • DNA Tái Tổ Hợp, H-W & Phả Hệ",
      chapters: ["di_truyen"],
      domains: ["gene_tech_molbio", "population_genetics", "human_genetics"],
      formats: PLAYABLE_FORMATS
    }
  };

  var PET_CATEGORY_SPECS = {
    dog: {
      anatomy: {
        title: "🦴 Cấu tạo & Sinh lý Chó Cỏ Vàng",
        chapters: ["dong_vat"],
        domains: ["animal_digestion", "animal_circulation", "animal_respiration"],
        keywords: ["thú", "chó", "ăn thịt", "dạ dày", "ruột", "răng", "tim 4 ngăn", "hằng nhiệt", "tiêu hóa"],
        formats: PLAYABLE_FORMATS
      },
      disease: {
        title: "🩺 Bệnh lý & Miễn dịch ở Chó",
        chapters: ["dong_vat"],
        domains: ["animal_immunity", "animal_health", "animal_homeostasis"],
        keywords: ["bệnh", "miễn dịch", "vaccine", "kháng thể", "thận", "vi khuẩn", "stress", "viêm"],
        formats: PLAYABLE_FORMATS
      },
      genetics: {
        title: "🧬 Di truyền & Chọn giống Chó",
        chapters: ["di_truyen"],
        domains: ["gene_env_breeding", "mendel_prob", "population_genetics", "gene_mutation"],
        keywords: ["thú", "động vật", "chọn giống", "ưu thế lai", "lai", "quần thể", "đột biến"],
        formats: PLAYABLE_FORMATS
      }
    },
    cat: {
      anatomy: {
        title: "🦴 Cấu tạo & Sinh lý Mèo Tam Thể",
        chapters: ["dong_vat"],
        domains: ["animal_circulation", "animal_digestion", "animal_homeostasis"],
        keywords: ["thú", "ăn thịt", "tim", "máu", "tuần hoàn", "thận", "tiêu hóa", "hô hấp"],
        formats: PLAYABLE_FORMATS
      },
      disease: {
        title: "🩺 Bệnh lý & Nội môi ở Mèo",
        chapters: ["dong_vat"],
        domains: ["animal_immunity", "animal_health", "animal_homeostasis"],
        keywords: ["miễn dịch", "bệnh", "vaccine", "vi khuẩn", "virus", "kháng thể", "huyết áp"],
        formats: PLAYABLE_FORMATS
      },
      genetics: {
        title: "🧬 Di truyền NST X & Lông Tam Thể",
        chapters: ["di_truyen"],
        domains: ["sex_inheritance", "morgan_linkage", "mendel_prob", "chromosome_mut"],
        keywords: ["nst x", "giới tính", "tam thể", "liên kết", "hoán vị", "ruồi", "mendel", "morgan", "lông"],
        formats: PLAYABLE_FORMATS
      }
    },
    bird: {
      anatomy: {
        title: "🦴 Cấu tạo Túi Khí & Tim 4 ngăn Chim Sẻ",
        chapters: ["dong_vat"],
        domains: ["animal_respiration", "animal_circulation"],
        keywords: ["chim", "túi khí", "ống khí", "phổi", "tim 4 ngăn", "hằng nhiệt", "bay", "hemoglobin"],
        formats: PLAYABLE_FORMATS
      },
      disease: {
        title: "🩺 Bệnh lý & Bài tiết Acid Uric ở Chim",
        chapters: ["dong_vat"],
        domains: ["animal_immunity", "animal_health", "animal_homeostasis"],
        keywords: ["uric", "chim", "miễn dịch", "vaccine", "bệnh", "hô hấp", "máu", "bài tiết"],
        formats: PLAYABLE_FORMATS
      },
      genetics: {
        title: "🧬 Di truyền ZZ/ZW & Chọn giống Chim",
        chapters: ["di_truyen"],
        domains: ["sex_inheritance", "gene_env_breeding", "population_genetics", "extranuclear"],
        keywords: ["chim", "gà", "zz", "zw", "giới tính", "lông", "quần thể", "chọn giống"],
        formats: PLAYABLE_FORMATS
      }
    },
    turtle: {
      anatomy: {
        title: "🦴 Cấu tạo Tim 3 ngăn & Biến nhiệt ở Rùa",
        chapters: ["dong_vat"],
        domains: ["animal_circulation", "animal_respiration", "animal_homeostasis"],
        keywords: ["bò sát", "rùa", "lưỡng cư", "tim 3 ngăn", "biến nhiệt", "uric", "máu pha", "phổi", "bài tiết"],
        formats: PLAYABLE_FORMATS
      },
      disease: {
        title: "🩺 Thẩm thấu, Thận & Sức khỏe Rùa",
        chapters: ["dong_vat"],
        domains: ["animal_homeostasis", "animal_immunity", "animal_health"],
        keywords: ["áp suất thẩm thấu", "nước tiểu", "thận", "bài tiết", "nội môi", "miễn dịch", "bệnh"],
        formats: PLAYABLE_FORMATS
      },
      genetics: {
        title: "🧬 Di truyền, Môi trường & Tiến hóa Rùa",
        chapters: ["di_truyen"],
        domains: ["gene_env_breeding", "mol_dna_rna_trans", "gene_regulation", "population_genetics"],
        keywords: ["nhiệt độ", "mức phản ứng", "thường biến", "môi trường", "dna", "operon", "quần thể"],
        formats: PLAYABLE_FORMATS
      }
    }
  };

  function getPetCategorySpec(petId, categoryKey) {
    var byPet = PET_CATEGORY_SPECS[petId];
    if (byPet && byPet[categoryKey]) return byPet[categoryKey];
    return PRACTICE_ROOMS.pet_dog_digest;
  }

  function getPetCategoryUnusedCount(petId, categoryKey, usedIds) {
    var spec = getPetCategorySpec(petId, categoryKey);
    return filterQuestions({
      chapters: spec.chapters,
      domains: spec.domains,
      formats: PLAYABLE_FORMATS,
      excludeIds: usedIds || []
    }).length;
  }

  function getRoomCount(roomKey, includeWritten) {
    var room = PRACTICE_ROOMS[roomKey];
    if (!room) return 0;
    return filterQuestions({
      chapters: room.chapters,
      domains: room.domains,
      includeWritten: includeWritten === true
    }).length;
  }

  function getRoomUnusedCount(roomKey, usedIds) {
    var room = PRACTICE_ROOMS[roomKey];
    if (!room) return 0;
    return filterQuestions({
      chapters: room.chapters,
      domains: room.domains,
      formats: PLAYABLE_FORMATS,
      excludeIds: usedIds || []
    }).length;
  }

  function getUnusedCount(usedIds) {
    var usedSet = usedIds instanceof Set ? usedIds : new Set(Array.isArray(usedIds) ? usedIds : []);
    return window.QUESTION_BANK.filter(function (q) { return !usedSet.has(q.id); }).length;
  }

  function getCornerCounts() {
    var counts = { plant: 0, animal: 0, mol_gene: 0, chrom_pop: 0 };
    window.QUESTION_BANK.forEach(function (q) {
      if (counts[q.barnCorner] !== undefined) counts[q.barnCorner]++;
    });
    return counts;
  }

  function getStats() {
    var byChapter = { thuc_vat: 0, dong_vat: 0, phan_bon: 0, di_truyen: 0 };
    var byFormat = { mcq: 0, tf: 0, tf4: 0, short_calc: 0, short: 0, essay: 0 };
    var byDiff = { "Vận dụng": 0, "HSG": 0, "HSG tỉnh": 0 };

    window.ALL_QUESTIONS.forEach(function (q) {
      if (byChapter[q.chapter] !== undefined) byChapter[q.chapter]++;
      if (byFormat[q.format] !== undefined) byFormat[q.format]++;
      if (byDiff[q.difficulty] !== undefined) byDiff[q.difficulty]++;
    });

    return {
      total: window.ALL_QUESTIONS.length,
      autoGradable: window.QUESTION_BANK.length,
      byChapter: byChapter,
      byFormat: byFormat,
      byDiff: byDiff
    };
  }

  window.QuestionRouter = {
    PRACTICE_ROOMS: PRACTICE_ROOMS,
    PLAYABLE_FORMATS: PLAYABLE_FORMATS,
    filter: filterQuestions,
    pick: pick,
    getTreeSpec: getTreeSpec,
    getSeedSpec: getSeedSpec,
    getWaterSpec: getWaterSpec,
    getReviveSpec: getReviveSpec,
    getRoomCount: getRoomCount,
    getRoomUnusedCount: getRoomUnusedCount,
    getPetCategorySpec: getPetCategorySpec,
    getPetCategoryUnusedCount: getPetCategoryUnusedCount,
    getUnusedCount: getUnusedCount,
    getCornerCounts: getCornerCounts,
    getStats: getStats
  };
})();
