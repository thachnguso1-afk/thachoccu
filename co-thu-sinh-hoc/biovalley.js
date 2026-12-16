/**
 * BIOVALLEY: TRANG TRẠI SỰ SỐNG — ENGINE MÔ PHỎNG COZY SINH HỌC 60FPS
 * - Phong cách Diegetic Cozy Simulation (Potion Craft / Stardew Valley / Slime Rancher)
 * - Kéo-thả vật lý Pointer Events (nghiêng theo vận tốc, hỗ trợ cả chuột & cảm ứng, có drop-zone highlight)
 * - Hệ thống hạt + Spring Squash & Stretch + Mầm bệnh tương tác khiên Vaccine + Xylem/Phloem & ECG thực
 * - 3 Phân khu chuẩn HSG Sinh học 11 & 12 + Sổ Tay Bio-Dex (có bộ lọc) + 10 Đơn Đặt Hàng + Cấp bậc RP
 */

(function () {
  const BV_STORAGE_KEY = "BIOVALLEY_SAVE_V1";
  const DATA = window.BIOVALLEY_DATA;
  if (!DATA) return;
  let perfSec = 0;

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function safeNum(v, fallback, min, max) {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return clamp(n, min, max);
  }

  // ===========================================================================
  // TRẠNG THÁI LƯU TRỮ BỀN VỮNG BIOVALLEY (CHỐNG NaN & THROTTLED SAVE)
  // ===========================================================================
  function createDefaultBVState() {
    return {
      rp: 0,
      activeZone: "hydro",
      activeLabTab: "cross",
      unlockedDex: [],
      completedOrders: [],
      hydro: {
        ph: 6.5,
        n: 68,
        p: 65,
        k: 66,
        mg: 70,
        lastColorType: "purple"
      },
      animal: {
        o2: 82,
        airQuality: 95,
        adrenaline: 15,
        vaccinated: { koi: false, beetle: false, sheep: false },
        biochemChecked: false,
        electrolyteBalanced: true,
        biochemReadout: { glucose: "4,8 mmol/L", bloodPh: "7,40", osmolarity: "290 mOsm/L" },
        stormActive: false
      },
      lab: {
        crossCompletedMorgan: false,
        lactose: 0,
        enzymeCount: 0,
        operonActive: false,
        melonStage: 0,
        soilToxin: 85,
        rdnaProgress: 0,
        hwVerified: false,
        geneTherapyDone: false
      }
    };
  }

  function loadBVState() {
    try {
      const raw = localStorage.getItem(BV_STORAGE_KEY);
      if (!raw) return createDefaultBVState();
      const parsed = JSON.parse(raw);
      const def = createDefaultBVState();
      const hIn = parsed.hydro || {};
      const aIn = parsed.animal || {};
      const lIn = parsed.lab || {};

      return {
        ...def,
        ...parsed,
        rp: safeNum(parsed.rp, 0, 0, 999999),
        hydro: {
          ph: safeNum(hIn.ph, 6.5, 4.5, 8.5),
          n: safeNum(hIn.n, 68, 18, 100),
          p: safeNum(hIn.p, 65, 18, 100),
          k: safeNum(hIn.k, 66, 18, 100),
          mg: safeNum(hIn.mg, 70, 18, 100),
          lastColorType: hIn.lastColorType || "purple"
        },
        animal: {
          o2: safeNum(aIn.o2, 82, 18, 100),
          airQuality: safeNum(aIn.airQuality, 95, 30, 100),
          adrenaline: safeNum(aIn.adrenaline, 15, 0, 100),
          vaccinated: { ...def.animal.vaccinated, ...(aIn.vaccinated || {}) },
          biochemChecked: !!aIn.biochemChecked,
          electrolyteBalanced: aIn.electrolyteBalanced !== undefined ? !!aIn.electrolyteBalanced : true,
          biochemReadout: { ...def.animal.biochemReadout, ...(aIn.biochemReadout || {}) },
          stormActive: !!aIn.stormActive
        },
        lab: {
          crossCompletedMorgan: !!lIn.crossCompletedMorgan,
          lactose: safeNum(lIn.lactose, 0, 0, 100),
          enzymeCount: safeNum(lIn.enzymeCount, 0, 0, 99999),
          operonActive: !!lIn.operonActive,
          melonStage: safeNum(lIn.melonStage, 0, 0, 2),
          soilToxin: safeNum(lIn.soilToxin, 85, 0, 100),
          rdnaProgress: safeNum(lIn.rdnaProgress, 0, 0, 4),
          hwVerified: !!lIn.hwVerified,
          geneTherapyDone: !!lIn.geneTherapyDone
        },
        unlockedDex: Array.isArray(parsed.unlockedDex) ? parsed.unlockedDex : [],
        completedOrders: Array.isArray(parsed.completedOrders) ? parsed.completedOrders : []
      };
    } catch (e) {
      return createDefaultBVState();
    }
  }

  let bvState = loadBVState();
  let saveTimer = null;

  function saveBVState() {
    try {
      localStorage.setItem(BV_STORAGE_KEY, JSON.stringify(bvState));
    } catch (e) {
      // Bỏ qua nếu trình duyệt chặn storage
    }
  }

  function scheduleSaveBV() {
    if (saveTimer) return;
    saveTimer = setTimeout(() => {
      saveTimer = null;
      saveBVState();
    }, 900);
  }

  window.addEventListener("beforeunload", saveBVState);

  function getGold() {
    return window.BongCayBridge ? window.BongCayBridge.getGold() : 0;
  }

  function addGold(amount) {
    if (window.BongCayBridge) {
      return window.BongCayBridge.addGold(amount);
    }
    return 0;
  }

  function getResearchRank(rp) {
    const ranks = DATA.RESEARCH_RANKS || [{ minRP: 0, title: "🌱 Tập sự Sinh học", nextRP: 80 }];
    let cur = ranks[0];
    for (let i = 0; i < ranks.length; i++) {
      if (rp >= ranks[i].minRP) cur = ranks[i];
    }
    return cur;
  }

  // ===========================================================================
  // HỆ THỐNG HẠT, CHỮ BAY LÊN & VẬT LÝ SPRING (GAME JUICE 60FPS)
  // ===========================================================================
  const particles = [];
  const floatingTexts = [];
  const pathogens = [];
  const sunDust = Array.from({ length: 24 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1.5 + Math.random() * 2.5,
    speed: 0.012 + Math.random() * 0.02,
    phase: Math.random() * Math.PI * 2
  }));

  const springs = {
    plant: { scaleY: 1, velY: 0 },
    koi: { scaleY: 1, velY: 0 },
    beetle: { scaleY: 1, velY: 0 },
    sheep: { scaleY: 1, velY: 0 },
    operon: { scaleY: 1, velY: 0 }
  };

  function bounceSpring(key, impulse = 0.24) {
    const sp = springs[key];
    if (!sp) return;
    sp.velY -= impulse * 12;
  }

  function updateSprings(dt) {
    Object.values(springs).forEach((sp) => {
      const force = (1 - sp.scaleY) * 140;
      sp.velY = (sp.velY + force * dt) * Math.exp(-8.5 * dt);
      sp.scaleY = clamp(sp.scaleY + sp.velY * dt, 0.72, 1.32);
    });
  }

  function spawnParticles(zone, x, y, type, count = 12) {
    if (particles.length > 140) particles.splice(0, 35);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 30 + Math.random() * 95;
      particles.push({
        zone,
        type,
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 12,
        vx: type === "bubble" ? (Math.random() - 0.5) * 20 : Math.cos(ang) * spd,
        vy: type === "bubble" ? -(35 + Math.random() * 55) : Math.sin(ang) * spd - 35,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.55,
        size: 3 + Math.random() * 4.5,
        color:
          type === "splash"
            ? "#60c5f1"
            : type === "bubble"
            ? "#aaf2f8"
            : type === "heart"
            ? "#f26b7a"
            : type === "enzyme"
            ? "#7ef79c"
            : "#f7d463"
      });
    }
  }

  function spawnFloatingText(zone, x, y, text, color = "#3a5a40") {
    if (floatingTexts.length >= 24) floatingTexts.shift();
    floatingTexts.push({
      zone,
      x,
      y,
      text,
      color,
      life: 0,
      maxLife: 1.45
    });
  }

  function updateAndDrawParticles(ctx, dt, zone, W, H) {
    ctx.save();
    const beamGrad = ctx.createLinearGradient(0, 0, W * 0.45, H * 0.8);
    beamGrad.addColorStop(0, "rgba(255, 244, 196, 0.17)");
    beamGrad.addColorStop(1, "rgba(255, 244, 196, 0)");
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(W * 0.05, 0);
    ctx.lineTo(W * 0.34, 0);
    ctx.lineTo(W * 0.62, H);
    ctx.lineTo(W * 0.25, H);
    ctx.closePath();
    ctx.fill();

    sunDust.forEach((d) => {
      d.y -= d.speed * dt;
      if (d.y < -0.05) d.y = 1.05;
      const dx = d.x * W + Math.sin(perfSec * 1.4 + d.phase) * 10;
      const dy = d.y * H;
      ctx.fillStyle = "rgba(255, 242, 184, 0.55)";
      ctx.beginPath();
      ctx.arc(dx, dy, d.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      if (p.zone !== zone) continue;

      if (p.type === "splash") p.vy += 220 * dt;
      else if (p.type !== "bubble") p.vy -= 12 * dt;

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      const alpha = clamp(1 - p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.type === "heart") {
        ctx.fillStyle = p.color;
        ctx.font = `${Math.round(p.size * 2.5)}px sans-serif`;
        ctx.fillText("♥", p.x, p.y);
      } else if (p.type === "star") {
        ctx.fillStyle = p.color;
        ctx.font = `${Math.round(p.size * 2.4)}px sans-serif`;
        ctx.fillText("✦", p.x, p.y);
      } else if (p.type === "bubble") {
        ctx.strokeStyle = "#ffffff";
        ctx.fillStyle = "rgba(176, 244, 255, 0.35)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.font = "800 13px 'Be Vietnam Pro', sans-serif";
    ctx.textAlign = "center";
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.life += dt;
      if (ft.life >= ft.maxLife) {
        floatingTexts.splice(i, 1);
        continue;
      }
      if (ft.zone !== zone) continue;
      const prog = ft.life / ft.maxLife;
      const y = ft.y - prog * 42;
      ctx.globalAlpha = clamp(1 - prog * prog, 0, 1);
      ctx.fillStyle = "#fffaf0";
      ctx.fillText(ft.text, ft.x + 1, y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, y);
    }
    ctx.restore();
  }

  // ===========================================================================
  // SỔ TAY BIO-DEX & ĐƠN ĐẶT HÀNG DÂN LÀNG
  // ===========================================================================
  let toastTimer = null;
  let activeDexFilter = "all";

  function unlockBioDex(id) {
    if (bvState.unlockedDex.includes(id)) return;
    const entry = DATA.BIODEX_ENTRIES.find((e) => e.id === id);
    if (!entry) return;

    bvState.unlockedDex.push(id);
    bvState.rp += 15;
    saveBVState();
    window.audioEngine.playSparkle();

    const toast = document.getElementById("bv-biodex-toast");
    document.getElementById("bv-toast-title").textContent = `📜 Mở khóa Bio-Dex: ${entry.title}`;
    document.getElementById("bv-toast-sub").textContent = `+15 RP • Chạm để đọc sổ tay giấy da cổ`;
    toast.classList.remove("hidden");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add("hidden"), 4800);

    refreshBioValleyUI();
  }

  function isOrderSatisfied(orderId) {
    const h = bvState.hydro;
    const a = bvState.animal;
    const l = bvState.lab;
    const minMinerals = Math.min(h.n, h.p, h.k, h.mg);
    const maxMinerals = Math.max(h.n, h.p, h.k, h.mg);

    switch (orderId) {
      case "ord_01":
        return h.ph < 6.0 && minMinerals >= 45 && maxMinerals <= 88;
      case "ord_02":
        return h.ph > 7.0 && minMinerals >= 55 && maxMinerals <= 85;
      case "ord_03":
        return a.o2 >= 75 && a.airQuality >= 75;
      case "ord_04":
        return a.adrenaline < 25 && a.vaccinated.sheep;
      case "ord_05":
        return a.biochemChecked && a.electrolyteBalanced;
      case "ord_06":
        return l.crossCompletedMorgan;
      case "ord_07":
        return l.operonActive && l.enzymeCount >= 8;
      case "ord_08":
        return l.melonStage === 2 && l.soilToxin <= 25;
      case "ord_09":
        return l.rdnaProgress >= 4;
      case "ord_10":
        return l.hwVerified && l.geneTherapyDone;
      default:
        return false;
    }
  }

  function claimOrder(orderId) {
    if (bvState.completedOrders.includes(orderId)) return;
    if (!isOrderSatisfied(orderId)) return;
    const ord = DATA.ORDERS.find((o) => o.id === orderId);
    if (!ord) return;

    bvState.completedOrders.push(orderId);
    bvState.rp += ord.rewardRP;
    addGold(ord.rewardGold);
    saveBVState();
    window.audioEngine.playOrderComplete();

    spawnParticles(bvState.activeZone, 200, 140, "star", 24);
    spawnFloatingText(bvState.activeZone, 200, 115, `🎉 +${ord.rewardGold} Xu • +${ord.rewardRP} RP!`, "#b57409");
    renderOrdersModal();
    refreshBioValleyUI();
  }

  // ===========================================================================
  // KÍNH SOI BIO-SCANNER: SÓNG ECG (ĐỘNG VẬT) & MẠCH GỖ/RÂY (THỰC VẬT)
  // ===========================================================================
  let scannerActive = false;
  let scannerTarget = null;
  let ecgPhase = 0;
  let xylemOffset = 0;

  function setScannerActive(flag) {
    scannerActive = !!flag;
    document.getElementById("bv-btn-scanner").classList.toggle("active", scannerActive);
    document.getElementById("biovalley-app").classList.toggle("bv-scanner-active", scannerActive);
    document.getElementById("bv-scanner-banner").classList.toggle("hidden", !scannerActive);
    const modalOpen = !document.getElementById("bv-scanner-modal").classList.contains("hidden");
    document.getElementById("bv-scanner-lens").classList.toggle("hidden", !scannerActive || modalOpen);
    if (scannerActive) {
      selectedTool = null;
      refreshToolSelections();
      window.audioEngine.playPopPickup();
    }
  }

  function openBioScannerModal(targetKey) {
    const profile = DATA.SCANNER_PROFILES[targetKey];
    if (!profile) return;

    scannerTarget = targetKey;
    document.getElementById("bv-scan-title").textContent = profile.title;
    document.getElementById("bv-scan-genotype").textContent = profile.genotype;
    document.getElementById("bv-scan-anatomy-title").textContent = `🦴 ${profile.anatomyTitle}`;
    document.getElementById("bv-scan-anatomy-note").textContent = profile.anatomyNote;
    document.getElementById("bv-scan-digestive").textContent = profile.digestiveType || "--";

    document.getElementById("bv-ecg-wrap").classList.toggle("hidden", !profile.hasECG);
    document.getElementById("bv-xylem-wrap").classList.toggle("hidden", !profile.hasXylem);
    document.getElementById("bv-scanner-lens").classList.add("hidden");
    document.getElementById("bv-scanner-modal").classList.remove("hidden");

    if (profile.hasECG) {
      const bpm = Math.round(70 + bvState.animal.adrenaline * 0.9);
      document.getElementById("bv-ecg-bpm").textContent = `${bpm} BPM`;
      window.audioEngine.playHeartbeat(bpm);
    } else {
      window.audioEngine.playSparkle();
    }
  }

  function drawECGFrame(dt) {
    const modal = document.getElementById("bv-scanner-modal");
    if (modal.classList.contains("hidden") || !scannerTarget) return;
    const profile = DATA.SCANNER_PROFILES[scannerTarget];
    if (!profile || !profile.hasECG) return;

    const ecgCanvas = document.getElementById("bv-ecg-canvas");
    const ctx = ecgCanvas.getContext("2d");
    const W = ecgCanvas.width;
    const H = ecgCanvas.height;

    const bpm = Math.round(70 + bvState.animal.adrenaline * 0.9);
    document.getElementById("bv-ecg-bpm").textContent = `${bpm} BPM`;
    ecgPhase = (ecgPhase + dt * (bpm / 60) * 1.1) % 1;

    ctx.fillStyle = "#081412";
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(45, 130, 105, 0.22)";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    ctx.strokeStyle = bvState.animal.adrenaline > 55 ? "#ff7675" : "#69f0ae";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const midY = H * 0.56;
    for (let x = 0; x < W; x += 3) {
      const t = ((x / W) * 3.2 - ecgPhase + 10) % 1;
      let dy = 0;
      if (t > 0.12 && t < 0.2) dy = -Math.sin(((t - 0.12) / 0.08) * Math.PI) * 7;
      else if (t >= 0.28 && t < 0.32) dy = 7;
      else if (t >= 0.32 && t < 0.37) dy = -31;
      else if (t >= 0.37 && t < 0.42) dy = 12;
      else if (t >= 0.52 && t < 0.66) dy = -Math.sin(((t - 0.52) / 0.14) * Math.PI) * 10;
      if (x === 0) ctx.moveTo(x, midY + dy);
      else ctx.lineTo(x, midY + dy);
    }
    ctx.stroke();
  }

  function drawXylemPhloemFrame(dt) {
    const modal = document.getElementById("bv-scanner-modal");
    if (modal.classList.contains("hidden") || !scannerTarget) return;
    const profile = DATA.SCANNER_PROFILES[scannerTarget];
    if (!profile || !profile.hasXylem) return;

    const cv = document.getElementById("bv-xylem-canvas");
    const ctx = cv.getContext("2d");
    const W = cv.width;
    const H = cv.height;
    xylemOffset = (xylemOffset + dt * 55) % 44;

    ctx.fillStyle = "#081412";
    ctx.fillRect(0, 0, W, H);

    // Ống Mạch Gỗ (Xylem): Vận chuyển một chiều H2O + Khoáng (xanh dương) từ rễ -> lá
    ctx.fillStyle = "rgba(62, 148, 224, 0.22)";
    ctx.strokeStyle = "#4fa8e8";
    ctx.lineWidth = 1.6;
    ctx.fillRect(14, 10, W - 28, 30);
    ctx.strokeRect(14, 10, W - 28, 30);

    ctx.fillStyle = "#bfe6ff";
    ctx.font = "700 10px 'Be Vietnam Pro', sans-serif";
    ctx.fillText("Mạch gỗ (Xylem): H₂O + Ion khoáng → 1 chiều lên lá", 22, 23);

    for (let x = 28 + xylemOffset; x < W - 28; x += 44) {
      ctx.fillStyle = "#5ed2ff";
      ctx.beginPath();
      ctx.arc(x, 32, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ống Mạch Rây (Phloem): Vận chuyển hai chiều đường Sucrose (vàng mật ong)
    ctx.fillStyle = "rgba(233, 196, 106, 0.18)";
    ctx.strokeStyle = "#e9c46a";
    ctx.fillRect(14, 50, W - 28, 30);
    ctx.strokeRect(14, 50, W - 28, 30);

    ctx.fillStyle = "#ffe9a8";
    ctx.fillText("Mạch rây (Phloem): Sucrose ⇄ 2 chiều nuôi rễ & hoa", 22, 63);

    for (let x = 28; x < W - 28; x += 52) {
      const shift = ((x % 104 === 28 ? 1 : -1) * xylemOffset) % 52;
      const px = clamp(x + shift, 24, W - 24);
      ctx.fillStyle = "#ffd166";
      ctx.beginPath();
      ctx.arc(px, 72, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ===========================================================================
  // PHÂN KHU 1: THỦY CANH & CẨM TÚ CẦU (CANVAS 2D)
  // ===========================================================================
  const hydroCanvas = document.getElementById("bv-hydro-canvas");
  const hydroCtx = hydroCanvas.getContext("2d");

  function resizeCanvas(cv) {
    if (!cv || !cv.parentElement) return null;
    const r = cv.parentElement.getBoundingClientRect();
    const w = Math.max(260, r.width);
    const h = Math.max(220, r.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (cv.width !== Math.floor(w * dpr) || cv.height !== Math.floor(h * dpr)) {
      cv.width = Math.floor(w * dpr);
      cv.height = Math.floor(h * dpr);
    }
    return { w, h, dpr };
  }

  function getHydrangeaState() {
    const h = bvState.hydro;
    const maxMin = Math.max(h.n, h.p, h.k, h.mg);
    const minMin = Math.min(h.n, h.p, h.k, h.mg);

    let flowerColor = "#9e86e8";
    let flowerDark = "#7760c4";
    let colorLabel = "Tím pastel (pH trung tính)";
    if (h.ph < 6.0) {
      flowerColor = "#5c9ce6";
      flowerDark = "#3871b8";
      colorLabel = "Xanh dương (pH < 6,0 • Al³⁺ tan mạnh)";
    } else if (h.ph > 7.0) {
      flowerColor = "#e6678d";
      flowerDark = "#b84068";
      colorLabel = "Hồng đậm (pH > 7,0 • Kết tủa Al(OH)₃)";
    }

    const osmoticShock = maxMin > 88;
    const lackMg = h.mg < 35;
    const lackN = h.n < 35;
    const sleepy = osmoticShock || lackMg || lackN || minMin < 32;

    return { flowerColor, flowerDark, colorLabel, osmoticShock, lackMg, lackN, sleepy };
  }

  function drawHydroScene(dt) {
    const dims = resizeCanvas(hydroCanvas);
    if (!dims) return;
    const { w: W, h: H, dpr } = dims;
    const ctx = hydroCtx;
    const h = bvState.hydro;

    // Cây hấp thu khoáng rất dịu theo thời gian (sàn 18% - không chết theo triết lý Cozy)
    h.n = clamp(h.n - dt * 0.24, 18, 100);
    h.p = clamp(h.p - dt * 0.16, 18, 100);
    h.k = clamp(h.k - dt * 0.16, 18, 100);
    h.mg = clamp(h.mg - dt * 0.24, 18, 100);

    const hs = getHydrangeaState();

    ctx.save();
    ctx.scale(dpr, dpr);

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#fdf6e4");
    bg.addColorStop(0.62, "#eef3dc");
    bg.addColorStop(1, "#d8e3c5");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(128, 96, 70, 0.25)";
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 16, W - 36, H * 0.66);
    ctx.beginPath();
    ctx.moveTo(W * 0.5, 16);
    ctx.lineTo(W * 0.5, H * 0.66 + 16);
    ctx.stroke();

    const tableY = H * 0.72;
    ctx.fillStyle = "#8a6246";
    ctx.fillRect(0, tableY, W, H - tableY);
    ctx.fillStyle = "#6e4b34";
    ctx.fillRect(0, tableY, W, 8);

    const tankW = Math.min(250, W * 0.58);
    const tankH = Math.min(92, H * 0.25);
    const tankX = (W - tankW) * 0.5;
    const tankY = tableY - tankH + 6;

    ctx.fillStyle = "rgba(38, 22, 12, 0.22)";
    ctx.beginPath();
    ctx.ellipse(W * 0.5, tableY + 8, tankW * 0.54, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(tankX, tankY, tankW, tankH, 14);
    ctx.clip();

    ctx.fillStyle = "rgba(235, 248, 252, 0.55)";
    ctx.fillRect(tankX, tankY, tankW, tankH);

    const waterColor = h.ph < 6.0 ? "rgba(104, 178, 238, 0.62)" : h.ph > 7.0 ? "rgba(232, 145, 178, 0.58)" : "rgba(154, 152, 232, 0.58)";
    const waterTop = tankY + tankH * 0.26;
    ctx.fillStyle = waterColor;
    ctx.beginPath();
    ctx.moveTo(tankX, tankY + tankH);
    for (let x = tankX; x <= tankX + tankW; x += 8) {
      const waveY = waterTop + Math.sin(perfSec * 2.8 + x * 0.04) * 3.2;
      ctx.lineTo(x, waveY);
    }
    ctx.lineTo(tankX + tankW, tankY + tankH);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = "#5c7682";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(tankX, tankY, tankW, tankH, 14);
    ctx.stroke();

    const cx = W * 0.5;
    ctx.strokeStyle = "#c8b288";
    ctx.lineWidth = 2;
    for (let r = -3; r <= 3; r++) {
      const waveR = Math.sin(perfSec * 2 + r) * 4;
      ctx.beginPath();
      ctx.moveTo(cx + r * 6, tankY + 6);
      ctx.quadraticCurveTo(cx + r * 9 + waveR, tankY + tankH * 0.55, cx + r * 11 - waveR, tankY + tankH * 0.86);
      ctx.stroke();
    }

    ctx.fillStyle = "#5c4033";
    ctx.beginPath();
    ctx.roundRect(cx - 42, tankY - 8, 84, 18, 6);
    ctx.fill();

    const sp = springs.plant;
    const sway = Math.sin(perfSec * 1.9) * (hs.osmoticShock ? 2 : 5);
    const droop = hs.osmoticShock ? 18 : hs.sleepy ? 7 : 0;
    const sizeScale = hs.lackN ? 0.82 : 1.0;

    ctx.save();
    ctx.translate(cx, tankY - 6);
    ctx.scale((2 - sp.scaleY) * sizeScale, sp.scaleY * sizeScale);

    ctx.strokeStyle = "#3f6a40";
    ctx.lineWidth = 6.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(sway * 0.4, -46, sway, -95 + droop);
    ctx.stroke();

    const leafBlade = hs.lackN ? "#d9c85b" : hs.lackMg ? "#cfd65c" : "#588157";
    const leafVein = hs.lackN ? "#c4b243" : "#2f5e32";

    [
      { x: -34 + sway * 0.4, y: -42 + droop * 0.5, rot: -0.45 },
      { x: 34 + sway * 0.4, y: -48 + droop * 0.5, rot: 0.45 },
      { x: -26 + sway * 0.6, y: -74 + droop * 0.7, rot: -0.35 },
      { x: 28 + sway * 0.6, y: -76 + droop * 0.7, rot: 0.35 }
    ].forEach((lf) => {
      ctx.save();
      ctx.translate(lf.x, lf.y);
      ctx.rotate(lf.rot + (hs.osmoticShock ? 0.35 : 0));
      ctx.fillStyle = leafBlade;
      ctx.strokeStyle = "#2b4228";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 23, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = leafVein;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(18, 0);
      ctx.moveTo(-4, 0);
      ctx.lineTo(4, -7);
      ctx.moveTo(2, 0);
      ctx.lineTo(10, 7);
      ctx.stroke();
      ctx.restore();
    });

    const fx = sway;
    const fy = -106 + droop;
    const florets = [
      [-18, -8], [18, -8], [0, -22], [-22, 10], [22, 10], [-9, 16], [11, 16], [0, 0]
    ];
    florets.forEach(([ox, oy], idx) => {
      ctx.fillStyle = idx < 4 ? hs.flowerDark : hs.flowerColor;
      ctx.strokeStyle = "rgba(255, 252, 240, 0.75)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(fx + ox, fy + oy, 13.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    drawCozyFace(ctx, fx, fy + 2, hs.sleepy, false);

    if (hs.sleepy) {
      const hint = hs.osmoticShock
        ? "💧 Quá mặn! Tưới nước sạch"
        : hs.lackMg
        ? "🍃 Thiếu Mg (Gân xanh lá vàng)! Nhỏ Mg"
        : hs.lackN
        ? "🌱 Thiếu Đạm (Vàng đều)! Nhỏ N"
        : "🧪 Thiếu khoáng! Bổ sung ống nghiệm";
      drawSpeechBubble(ctx, fx + 20, fy - 42, hint, W);
    }

    ctx.restore();

    updateAndDrawParticles(ctx, dt, "hydro", W, H);
    ctx.restore();
  }

  // ===========================================================================
  // PHÂN KHU 2: CHĂN NUÔI & TRẠM THÚ Y (CÁ KOI, BỌ CÁNH CỨNG, CỪU BÔNG + MẦM BỆNH)
  // ===========================================================================
  const animalCanvas = document.getElementById("bv-animal-canvas");
  const animalCtx = animalCanvas.getContext("2d");
  const animalHitBoxes = { koi: null, beetle: null, sheep: null };
  let lastPetHeartTime = 0;
  let nextPathogenSpawn = 6;
  let nextStormTimer = 42;

  function drawCozyFace(ctx, x, y, sleepy, startled) {
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = "rgba(235, 115, 110, 0.42)";
    ctx.beginPath();
    ctx.arc(-9, 3, 2.8, 0, Math.PI * 2);
    ctx.arc(9, 3, 2.8, 0, Math.PI * 2);
    ctx.fill();

    const blink = Math.sin(perfSec * 1.9) > 0.96;
    ctx.strokeStyle = "#2d1f16";
    ctx.fillStyle = "#2d1f16";
    ctx.lineWidth = 1.8;

    if (startled) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-5, -1, 3.3, 0, Math.PI * 2);
      ctx.arc(5, -1, 3.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#241812";
      ctx.beginPath();
      ctx.arc(-5, -1, 1.5, 0, Math.PI * 2);
      ctx.arc(5, -1, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 5, 2.3, 0, Math.PI * 2);
      ctx.stroke();
    } else if (sleepy || blink) {
      ctx.beginPath();
      ctx.moveTo(-7, -1);
      ctx.quadraticCurveTo(-5, 1.5, -3, -1);
      ctx.moveTo(3, -1);
      ctx.quadraticCurveTo(5, 1.5, 7, -1);
      ctx.stroke();
      if (sleepy) {
        ctx.font = "700 10px sans-serif";
        ctx.fillStyle = "#5c6b78";
        ctx.fillText("zZ", 12, -8 - ((perfSec * 8) % 6));
      }
    } else {
      ctx.beginPath();
      ctx.arc(-5, -1, 2, 0, Math.PI * 2);
      ctx.arc(5, -1, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 2.5, 3.2, 0.1, Math.PI - 0.1);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSpeechBubble(ctx, x, y, text, viewW) {
    ctx.save();
    ctx.font = "700 11px 'Be Vietnam Pro', sans-serif";
    const w = ctx.measureText(text).width + 16;
    const maxW = viewW || 420;
    const bx = clamp(x - w / 2, 8, Math.max(10, maxW - w - 8));
    ctx.fillStyle = "rgba(255, 250, 238, 0.95)";
    ctx.strokeStyle = "#5c4033";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(bx, y - 16, w, 24, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#4a2e1d";
    ctx.textAlign = "left";
    ctx.fillText(text, bx + 8, y);
    ctx.restore();
  }

  function triggerCozyStormEvent() {
    const a = bvState.animal;
    a.adrenaline = 82;
    a.airQuality = 52;
    a.electrolyteBalanced = false;
    a.stormActive = true;
    window.audioEngine.playHeartbeat(144);
    bounceSpring("sheep", 0.3);
    spawnFloatingText("animal", 220, 110, "⚡ Tiếng sấm & Khói bụi! Vuốt ve Cừu & lọc khí", "#a93a2a");
    scheduleSaveBV();
    refreshBioValleyUI();
  }

  function drawAnimalScene(dt) {
    const dims = resizeCanvas(animalCanvas);
    if (!dims) return;
    const { w: W, h: H, dpr } = dims;
    const ctx = animalCtx;
    const a = bvState.animal;

    a.o2 = clamp(a.o2 - dt * 0.55, 18, 100);
    if (a.stormActive) {
      a.airQuality = clamp(a.airQuality - dt * 0.4, 30, 100);
    }

    // Sự kiện sấm/khói bụi dịu nhẹ định kỳ
    nextStormTimer -= dt;
    if (nextStormTimer <= 0) {
      nextStormTimer = 45;
      if (a.adrenaline < 30 && !a.stormActive) {
        triggerCozyStormEvent();
      }
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, a.airQuality < 65 ? "#cfd2c9" : "#f7ecd5");
    sky.addColorStop(0.55, a.airQuality < 65 ? "#b9beb2" : "#e3edd6");
    sky.addColorStop(1, "#84a96e");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#6e9858";
    ctx.fillRect(0, H * 0.56, W, H * 0.44);

    // 1. BỂ CÁ KOI
    const tankX = W * 0.04;
    const tankY = H * 0.25;
    const tankW = W * 0.29;
    const tankH = H * 0.48;
    animalHitBoxes.koi = { x: tankX, y: tankY, w: tankW, h: tankH };

    ctx.fillStyle = "rgba(182, 229, 246, 0.65)";
    ctx.strokeStyle = "#4d788a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(tankX, tankY, tankW, tankH, 12);
    ctx.fill();
    ctx.stroke();

    const koiSleepy = a.o2 < 45;
    const koiX = tankX + tankW * 0.5 + Math.sin(perfSec * 1.4) * (tankW * 0.16);
    const koiY = koiSleepy ? tankY + 28 : tankY + tankH * 0.55 + Math.cos(perfSec * 1.8) * 12;
    const koiSp = springs.koi.scaleY;

    ctx.save();
    ctx.translate(koiX, koiY);
    ctx.scale(2 - koiSp, koiSp);
    ctx.fillStyle = "#f2784b";
    ctx.strokeStyle = "#fff8eb";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff9f0";
    ctx.beginPath();
    ctx.ellipse(-6, -3, 8, 5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    const tailWag = Math.sin(perfSec * 7) * 5;
    ctx.fillStyle = "#e35d34";
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.lineTo(-37, -10 + tailWag);
    ctx.lineTo(-37, 10 + tailWag);
    ctx.closePath();
    ctx.fill();
    drawCozyFace(ctx, 10, 0, koiSleepy, a.adrenaline > 55);
    if (a.vaccinated.koi) drawImmunityShield(ctx, 0, 0, 36);
    ctx.restore();

    if (koiSleepy) drawSpeechBubble(ctx, tankX + tankW * 0.5, tankY - 12, "🫧 Thiếu O₂! Kéo máy sục khí", W);

    // 2. LỒNG SINH THÁI BỌ CÁNH CỨNG
    const cageX = W * 0.36;
    const cageY = H * 0.28;
    const cageW = W * 0.26;
    const cageH = H * 0.44;
    animalHitBoxes.beetle = { x: cageX, y: cageY, w: cageW, h: cageH };

    ctx.fillStyle = "rgba(232, 240, 212, 0.55)";
    ctx.strokeStyle = "#5c4033";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(cageX, cageY, cageW, cageH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#7a5337";
    ctx.beginPath();
    ctx.roundRect(cageX + 14, cageY + cageH * 0.66, cageW - 28, 16, 6);
    ctx.fill();

    const bx = cageX + cageW * 0.5;
    const by = cageY + cageH * 0.56;
    const bBreath = 1 + Math.sin(perfSec * 3.1) * 0.04;
    const bSp = springs.beetle.scaleY;

    ctx.save();
    ctx.translate(bx, by);
    ctx.scale((2 - bSp) * bBreath, bSp * bBreath);
    ctx.fillStyle = "#3f5941";
    ctx.strokeStyle = "#cde5b8";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#2b3b2c";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(16, -2);
    ctx.quadraticCurveTo(27, -4, 29, -13);
    ctx.stroke();
    drawCozyFace(ctx, 6, 0, a.airQuality < 65, a.adrenaline > 55);
    if (a.vaccinated.beetle) drawImmunityShield(ctx, 0, 0, 32);
    ctx.restore();

    // 3. CỪU BÔNG TRÊN BÃI CỎ
    const sx = W * 0.80;
    const sy = H * 0.62;
    animalHitBoxes.sheep = { x: sx - 58, y: sy - 62, w: 116, h: 92 };

    const startled = a.adrenaline > 50;
    const sheepSleepy = a.airQuality < 65 || !a.electrolyteBalanced;
    const breath = 1 + Math.sin(perfSec * (startled ? 8 : 2.8)) * (startled ? 0.06 : 0.03);
    const sSp = springs.sheep.scaleY;
    const jitterX = startled ? Math.sin(perfSec * 38) * 2.5 : 0;

    ctx.fillStyle = "rgba(28, 38, 22, 0.25)";
    ctx.beginPath();
    ctx.ellipse(sx, sy + 18, 42, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(sx + jitterX, sy);
    ctx.scale((2 - sSp) * breath, sSp * breath);

    ctx.fillStyle = "#4d382c";
    ctx.fillRect(-20, 4, 7, 15);
    ctx.fillRect(11, 4, 7, 15);

    ctx.fillStyle = "#fffdf6";
    ctx.strokeStyle = "#d9cdb2";
    ctx.lineWidth = 2;
    [
      [-18, -8, 18], [18, -8, 18], [-8, -22, 19], [10, -21, 19], [0, -6, 22]
    ].forEach(([cx, cy, r]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    ctx.fillStyle = "#f2dec0";
    ctx.strokeStyle = "#8a6d4b";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-26, -12, 15, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#dfb995";
    ctx.beginPath();
    ctx.ellipse(-38, -14, 7, 4, -0.4, 0, Math.PI * 2);
    ctx.fill();

    drawCozyFace(ctx, -27, -12, sheepSleepy, startled);
    if (a.vaccinated.sheep) drawImmunityShield(ctx, -6, -12, 50);
    ctx.restore();

    if (startled) {
      drawSpeechBubble(ctx, sx - 16, sy - 66, "💓 Tim đập nhanh! Vuốt ve Cừu để hạ Adrenaline", W);
    } else if (a.airQuality < 65) {
      drawSpeechBubble(ctx, sx - 16, sy - 66, "🌫️ Khói bụi! Bật Máy lọc khí", W);
    }

    // 4. MẦM BỆNH TƯƠNG TÁC KHIÊN KHÁNG THỂ ĐẶC HIỆU
    nextPathogenSpawn -= dt;
    if (nextPathogenSpawn <= 0 && pathogens.length < 2) {
      nextPathogenSpawn = 7.5 + Math.random() * 5;
      const targets = [
        { key: "koi", x: koiX, y: koiY },
        { key: "beetle", x: bx, y: by },
        { key: "sheep", x: sx, y: sy - 14 }
      ];
      const pick = targets[Math.floor(Math.random() * targets.length)];
      const fromRight = Math.random() < 0.5;
      pathogens.push({
        targetKey: pick.key,
        x: fromRight ? W + 18 : -18,
        y: H * (0.14 + Math.random() * 0.25),
        tx: pick.x,
        ty: pick.y,
        deflected: false,
        vx: 0,
        vy: 0,
        life: 0
      });
    }

    for (let i = pathogens.length - 1; i >= 0; i--) {
      const m = pathogens[i];
      m.life += dt;
      if (m.deflected) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.life > 1.2) {
          pathogens.splice(i, 1);
          continue;
        }
      } else {
        const dx = m.tx - m.x;
        const dy = m.ty - m.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 36) {
          if (a.vaccinated[m.targetKey]) {
            // Khiên kháng thể đặc hiệu bật văng mầm bệnh!
            m.deflected = true;
            m.life = 0;
            m.vx = -dx * 4.5;
            m.vy = -120;
            window.audioEngine.playShieldDeflect();
            spawnParticles("animal", m.x, m.y, "star", 10);
            spawnFloatingText("animal", m.tx, m.ty - 42, "🛡️ Kháng thể chặn mầm bệnh!", "#228b69");
          } else {
            pathogens.splice(i, 1);
            bounceSpring(m.targetKey, 0.16);
            spawnFloatingText("animal", m.tx, m.ty - 42, "🤧 Cần tiêm Vaccine bảo vệ!", "#b95335");
            continue;
          }
        } else {
          m.x += (dx / dist) * 78 * dt;
          m.y += (dy / dist) * 78 * dt;
        }
      }

      // Vẽ hạt mầm bệnh tím có gai nhỏ dễ thương
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(perfSec * 3);
      ctx.fillStyle = "#9b5de5";
      ctx.strokeStyle = "#481c7a";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let sp = 0; sp < 6; sp++) {
        const ang = (sp / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * 7, Math.sin(ang) * 7);
        ctx.lineTo(Math.cos(ang) * 11, Math.sin(ang) * 11);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (a.airQuality < 70) {
      ctx.fillStyle = `rgba(115, 112, 102, ${(70 - a.airQuality) / 140})`;
      ctx.fillRect(0, 0, W, H);
    }

    updateAndDrawParticles(ctx, dt, "animal", W, H);
    ctx.restore();
  }

  function drawImmunityShield(ctx, cx, cy, r) {
    ctx.save();
    const pulse = 0.75 + 0.25 * Math.sin(perfSec * 3.5);
    ctx.strokeStyle = `rgba(92, 224, 178, ${0.75 * pulse})`;
    ctx.fillStyle = "rgba(92, 224, 178, 0.12)";
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // ===========================================================================
  // PHÂN KHU 3: BỒN LÊN MEN E. COLI (OPERON LAC MƯỢT + VA CHẠM KHI ỨC CHẾ)
  // ===========================================================================
  const operonCanvas = document.getElementById("bv-operon-canvas");
  const operonCtx = operonCanvas.getContext("2d");
  let rnaPolProgress = 0;
  let idlePolPhase = 0;
  let repYOffset = 0;

  function drawOperonScene(dt) {
    const dims = resizeCanvas(operonCanvas);
    if (!dims) return;
    const { w: W, h: H, dpr } = dims;
    const ctx = operonCtx;
    const l = bvState.lab;

    if (l.operonActive && l.lactose > 0) {
      rnaPolProgress += dt * 0.24;
      if (rnaPolProgress >= 1) {
        rnaPolProgress = 0;
        l.enzymeCount++;
        l.lactose = Math.max(0, l.lactose - 7);
        if (l.lactose <= 0) {
          l.operonActive = false;
        }
        scheduleSaveBV();
        spawnParticles("operon", W * 0.75, H * 0.52, "enzyme", 10);
        spawnFloatingText("operon", W * 0.72, H * 0.42, "+1 Enzyme β-gal!", "#2e7d32");
        refreshBioValleyUI();
      }
    } else {
      rnaPolProgress = 0;
      idlePolPhase = (idlePolPhase + dt * 0.9) % 1;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    const bg = ctx.createRadialGradient(W * 0.5, H * 0.5, 20, W * 0.5, H * 0.5, W * 0.7);
    bg.addColorStop(0, "#fdf8e8");
    bg.addColorStop(1, "#e1d7ba");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "#81a67c";
    ctx.lineWidth = 4;
    ctx.fillStyle = "rgba(225, 242, 212, 0.48)";
    ctx.beginPath();
    ctx.roundRect(14, 20, W - 28, H - 40, 40);
    ctx.fill();
    ctx.stroke();

    const dnaY = H * 0.56;
    const segments = [
      { id: "lacI", label: "lacI", x1: 0.08, x2: 0.20, color: "#8d6e63" },
      { id: "P", label: "P (Promoter)", x1: 0.24, x2: 0.36, color: "#e9c46a" },
      { id: "O", label: "O (Operator)", x1: 0.37, x2: 0.48, color: "#e76f51" },
      { id: "Z", label: "lacZ", x1: 0.50, x2: 0.64, color: "#588157" },
      { id: "Y", label: "lacY", x1: 0.65, x2: 0.78, color: "#4ea8de" },
      { id: "A", label: "lacA", x1: 0.79, x2: 0.91, color: "#9b5de5" }
    ];

    ctx.strokeStyle = "#5c4033";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(W * 0.06, dnaY);
    ctx.lineTo(W * 0.94, dnaY);
    ctx.stroke();

    segments.forEach((seg) => {
      const sx = seg.x1 * W;
      const sw = (seg.x2 - seg.x1) * W;
      const isLit = l.operonActive && (seg.id === "Z" || seg.id === "Y" || seg.id === "A");
      ctx.fillStyle = seg.color;
      ctx.strokeStyle = isLit ? "#fff8b8" : "#3a2518";
      ctx.lineWidth = isLit ? 3 : 1.8;
      ctx.beginPath();
      ctx.roundRect(sx, dnaY - 14, sw, 28, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fffdf8";
      ctx.font = "800 11px 'Be Vietnam Pro', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(seg.label, sx + sw * 0.5, dnaY + 4);
    });

    // Nội suy mượt vị trí Protein ức chế
    const targetRepOffset = l.operonActive ? -56 : 0;
    repYOffset = lerp(repYOffset, targetRepOffset, Math.min(1, dt * 8));
    const opX = W * 0.425;
    const repY = dnaY - 22 + repYOffset;

    ctx.save();
    ctx.translate(opX, repY);
    ctx.scale(l.operonActive ? 1.18 : 1.0, l.operonActive ? 0.85 : 1.0); // Biến dạng không gian khi gắn Lactose
    ctx.fillStyle = l.operonActive ? "#d4847a" : "#c93b2b";
    ctx.strokeStyle = "#4d140e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "700 8.5px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(l.operonActive ? "Bất hoạt" : "Ức chế", 0, 3);
    if (l.operonActive) {
      ctx.fillStyle = "#ffe082";
      ctx.beginPath();
      ctx.arc(14, -6, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // RNA Polymerase: khi bị ức chế sẽ trượt tới vùng O rồi đụng bật ngược lại
    const bumpWave = Math.sin(idlePolPhase * Math.PI);
    const polX = l.operonActive
      ? lerp(W * 0.30, W * 0.89, rnaPolProgress)
      : lerp(W * 0.27, W * 0.355, bumpWave);
    const polY = dnaY - 26;

    ctx.save();
    ctx.fillStyle = "rgba(88, 196, 152, 0.88)";
    ctx.strokeStyle = "#1d523d";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(polX, polY, 21, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#0a291c";
    ctx.font = "800 8.5px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("RNA Pol", polX, polY + 3);
    ctx.restore();

    if (!l.operonActive && bumpWave > 0.88) {
      ctx.fillStyle = "#e76f51";
      ctx.font = "800 11px sans-serif";
      ctx.fillText("⛔ Bị chặn!", W * 0.38, dnaY - 46);
    }

    if (l.operonActive && rnaPolProgress > 0.25) {
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(W * 0.5, dnaY - 40);
      ctx.quadraticCurveTo(lerp(W * 0.5, polX, 0.5), dnaY - 58, polX, polY - 12);
      ctx.stroke();
    }

    updateAndDrawParticles(ctx, dt, "operon", W, H);
    ctx.restore();
  }

  // ===========================================================================
  // TƯƠNG TÁC KÉO-THẢ VẬT LÝ & CHẠM CHỌN (POINTER EVENTS + DROP HIGHLIGHT)
  // ===========================================================================
  let dragState = null;
  let selectedTool = null;

  const dragGhost = document.getElementById("bv-drag-ghost");
  const scannerLens = document.getElementById("bv-scanner-lens");

  function refreshToolSelections() {
    document.querySelectorAll(".bv-tool-item").forEach((el) => {
      const match = selectedTool && el.dataset.bvTool === selectedTool.tool && el.dataset.bvZone === selectedTool.zone;
      el.classList.toggle("selected", !!match);
    });

    const activeToolZone = dragState ? dragState.zone : (selectedTool ? selectedTool.zone : null);
    document.getElementById("bv-hydro-frame").classList.toggle("bv-drop-highlight", activeToolZone === "hydro");
    document.getElementById("bv-animal-frame").classList.toggle("bv-drop-highlight", activeToolZone === "animal");
    document.getElementById("bv-operon-frame").classList.toggle("bv-drop-highlight", activeToolZone === "operon");
  }

  function cancelDrag() {
    if (!dragState) return;
    dragState = null;
    dragGhost.classList.add("hidden");
    refreshToolSelections();
  }

  window.addEventListener("pointercancel", cancelDrag);
  window.addEventListener("blur", cancelDrag);

  document.querySelectorAll(".bv-tool-item").forEach((item) => {
    item.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (scannerActive) setScannerActive(false);
      window.audioEngine.playPopPickup();

      dragState = {
        tool: item.dataset.bvTool,
        zone: item.dataset.bvZone,
        icon: item.dataset.bvIcon,
        label: item.dataset.bvLabel,
        x: e.clientX,
        y: e.clientY,
        lastX: e.clientX,
        velX: 0,
        moved: false
      };

      selectedTool = { tool: dragState.tool, zone: dragState.zone };
      refreshToolSelections();

      document.getElementById("bv-ghost-emoji").textContent = dragState.icon;
      document.getElementById("bv-ghost-label").textContent = dragState.label;
      dragGhost.style.left = `${e.clientX}px`;
      dragGhost.style.top = `${e.clientY}px`;
      dragGhost.style.transform = "translate(-50%, -60%) rotate(0deg)";
      dragGhost.classList.remove("hidden");
    });
  });

  window.addEventListener("pointermove", (e) => {
    const modalClosed = document.getElementById("bv-scanner-modal").classList.contains("hidden");
    if (scannerActive && modalClosed && !document.getElementById("biovalley-app").classList.contains("hidden")) {
      scannerLens.classList.remove("hidden");
      scannerLens.style.left = `${e.clientX}px`;
      scannerLens.style.top = `${e.clientY}px`;
    }

    if (!dragState) return;
    const dx = e.clientX - dragState.lastX;
    dragState.velX = lerp(dragState.velX, clamp(dx * 1.4, -28, 28), 0.35);
    dragState.lastX = e.clientX;
    dragState.x = e.clientX;
    dragState.y = e.clientY;
    if (Math.abs(dx) > 1.5 || Math.abs(e.clientY - dragState.y) > 1.5 || dragState.moved) {
      dragState.moved = true;
    }

    dragGhost.style.left = `${e.clientX}px`;
    dragGhost.style.top = `${e.clientY}px`;
    dragGhost.style.transform = `translate(-50%, -60%) rotate(${dragState.velX.toFixed(1)}deg)`;
  });

  window.addEventListener("pointerup", (e) => {
    if (!dragState) return;
    const ds = dragState;
    dragState = null;
    dragGhost.classList.add("hidden");
    refreshToolSelections();

    if (!ds.moved) return;
    applyDroppedToolAtPoint(ds.tool, ds.zone, e.clientX, e.clientY);
  });

  function applyDroppedToolAtPoint(tool, zone, clientX, clientY) {
    if (zone === "hydro") {
      const rect = hydroCanvas.getBoundingClientRect();
      if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) {
        applyHydroTool(tool, clientX - rect.left, clientY - rect.top);
      }
    } else if (zone === "animal") {
      const rect = animalCanvas.getBoundingClientRect();
      if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) {
        applyAnimalTool(tool, clientX - rect.left, clientY - rect.top);
      }
    } else if (zone === "operon") {
      const rect = operonCanvas.getBoundingClientRect();
      if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) {
        applyOperonLactose(clientX - rect.left, clientY - rect.top);
      }
    }
  }

  hydroCanvas.addEventListener("click", (e) => {
    const rect = hydroCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (scannerActive) {
      openBioScannerModal("hydrangea");
      return;
    }
    if (selectedTool && selectedTool.zone === "hydro") {
      applyHydroTool(selectedTool.tool, x, y);
    }
  });

  animalCanvas.addEventListener("click", (e) => {
    const rect = animalCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const target = hitAnimalTarget(x, y);
    if (scannerActive) {
      openBioScannerModal(target || "sheep");
      return;
    }
    if (selectedTool && selectedTool.zone === "animal") {
      applyAnimalTool(selectedTool.tool, x, y, target);
    }
  });

  // Vuốt ve thú trực tiếp trên Canvas (đã throttle save & UI để không thrash CPU)
  let petUiTick = 0;
  animalCanvas.addEventListener("pointermove", (e) => {
    if (dragState || scannerActive) return;
    const rect = animalCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const target = hitAnimalTarget(x, y);
    if (!target) return;

    const now = performance.now();
    if (bvState.animal.adrenaline > 10) {
      bvState.animal.adrenaline = Math.max(8, bvState.animal.adrenaline - 1.4);
      if (bvState.animal.adrenaline < 28) unlockBioDex("adrenaline_heart");
      scheduleSaveBV();
      if (now - petUiTick > 140) {
        petUiTick = now;
        refreshBioValleyUI();
      }
    }
    if (now - lastPetHeartTime > 380) {
      lastPetHeartTime = now;
      spawnParticles("animal", x, y - 10, "heart", 3);
      bounceSpring(target, 0.08);
    }
  });

  operonCanvas.addEventListener("click", (e) => {
    if (!selectedTool || selectedTool.zone !== "operon") return;
    const rect = operonCanvas.getBoundingClientRect();
    applyOperonLactose(e.clientX - rect.left, e.clientY - rect.top);
  });

  function hitAnimalTarget(x, y) {
    for (const key of ["koi", "beetle", "sheep"]) {
      const b = animalHitBoxes[key];
      if (b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return key;
    }
    return null;
  }

  // ===========================================================================
  // XỬ LÝ LOGIC SINH HỌC KHI THẢ DỤNG CỤ
  // ===========================================================================
  function applyHydroTool(tool, x, y) {
    const h = bvState.hydro;
    bounceSpring("plant", 0.25);

    if (tool === "water_pure") {
      h.n = Math.max(25, h.n - 15);
      h.p = Math.max(25, h.p - 15);
      h.k = Math.max(25, h.k - 15);
      h.mg = Math.max(25, h.mg - 15);
      window.audioEngine.playWaterPour();
      spawnParticles("hydro", x, y, "splash", 16);
      spawnFloatingText("hydro", x, y, "💧 Pha loãng sạch nước!", "#2979b8");
    } else if (tool === "drop_n") {
      h.n = clamp(h.n + 16, 18, 100);
      window.audioEngine.playBubble(3);
      spawnParticles("hydro", x, y, "star", 10);
      spawnFloatingText("hydro", x, y, "+16% Đạm (N)", "#3b8d47");
    } else if (tool === "drop_p") {
      h.p = clamp(h.p + 16, 18, 100);
      window.audioEngine.playBubble(3);
      spawnParticles("hydro", x, y, "star", 10);
      spawnFloatingText("hydro", x, y, "+16% Lân (P)", "#cc831f");
    } else if (tool === "drop_k") {
      h.k = clamp(h.k + 16, 18, 100);
      window.audioEngine.playBubble(3);
      spawnParticles("hydro", x, y, "star", 10);
      spawnFloatingText("hydro", x, y, "+16% Kali (K)", "#7448a8");
    } else if (tool === "drop_mg") {
      h.mg = clamp(h.mg + 18, 18, 100);
      window.audioEngine.playBubble(3);
      spawnParticles("hydro", x, y, "star", 12);
      spawnFloatingText("hydro", x, y, "+18% Magie (Mg)", "#2a8c99");
      unlockBioDex("mineral_mg_n");
    } else if (tool === "drop_acid") {
      h.ph = clamp(Math.round((h.ph - 0.5) * 10) / 10, 4.5, 8.5);
      window.audioEngine.playBubble(4);
      spawnParticles("hydro", x, y, "splash", 14);
      spawnFloatingText("hydro", x, y, `pH ${h.ph.toFixed(1)} ${h.ph < 6.0 ? "• Xanh dương!" : ""}`, "#3871b8");
      if (h.ph < 6.0) unlockBioDex("hydrangea_blue");
    } else if (tool === "drop_base") {
      h.ph = clamp(Math.round((h.ph + 0.5) * 10) / 10, 4.5, 8.5);
      window.audioEngine.playBubble(4);
      spawnParticles("hydro", x, y, "splash", 14);
      spawnFloatingText("hydro", x, y, `pH ${h.ph.toFixed(1)} ${h.ph > 7.0 ? "• Hồng đậm!" : ""}`, "#b84068");
      if (h.ph > 7.0) unlockBioDex("hydrangea_pink");
    }

    if (Math.max(h.n, h.p, h.k, h.mg) > 88) {
      unlockBioDex("osmotic_shock");
      window.audioEngine.playGentleWarn();
    }

    saveBVState();
    refreshBioValleyUI();
  }

  function applyAnimalTool(tool, x, y, forcedTarget = null) {
    const a = bvState.animal;
    const target = forcedTarget || hitAnimalTarget(x, y) || "sheep";
    bounceSpring(target, 0.24);

    if (tool === "aerator") {
      a.o2 = clamp(a.o2 + 28, 0, 100);
      window.audioEngine.playBubble(5);
      spawnParticles("animal", x, y, "bubble", 18);
      spawnFloatingText("animal", x, y, "+28% Oxy hòa tan!", "#268491");
      unlockBioDex("fish_respiration");
    } else if (tool === "air_purifier") {
      a.airQuality = 100;
      a.stormActive = false;
      window.audioEngine.playSparkle();
      spawnParticles("animal", x, y, "star", 14);
      spawnFloatingText("animal", x, y, "🌬️ Không khí sạch 100%!", "#3a5a40");
    } else if (tool === "vaccine") {
      a.vaccinated[target] = true;
      window.audioEngine.playSparkle();
      spawnParticles("animal", x, y, "star", 16);
      spawnFloatingText("animal", x, y, "🛡️ Kích hoạt Kháng thể đặc hiệu!", "#228b69");
      unlockBioDex("specific_immunity");
    } else if (tool === "biochem_strip") {
      a.biochemChecked = true;
      a.biochemReadout = a.electrolyteBalanced
        ? { glucose: "4,8 mmol/L (Bình thường)", bloodPh: "7,40", osmolarity: "290 mOsm/L" }
        : { glucose: "5,2 mmol/L", bloodPh: "7,33 (Hơi giảm)", osmolarity: "312 mOsm/L (Cần bù nước)" };
      window.audioEngine.playPopPickup();
      spawnParticles("animal", x, y, "star", 10);
      spawnFloatingText("animal", x, y, "🧪 Đã đo chỉ số nội môi!", "#6b4937");
      unlockBioDex("homeostasis_test");
    } else if (tool === "electrolyte") {
      a.electrolyteBalanced = true;
      a.biochemReadout = { glucose: "4,8 mmol/L (Chuẩn)", bloodPh: "7,40 (Chuẩn)", osmolarity: "290 mOsm/L (Cân bằng)" };
      window.audioEngine.playWaterPour();
      spawnParticles("animal", x, y, "splash", 14);
      spawnFloatingText("animal", x, y, "🥤 Cân bằng áp suất thẩm thấu!", "#2e7d32");
      unlockBioDex("homeostasis_test");
    }

    saveBVState();
    refreshBioValleyUI();
  }

  function applyOperonLactose(x, y) {
    const l = bvState.lab;
    l.lactose = clamp(l.lactose + 35, 0, 100);
    l.operonActive = true;
    window.audioEngine.playBubble(4);
    spawnParticles("operon", x, y, "star", 14);
    spawnFloatingText("operon", x, y, "🍬 Lactose mở khóa Operon Lac!", "#3a5a40");
    unlockBioDex("operon_lac");
    saveBVState();
    refreshBioValleyUI();
  }

  // ===========================================================================
  // PHÂN KHU 3: BÀN LAI TẠO ĐỘNG (MENDEL, EPISTASIS, MORGAN, CORRENS)
  // ===========================================================================
  function getTwoLocusGametes(geno) {
    // geno dạng 'AaBb', 'AAbb', 'aaBB', 'Aabb', 'aaBb', 'aabb'
    const aAlleles = [geno[0], geno[1]];
    const bAlleles = [geno[2], geno[3]];
    const map = {};
    aAlleles.forEach((a) => {
      bAlleles.forEach((b) => {
        const g = a + b;
        map[g] = (map[g] || 0) + 0.25;
      });
    });
    return Object.entries(map);
  }

  function populateCrossParents() {
    const mode = document.getElementById("bv-cross-mode").value;
    const cfg = DATA.CROSS_MODES[mode];
    if (!cfg) return;

    const femSel = document.getElementById("bv-select-female");
    const maleSel = document.getElementById("bv-select-male");
    femSel.innerHTML = cfg.femaleOptions.map((o) => `<option value="${o.id}">${o.label}</option>`).join("");
    maleSel.innerHTML = cfg.maleOptions.map((o) => `<option value="${o.id}">${o.label}</option>`).join("");
    updateCrossLabels();
  }

  function updateCrossLabels() {
    const mode = document.getElementById("bv-cross-mode").value;
    const cfg = DATA.CROSS_MODES[mode];
    if (!cfg) return;

    const femId = document.getElementById("bv-select-female").value;
    const maleId = document.getElementById("bv-select-male").value;
    const femOpt = cfg.femaleOptions.find((o) => o.id === femId) || cfg.femaleOptions[0];
    const maleOpt = cfg.maleOptions.find((o) => o.id === maleId) || cfg.maleOptions[0];

    document.getElementById("bv-morgan-f-wrap").classList.toggle("hidden", mode !== "morgan");
    document.getElementById("bv-cross-desc").textContent = cfg.desc;
    document.getElementById("bv-parent-female-geno").textContent = femOpt ? femOpt.id : "--";
    document.getElementById("bv-parent-female-pheno").textContent = femOpt ? femOpt.pheno : "--";
    document.getElementById("bv-parent-male-geno").textContent = maleOpt ? maleOpt.id : "--";
    document.getElementById("bv-parent-male-pheno").textContent = maleOpt ? maleOpt.pheno : "--";
  }

  function runGeneticCross() {
    const mode = document.getElementById("bv-cross-mode").value;
    const femGeno = document.getElementById("bv-select-female").value;
    const maleGeno = document.getElementById("bv-select-male").value;
    const fVal = Number(document.getElementById("bv-morgan-f").value);
    const grid = document.getElementById("bv-offspring-grid");
    const summary = document.getElementById("bv-cross-summary");
    let rows = [];

    if (mode === "mendel" || mode === "epistasis") {
      const fGam = getTwoLocusGametes(femGeno);
      const mGam = getTwoLocusGametes(maleGeno);
      const phenoProbs = {};

      fGam.forEach(([fg, fp]) => {
        mGam.forEach(([mg, mp]) => {
          const prob = fp * mp;
          const hasA = fg[0] === "A" || mg[0] === "A";
          const hasB = fg[1] === "B" || mg[1] === "B";
          let label;
          if (mode === "mendel") {
            label = `${hasA ? "Vàng" : "Xanh"}, ${hasB ? "trơn" : "nhăn"}`;
          } else {
            label = hasA && hasB ? "Hoa Đỏ thắm (A-B-)" : "Hoa Trắng (thiếu A hoặc B)";
          }
          phenoProbs[label] = (phenoProbs[label] || 0) + prob;
        });
      });

      const colorMap = {
        "Vàng, trơn": "#f6d365",
        "Vàng, nhăn": "#e9c46a",
        "Xanh, trơn": "#8ab17d",
        "Xanh, nhăn": "#588157",
        "Hoa Đỏ thắm (A-B-)": "#e56b6f",
        "Hoa Trắng (thiếu A hoặc B)": "#f5efe6"
      };

      rows = Object.entries(phenoProbs).map(([pheno, p]) => ({
        pheno,
        ratio: `${(p * 100).toFixed(2)}% (Tỉ lệ ${Math.round(p * 16)}/16)`,
        color: colorMap[pheno] || "#e9c46a",
        prob: p
      }));
      summary.textContent = `Phép lai ${femGeno} × ${maleGeno} — Xác suất lý thuyết chuẩn toán học`;
    } else if (mode === "morgan") {
      const linkPct = ((100 - fVal) / 2).toFixed(1);
      const crossPct = (fVal / 2).toFixed(1);
      const isCis = femGeno === "BV/bv";
      rows = isCis
        ? [
            { pheno: "Xám, cánh dài (BV/bv)", ratio: `${linkPct}% (Liên kết)`, color: "#c9b38c", prob: (100 - fVal) / 200 },
            { pheno: "Đen, cánh cụt (bv/bv)", ratio: `${linkPct}% (Liên kết)`, color: "#8c8b96", prob: (100 - fVal) / 200 },
            { pheno: "Xám, cánh cụt (Bv/bv)", ratio: `${crossPct}% (Hoán vị)`, color: "#d4b483", prob: fVal / 200 },
            { pheno: "Đen, cánh dài (bV/bv)", ratio: `${crossPct}% (Hoán vị)`, color: "#a4a3b0", prob: fVal / 200 }
          ]
        : [
            { pheno: "Xám, cánh cụt (Bv/bv)", ratio: `${linkPct}% (Liên kết)`, color: "#d4b483", prob: (100 - fVal) / 200 },
            { pheno: "Đen, cánh dài (bV/bv)", ratio: `${linkPct}% (Liên kết)`, color: "#a4a3b0", prob: (100 - fVal) / 200 },
            { pheno: "Xám, cánh dài (BV/bv)", ratio: `${crossPct}% (Hoán vị)`, color: "#c9b38c", prob: fVal / 200 },
            { pheno: "Đen, cánh cụt (bv/bv)", ratio: `${crossPct}% (Hoán vị)`, color: "#8c8b96", prob: fVal / 200 }
          ];
      summary.textContent = fVal > 0
        ? `Hoán vị gene ${femGeno} × ${maleGeno} (f = ${fVal}%) tạo 4 lớp kiểu hình`
        : `f = 0% (Liên kết hoàn toàn: chỉ xuất hiện 2 kiểu hình giống giao tử liên kết)`;
      if (fVal > 0 && fVal <= 40) {
        bvState.lab.crossCompletedMorgan = true;
        unlockBioDex("morgan_linkage");
      }
    } else {
      // Di truyền ngoài nhân (Correns) phụ thuộc 100% noãn mẹ
      if (femGeno === "green") {
        rows = [{ pheno: "100% Cây con Lá xanh", ratio: "Theo dòng Mẹ (Mẹ lá xanh)", color: "#588157", prob: 1 }];
      } else if (femGeno === "white") {
        rows = [{ pheno: "100% Cây con Lá trắng", ratio: "Theo dòng Mẹ (Mẹ lá trắng)", color: "#faf7f0", prob: 1 }];
      } else {
        rows = [
          { pheno: "Cây con Lá xanh", ratio: "Tế bào chất Mẹ phân chia", color: "#8ab17d", prob: 0.33 },
          { pheno: "Cây con Lá đốm trắng", ratio: "Tế bào chất Mẹ phân chia", color: "#dce6c8", prob: 0.34 },
          { pheno: "Cây con Lá trắng", ratio: "Tế bào chất Mẹ phân chia", color: "#faf7f0", prob: 0.33 }
        ];
      }
      summary.textContent = `Mẹ (${femGeno}) × Bố (${maleGeno}) → Đời con 100% biểu hiện theo tế bào chất Mẹ!`;
      unlockBioDex("correns_maternal");
    }

    // Tạo mô phỏng 16 cá thể con ấp nở ngẫu nhiên theo đúng phân bố xác suất
    const hatchedIcons = [];
    for (let i = 0; i < 16; i++) {
      let r = Math.random();
      let chosen = rows[rows.length - 1];
      for (const row of rows) {
        if (r <= row.prob) {
          chosen = row;
          break;
        }
        r -= row.prob;
      }
      hatchedIcons.push(
        `<span title="${chosen.pheno}" style="display:inline-flex; align-items:center; justify-content:center; width:24px; height:24px; border-radius:7px; background:${chosen.color}; border:1.5px solid #5c4033; font-size:0.74rem;">🐣</span>`
      );
    }

    grid.innerHTML =
      rows
        .map(
          (r) => `
      <div class="bv-offspring-pill" style="border-top: 5px solid ${r.color};">
        <strong style="display:block; font-size:0.8rem;">${r.pheno}</strong>
        <span style="font-size:0.76rem; color:#3a5a40; font-weight:700;">${r.ratio}</span>
      </div>
    `
        )
        .join("") +
      `<div class="bv-offspring-pill" style="grid-column: 1 / -1; text-align:left;">
        <small style="display:block; font-weight:700; margin-bottom:4px; color:#5c4033;">🥚 Mẫu 16 cá thể vừa ấp nở thực tế:</small>
        <div style="display:flex; gap:5px; flex-wrap:wrap;">${hatchedIcons.join("")}</div>
      </div>`;

    window.audioEngine.playEggHatch();
    saveBVState();
    refreshBioValleyUI();
  }

  // Bàn 4: 4 bước DNA tái tổ hợp & Hardy-Weinberg
  let shuffledRdnaButtons = [];

  function initRdnaGrid() {
    shuffledRdnaButtons = [...DATA.RDNA_STEPS];
    for (let i = shuffledRdnaButtons.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledRdnaButtons[i], shuffledRdnaButtons[j]] = [shuffledRdnaButtons[j], shuffledRdnaButtons[i]];
    }
    renderRdnaButtons();
  }

  function renderRdnaButtons() {
    const wrap = document.getElementById("bv-rdna-buttons");
    wrap.innerHTML = "";
    shuffledRdnaButtons.forEach((st) => {
      const done = bvState.lab.rdnaProgress >= st.step;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `bv-rdna-step-btn ${done ? "done" : ""}`;
      btn.textContent = `${st.icon} ${st.label}`;
      btn.disabled = done;
      btn.addEventListener("click", () => {
        if (st.step === bvState.lab.rdnaProgress + 1) {
          bvState.lab.rdnaProgress = st.step;
          window.audioEngine.playSparkle();
          if (st.step === 4) unlockBioDex("rdna_tech");
          saveBVState();
          renderRdnaButtons();
          refreshBioValleyUI();
        } else {
          window.audioEngine.playGentleWarn();
          document.getElementById("bv-rdna-status").textContent =
            `⚠️ Chưa đúng thứ tự! Cần chọn bước ${bvState.lab.rdnaProgress + 1} trước.`;
        }
      });
      wrap.appendChild(btn);
    });

    const statusEl = document.getElementById("bv-rdna-status");
    statusEl.textContent =
      bvState.lab.rdnaProgress >= 4
        ? "✅ Hoàn tất tạo DNA Tái Tổ Hợp & Sinh vật biến đổi gene (GMO)!"
        : `Tiến độ: ${bvState.lab.rdnaProgress}/4 bước`;
  }

  function initHardyWeinberg() {
    const sel = document.getElementById("bv-hw-select");
    sel.innerHTML = DATA.HW_POPULATIONS.map((p) => `<option value="${p.id}">${p.name}</option>`).join("");
    renderHWCounts();
  }

  function renderHWCounts() {
    const id = document.getElementById("bv-hw-select").value;
    const pop = DATA.HW_POPULATIONS.find((p) => p.id === id) || DATA.HW_POPULATIONS[0];
    document.getElementById("bv-hw-counts").textContent =
      `Cấu trúc quần thể: ${pop.counts.AA} AA : ${pop.counts.Aa} Aa : ${pop.counts.aa} aa`;
    document.getElementById("bv-hw-feedback").textContent = "";
  }

  function verifyHardyWeinberg(userSaysBalanced) {
    const id = document.getElementById("bv-hw-select").value;
    const pop = DATA.HW_POPULATIONS.find((p) => p.id === id) || DATA.HW_POPULATIONS[0];
    const ok = pop.isEquilibrium === userSaysBalanced;
    const fb = document.getElementById("bv-hw-feedback");
    if (ok) {
      window.audioEngine.playCorrect();
      fb.style.color = "#255c2a";
      fb.textContent = `✅ Chính xác! ${pop.explanation}`;
      bvState.lab.hwVerified = true;
      if (bvState.lab.geneTherapyDone) unlockBioDex("hardy_pedigree");
      saveBVState();
      refreshBioValleyUI();
    } else {
      window.audioEngine.playGentleWarn();
      fb.style.color = "#a93a2a";
      fb.textContent = `❌ Chưa chính xác. Gợi ý: Tính p(A) = AA + Aa/2, sau đó so sánh p² : 2pq : q² với cấu trúc đề cho.`;
    }
  }

  // ===========================================================================
  // RENDER MODALS BIO-DEX (CÓ BỘ LỌC) & ĐƠN HÀNG + CẬP NHẬT UI TOÀN CỤC
  // ===========================================================================
  function renderBioDexModal() {
    const grid = document.getElementById("bv-biodex-grid");
    const rank = getResearchRank(bvState.rp);
    document.getElementById("bv-dex-progress").textContent = `${bvState.unlockedDex.length}/${DATA.BIODEX_ENTRIES.length}`;
    document.getElementById("bv-dex-rank-line").textContent =
      `${rank.title} • ${bvState.rp} RP (Mốc tiếp theo: ${rank.nextRP} RP)`;

    const filtered = activeDexFilter === "all"
      ? DATA.BIODEX_ENTRIES
      : DATA.BIODEX_ENTRIES.filter((e) => e.zone === activeDexFilter);

    grid.innerHTML = filtered
      .map((entry) => {
        const unlocked = bvState.unlockedDex.includes(entry.id);
        return `
        <article class="bv-dex-card ${unlocked ? "" : "locked"}">
          <div style="display:flex; justify-content:space-between; gap:6px; align-items:center;">
            <strong style="font-size:0.86rem;">${unlocked ? entry.title : "🔒 Cơ chế chưa khám phá"}</strong>
          </div>
          <small style="font-size:0.7rem; font-weight:700; color:#588157;">${entry.tag}</small>
          <p style="font-size:0.78rem; line-height:1.42; color:#453224;">
            ${unlocked ? entry.summary : "Hãy thực hiện các thao tác thí nghiệm thực tế trong 3 phân khu để tự động ghi nhận thẻ kiến thức này."}
          </p>
          ${unlocked ? `<div style="font-size:0.74rem; padding:6px 8px; border-radius:8px; background:#f2e4c4;"><strong>💡 Bản chất HSG:</strong> ${entry.essence}</div>` : ""}
        </article>
      `;
      })
      .join("");
  }

  function renderOrdersModal() {
    const grid = document.getElementById("bv-orders-grid");
    grid.innerHTML = DATA.ORDERS.map((ord) => {
      const done = bvState.completedOrders.includes(ord.id);
      const ready = !done && isOrderSatisfied(ord.id);
      return `
        <article class="bv-order-card ${done ? "completed" : ready ? "ready" : ""}">
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:1.6rem;">${ord.avatar}</span>
            <div>
              <strong style="font-size:0.86rem; display:block;">${ord.title}</strong>
              <small style="font-size:0.72rem; color:#6b523e;">${ord.npc}</small>
            </div>
          </div>
          <p style="font-size:0.77rem; line-height:1.4; font-style:italic; color:#4b382a;">${ord.request}</p>
          <div style="font-size:0.73rem; padding:5px 7px; border-radius:7px; background:#f5ebd4;">
            <strong>Gợi ý:</strong> ${ord.hint}
          </div>
          <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; margin-top:auto;">
            <strong style="font-size:0.76rem; color:#9c6309;">🪙 +${ord.rewardGold} Xu • 🔬 +${ord.rewardRP} RP</strong>
            ${
              done
                ? `<span style="font-size:0.74rem; font-weight:800; color:#3a5a40;">✅ Đã giao</span>`
                : `<button class="bv-wood-btn ${ready ? "bv-btn-sage" : ""}" type="button" data-claim-order="${ord.id}" ${ready ? "" : "disabled"}>
                    ${ready ? "📦 Giao Đơn Ngay" : "Chưa đủ ĐK"}
                  </button>`
            }
          </div>
        </article>
      `;
    }).join("");
  }

  function refreshBioValleyUI() {
    const rank = getResearchRank(bvState.rp);
    document.getElementById("bv-rank-badge").textContent = rank.title;
    document.getElementById("bv-gold").textContent = getGold().toLocaleString("vi-VN");
    document.getElementById("bv-rp").textContent = bvState.rp.toLocaleString("vi-VN");
    document.getElementById("bv-biodex-count").textContent = `${bvState.unlockedDex.length}/${DATA.BIODEX_ENTRIES.length}`;

    const readyOrders = DATA.ORDERS.filter((o) => !bvState.completedOrders.includes(o.id) && isOrderSatisfied(o.id)).length;
    document.getElementById("bv-orders-ready-count").textContent = readyOrders;

    const soundBtn = document.getElementById("bv-btn-sound");
    const soundOn = window.BongCayBridge ? window.BongCayBridge.isSoundEnabled() : true;
    soundBtn.textContent = soundOn ? "🔊" : "🔇";

    // Phân khu 1
    const h = bvState.hydro;
    const hs = getHydrangeaState();
    const nInt = Math.round(h.n);
    const pInt = Math.round(h.p);
    const kInt = Math.round(h.k);
    const mgInt = Math.round(h.mg);

    document.getElementById("bv-liq-n").style.height = `${nInt}%`;
    document.getElementById("bv-liq-p").style.height = `${pInt}%`;
    document.getElementById("bv-liq-k").style.height = `${kInt}%`;
    document.getElementById("bv-liq-mg").style.height = `${mgInt}%`;
    document.getElementById("bv-val-n").textContent = `${nInt}%`;
    document.getElementById("bv-val-p").textContent = `${pInt}%`;
    document.getElementById("bv-val-k").textContent = `${kInt}%`;
    document.getElementById("bv-val-mg").textContent = `${mgInt}%`;

    const phPct = ((h.ph - 4.5) / 4.0) * 100;
    document.getElementById("bv-ph-needle").style.left = `${clamp(phPct, 0, 100)}%`;
    document.getElementById("bv-ph-value").textContent = `pH ${h.ph.toFixed(1)} • ${hs.colorLabel.split(" (")[0]}`;
    document.getElementById("bv-hydro-status").textContent = `🌸 Cẩm Tú Cầu: ${hs.colorLabel}`;
    document.getElementById("bv-hydro-health-tag").textContent = hs.osmoticShock
      ? "Sốc thẩm thấu"
      : hs.lackMg
      ? "Thiếu Mg"
      : hs.lackN
      ? "Thiếu Đạm"
      : "Tươi khỏe";

    // Phân khu 2
    const a = bvState.animal;
    const o2Int = Math.round(a.o2);
    const airInt = Math.round(a.airQuality);
    const adrInt = Math.round(a.adrenaline);
    const bpm = Math.round(70 + a.adrenaline * 0.9);
    document.getElementById("bv-o2-val").textContent = `${o2Int}%`;
    document.getElementById("bv-o2-bar").style.width = `${o2Int}%`;
    document.getElementById("bv-air-val").textContent = `${airInt}%`;
    document.getElementById("bv-air-bar").style.width = `${airInt}%`;
    document.getElementById("bv-adrenaline-val").textContent = `${adrInt}% (${bpm} BPM)`;
    document.getElementById("bv-adrenaline-bar").style.width = `${adrInt}%`;

    document.getElementById("bv-biochem-status").textContent = a.biochemChecked
      ? (a.electrolyteBalanced ? "Nội môi cân bằng" : "Mất điện giải nhẹ")
      : "Chưa kiểm tra";
    if (a.biochemChecked) {
      document.getElementById("bv-biochem-detail").textContent =
        `Đường huyết: ${a.biochemReadout.glucose} | pH máu: ${a.biochemReadout.bloodPh} | Áp suất thẩm thấu: ${a.biochemReadout.osmolarity}`;
    }

    // Phân khu 3
    const l = bvState.lab;
    document.getElementById("bv-lactose-val").textContent = `${Math.round(l.lactose)}%`;
    document.getElementById("bv-lactose-bar").style.width = `${Math.round(l.lactose)}%`;
    document.getElementById("bv-enzyme-count").textContent = l.enzymeCount;
    document.getElementById("bv-operon-state-tag").textContent = l.operonActive ? "Đang phiên mã Z,Y,A!" : "Đang ức chế";
    document.getElementById("bv-operon-caption").textContent = l.operonActive
      ? "✨ Lactose gắn vào protein ức chế -> RNA Polymerase đang trượt tổng hợp Enzyme!"
      : "🔒 Protein ức chế đang bám vùng O — RNA Polymerase đụng bật lại!";

    const melonIcons = ["🍈", "🍈✨", "🍉"];
    const melonTexts = [
      "Giống lưỡng bội 2n (Có nhiều hạt)",
      "Thể tứ bội 4n (Đã nhân đôi NST bằng Colchicine!)",
      "Dưa hấu tam bội 3n KHÔNG HẠT (4n × 2n thành công!)"
    ];
    document.getElementById("bv-watermelon-icon").textContent = melonIcons[l.melonStage] || "🍈";
    document.getElementById("bv-watermelon-stage").textContent = melonTexts[l.melonStage] || melonTexts[0];

    document.getElementById("bv-soil-toxin-val").textContent =
      l.soilToxin <= 20 ? `${l.soilToxin}% (Đất sạch sinh học!)` : `${l.soilToxin}% (Cần vi sinh phân giải)`;
    document.getElementById("bv-soil-toxin-bar").style.width = `${l.soilToxin}%`;

    const patientRect = document.getElementById("bv-pedigree-patient");
    const gtStatus = document.getElementById("bv-gene-therapy-status");
    if (l.geneTherapyDone) {
      patientRect.setAttribute("fill", "#588157");
      gtStatus.style.color = "#255c2a";
      gtStatus.textContent = "✅ Đã chữa trị bằng Liệu pháp Gene (Bổ sung alen trội lành tính)!";
    } else {
      patientRect.setAttribute("fill", "#d45d48");
      gtStatus.style.color = "#a93a2a";
      gtStatus.textContent = "III-2 mang kiểu gene đồng hợp lặn (aa)";
    }
  }

  // ===========================================================================
  // CHUYỂN PHÂN KHU, SỰ KIỆN NÚT BẤM & VÒNG LẶP 60FPS
  // ===========================================================================
  function switchBVZone(zone) {
    bvState.activeZone = zone;
    document.querySelectorAll(".bv-zone-tab").forEach((t) => t.classList.toggle("active", t.dataset.bvZone === zone));
    document.querySelectorAll(".bv-zone-stage").forEach((s) => s.classList.toggle("active", s.id === `bv-zone-${zone}`));
    selectedTool = null;
    refreshToolSelections();
    saveBVState();
    refreshBioValleyUI();
  }

  function switchBVLabTab(tab) {
    bvState.activeLabTab = tab;
    document.querySelectorAll(".bv-subtab-btn").forEach((b) => b.classList.toggle("active", b.dataset.bvLab === tab));
    document.querySelectorAll(".bv-lab-pane").forEach((p) => p.classList.toggle("active", p.id === `bv-lab-${tab}`));
    saveBVState();
  }

  document.getElementById("bv-btn-exit").addEventListener("click", () => {
    window.audioEngine.playClick();
    setScannerActive(false);
    saveBVState();
    if (window.BongCayBridge) window.BongCayBridge.setBioValleyOpen(false);
  });

  document.querySelectorAll(".bv-zone-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      window.audioEngine.playPopPickup();
      switchBVZone(btn.dataset.bvZone);
    });
  });

  document.querySelectorAll(".bv-subtab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      window.audioEngine.playPopPickup();
      switchBVLabTab(btn.dataset.bvLab);
    });
  });

  document.getElementById("bv-btn-scanner").addEventListener("click", () => {
    setScannerActive(!scannerActive);
  });

  document.getElementById("bv-btn-off-scanner").addEventListener("click", () => {
    window.audioEngine.playClick();
    setScannerActive(false);
  });

  document.getElementById("bv-btn-close-scanner").addEventListener("click", () => {
    window.audioEngine.playClick();
    document.getElementById("bv-scanner-modal").classList.add("hidden");
    if (scannerActive) document.getElementById("bv-scanner-lens").classList.remove("hidden");
  });

  document.getElementById("bv-btn-biodex").addEventListener("click", () => {
    window.audioEngine.playPageFlip();
    renderBioDexModal();
    document.getElementById("bv-biodex-modal").classList.remove("hidden");
  });

  document.querySelectorAll(".bv-dex-filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      window.audioEngine.playClick();
      activeDexFilter = btn.dataset.dexFilter;
      document.querySelectorAll(".bv-dex-filter-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderBioDexModal();
    });
  });

  document.getElementById("bv-biodex-toast").addEventListener("click", () => {
    document.getElementById("bv-biodex-toast").classList.add("hidden");
    window.audioEngine.playPageFlip();
    renderBioDexModal();
    document.getElementById("bv-biodex-modal").classList.remove("hidden");
  });

  document.getElementById("bv-btn-close-biodex").addEventListener("click", () => {
    window.audioEngine.playPageFlip();
    document.getElementById("bv-biodex-modal").classList.add("hidden");
  });

  document.getElementById("bv-btn-orders").addEventListener("click", () => {
    window.audioEngine.playPageFlip();
    renderOrdersModal();
    document.getElementById("bv-orders-modal").classList.remove("hidden");
  });

  document.getElementById("bv-btn-close-orders").addEventListener("click", () => {
    window.audioEngine.playClick();
    document.getElementById("bv-orders-modal").classList.add("hidden");
  });

  document.getElementById("bv-orders-grid").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-claim-order]");
    if (!btn) return;
    claimOrder(btn.dataset.claimOrder);
  });

  document.getElementById("bv-btn-sound").addEventListener("click", () => {
    if (window.BongCayBridge) {
      window.BongCayBridge.setSoundEnabled(!window.BongCayBridge.isSoundEnabled());
      refreshBioValleyUI();
    }
  });

  document.getElementById("bv-btn-test-deficiency").addEventListener("click", () => {
    bvState.hydro.mg = 24;
    bvState.hydro.n = 26;
    window.audioEngine.playGentleWarn();
    bounceSpring("plant", 0.22);
    spawnFloatingText("hydro", 180, 110, "🥀 Thiếu Mg & Đạm! Hãy nhỏ Mg và N", "#a93a2a");
    saveBVState();
    refreshBioValleyUI();
  });

  document.getElementById("bv-btn-trigger-storm").addEventListener("click", triggerCozyStormEvent);

  document.getElementById("bv-cross-mode").addEventListener("change", populateCrossParents);
  document.getElementById("bv-select-female").addEventListener("change", updateCrossLabels);
  document.getElementById("bv-select-male").addEventListener("change", updateCrossLabels);
  document.getElementById("bv-morgan-f").addEventListener("input", (e) => {
    document.getElementById("bv-morgan-f-val").textContent = `${e.target.value}%`;
  });
  document.getElementById("bv-btn-run-cross").addEventListener("click", runGeneticCross);

  document.getElementById("bv-btn-drop-lactose").addEventListener("click", () => {
    const w = operonCanvas.width / (window.devicePixelRatio || 1);
    const h = operonCanvas.height / (window.devicePixelRatio || 1);
    applyOperonLactose(w * 0.43, h * 0.45);
  });

  document.getElementById("bv-btn-colchicine").addEventListener("click", () => {
    if (bvState.lab.melonStage === 0) {
      bvState.lab.melonStage = 1;
      window.audioEngine.playSparkle();
      saveBVState();
      refreshBioValleyUI();
    }
  });

  document.getElementById("bv-btn-cross-3n").addEventListener("click", () => {
    if (bvState.lab.melonStage >= 1) {
      bvState.lab.melonStage = 2;
      window.audioEngine.playOrderComplete();
      unlockBioDex("polyploid_3n");
      saveBVState();
      refreshBioValleyUI();
    } else {
      window.audioEngine.playGentleWarn();
    }
  });

  document.getElementById("bv-btn-reset-melon").addEventListener("click", () => {
    bvState.lab.melonStage = 0;
    saveBVState();
    refreshBioValleyUI();
  });

  document.getElementById("bv-btn-microbe-soil").addEventListener("click", () => {
    bvState.lab.soilToxin = Math.max(8, bvState.lab.soilToxin - 32);
    window.audioEngine.playBubble(4);
    saveBVState();
    refreshBioValleyUI();
  });

  document.getElementById("bv-btn-rdna-reset").addEventListener("click", () => {
    bvState.lab.rdnaProgress = 0;
    saveBVState();
    initRdnaGrid();
    refreshBioValleyUI();
  });

  document.getElementById("bv-hw-select").addEventListener("change", renderHWCounts);
  document.getElementById("bv-btn-hw-yes").addEventListener("click", () => verifyHardyWeinberg(true));
  document.getElementById("bv-btn-hw-no").addEventListener("click", () => verifyHardyWeinberg(false));

  document.getElementById("bv-btn-gene-therapy").addEventListener("click", () => {
    const deduce = document.getElementById("bv-pedigree-deduce").value;
    const gtStatus = document.getElementById("bv-gene-therapy-status");
    if (deduce !== "Aa_Aa") {
      window.audioEngine.playGentleWarn();
      gtStatus.style.color = "#a93a2a";
      gtStatus.textContent = "⚠️ Hãy chọn đúng kiểu gene bố mẹ (II-1 × II-2) trước! Bố mẹ bình thường sinh con bệnh (aa) → cả hai đều dị hợp Aa × Aa.";
      return;
    }
    bvState.lab.geneTherapyDone = true;
    window.audioEngine.playOrderComplete();
    if (bvState.lab.hwVerified) unlockBioDex("hardy_pedigree");
    saveBVState();
    refreshBioValleyUI();
  });

  // ===========================================================================
  // KHỞI ĐỘNG & VÒNG LẶP RENDER 60FPS CHO BIOVALLEY (THROTTLED UI SYNC)
  // ===========================================================================
  populateCrossParents();
  initRdnaGrid();
  initHardyWeinberg();
  switchBVZone(bvState.activeZone || "hydro");
  switchBVLabTab(bvState.activeLabTab || "cross");
  refreshBioValleyUI();

  window.BioValleyApp = {
    open(zone = "hydro") {
      if (window.BongCayBridge) window.BongCayBridge.setBioValleyOpen(true);
      switchBVZone(zone);
      refreshBioValleyUI();
    },
    close() {
      setScannerActive(false);
      saveBVState();
      if (window.BongCayBridge) window.BongCayBridge.setBioValleyOpen(false);
    }
  };

  let lastBvTime = performance.now();
  let uiThrottleAccum = 0;

  function bvLoop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastBvTime) / 1000));
    lastBvTime = now;
    perfSec += dt;

    if (window.BongCayBridge && window.BongCayBridge.isBioValleyOpen()) {
      updateSprings(dt);
      if (bvState.activeZone === "hydro") {
        drawHydroScene(dt);
      } else if (bvState.activeZone === "animal") {
        drawAnimalScene(dt);
      } else if (bvState.activeZone === "lab" && bvState.activeLabTab === "operon") {
        drawOperonScene(dt);
      }
      drawECGFrame(dt);
      drawXylemPhloemFrame(dt);

      // Cập nhật thanh O2, Không khí & Ống nghiệm khoáng mỗi 0.35s thay vì 60Hz
      uiThrottleAccum += dt;
      if (uiThrottleAccum >= 0.35) {
        uiThrottleAccum = 0;
        refreshBioValleyUI();
      }
    }

    requestAnimationFrame(bvLoop);
  }

  requestAnimationFrame(bvLoop);
})();
