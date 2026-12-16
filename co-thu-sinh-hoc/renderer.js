/**
 * ENGINE ĐỒ HỌA CANVAS 2D HOÀI NIỆM VIỆT NAM (60FPS ANTI-LAG)
 * - Bầu trời thời gian thực (Bình minh, Sáng, Trưa, Hoàng hôn, Đêm) & Thời tiết (Nắng / Mưa + gợn nước)
 * - Cây Cổ Thụ 30 cấp độ sinh trưởng trực quan khác biệt từng cấp (Hạt nứt -> Mầm 2 lá -> Cây non -> Trưởng thành -> Đại cổ thụ che rợp màn hình)
 * - Mô phỏng Quang hợp (06:00 - 17:59: nắng, CO2 vào, O2 ra) & Hô hấp thực vật (18:00 - 05:59: O2 vào, CO2 ra)
 * - Nông trại 2 lô đất tương tác trực tiếp (5 loại cây x 5 giai đoạn + Héo + Chết + Chín rộ)
 * - Nhân vật con người vẽ chi tiết có hồn (đầu, tóc, mặt, áo quần, khăn quàng, áo dài, cặp sách, tay chân khớp chuyển động)
 * - Đầy đủ hoạt cảnh theo giờ + 4 trò chơi tuổi thơ (Đá cầu, Bắn bi, Nhảy dây, Lia lon) + Tối (Xem ĐT ánh sáng xanh, Uống trà, Dắt chó)
 * - Hoạt cảnh kịch tính & lắng đọng Tối 12/01/2027: Hội thợ cưa chặt cây & Gốc cây Hồi ức
 */

(function () {
  // Hàm băm giả ngẫu nhiên tất định để vẽ cây ổn định ở mỗi cấp độ
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function hexToRgb(hex) {
    const n = parseInt(hex.replace("#", ""), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function lerpColor(c1, c2, t) {
    const a = hexToRgb(c1);
    const b = hexToRgb(c2);
    const r = Math.round(lerp(a[0], b[0], t));
    const g = Math.round(lerp(a[1], b[1], t));
    const bl = Math.round(lerp(a[2], b[2], t));
    return `rgb(${r},${g},${bl})`;
  }

  class WorldRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = 1280;
      this.height = 720;
      this.worldWidth = 1894;
      this.cameraX = 0;
      this.cameraMode = "tree"; // 'tree' | 'farm'
      this.cameraInitialized = false;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.timeSec = 0;
      this.cachedTree = null;
      this.cachedTreeKey = "";

      // Hạt giới hạn số lượng để tối ưu 60FPS mượt trên cả máy yếu & điện thoại
      this.rainDrops = [];
      this.ripples = [];
      this.fallingLeaves = [];
      this.bioParticles = [];
      this.birds = [];
      this.clouds = [];
      this.stars = [];
      this.sawChips = [];
      this.celebrationSparks = [];
      this.walkers = [];
      this.nextWalkerSpawn = 0;

      // Tương tác chuột trên Canvas
      this.hoverTarget = null; // { type: 'plot', index: 0|1 } | { type: 'barn' } | { type: 'tree' } | { type: 'stump' }
      this.hitBoxes = {
        plots: [null, null],
        barn: null,
        stump: null,
        tree: null
      };

      // Hoạt cảnh chặt cây 12/01/2027
      this.cutscene = {
        active: false,
        elapsed: 0,
        duration: 15.2,
        lastSawSound: 0,
        fallSoundPlayed: false,
        shake: 0,
        onComplete: null
      };

      this._initStaticDecor();
      this.resize();
      window.addEventListener("resize", () => this.resize());
    }

    _initStaticDecor() {
      const rand = mulberry32(1995);
      for (let i = 0; i < 55; i++) {
        this.stars.push({
          x: rand(),
          y: rand() * 0.48,
          r: 0.7 + rand() * 1.5,
          phase: rand() * Math.PI * 2
        });
      }
      for (let i = 0; i < 6; i++) {
        this.clouds.push({
          x: rand() * 1.2,
          y: 0.08 + rand() * 0.2,
          scale: 0.65 + rand() * 0.65,
          speed: 0.004 + rand() * 0.005
        });
      }
    }

    resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      this.width = Math.max(320, rect.width);
      this.height = Math.max(360, rect.height);
      const isPortrait = this.width < 680;
      this.worldWidth = isPortrait
        ? Math.max(Math.round(this.width * 1.92), 680)
        : Math.max(Math.round(this.width * 1.48), 1280);
      this.cameraX = this.cameraMode === "farm" ? 0 : Math.max(0, this.worldWidth - this.width);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.cachedTreeKey = ""; // Tính lại hình học cây theo khung mới
    }

    _getTreeX() {
      return this.worldWidth * (this.width < 680 ? 0.77 : 0.72);
    }

    triggerTreeCelebration() {
      const tx = this._getTreeX();
      const ty = this.height * 0.56;
      for (let i = 0; i < 22; i++) {
        if (this.celebrationSparks.length >= 28) this.celebrationSparks.shift();
        const ang = Math.random() * Math.PI * 2;
        const spd = 28 + Math.random() * 68;
        this.celebrationSparks.push({
          x: tx + (Math.random() - 0.5) * 64,
          y: ty + (Math.random() - 0.5) * 44,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          life: 0,
          maxLife: 0.9 + Math.random() * 0.55,
          color: Math.random() < 0.65 ? "#ffe27a" : "#9ce67a"
        });
      }
    }

    start2027Cutscene(onComplete) {
      this.cutscene.active = true;
      this.cutscene.elapsed = 0;
      this.cutscene.lastSawSound = 0;
      this.cutscene.fallSoundPlayed = false;
      this.cutscene.shake = 0;
      this.cutscene.onComplete = onComplete;
      this.sawChips = [];

      // Chim bay tán loạn nếu đang đậu
      this.birds.forEach((b) => {
        b.state = "flee";
        b.vx = (Math.random() > 0.5 ? 1 : -1) * (110 + Math.random() * 80);
        b.vy = -(70 + Math.random() * 60);
      });
    }

    // =========================================================================
    // THUẬT TOÁN SINH CÂY CỔ THỤ 30 CẤP ĐỘ (MỖI CẤP KHÁC BIỆT RÕ RỆT)
    // =========================================================================
    _getTreeGeometry(level) {
      const lv = clamp(Math.floor(level), 1, 30);
      const key = `${lv}_${Math.round(this.width)}_${Math.round(this.height)}_${this.worldWidth}`;
      if (this.cachedTree && this.cachedTreeKey === key) {
        return this.cachedTree;
      }

      const W = this.width;
      const H = this.height;
      const isPortrait = W < 680;
      const groundY = H * 0.66;
      const treeX = this._getTreeX();
      const rand = mulberry32(2027 + lv * 137);

      const geo = {
        level: lv,
        baseX: treeX,
        baseY: groundY - 6,
        branches: [],
        leaves: [],
        roots: [],
        aerialRoots: [],
        perches: [],
        trunkWidth: 4,
        trunkHeight: 20,
        canopyRadius: 20
      };

      // Cấp 1 - 3: Hạt nứt mầm -> Mầm cong -> Cây mầm 2 lá nhỏ
      if (lv <= 3) {
        geo.trunkHeight = lv === 1 ? 10 : lv === 2 ? 22 : 36;
        geo.trunkWidth = lv === 1 ? 3 : 4;
        geo.canopyRadius = 24;
        this.cachedTree = geo;
        this.cachedTreeKey = key;
        return geo;
      }

      // Quy mô hình học tăng đơn điệu và rõ nét từng cấp từ 4 -> 30 (ưu tiên tỷ lệ đẹp trên điện thoại dọc)
      const widthScale = isPortrait ? W / 430 : W / 1180;
      const scaleFactor = Math.min(widthScale, H / 740);
      const s = clamp(scaleFactor, 0.68, 1.25);

      let trunkH, trunkW, maxDepth, spreadBase, leafClusterSize;
      if (lv <= 10) {
        // Cấp 4 - 10: Cây non thân mảnh -> bắt đầu phân nhánh nhỏ, tán thưa
        const t = (lv - 4) / 6; // 0..1
        trunkH = lerp(52, 118, t) * s;
        trunkW = lerp(6, 17, t) * s;
        maxDepth = lv <= 5 ? 2 : lv <= 8 ? 3 : 4;
        spreadBase = lerp(0.36, 0.52, t);
        leafClusterSize = lerp(13, 22, t) * s;
      } else if (lv <= 20) {
        // Cấp 11 - 20: Cây trưởng thành -> thân dày dần, có rễ nổi, tán xum xuê nhiều tầng
        const t = (lv - 11) / 9;
        trunkH = lerp(128, 185, t) * s;
        trunkW = lerp(22, 54, t) * s;
        maxDepth = lv <= 14 ? 4 : 5;
        spreadBase = lerp(0.55, 0.72, t);
        leafClusterSize = lerp(24, 36, t) * s;
      } else {
        // Cấp 21 - 30: Cây đại thụ -> Cấp 30 khổng lồ, rễ chằng chịt, tán rộng che gần kín màn hình
        const t = (lv - 21) / 9;
        trunkH = lerp(195, 245, t) * s;
        trunkW = lerp(64, 138, t) * s;
        maxDepth = lv <= 25 ? 5 : 6;
        spreadBase = lerp(0.76, 1.06, t);
        leafClusterSize = lerp(38, 64, t) * s;
      }

      geo.trunkWidth = trunkW;
      geo.trunkHeight = trunkH;

      // Tạo rễ nổi (từ cấp 9 bắt đầu hé rễ, cấp 11-20 rõ rễ nổi, cấp 21-30 rễ chằng chịt khổng lồ)
      if (lv >= 9) {
        const rootCount = lv <= 10 ? 2 : lv <= 20 ? 3 + Math.floor((lv - 11) * 0.6) : 9 + Math.floor((lv - 20) * 0.9);
        for (let i = 0; i < rootCount; i++) {
          const frac = rootCount === 1 ? 0.5 : i / (rootCount - 1);
          const dir = (frac - 0.5) * 2; // -1 .. 1
          const len = (trunkW * 0.9 + (lv - 8) * 7.5 * s) * (0.75 + rand() * 0.5);
          const startX = treeX + dir * trunkW * 0.36;
          const startY = geo.baseY - trunkW * 0.12;
          const endX = treeX + dir * (trunkW * 0.5 + len);
          const endY = geo.baseY + 8 + Math.abs(dir) * 14 * s + rand() * 8 * s;
          const ctrlX = lerp(startX, endX, 0.45) + (rand() - 0.5) * 18 * s;
          const ctrlY = startY + 2 + rand() * 10 * s;
          geo.roots.push({
            x1: startX,
            y1: startY,
            cx: ctrlX,
            cy: ctrlY,
            x2: endX,
            y2: endY,
            w: Math.max(3, trunkW * (0.16 + (1 - Math.abs(dir) * 0.4) * 0.12))
          });
        }
      }

      // Đệ quy tạo cành cây
      const growBranch = (x1, y1, angle, length, width, depth) => {
        const x2 = x1 + Math.cos(angle) * length;
        const y2 = y1 + Math.sin(angle) * length;
        const bend = (rand() - 0.5) * length * 0.18;
        const cx = (x1 + x2) * 0.5 + Math.cos(angle + Math.PI / 2) * bend;
        const cy = (y1 + y2) * 0.5 + Math.sin(angle + Math.PI / 2) * bend;

        geo.branches.push({ x1, y1, cx, cy, x2, y2, w1: width, w2: width * 0.68, depth });

        // Điểm chim đậu ở các cành tầm trung
        if (depth >= 2 && depth <= 4 && y2 < geo.baseY - 70) {
          geo.perches.push({ x: x2, y: y2 - 3 });
        }

        // Rễ phụ cây đa buông rủ từ cành lớn (Cấp 21 - 30)
        if (lv >= 21 && depth === 2 && Math.abs(x2 - treeX) > trunkW * 0.55) {
          const maxAerial = lv - 19;
          if (geo.aerialRoots.length < maxAerial && rand() < 0.78) {
            const reachGround = lv >= 26 && rand() < 0.55;
            const dropY = reachGround
              ? geo.baseY + 4
              : y2 + (geo.baseY - y2) * (0.45 + ((lv - 20) / 10) * 0.45);
            geo.aerialRoots.push({
              x: x2 + (rand() - 0.5) * 10,
              y1: y2 + 2,
              y2: dropY,
              thickness: (1.8 + (lv - 20) * 0.35) * s,
              reachGround
            });
          }
        }

        if (depth >= maxDepth) {
          // Đỉnh cành tạo chùm tán lá
          const puffs = lv <= 8 ? 2 : lv <= 18 ? 3 : 4;
          for (let p = 0; p < puffs; p++) {
            const ox = (rand() - 0.5) * leafClusterSize * 1.35;
            const oy = (rand() - 0.55) * leafClusterSize * 0.95;
            geo.leaves.push({
              x: x2 + ox,
              y: y2 + oy,
              rx: leafClusterSize * (0.85 + rand() * 0.55),
              ry: leafClusterSize * (0.62 + rand() * 0.38),
              shade: p % 3, // 0: tối nền, 1: trung gian, 2: sáng nắng
              phase: rand() * Math.PI * 2
            });
          }
          return;
        }

        // Thêm tán lá đệm ở tầng cành giữa cho cây từ cấp 12+ để tán lá dày nhiều tầng
        if (lv >= 12 && depth >= maxDepth - 2) {
          geo.leaves.push({
            x: x2 + (rand() - 0.5) * leafClusterSize,
            y: y2 - leafClusterSize * 0.25,
            rx: leafClusterSize * (1.05 + (lv > 22 ? 0.35 : 0)),
            ry: leafClusterSize * 0.72,
            shade: depth === maxDepth - 2 ? 0 : 1,
            phase: rand() * Math.PI * 2
          });
        }

        // Số nhánh con ở mỗi chạc
        let childCount = 2;
        if (lv === 4 && depth === 1) childCount = 2;
        else if (lv >= 7 && depth === 1 && rand() < 0.65) childCount = 3;
        else if (lv >= 16 && depth <= 2) childCount = 3;
        else if (lv >= 25 && depth <= 3 && rand() < 0.55) childCount = 3;

        // Cấp 4-7 giới hạn tỉa bớt để thấy rõ sự khác biệt từng cấp một
        if (lv <= 7 && depth === maxDepth - 1 && geo.branches.length > lv * 2) {
          childCount = 1;
        }

        for (let i = 0; i < childCount; i++) {
          const frac = childCount === 1 ? 0 : (i / (childCount - 1) - 0.5) * 2;
          const spread = spreadBase * (0.82 + rand() * 0.32);
          // Cấp 24-30 cành vươn ngang rất rộng che khắp bầu trời
          const wideBoost = lv >= 22 ? (lv - 21) * 0.032 : 0;
          const nextAngle = angle + frac * (spread + wideBoost) + (rand() - 0.5) * 0.14;
          const lenRatio = lv >= 24 ? (0.76 + rand() * 0.12) : (0.7 + rand() * 0.12);
          growBranch(x2, y2, nextAngle, length * lenRatio, width * 0.66, depth + 1);
        }
      };

      // Thân chính mọc từ gốc lên chạc đầu tiên
      const lean = lv >= 15 ? -0.04 : -0.02;
      growBranch(treeX, geo.baseY, -Math.PI / 2 + lean, trunkH, trunkW, 1);

      // Ở Cấp 25 - 30: Bổ sung thêm các cành đại thụ vươn ngang sang trái che rợp cả khu đường & nông trại
      if (lv >= 25) {
        const extraT = (lv - 24) / 6; // 0.16 .. 1.0
        const forkY = geo.baseY - trunkH * 0.82;
        const leftReach = lerp(120, 250, extraT) * s;
        const rightReach = lerp(95, 185, extraT) * s;
        growBranch(treeX - trunkW * 0.2, forkY, -Math.PI * 0.77, leftReach, trunkW * 0.45, 3);
        growBranch(treeX + trunkW * 0.2, forkY, -Math.PI * 0.23, rightReach, trunkW * 0.42, 3);
      }

      // Sắp xếp lá theo lớp độ sâu (tối vẽ trước, sáng vẽ sau)
      geo.leaves.sort((a, b) => a.shade - b.shade);
      geo.canopyRadius = lv <= 10 ? 75 * s : lv <= 20 ? 180 * s : lerp(240, 480, (lv - 21) / 9) * s;

      this.cachedTree = geo;
      this.cachedTreeKey = key;
      return geo;
    }

    // =========================================================================
    // VÒNG LẶP CẬP NHẬT & VẼ KHUNG CẢNH CHÍNH
    // =========================================================================
    render(dt, worldState) {
      this.timeSec += dt;
      const ctx = this.ctx;
      const W = this.width;
      const H = this.height;
      const worldW = this.worldWidth;
      const treeX = this._getTreeX();

      // Camera panning mượt giữa "Xem Vườn" (cameraX = 0) và "Ngắm Cây" (cameraX = worldW - W)
      this.cameraMode = worldState.viewMode || "tree";
      const targetCamX = this.cameraMode === "farm" ? 0 : Math.max(0, worldW - W);
      if (!this.cameraInitialized) {
        this.cameraX = targetCamX;
        this.cameraInitialized = true;
      } else {
        this.cameraX = lerp(this.cameraX, targetCamX, Math.min(1, dt * 6.5));
      }

      // Xử lý tiến trình hoạt cảnh chặt cây 12/01/2027 nếu đang diễn ra
      let treeFallAngle = 0;
      let treeFallAlpha = 1;
      if (this.cutscene.active) {
        this.cutscene.elapsed += dt;
        const t = this.cutscene.elapsed;

        if (t >= 3.5 && t <= 9.2) {
          // Giai đoạn cưa cây
          this.cutscene.shake = Math.sin(this.timeSec * 36) * 2.2;
          if (t - this.cutscene.lastSawSound > 0.45) {
            this.cutscene.lastSawSound = t;
            if (window.audioEngine) window.audioEngine.playSawStroke();
            this._spawnSawChips(treeX, H * 0.66 - 22);
          }
          if (Math.random() < 0.35) {
            this._spawnSingleFallingLeaf(treeX + (Math.random() - 0.5) * 200, H * 0.32);
          }
        } else if (t > 9.2 && t <= 12.2) {
          // Cây nghiêng và đổ rầm xuống
          if (!this.cutscene.fallSoundPlayed) {
            this.cutscene.fallSoundPlayed = true;
            if (window.audioEngine) window.audioEngine.playTreeFall();
          }
          const p = clamp((t - 9.2) / 2.6, 0, 1);
          const eased = p * p * p;
          treeFallAngle = eased * (Math.PI * 0.48);
          treeFallAlpha = clamp(1 - Math.max(0, (p - 0.72) / 0.28), 0, 1);
          this.cutscene.shake = p > 0.82 ? Math.sin(this.timeSec * 50) * 6 * (1 - p + 0.1) : 1;
        } else {
          this.cutscene.shake = 0;
          if (t > 12.2) treeFallAlpha = 0;
        }

        if (t >= this.cutscene.duration) {
          this.cutscene.active = false;
          const cb = this.cutscene.onComplete;
          this.cutscene.onComplete = null;
          if (cb) cb();
        }
      }

      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      if (this.cutscene.shake) {
        ctx.translate(this.cutscene.shake, Math.abs(this.cutscene.shake) * 0.4);
      }

      const hour = worldState.hour;
      const isRainy = worldState.weather === "rainy";
      const isChopped = this.cutscene.active
        ? this.cutscene.elapsed > 12.2
        : worldState.treeChopped;

      // 1. Bầu trời, Mặt trời / Mặt trăng, Mây, Sương sớm & Ngôi làng xa (Screen-space + parallax)
      this._drawSkyAndBackdrop(ctx, W, H, hour, isRainy, this.cameraX);

      // BẮT ĐẦU WORLD-SPACE (DỊCH CHUYỂN MƯỢT THEO CAMERA X)
      ctx.save();
      ctx.translate(-this.cameraX, 0);

      // 2. Nền cỏ, gò đất gốc cây, hàng rào gỗ và con đường làng
      this._drawGroundAndVillageRoad(ctx, worldW, H, hour, isRainy);

      // 2b. Nhà Kho Nông Trại Mỹ (American Red Barn) ở khu nông trại bên trái
      this._drawAmericanBarn(ctx, worldW, H, hour, isRainy);

      // 3. Khu Nông Trại bên trái (2 lô ruộng rõ rệt)
      this._drawFarmArea(ctx, worldW, H, worldState.plots, hour, isRainy);

      // 4. Đèn đường cổ điển (bật sáng vàng ấm từ 18:00 - 05:45)
      const lampOn = hour >= 18 || hour < 5.75;
      this._drawStreetLampBack(ctx, worldW, H, lampOn);

      // 5. Cây Cổ Thụ (30 cấp) HOẶC Gốc Cây Bị Chặt sau Tối 12/01/2027
      if (isChopped) {
        this._drawChoppedStumpScene(ctx, worldW, H, hour);
      } else {
        this.hitBoxes.stump = null;
        if (this.cutscene.active && this.cutscene.elapsed > 9.2) {
          // Vẽ gốc vừa bị cắt bên dưới trong lúc thân cây đang ngã
          this._drawChoppedStumpScene(ctx, worldW, H, hour, true);
        }
        if (treeFallAlpha > 0.01) {
          this._drawProceduralTree(ctx, worldW, H, worldState.treeLevel, hour, isRainy, treeFallAngle, treeFallAlpha);
        }
      }

      // 6. Mô phỏng Sinh học: Quang hợp (Ban ngày 06:00-17:59) & Hô hấp (Ban đêm 18:00-05:59)
      if (!isChopped && !this.cutscene.active) {
        this._updateAndDrawBioSimulation(ctx, dt, worldW, H, worldState.treeLevel, hour, isRainy);
      }

      // 7. Hiệu ứng mở khóa theo cấp cây: Lá rơi (Cấp 8+) & Chim chóc đậu cành (Cấp 12+)
      if (!isChopped) {
        this._updateAndDrawFallingLeaves(ctx, dt, worldW, H, worldState.treeLevel, hour, isRainy);
        this._updateAndDrawBirds(ctx, dt, worldW, H, worldState.treeLevel, hour, isRainy);
      }

      // 8. Đời sống con người quanh gốc cây & Hoạt cảnh thợ cưa 12/01/2027
      if (this.cutscene.active) {
        this._draw2027LumberjackCutscene(ctx, dt, worldW, H);
      } else if (!isRainy && !isChopped) {
        this._updateAndDrawVillageLife(ctx, dt, worldW, H, worldState);
      }

      // 9. Ánh đèn vàng ấm phủ phía trước vào buổi tối (World-space)
      if (lampOn) {
        this._drawStreetLampGlow(ctx, worldW, H);
      }

      // 9b. Hạt lấp lánh chúc mừng khi chăm cây đúng / lên cấp
      if (this.celebrationSparks.length > 0) {
        ctx.save();
        for (let i = this.celebrationSparks.length - 1; i >= 0; i--) {
          const sp = this.celebrationSparks[i];
          sp.life += dt;
          if (sp.life >= sp.maxLife) {
            this.celebrationSparks.splice(i, 1);
            continue;
          }
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vy -= 18 * dt;
          ctx.globalAlpha = clamp(1 - sp.life / sp.maxLife, 0, 1);
          ctx.fillStyle = sp.color;
          ctx.font = "700 13px sans-serif";
          ctx.fillText("✦", sp.x, sp.y);
        }
        ctx.restore();
      }

      ctx.restore(); // KẾT THÚC WORLD-SPACE

      // 10. Thời tiết Mưa & Gợn nước + Lớp phủ hoài niệm (Screen-space)
      if (isRainy) {
        this._updateAndDrawRain(ctx, dt, W, H);
      }
      this._drawRetroFilmOverlay(ctx, W, H, hour, isRainy, isChopped);

      ctx.restore();
    }

    // =========================================================================
    // 1. BẦU TRỜI THỜI GIAN THỰC & HẬU CẢNH LÀNG QUÊ VIỆT NAM
    // =========================================================================
    _getSkyPalette(hour, isRainy) {
      if (isRainy) {
        const isNight = hour >= 18.5 || hour < 5.5;
        if (isNight) return { top: "#1b242c", mid: "#28353f", bot: "#3a4952", ambient: 0.35 };
        return { top: "#53646d", mid: "#73858c", bot: "#9aa8a4", ambient: 0.72 };
      }

      // Nội suy mượt qua các khung giờ trong ngày
      const keyframes = [
        { h: 0, top: "#0f172a", mid: "#1c2a48", bot: "#2b3b5c", ambient: 0.32 },
        { h: 5, top: "#1c2847", mid: "#3e4668", bot: "#7b6274", ambient: 0.42 },
        { h: 6.2, top: "#4f749c", mid: "#c78b73", bot: "#f6cfa0", ambient: 0.75 },
        { h: 8.5, top: "#5c9ecf", mid: "#9cc9dd", bot: "#f3ebd1", ambient: 1.0 },
        { h: 12.5, top: "#4c93cb", mid: "#92c5de", bot: "#f7f0d6", ambient: 1.05 },
        { h: 15.8, top: "#5b8fb8", mid: "#b9b8a5", bot: "#f5d7a1", ambient: 0.96 },
        { h: 17.5, top: "#4c436b", mid: "#c66949", bot: "#f3b05a", ambient: 0.82 },
        { h: 18.8, top: "#1e2749", mid: "#453b61", bot: "#6d5263", ambient: 0.45 },
        { h: 20.2, top: "#10182c", mid: "#1d2c4d", bot: "#2b3d5e", ambient: 0.33 },
        { h: 24, top: "#0f172a", mid: "#1c2a48", bot: "#2b3b5c", ambient: 0.32 }
      ];

      let k1 = keyframes[0];
      let k2 = keyframes[keyframes.length - 1];
      for (let i = 0; i < keyframes.length - 1; i++) {
        if (hour >= keyframes[i].h && hour <= keyframes[i + 1].h) {
          k1 = keyframes[i];
          k2 = keyframes[i + 1];
          break;
        }
      }
      const span = Math.max(0.01, k2.h - k1.h);
      const t = clamp((hour - k1.h) / span, 0, 1);

      return {
        top: lerpColor(k1.top, k2.top, t),
        mid: lerpColor(k1.mid, k2.mid, t),
        bot: lerpColor(k1.bot, k2.bot, t),
        ambient: lerp(k1.ambient, k2.ambient, t)
      };
    }

    _drawSkyAndBackdrop(ctx, W, H, hour, isRainy, camX = 0) {
      const pal = this._getSkyPalette(hour, isRainy);
      const skyGrad = ctx.createLinearGradient(0, 0, 0, H * 0.65);
      skyGrad.addColorStop(0, pal.top);
      skyGrad.addColorStop(0.55, pal.mid);
      skyGrad.addColorStop(1, pal.bot);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H);

      // Sao đêm lấp lánh (18:30 - 05:30 khi trời không mưa)
      if (!isRainy && (hour >= 18.4 || hour <= 5.6)) {
        const starAlpha = hour >= 18.4 ? clamp((hour - 18.4) / 1.2, 0, 0.85) : clamp((5.6 - hour) / 1.1, 0, 0.85);
        ctx.fillStyle = "#fff8e7";
        this.stars.forEach((st) => {
          const tw = 0.45 + 0.55 * Math.sin(this.timeSec * 1.8 + st.phase);
          ctx.globalAlpha = starAlpha * tw;
          ctx.beginPath();
          ctx.arc(st.x * W, st.y * H, st.r, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
      }

      // Mặt trời (05:45 - 18:15) hoặc Mặt trăng (18:15 - 05:45)
      if (!isRainy) {
        if (hour >= 5.75 && hour <= 18.25) {
          const p = (hour - 5.75) / 12.5;
          const sunX = lerp(W * 0.14, W * 0.86, p);
          const sunY = H * 0.48 - Math.sin(p * Math.PI) * (H * 0.35);
          const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 78);
          const isSunset = hour > 16.2 || hour < 7;
          sunGlow.addColorStop(0, isSunset ? "#fff2cc" : "#fffbe6");
          sunGlow.addColorStop(0.35, isSunset ? "rgba(255, 168, 76, 0.65)" : "rgba(255, 232, 148, 0.55)");
          sunGlow.addColorStop(1, "rgba(255, 200, 110, 0)");
          ctx.fillStyle = sunGlow;
          ctx.beginPath();
          ctx.arc(sunX, sunY, 78, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = isSunset ? "#ffd28a" : "#fff7cc";
          ctx.beginPath();
          ctx.arc(sunX, sunY, 23, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const nightP = hour > 18.25 ? (hour - 18.25) / 11.5 : (hour + 5.75) / 11.5;
          const moonX = lerp(W * 0.18, W * 0.82, clamp(nightP, 0, 1));
          const moonY = H * 0.42 - Math.sin(clamp(nightP, 0, 1) * Math.PI) * (H * 0.27);
          const mGlow = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, 54);
          mGlow.addColorStop(0, "rgba(255, 247, 214, 0.55)");
          mGlow.addColorStop(1, "rgba(255, 247, 214, 0)");
          ctx.fillStyle = mGlow;
          ctx.beginPath();
          ctx.arc(moonX, moonY, 54, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#fcf3cf";
          ctx.beginPath();
          ctx.arc(moonX, moonY, 18, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Mây vẽ tay trôi nhẹ
      this.clouds.forEach((c) => {
        c.x += c.speed * 0.016;
        if (c.x > 1.22) c.x = -0.22;
        const cx = c.x * W;
        const cy = c.y * H;
        const s = c.scale;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(s, s);
        ctx.fillStyle = isRainy
          ? "rgba(92, 106, 112, 0.58)"
          : hour >= 18.5 || hour < 5.5
          ? "rgba(62, 76, 108, 0.35)"
          : hour > 16.3
          ? "rgba(255, 214, 168, 0.68)"
          : "rgba(255, 251, 240, 0.78)";
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.arc(26, -6, 34, 0, Math.PI * 2);
        ctx.arc(58, 0, 26, 0, Math.PI * 2);
        ctx.arc(-24, 5, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Dãy đồi xa mờ & Lũy tre làng + Mái nhà ngói đỏ hoài niệm (có parallax theo camera)
      const hillY = H * 0.58;
      const nightDim = pal.ambient;
      const parallaxX = -camX * 0.22;
      const spanW = W + Math.max(260, this.worldWidth * 0.35);

      ctx.save();
      ctx.translate(parallaxX, 0);

      ctx.fillStyle = isRainy
        ? "#5d716c"
        : lerpColor("#26353a", "#85a889", clamp(nightDim, 0, 1));
      ctx.beginPath();
      ctx.moveTo(-80, hillY);
      ctx.quadraticCurveTo(spanW * 0.22, hillY - 64, spanW * 0.48, hillY - 20);
      ctx.quadraticCurveTo(spanW * 0.76, hillY - 76, spanW + 80, hillY - 16);
      ctx.lineTo(spanW + 80, H);
      ctx.lineTo(-80, H);
      ctx.closePath();
      ctx.fill();

      // Dải đồi gần hơn + Mái nhà ngói quê
      ctx.fillStyle = isRainy
        ? "#4d6359"
        : lerpColor("#1e2d28", "#678f63", clamp(nightDim, 0, 1));
      ctx.beginPath();
      ctx.moveTo(-80, hillY + 18);
      ctx.quadraticCurveTo(spanW * 0.34, hillY - 24, spanW * 0.64, hillY + 10);
      ctx.quadraticCurveTo(spanW * 0.86, hillY - 22, spanW + 80, hillY + 14);
      ctx.lineTo(spanW + 80, H);
      ctx.lineTo(-80, H);
      ctx.closePath();
      ctx.fill();

      // Ngôi nhà mái ngói xa xa bên cánh đồng
      const houseX = spanW * 0.44;
      const houseY = hillY - 2;
      ctx.save();
      ctx.fillStyle = lerpColor("#3a352f", "#dfd0b2", clamp(nightDim, 0.2, 1));
      ctx.fillRect(houseX - 24, houseY - 16, 48, 22);
      // Cửa sổ sáng đèn ấm vào buổi tối
      ctx.fillStyle = hour >= 18 || hour < 5.8 ? "#ffcf6e" : "#5a4636";
      ctx.fillRect(houseX - 13, houseY - 10, 9, 9);
      ctx.fillRect(houseX + 5, houseY - 10, 9, 9);
      // Mái ngói đỏ trầm
      ctx.fillStyle = lerpColor("#3f221c", "#a84c35", clamp(nightDim, 0.25, 1));
      ctx.beginPath();
      ctx.moveTo(houseX - 31, houseY - 15);
      ctx.lineTo(houseX - 18, houseY - 30);
      ctx.lineTo(houseX + 18, houseY - 30);
      ctx.lineTo(houseX + 31, houseY - 15);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.restore();

      // Sương sớm bảng lảng buổi sáng (05:30 - 08:30 ngày nắng)
      if (!isRainy && hour >= 5.3 && hour <= 8.6) {
        const mistAlpha = hour < 7 ? clamp((hour - 5.3) / 1.4, 0, 0.34) : clamp((8.6 - hour) / 1.6, 0, 0.34);
        const mistGrad = ctx.createLinearGradient(0, hillY - 35, 0, hillY + 55);
        mistGrad.addColorStop(0, "rgba(255, 248, 232, 0)");
        mistGrad.addColorStop(0.5, `rgba(255, 248, 232, ${mistAlpha})`);
        mistGrad.addColorStop(1, "rgba(255, 248, 232, 0)");
        ctx.fillStyle = mistGrad;
        ctx.fillRect(0, hillY - 35, W, 90);
      }
    }

    // =========================================================================
    // 2. NỀN ĐẤT, BÃI CỎ GỐC ĐA & CON ĐƯỜNG LÀNG (WORLD-SPACE)
    // =========================================================================
    _drawGroundAndVillageRoad(ctx, worldW, H, hour, isRainy) {
      const pal = this._getSkyPalette(hour, isRainy);
      const amb = clamp(pal.ambient, 0.25, 1);
      const groundY = H * 0.59;
      const treeX = this._getTreeX();

      // Thảm cỏ quê êm dịu
      const grassGrad = ctx.createLinearGradient(0, groundY, 0, H);
      grassGrad.addColorStop(0, lerpColor("#213424", isRainy ? "#527055" : "#6c9a58", amb));
      grassGrad.addColorStop(0.5, lerpColor("#1b2b1e", isRainy ? "#456148" : "#568246", amb));
      grassGrad.addColorStop(1, lerpColor("#152117", "#3f6336", amb));
      ctx.fillStyle = grassGrad;
      ctx.fillRect(0, groundY, worldW, H - groundY);

      // Hàng rào gỗ mộc mạc phía sau khu nông trại
      const fenceY = groundY + 4;
      ctx.strokeStyle = lerpColor("#2c2017", "#7d593b", amb);
      ctx.fillStyle = lerpColor("#36271c", "#8f6846", amb);
      ctx.lineWidth = 3;
      const fenceStart = worldW * 0.03;
      const fenceEnd = worldW * 0.50;
      ctx.beginPath();
      ctx.moveTo(fenceStart, fenceY - 12);
      ctx.lineTo(fenceEnd, fenceY - 12);
      ctx.moveTo(fenceStart, fenceY - 4);
      ctx.lineTo(fenceEnd, fenceY - 4);
      ctx.stroke();

      for (let fx = fenceStart + 6; fx <= fenceEnd; fx += 26) {
        ctx.fillRect(fx - 3, fenceY - 20, 6, 23);
      }

      // Con đường đất đỏ / gạch nghiêng chạy ngang từ vườn sang trước gốc cây
      const roadY = H * 0.715;
      const roadH = H * 0.082;
      const roadGrad = ctx.createLinearGradient(0, roadY, 0, roadY + roadH);
      roadGrad.addColorStop(0, lerpColor("#36281e", isRainy ? "#7e6752" : "#b89167", amb));
      roadGrad.addColorStop(0.5, lerpColor("#423124", isRainy ? "#8c725b" : "#caa276", amb));
      roadGrad.addColorStop(1, lerpColor("#2f231a", isRainy ? "#6d5846" : "#a37e58", amb));
      ctx.fillStyle = roadGrad;
      ctx.beginPath();
      ctx.moveTo(0, roadY + 5);
      ctx.quadraticCurveTo(worldW * 0.35, roadY - 5, worldW * 0.72, roadY + 4);
      ctx.quadraticCurveTo(worldW * 0.88, roadY + 8, worldW, roadY + 2);
      ctx.lineTo(worldW, roadY + roadH);
      ctx.quadraticCurveTo(worldW * 0.65, roadY + roadH + 6, worldW * 0.32, roadY + roadH - 3);
      ctx.lineTo(0, roadY + roadH + 4);
      ctx.closePath();
      ctx.fill();

      // Gò đất cổ thụ bên phải
      const moundX = treeX;
      const moundY = H * 0.665;
      ctx.fillStyle = lerpColor("#243322", isRainy ? "#4c6949" : "#5c8849", amb);
      ctx.beginPath();
      ctx.ellipse(moundX, moundY, Math.min(240, worldW * 0.16), 24, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = lerpColor("#2e2218", "#745439", amb);
      ctx.beginPath();
      ctx.ellipse(moundX, moundY - 2, Math.min(110, worldW * 0.075), 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // =========================================================================
    // 2b. NHÀ KHO NÔNG TRẠI MỸ (AMERICAN RED BARN — KHO KIẾN THỨC 4 GÓC)
    // =========================================================================
    _drawAmericanBarn(ctx, worldW, H, hour, isRainy) {
      const pal = this._getSkyPalette(hour, isRainy);
      const amb = clamp(pal.ambient, 0.3, 1);
      const isNight = hour >= 18 || hour < 5.75;

      const bw = clamp(worldW * 0.145, 102, 146);
      const bh = bw * 0.74;
      const bx = worldW * 0.052;
      const by = H * 0.562; // Nền chân nhà kho phía trên 2 lô đất

      this.hitBoxes.barn = { x: bx - 8, y: by - bh - 34, w: bw + 16, h: bh + 40 };
      const isHovered = this.hoverTarget && this.hoverTarget.type === "barn";

      ctx.save();

      // Bóng đổ mềm dưới chân nhà kho
      ctx.fillStyle = "rgba(32, 24, 14, 0.22)";
      ctx.beginPath();
      ctx.ellipse(bx + bw * 0.5, by + 2, bw * 0.56, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Silo tròn bên phải nhà kho (phong cách trang trại Mỹ)
      const siloW = bw * 0.25;
      const siloH = bh * 1.12;
      const sx = bx + bw - 4;
      const sy = by - siloH;
      ctx.fillStyle = lerpColor("#4b5055", "#cfd4d8", amb);
      ctx.strokeStyle = lerpColor("#282c30", "#687078", amb);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(sx, sy + siloW * 0.45, siloW, siloH - siloW * 0.45, 3);
      ctx.fill();
      ctx.stroke();

      // Mái vòm bạc của silo
      ctx.fillStyle = lerpColor("#5a6168", "#e2e6ea", amb);
      ctx.beginPath();
      ctx.arc(sx + siloW * 0.5, sy + siloW * 0.48, siloW * 0.5, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Thân chính Nhà Kho Đỏ Mỹ
      const wallTopY = by - bh * 0.62;
      ctx.fillStyle = lerpColor("#421412", "#9e2d24", amb);
      ctx.strokeStyle = isHovered ? "#ffe074" : lerpColor("#260b0a", "#5d1814", amb);
      ctx.lineWidth = isHovered ? 2.8 : 1.8;
      ctx.beginPath();
      ctx.rect(bx, wallTopY, bw, bh * 0.62);
      ctx.fill();
      ctx.stroke();

      // Sọc ván gỗ đứng đặc trưng của Red Barn
      ctx.strokeStyle = "rgba(45, 10, 8, 0.24)";
      ctx.lineWidth = 1;
      for (let x = bx + 10; x < bx + bw - 6; x += 11) {
        ctx.beginPath();
        ctx.moveTo(x, wallTopY + 2);
        ctx.lineTo(x, by - 1);
        ctx.stroke();
      }

      // Mái Gambrel (mái gãy 2 nhịp đặc trưng nhà kho Mỹ)
      const peakX = bx + bw * 0.5;
      const peakY = by - bh - 16;
      const shoulderY = by - bh * 0.84;
      const over = 7;

      ctx.fillStyle = lerpColor("#421412", "#b3382d", amb);
      ctx.beginPath();
      ctx.moveTo(bx, wallTopY);
      ctx.lineTo(bx + bw * 0.14, shoulderY);
      ctx.lineTo(peakX, peakY);
      ctx.lineTo(bx + bw * 0.86, shoulderY);
      ctx.lineTo(bx + bw, wallTopY);
      ctx.closePath();
      ctx.fill();

      // Viền mái gỗ kem trắng
      ctx.strokeStyle = lerpColor("#8e8577", "#f6ebd4", amb);
      ctx.lineWidth = 3.2;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(bx - over, wallTopY + 3);
      ctx.lineTo(bx + bw * 0.14, shoulderY - 1);
      ctx.lineTo(peakX, peakY - 1);
      ctx.lineTo(bx + bw * 0.86, shoulderY - 1);
      ctx.lineTo(bx + bw + over, wallTopY + 3);
      ctx.stroke();

      // Cửa sổ gác mái (Hayloft window) chữ X trắng
      const hw = bw * 0.2;
      const hh = hw * 0.92;
      const hx = peakX - hw * 0.5;
      const hy = shoulderY - 1;
      ctx.fillStyle = isNight ? "#ffcf70" : lerpColor("#36261a", "#4b3523", amb);
      ctx.strokeStyle = lerpColor("#9a9080", "#f7eedb", amb);
      ctx.lineWidth = 2;
      ctx.fillRect(hx, hy, hw, hh);
      ctx.strokeRect(hx, hy, hw, hh);
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(hx + hw, hy + hh);
      ctx.moveTo(hx + hw, hy);
      ctx.lineTo(hx, hy + hh);
      ctx.stroke();

      // Cửa lớn đôi chữ X màu kem trắng
      const dw = bw * 0.44;
      const dh = bh * 0.44;
      const dx = peakX - dw * 0.5;
      const dy = by - dh;
      ctx.fillStyle = lerpColor("#3d120f", "#7f231b", amb);
      ctx.strokeStyle = lerpColor("#a69c8c", "#f9f1df", amb);
      ctx.lineWidth = 2.4;
      ctx.fillRect(dx, dy, dw, dh);
      ctx.strokeRect(dx, dy, dw, dh);

      // Thanh chia đôi & chữ X trên 2 cánh cửa
      const midD = dx + dw * 0.5;
      ctx.beginPath();
      ctx.moveTo(midD, dy);
      ctx.lineTo(midD, by);
      // Cánh trái X
      ctx.moveTo(dx, dy);
      ctx.lineTo(midD, by);
      ctx.moveTo(midD, dy);
      ctx.lineTo(dx, by);
      // Cánh phải X
      ctx.moveTo(midD, dy);
      ctx.lineTo(dx + dw, by);
      ctx.moveTo(dx + dw, dy);
      ctx.lineTo(midD, by);
      ctx.stroke();

      // Đèn lồng treo trước cửa nhà kho vào buổi tối
      if (isNight) {
        const lampGlow = ctx.createRadialGradient(peakX, dy - 6, 2, peakX, dy - 6, 30);
        lampGlow.addColorStop(0, "rgba(255, 224, 130, 0.85)");
        lampGlow.addColorStop(1, "rgba(255, 190, 90, 0)");
        ctx.fillStyle = lampGlow;
        ctx.beginPath();
        ctx.arc(peakX, dy - 6, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffe89e";
        ctx.beginPath();
        ctx.arc(peakX, dy - 6, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Biển gỗ nhỏ "NHÀ KHO" trên nóc
      const labelW = 64;
      const labelH = 16;
      const lx = peakX - labelW * 0.5;
      const ly = wallTopY + 5;
      ctx.fillStyle = lerpColor("#422c1b", "#f4e3c1", amb);
      ctx.strokeStyle = "#5c3d24";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(lx, ly, labelW, labelH, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#3a2313";
      ctx.font = "800 9px 'Be Vietnam Pro', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("NHÀ KHO", peakX, ly + 11.5);

      ctx.restore();
    }

    // =========================================================================
    // 3. KHU NÔNG TRẠI (2 LÔ ĐẤT CANH TÁC TƯƠNG TÁC TRỰC TIẾP)
    // =========================================================================
    _drawFarmArea(ctx, worldW, H, plots, hour, isRainy) {
      const pal = this._getSkyPalette(hour, isRainy);
      const amb = clamp(pal.ambient, 0.3, 1);

      const farmStartX = worldW * 0.05;
      const plotW = clamp(worldW * 0.21, 130, 210);
      const plotH = clamp(H * 0.10, 62, 84);
      const gap = clamp(worldW * 0.03, 16, 36);
      const baseY = H * 0.598;

      for (let i = 0; i < 2; i++) {
        const px = farmStartX + i * (plotW + gap);
        const py = baseY + (i === 1 ? 6 : 0);
        const plot = plots[i];

        this.hitBoxes.plots[i] = { x: px - 6, y: py - 32, w: plotW + 12, h: plotH + 40 };
        const isHovered = this.hoverTarget && this.hoverTarget.type === "plot" && this.hoverTarget.index === i;

        // Biển gỗ nhỏ "Lô 1" / "Lô 2"
        const signX = px + 18;
        const signY = py - 8;
        ctx.fillStyle = lerpColor("#3b2819", "#785337", amb);
        ctx.fillRect(signX - 2, signY - 18, 4, 20);
        ctx.fillStyle = lerpColor("#523924", "#d9be91", amb);
        ctx.strokeStyle = "#5c3d24";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(signX - 18, signY - 30, 38, 16, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#3a2515";
        ctx.font = "700 10px 'Be Vietnam Pro', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`Lô ${i + 1}`, signX + 1, signY - 19);

        // Khung gỗ bao quanh ô ruộng hình bình hành 2.5D
        const skew = 14;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(px + skew, py);
        ctx.lineTo(px + plotW + skew, py);
        ctx.lineTo(px + plotW, py + plotH);
        ctx.lineTo(px, py + plotH);
        ctx.closePath();

        // Màu đất đậm khi ẩm, nhạt khô khi thiếu nước
        const moisture = plot && plot.cropId ? plot.moisture : 45;
        const soilBase = moisture > 55 ? "#5a3c26" : moisture > 20 ? "#7a5539" : "#967252";
        ctx.fillStyle = lerpColor("#261a11", soilBase, amb);
        ctx.fill();

        ctx.lineWidth = isHovered ? 3.2 : 2.2;
        ctx.strokeStyle = isHovered ? "#ffd56b" : lerpColor("#382618", "#8c623f", amb);
        ctx.stroke();

        // Luống đất cày
        ctx.strokeStyle = "rgba(32, 18, 8, 0.25)";
        ctx.lineWidth = 2;
        for (let r = 1; r <= 3; r++) {
          const ry = py + (plotH * r) / 4;
          const rxShift = lerp(skew, 0, r / 4);
          ctx.beginPath();
          ctx.moveTo(px + rxShift + 8, ry);
          ctx.lineTo(px + rxShift + plotW - 8, ry);
          ctx.stroke();
        }
        ctx.restore();

        // Vẽ cây trồng trên luống theo 5 giai đoạn + Héo / Chết / Chín
        if (plot && plot.cropId) {
          this._drawPlotCrops(ctx, px, py, plotW, plotH, skew, plot, amb);
        } else if (isHovered) {
          ctx.fillStyle = "rgba(255, 248, 225, 0.92)";
          ctx.font = "600 11px 'Be Vietnam Pro', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("🌱 Bấm để gieo hạt", px + plotW * 0.5 + 6, py + plotH * 0.55);
        }
      }
      ctx.textAlign = "left";
    }

    _drawPlotCrops(ctx, px, py, plotW, plotH, skew, plot, amb) {
      const stage = plot.stage; // 0: Hạt, 1: Mầm, 2: Ra lá, 3: Trổ bông/củ, 4: Chín rộ
      const status = plot.status; // 'healthy' | 'wilted' | 'dead' | 'ripe'
      const sway = status === "dead" ? 0 : Math.sin(this.timeSec * 2.1 + px) * 2.2;

      const rows = 2;
      const cols = 4;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const vf = (r + 0.38) / rows;
          const hf = (c + 0.5) / cols;
          const cx = px + lerp(skew, 0, vf) + hf * plotW;
          const cy = py + vf * plotH;
          this._drawSingleCropPlant(ctx, cx, cy, plot.cropId, stage, status, sway, amb);
        }
      }

      // Nhãn nổi nhỏ báo trạng thái đặc biệt trên ruộng
      const labelX = px + plotW * 0.5 + 6;
      const labelY = py - 8;
      if (status === "ripe") {
        const bob = Math.sin(this.timeSec * 3.5) * 3;
        this._drawFloatingPill(ctx, labelX, labelY + bob, "✨ Chín rộ! Thu hoạch Vàng", "#fff3c4", "#7a4b00");
      } else if (status === "dead") {
        this._drawFloatingPill(ctx, labelX, labelY, "💀 Cây chết • Bấm khôi phục", "#fde0dc", "#8a1f14");
      } else if (status === "wilted") {
        this._drawFloatingPill(ctx, labelX, labelY, "🥀 Cây đang héo • Cần tưới!", "#fff0c7", "#8c5307");
      }
    }

    _drawSingleCropPlant(ctx, x, y, cropId, stage, status, sway, amb) {
      ctx.save();
      ctx.translate(x, y);

      if (status === "wilted") ctx.rotate(0.28);
      if (status === "dead") ctx.rotate(0.42);

      // Màu lá theo sức khỏe cây
      let greenMain = lerpColor("#214424", "#4ea04b", amb);
      let greenLight = lerpColor("#2d5a30", "#76c45f", amb);
      if (status === "wilted") {
        greenMain = "#a68b38";
        greenLight = "#c4a84b";
      } else if (status === "dead") {
        greenMain = "#3b312a";
        greenLight = "#52453c";
      }

      if (stage === 0) {
        // Giai đoạn 0: Hạt giống mới gieo
        ctx.fillStyle = status === "dead" ? "#2e2620" : "#d8b46a";
        ctx.beginPath();
        ctx.ellipse(0, -1, 3.2, 2.2, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }

      if (stage === 1) {
        // Giai đoạn 1: Nảy mầm 2 lá mầm nhỏ
        ctx.strokeStyle = greenMain;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(sway * 0.3, -6, sway * 0.5, -10);
        ctx.stroke();

        ctx.fillStyle = greenLight;
        ctx.beginPath();
        ctx.ellipse(-3 + sway * 0.5, -10, 3.5, 2, -0.4, 0, Math.PI * 2);
        ctx.ellipse(3 + sway * 0.5, -10, 3.5, 2, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }

      // Giai đoạn 2 - 4 theo từng loại cây trồng đặc trưng
      if (cropId === "rice") {
        // Lúa nước: Lá lúa vươn cong + Bông lúa trĩu vàng khi chín
        const h = stage === 2 ? 17 : 23;
        ctx.strokeStyle = stage === 4 && status === "ripe" ? "#c99b2e" : greenMain;
        ctx.lineWidth = 1.8;
        for (let b = -1; b <= 1; b++) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(b * 5 + sway * 0.5, -h * 0.6, b * 9 + sway, -h + Math.abs(b) * 3);
          ctx.stroke();
        }
        if (stage >= 3 && status !== "dead") {
          ctx.fillStyle = stage === 4 ? "#f3c644" : "#98c964";
          ctx.beginPath();
          ctx.ellipse(6 + sway, -h + 2, 5.5, 2.5, 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (cropId === "carrot") {
        // Cà rốt: Chùm lá xẻ mảnh + đầu củ cam nhô lên mặt đất
        if (stage >= 3 && status !== "dead") {
          ctx.fillStyle = status === "wilted" ? "#b87835" : "#ee7828";
          ctx.beginPath();
          ctx.arc(0, -1, stage === 4 ? 5.2 : 3.5, Math.PI, 0);
          ctx.fill();
        }
        ctx.strokeStyle = greenMain;
        ctx.lineWidth = 1.8;
        for (let b = -1; b <= 1; b++) {
          ctx.beginPath();
          ctx.moveTo(0, -2);
          ctx.lineTo(b * 6 + sway * 0.7, -(stage === 2 ? 13 : 17));
          ctx.stroke();
        }
      } else if (cropId === "corn") {
        // Ngô nếp: Thân thẳng + lá bản rộng + bắp ngô vàng
        const h = stage === 2 ? 18 : 26;
        ctx.strokeStyle = greenMain;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(sway * 0.5, -h);
        ctx.stroke();

        ctx.fillStyle = greenLight;
        ctx.beginPath();
        ctx.ellipse(-6, -h * 0.5, 6, 2.4, -0.35, 0, Math.PI * 2);
        ctx.ellipse(6, -h * 0.62, 6, 2.4, 0.35, 0, Math.PI * 2);
        ctx.fill();

        if (stage >= 3 && status !== "dead") {
          ctx.fillStyle = stage === 4 ? "#f4c430" : "#a8cf68";
          ctx.beginPath();
          ctx.ellipse(3.5, -h * 0.55, 3, 5.5, 0.25, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (cropId === "tomato") {
        // Cà chua: Bụi lá xanh + quả xanh (stage 3) -> quả đỏ mọng (stage 4)
        const h = stage === 2 ? 16 : 22;
        ctx.strokeStyle = greenMain;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(sway * 0.4, -h);
        ctx.stroke();

        ctx.fillStyle = greenLight;
        ctx.beginPath();
        ctx.arc(-4 + sway * 0.3, -h * 0.55, 5, 0, Math.PI * 2);
        ctx.arc(4 + sway * 0.3, -h * 0.65, 5, 0, Math.PI * 2);
        ctx.arc(sway * 0.4, -h * 0.88, 4.5, 0, Math.PI * 2);
        ctx.fill();

        if (stage >= 3 && status !== "dead") {
          ctx.fillStyle = stage === 4 ? "#e03e2d" : "#8bc34a";
          ctx.beginPath();
          ctx.arc(-3, -h * 0.48, stage === 4 ? 3.3 : 2.5, 0, Math.PI * 2);
          ctx.arc(4, -h * 0.58, stage === 4 ? 3.3 : 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Cải ngọt: Bẹ lá tròn xanh mướt + hoa cải vàng nhỏ khi chín
        const r = stage === 2 ? 5.5 : 7.2;
        ctx.fillStyle = greenMain;
        ctx.beginPath();
        ctx.ellipse(-4 + sway * 0.3, -7, r * 0.7, r, -0.35, 0, Math.PI * 2);
        ctx.ellipse(4 + sway * 0.3, -7, r * 0.7, r, 0.35, 0, Math.PI * 2);
        ctx.fillStyle = greenLight;
        ctx.ellipse(sway * 0.4, -9, r * 0.68, r * 1.05, 0, 0, Math.PI * 2);
        ctx.fill();

        if (stage === 4 && status !== "dead") {
          ctx.fillStyle = "#ffd54f";
          ctx.beginPath();
          ctx.arc(sway * 0.5, -17, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    _drawFloatingPill(ctx, x, y, text, bg, fg) {
      ctx.save();
      ctx.font = "700 10.5px 'Be Vietnam Pro', sans-serif";
      const w = ctx.measureText(text).width + 14;
      ctx.fillStyle = bg;
      ctx.strokeStyle = fg;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - 15, w, 19, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fg;
      ctx.textAlign = "center";
      ctx.fillText(text, x, y - 2);
      ctx.restore();
    }

    // =========================================================================
    // 4. ĐÈN ĐƯỜNG CỔ ĐIỂN VÀNG ẤM
    // =========================================================================
    _getLampX() {
      const treeX = this._getTreeX();
      return treeX - Math.min(185, Math.max(118, this.width * 0.36));
    }

    _drawStreetLampBack(ctx, worldW, H, lampOn) {
      const lx = this._getLampX();
      const ly = H * 0.70;
      const poleH = Math.min(168, H * 0.24);

      ctx.save();
      ctx.strokeStyle = "#352c26";
      ctx.lineWidth = 4.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx, ly - poleH);
      ctx.quadraticCurveTo(lx, ly - poleH - 18, lx + 24, ly - poleH - 14);
      ctx.stroke();

      // Chân cột đèn
      ctx.fillStyle = "#2b231e";
      ctx.fillRect(lx - 6, ly - 10, 12, 12);

      // Chao đèn sắt cổ
      const bx = lx + 26;
      const by = ly - poleH - 11;
      ctx.fillStyle = "#2a221d";
      ctx.beginPath();
      ctx.moveTo(bx - 11, by);
      ctx.lineTo(bx + 11, by);
      ctx.lineTo(bx + 6, by - 7);
      ctx.lineTo(bx - 6, by - 7);
      ctx.closePath();
      ctx.fill();

      // Bóng đèn
      ctx.fillStyle = lampOn ? "#ffe494" : "#9aa09e";
      ctx.beginPath();
      ctx.arc(bx, by + 3, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawStreetLampGlow(ctx, worldW, H) {
      const lx = this._getLampX() + 26;
      const poleH = Math.min(168, H * 0.24);
      const ly = H * 0.70 - poleH - 8;

      ctx.save();
      // Nón sáng vàng ấm hắt xuống đường và gốc cây
      const cone = ctx.createRadialGradient(lx, ly, 6, lx + 35, ly + poleH * 0.75, poleH * 1.25);
      cone.addColorStop(0, "rgba(255, 224, 132, 0.52)");
      cone.addColorStop(0.45, "rgba(255, 194, 92, 0.19)");
      cone.addColorStop(1, "rgba(255, 180, 70, 0)");

      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(lx - 10, ly);
      ctx.lineTo(lx + 10, ly);
      ctx.lineTo(lx + 175, H * 0.82);
      ctx.lineTo(lx - 125, H * 0.82);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // =========================================================================
    // 5. VẼ CÂY CỔ THỤ 30 CẤP ĐỘ & GỐC CÂY BỊ CHẶT (12/01/2027)
    // =========================================================================
    _drawProceduralTree(ctx, W, H, level, hour, isRainy, fallAngle = 0, alpha = 1) {
      const geo = this._getTreeGeometry(level);
      const pal = this._getSkyPalette(hour, isRainy);
      const amb = clamp(pal.ambient, 0.28, 1.05);
      const lv = geo.level;

      // Hitbox cho thân/gốc cây
      this.hitBoxes.tree = {
        x: geo.baseX - Math.max(40, geo.trunkWidth * 1.1),
        y: geo.baseY - Math.max(60, geo.trunkHeight * 1.4),
        w: Math.max(80, geo.trunkWidth * 2.2),
        h: Math.max(70, geo.trunkHeight * 1.5)
      };

      ctx.save();
      ctx.globalAlpha = alpha;
      if (fallAngle !== 0) {
        ctx.translate(geo.baseX, geo.baseY - 12);
        ctx.rotate(fallAngle);
        ctx.translate(-geo.baseX, -(geo.baseY - 12));
      }

      // Bóng mát dưới gốc cây (lớn dần theo cấp độ)
      const shadowW = lv <= 3 ? 22 : geo.canopyRadius * 0.82;
      ctx.fillStyle = "rgba(18, 28, 16, 0.24)";
      ctx.beginPath();
      ctx.ellipse(geo.baseX, geo.baseY + 8, shadowW, Math.max(8, shadowW * 0.13), 0, 0, Math.PI * 2);
      ctx.fill();

      // --- CẤP 1 - 3: HẠT GIỐNG NỨT MẦM -> MẦM CONG -> MẦM 2 LÁ NHỎ ---
      if (lv <= 3) {
        const bx = geo.baseX;
        const by = geo.baseY;
        const sway = Math.sin(this.timeSec * 2.2) * (lv * 1.4);

        // Mô đất ươm mầm
        ctx.fillStyle = lerpColor("#36261a", "#6e4e35", amb);
        ctx.beginPath();
        ctx.ellipse(bx, by + 3, 22, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        if (lv === 1) {
          // Cấp 1: Hạt giống nứt mầm
          ctx.fillStyle = lerpColor("#4a3420", "#9e6f3e", amb);
          ctx.beginPath();
          ctx.ellipse(bx, by - 2, 9, 6.5, -0.15, 0, Math.PI * 2);
          ctx.fill();
          // Vết nứt và chồi xanh non hé ra
          ctx.strokeStyle = "#3b2412";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(bx - 3, by - 5);
          ctx.lineTo(bx + 2, by - 1);
          ctx.stroke();

          ctx.strokeStyle = "#7ed957";
          ctx.lineWidth = 2.6;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(bx, by - 3);
          ctx.quadraticCurveTo(bx + 2, by - 10, bx + 5 + sway * 0.4, by - 13);
          ctx.stroke();
        } else if (lv === 2) {
          // Cấp 2: Mầm cong vươn khỏi vỏ hạt, lá mầm hé mở
          ctx.strokeStyle = lerpColor("#386b2c", "#6ec24a", amb);
          ctx.lineWidth = 3.2;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.quadraticCurveTo(bx - 4, by - 14, bx + 3 + sway, by - 23);
          ctx.stroke();

          ctx.fillStyle = lerpColor("#468236", "#88db5c", amb);
          ctx.beginPath();
          ctx.ellipse(bx + 1 + sway, by - 24, 6, 3.2, -0.5, 0, Math.PI * 2);
          ctx.ellipse(bx + 6 + sway, by - 23, 5.5, 3, 0.4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Cấp 3: Cây mầm 2 lá nhỏ rõ nét
          ctx.strokeStyle = lerpColor("#35632a", "#5cb342", amb);
          ctx.lineWidth = 3.8;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(bx, by + 1);
          ctx.quadraticCurveTo(bx + sway * 0.4, by - 18, bx + sway, by - 36);
          ctx.stroke();

          const topX = bx + sway;
          const topY = by - 36;
          ctx.fillStyle = lerpColor("#3f7a32", "#7cd452", amb);
          ctx.beginPath();
          ctx.ellipse(topX - 9, topY - 2, 10, 5.2, -0.35, 0, Math.PI * 2);
          ctx.ellipse(topX + 9, topY - 2, 10, 5.2, 0.35, 0, Math.PI * 2);
          ctx.fill();
          // Gân lá nhỏ
          ctx.strokeStyle = "rgba(255,255,255,0.35)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(topX, topY);
          ctx.lineTo(topX - 15, topY - 4);
          ctx.moveTo(topX, topY);
          ctx.lineTo(topX + 15, topY - 4);
          ctx.stroke();
        }

        ctx.restore();
        return;
      }

      // --- CẤP 4 - 30: CÂY NON -> TRƯỞNG THÀNH -> ĐẠI CỔ THỤ ---
      const windStrength = isRainy ? 1.5 : (hour >= 11 && hour <= 15.5 ? 1.35 : 0.85);
      const trunkColor = lv <= 7
        ? lerpColor("#2e3322", "#6b6642", amb)
        : lerpColor("#281d15", "#694b35", amb);
      const trunkHighlight = lerpColor("#38291e", "#876347", amb);

      // 1. Rễ phụ cây đa buông rủ phía sau (Cấp 21+)
      if (geo.aerialRoots.length > 0) {
        ctx.strokeStyle = lerpColor("#241a13", "#593f2c", amb);
        ctx.lineCap = "round";
        geo.aerialRoots.forEach((ar, idx) => {
          const rSway = ar.reachGround ? 0 : Math.sin(this.timeSec * 1.4 + idx) * 3.5;
          ctx.lineWidth = ar.thickness;
          ctx.beginPath();
          ctx.moveTo(ar.x, ar.y1);
          ctx.quadraticCurveTo(ar.x + rSway * 0.5, (ar.y1 + ar.y2) * 0.5, ar.x + rSway, ar.y2);
          ctx.stroke();
        });
      }

      // 2. Vẽ các cành và thân cây
      ctx.lineCap = "round";
      geo.branches.forEach((b) => {
        const swayFactor = Math.max(0, (b.depth - 1) * 1.4) * windStrength;
        const dx = Math.sin(this.timeSec * 1.6 + b.x2 * 0.02) * swayFactor;
        const px1 = b.depth <= 2 ? b.x1 : b.x1 + dx * 0.45;
        const px2 = b.x2 + dx;

        ctx.strokeStyle = trunkColor;
        ctx.lineWidth = b.w1;
        ctx.beginPath();
        ctx.moveTo(px1, b.y1);
        ctx.quadraticCurveTo(b.cx + dx * 0.5, b.cy, px2, b.y2);
        ctx.stroke();

        // Vân vỏ cây sáng hướng nắng cho thân và cành chính (từ cấp 11+)
        if (lv >= 11 && b.depth <= 2) {
          ctx.strokeStyle = trunkHighlight;
          ctx.lineWidth = Math.max(2, b.w1 * 0.26);
          ctx.beginPath();
          ctx.moveTo(px1 - b.w1 * 0.18, b.y1 - 2);
          ctx.quadraticCurveTo(b.cx - b.w1 * 0.15, b.cy, px2 - b.w2 * 0.15, b.y2);
          ctx.stroke();
        }
      });

      // 3. Vẽ bộ rễ nổi & rễ chằng chịt trên mặt đất (Cấp 9 - 30)
      geo.roots.forEach((r) => {
        ctx.strokeStyle = trunkColor;
        ctx.lineWidth = r.w;
        ctx.beginPath();
        ctx.moveTo(r.x1, r.y1);
        ctx.quadraticCurveTo(r.cx, r.cy, r.x2, r.y2);
        ctx.stroke();

        if (lv >= 15) {
          ctx.strokeStyle = trunkHighlight;
          ctx.lineWidth = Math.max(1.5, r.w * 0.28);
          ctx.beginPath();
          ctx.moveTo(r.x1, r.y1 - 1.5);
          ctx.quadraticCurveTo(r.cx, r.cy - 1.5, r.x2, r.y2 - 1);
          ctx.stroke();
        }
      });

      // Hốc cây cổ thụ hoài niệm khi đạt cấp 22+
      if (lv >= 22) {
        ctx.fillStyle = "#23170f";
        ctx.beginPath();
        ctx.ellipse(geo.baseX + geo.trunkWidth * 0.08, geo.baseY - geo.trunkHeight * 0.36, geo.trunkWidth * 0.13, geo.trunkWidth * 0.2, -0.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Vẽ tán lá nhiều tầng (3 sắc độ chiều sâu)
      const sunsetTint = !isRainy && hour >= 16 && hour <= 18.4;
      const shadeColors = [
        lerpColor("#142919", isRainy ? "#2b4d34" : "#2b5c34", amb),
        lerpColor("#1d3b23", isRainy ? "#3c6945" : (sunsetTint ? "#4d7839" : "#3f7d44"), amb),
        lerpColor("#264d2c", isRainy ? "#528258" : (sunsetTint ? "#8aa346" : "#68aa52"), amb)
      ];

      geo.leaves.forEach((lf) => {
        const lx = lf.x + Math.sin(this.timeSec * 1.7 + lf.phase) * (2.6 * windStrength);
        const ly = lf.y + Math.cos(this.timeSec * 1.3 + lf.phase) * (1.2 * windStrength);

        ctx.fillStyle = shadeColors[lf.shade];
        ctx.beginPath();
        ctx.ellipse(lx, ly, lf.rx, lf.ry, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
    }

    // Khung cảnh sau sự kiện Tối 12/01/2027: Chỉ còn gốc cây trơ trọi & khoảng gỗ bơ vơ
    _drawChoppedStumpScene(ctx, worldW, H, hour, duringFall = false) {
      const pal = this._getSkyPalette(hour, false);
      const amb = clamp(pal.ambient, 0.32, 0.95);
      const sx = this._getTreeX();
      const sy = H * 0.66 - 4;

      this.hitBoxes.stump = { x: sx - 75, y: sy - 48, w: 165, h: 72 };
      const isHovered = this.hoverTarget && this.hoverTarget.type === "stump";

      ctx.save();

      // Rễ cây cũ còn sót lại bám đất
      ctx.strokeStyle = lerpColor("#261b13", "#59402e", amb);
      ctx.lineCap = "round";
      ctx.lineWidth = 11;
      [-1, -0.45, 0.4, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(sx + dir * 24, sy - 4);
        ctx.quadraticCurveTo(sx + dir * 48, sy + 5, sx + dir * 72, sy + 12);
        ctx.stroke();
      });

      // Thân gốc cây bị cưa ngang trơ trọi
      ctx.fillStyle = lerpColor("#2b1e15", "#634733", amb);
      ctx.beginPath();
      ctx.moveTo(sx - 44, sy + 6);
      ctx.lineTo(sx - 36, sy - 22);
      ctx.lineTo(sx + 36, sy - 22);
      ctx.lineTo(sx + 44, sy + 6);
      ctx.closePath();
      ctx.fill();

      // Mặt cắt ngang sáng màu gỗ với các vòng tuổi cây
      ctx.fillStyle = lerpColor("#6e5338", "#dfc090", amb);
      ctx.strokeStyle = isHovered ? "#ffd875" : lerpColor("#3d2b1d", "#78573a", amb);
      ctx.lineWidth = isHovered ? 3 : 2;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 22, 36, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Vòng gỗ niên đại khắc ghi hồi ức
      ctx.strokeStyle = "rgba(110, 74, 42, 0.45)";
      ctx.lineWidth = 1.1;
      [26, 17, 9].forEach((rx) => {
        ctx.beginPath();
        ctx.ellipse(sx, sy - 22, rx, rx * 0.3, 0, 0, Math.PI * 2);
        ctx.stroke();
      });

      if (!duringFall) {
        // Khoảng gỗ bơ vơ nằm bên cạnh gốc cây
        const lx = sx + 82;
        const ly = sy + 10;
        ctx.fillStyle = lerpColor("#2e2017", "#5e4330", amb);
        ctx.beginPath();
        ctx.roundRect(lx - 26, ly - 11, 48, 16, 5);
        ctx.fill();

        ctx.fillStyle = lerpColor("#6b5036", "#d7b583", amb);
        ctx.beginPath();
        ctx.ellipse(lx - 25, ly - 3, 5, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Khúc gỗ nhỏ thứ 2 và vài dăm gỗ
        ctx.fillStyle = lerpColor("#33241a", "#684b36", amb);
        ctx.beginPath();
        ctx.roundRect(sx - 92, sy + 8, 32, 12, 4);
        ctx.fill();

        // Nhãn gợi ý chạm vào gốc cây mở Hồi ức của Cây
        const pulse = Math.sin(this.timeSec * 2.4) * 2.5;
        this._drawFloatingPill(
          ctx,
          sx,
          sy - 42 + pulse,
          "🪵 Chạm vào gốc cây: Hồi ức của Cây",
          isHovered ? "#ffeab3" : "rgba(248, 238, 216, 0.92)",
          "#4a2f1b"
        );
      }

      ctx.restore();
    }

    // =========================================================================
    // 6. MÔ PHỎNG QUANG HỢP (BAN NGÀY 06:00-17:59) & HÔ HẤP (BAN ĐÊM 18:00-05:59)
    // =========================================================================
    _updateAndDrawBioSimulation(ctx, dt, W, H, treeLevel, hour, isRainy) {
      const geo = this._getTreeGeometry(treeLevel);
      const isDaytime = hour >= 6 && hour < 18;
      const targetX = geo.baseX;
      const targetY = treeLevel <= 3 ? geo.baseY - 22 : geo.baseY - geo.trunkHeight * 1.15;
      const spreadR = treeLevel <= 3 ? 28 : Math.min(220, geo.canopyRadius * 0.78);

      // Ban ngày: Vẽ tia nắng dịu chiếu xuyên xuống tán lá
      if (isDaytime && !isRainy) {
        ctx.save();
        const beamAlpha = hour >= 7 && hour <= 16.5 ? 0.13 : 0.08;
        const beamGrad = ctx.createLinearGradient(targetX - 140, 0, targetX + 40, geo.baseY);
        beamGrad.addColorStop(0, `rgba(255, 244, 190, ${beamAlpha * 1.5})`);
        beamGrad.addColorStop(1, "rgba(255, 244, 190, 0)");
        ctx.fillStyle = beamGrad;

        for (let i = 0; i < 3; i++) {
          const shift = (i - 1) * 68 + Math.sin(this.timeSec * 0.4 + i) * 10;
          ctx.beginPath();
          ctx.moveTo(targetX - 160 + shift, 0);
          ctx.lineTo(targetX - 105 + shift, 0);
          ctx.lineTo(targetX + 30 + shift, geo.baseY - 10);
          ctx.lineTo(targetX - 45 + shift, geo.baseY - 10);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Sinh hạt khí giới hạn tối đa 26 hạt (nhẹ, rõ trực quan, 60FPS)
      const maxParticles = treeLevel <= 3 ? 10 : 24;
      if (this.bioParticles.length < maxParticles && Math.random() < dt * 7) {
        const angle = Math.random() * Math.PI * 2;
        if (isDaytime) {
          // QUANG HỢP: Hạt CO2 (xám nhạt) bay VÀO tán lá | Hạt O2 (xanh sáng lấp lánh) bay RA từ tán lá
          const isCO2 = Math.random() < 0.5;
          if (isCO2) {
            const sx = targetX + Math.cos(angle) * (spreadR + 55);
            const sy = targetY + Math.sin(angle) * (spreadR * 0.65 + 35);
            this.bioParticles.push({
              gas: "CO₂",
              x: sx,
              y: sy,
              tx: targetX + (Math.random() - 0.5) * spreadR * 0.7,
              ty: targetY + (Math.random() - 0.5) * spreadR * 0.45,
              mode: "in",
              life: 0,
              maxLife: 2.6 + Math.random() * 1.1
            });
          } else {
            const lx = targetX + (Math.random() - 0.5) * spreadR * 0.9;
            const ly = targetY + (Math.random() - 0.5) * spreadR * 0.55;
            this.bioParticles.push({
              gas: "O₂",
              x: lx,
              y: ly,
              vx: (Math.random() - 0.5) * 24,
              vy: -(22 + Math.random() * 20),
              mode: "out",
              life: 0,
              maxLife: 2.6 + Math.random() * 1.1
            });
          }
        } else {
          // HÔ HẤP BAN ĐÊM: Hạt O2 thấm nhẹ VÀO thân/lá | Thải hạt CO2 dịu nhẹ RA màn đêm
          const isO2In = Math.random() < 0.5;
          if (isO2In) {
            const sx = targetX + Math.cos(angle) * (spreadR + 48);
            const sy = targetY + Math.sin(angle) * (spreadR * 0.6 + 30);
            this.bioParticles.push({
              gas: "O₂",
              x: sx,
              y: sy,
              tx: targetX + (Math.random() - 0.5) * spreadR * 0.5,
              ty: targetY + (Math.random() - 0.2) * spreadR * 0.5,
              mode: "in",
              life: 0,
              maxLife: 3.0 + Math.random()
            });
          } else {
            const lx = targetX + (Math.random() - 0.5) * spreadR * 0.75;
            const ly = targetY + (Math.random() - 0.4) * spreadR * 0.5;
            this.bioParticles.push({
              gas: "CO₂",
              x: lx,
              y: ly,
              vx: (Math.random() - 0.5) * 16,
              vy: -(15 + Math.random() * 14),
              mode: "out",
              life: 0,
              maxLife: 3.0 + Math.random()
            });
          }
        }
      }

      ctx.save();
      ctx.font = "700 9px 'Be Vietnam Pro', sans-serif";
      ctx.textAlign = "center";

      for (let i = this.bioParticles.length - 1; i >= 0; i--) {
        const p = this.bioParticles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.bioParticles.splice(i, 1);
          continue;
        }
        const prog = p.life / p.maxLife;
        const alpha = Math.sin(prog * Math.PI) * 0.86;

        let px, py;
        if (p.mode === "in") {
          px = lerp(p.x, p.tx, prog);
          py = lerp(p.y, p.ty, prog);
        } else {
          px = p.x + p.vx * p.life + Math.sin(p.life * 3) * 4;
          py = p.y + p.vy * p.life;
        }

        ctx.globalAlpha = alpha;
        if (p.gas === "O₂") {
          // Hạt O2 xanh ngọc sáng lấp lánh
          ctx.fillStyle = "#5ef2cf";
          ctx.beginPath();
          ctx.arc(px, py, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#083d30";
          ctx.fillText("O₂", px, py + 3);
        } else {
          // Hạt CO2 xám dịu
          ctx.fillStyle = "#cbd3d6";
          ctx.beginPath();
          ctx.arc(px, py, 5.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#2b3336";
          ctx.fillText("CO₂", px, py + 3);
        }
      }
      ctx.restore();
    }

    // =========================================================================
    // 7. HIỆU ỨNG MỞ KHÓA CẤP 8+ (LÁ RƠI) & CẤP 12+ (CHIM ĐẬU CÀNH HÓT)
    // =========================================================================
    _spawnSingleFallingLeaf(x, y) {
      if (this.fallingLeaves.length >= 28) return;
      this.fallingLeaves.push({
        x,
        y,
        vx: -14 - Math.random() * 22,
        vy: 18 + Math.random() * 18,
        phase: Math.random() * Math.PI * 2,
        color: Math.random() < 0.65 ? "#6aa84f" : "#d9a441"
      });
    }

    _updateAndDrawFallingLeaves(ctx, dt, W, H, treeLevel, hour, isRainy) {
      if (treeLevel < 8) {
        this.fallingLeaves.length = 0;
        return;
      }

      const geo = this._getTreeGeometry(treeLevel);
      const maxLeaves = Math.min(22, 6 + Math.floor((treeLevel - 7) * 0.7));
      const windRate = hour >= 11 && hour <= 15.5 ? 2.2 : 1.1;

      if (this.fallingLeaves.length < maxLeaves && Math.random() < dt * windRate) {
        const srcLeaf = geo.leaves[Math.floor(Math.random() * geo.leaves.length)];
        if (srcLeaf) {
          this._spawnSingleFallingLeaf(srcLeaf.x, srcLeaf.y);
        }
      }

      const groundLimit = H * 0.76;
      ctx.save();
      for (let i = this.fallingLeaves.length - 1; i >= 0; i--) {
        const lf = this.fallingLeaves[i];
        lf.x += (lf.vx + Math.sin(this.timeSec * 2 + lf.phase) * 18) * dt;
        lf.y += lf.vy * dt;
        if (lf.y > groundLimit || lf.x < -20) {
          this.fallingLeaves.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(lf.x, lf.y);
        ctx.rotate(Math.sin(this.timeSec * 3 + lf.phase) * 0.7);
        ctx.fillStyle = isRainy ? "#4e7a48" : lf.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.2, 2.7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    _updateAndDrawBirds(ctx, dt, worldW, H, treeLevel, hour, isRainy) {
      const daytime = hour >= 5.5 && hour < 18.2;
      const treeX = this._getTreeX();
      if (isRainy || !daytime || treeLevel < 12) {
        if (!this.cutscene.active) this.birds.length = 0;
      } else if (!this.cutscene.active) {
        const geo = this._getTreeGeometry(treeLevel);
        const desiredBirds = Math.min(5, 2 + Math.floor((treeLevel - 12) / 5));
        if (this.birds.length < desiredBirds && geo.perches.length > 0 && Math.random() < dt * 0.9) {
          const perch = geo.perches[Math.floor(Math.random() * geo.perches.length)];
          const fromLeft = Math.random() < 0.5;
          this.birds.push({
            x: fromLeft ? treeX - this.width * 0.65 : worldW + 30,
            y: H * (0.14 + Math.random() * 0.22),
            tx: perch.x,
            ty: perch.y,
            vx: 0,
            vy: 0,
            state: "flyIn",
            timer: 4 + Math.random() * 7,
            facing: fromLeft ? 1 : -1,
            notePhase: Math.random() * Math.PI * 2
          });
        }
      }

      ctx.save();
      for (let i = this.birds.length - 1; i >= 0; i--) {
        const b = this.birds[i];
        if (b.state === "flyIn") {
          const dx = b.tx - b.x;
          const dy = b.ty - b.y;
          const dist = Math.hypot(dx, dy);
          b.facing = dx >= 0 ? 1 : -1;
          if (dist < 8) {
            b.x = b.tx;
            b.y = b.ty;
            b.state = "perched";
          } else {
            b.x += (dx / dist) * 115 * dt;
            b.y += (dy / dist) * 115 * dt;
          }
        } else if (b.state === "perched") {
          b.timer -= dt;
          if (b.timer <= 0) {
            b.state = "flee";
            b.vx = (Math.random() < 0.5 ? -1 : 1) * 110;
            b.vy = -55;
            b.facing = b.vx >= 0 ? 1 : -1;
          }
        } else if (b.state === "flee") {
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.x < -80 || b.x > worldW + 80 || b.y < -50) {
            this.birds.splice(i, 1);
            continue;
          }
        }

        // Vẽ chú chim sẻ đồng
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.scale(b.facing, 1);
        const hop = b.state === "perched" ? Math.abs(Math.sin(this.timeSec * 4 + b.notePhase)) * -2 : 0;
        ctx.translate(0, hop);

        // Thân chim tròn ấm
        ctx.fillStyle = "#8d5b3c";
        ctx.beginPath();
        ctx.ellipse(0, 0, 7, 4.8, -0.15, 0, Math.PI * 2);
        ctx.fill();

        // Bụng sáng
        ctx.fillStyle = "#e6d2b5";
        ctx.beginPath();
        ctx.ellipse(1, 1.5, 4.8, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Đầu & Mỏ
        ctx.fillStyle = "#75472b";
        ctx.beginPath();
        ctx.arc(5.5, -3.5, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#e6a13b";
        ctx.beginPath();
        ctx.moveTo(9, -4);
        ctx.lineTo(13, -2.5);
        ctx.lineTo(9, -1.5);
        ctx.closePath();
        ctx.fill();

        // Cánh vỗ khi bay hoặc xếp khi đậu
        ctx.fillStyle = "#5e3820";
        if (b.state !== "perched") {
          const flap = Math.sin(this.timeSec * 24) * 7;
          ctx.beginPath();
          ctx.moveTo(-2, -1);
          ctx.lineTo(-7, -8 + flap);
          ctx.lineTo(3, -2);
          ctx.closePath();
          ctx.fill();
        } else {
          // Nốt nhạc chim hót nhỏ xinh
          if (Math.sin(this.timeSec * 2.5 + b.notePhase) > 0.55) {
            ctx.scale(b.facing, 1); // chữ không bị lật ngược
            ctx.fillStyle = "#fff5cc";
            ctx.font = "700 11px sans-serif";
            ctx.fillText("♪", b.facing * 10, -10 - ((this.timeSec * 12) % 8));
          }
        }
        ctx.restore();
      }
      ctx.restore();
    }

    // =========================================================================
    // 8. HỆ THỐNG VẼ NHÂN VẬT CON NGƯỜI CHI TIẾT (TUYỆT ĐỐI KHÔNG HÌNH QUE!)
    // =========================================================================
    /**
     * Vẽ nhân vật hoạt hình Việt Nam hoài niệm đầy đủ đầu, tóc, khuôn mặt, cổ,
     * áo có cổ/tay áo, quần/váy/áo dài, khăn quàng đỏ, cặp sách, tay chân có độ dày & giày dép.
     */
    _drawDetailedPerson(ctx, opts) {
      const {
        x,
        y,
        scale = 1,
        facing = 1,
        walkPhase = null,
        crouch = 0,
        sit = false,
        kickLeg = 0,
        armRaiseR = 0,
        armRaiseL = 0,
        skin = "#f3c7a0",
        hairColor = "#251c18",
        hairStyle = "short", // 'short' | 'pigtails' | 'ponytail' | 'elder' | 'cap' | 'hat'
        shirtColor = "#fff9eb",
        pantsColor = "#2d3e5e",
        isSkirt = false,
        isAoDai = false,
        redScarf = false,
        bagType = null, // 'backpack' | 'satchel'
        bagColor = "#7c4d2b",
        phoneGlow = false,
        teacup = false
      } = opts;

      const stride = walkPhase !== null ? Math.sin(walkPhase) : 0;
      const bob = walkPhase !== null ? Math.abs(Math.cos(walkPhase)) * 2.2 : 0;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(facing * scale, scale);

      // Bóng chân dưới đất
      ctx.fillStyle = "rgba(25, 20, 14, 0.22)";
      ctx.beginPath();
      ctx.ellipse(0, 2, 12, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();

      const hipY = sit ? -14 : -24 + crouch * 9 - bob;
      const shoulderY = hipY - (sit ? 19 : 21) + crouch * 3;
      const headY = shoulderY - 12;

      // --- TAY SAU ---
      const backArmAngle = walkPhase !== null ? -stride * 0.48 : -0.18 - armRaiseL;
      this._drawLimbArm(ctx, -2, shoulderY + 3, backArmAngle, shirtColor, skin);

      // --- CẶP SÁCH / BALO ĐEO VAI ---
      if (bagType === "backpack") {
        ctx.fillStyle = bagColor;
        ctx.strokeStyle = "#3a2314";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(-13, shoulderY + 2, 10, 16, 4);
        ctx.fill();
        ctx.stroke();
      }

      // --- CHÂN SAU ---
      if (sit) {
        this._drawSittingLeg(ctx, -2, hipY, pantsColor, "#3b2c22", 4);
      } else {
        const backLegAngle = walkPhase !== null ? -stride * 0.52 : -0.06;
        this._drawLimbLeg(ctx, -2, hipY, backLegAngle, crouch, pantsColor, "#382b24");
      }

      // --- THÂN ÁO / VÁY / ÁO DÀI ---
      ctx.fillStyle = shirtColor;
      ctx.strokeStyle = "rgba(48, 34, 22, 0.45)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-8.5, shoulderY, 17, hipY - shoulderY + 3, 5);
      ctx.fill();
      ctx.stroke();

      if (isSkirt) {
        ctx.fillStyle = pantsColor;
        ctx.beginPath();
        ctx.moveTo(-8, hipY - 1);
        ctx.lineTo(8, hipY - 1);
        ctx.lineTo(11, hipY + 11);
        ctx.lineTo(-11, hipY + 11);
        ctx.closePath();
        ctx.fill();
      }

      if (isAoDai) {
        // Tà áo dài trắng nữ sinh THPT bay nhẹ theo bước chân
        ctx.fillStyle = "#fffdf7";
        ctx.beginPath();
        ctx.moveTo(-7, hipY - 1);
        ctx.lineTo(7, hipY - 1);
        ctx.lineTo(10 - stride * 2.5, hipY + 16);
        ctx.lineTo(-9 - stride * 3.5, hipY + 16);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Khăn quàng đỏ học sinh cấp 2
      if (redScarf) {
        ctx.fillStyle = "#d63027";
        ctx.beginPath();
        ctx.moveTo(-6, shoulderY + 1);
        ctx.lineTo(7, shoulderY + 1);
        ctx.lineTo(3, shoulderY + 10);
        ctx.closePath();
        ctx.fill();
        // Đuôi khăn quàng phía trước
        ctx.beginPath();
        ctx.moveTo(2, shoulderY + 6);
        ctx.lineTo(6, shoulderY + 14);
        ctx.lineTo(1, shoulderY + 13);
        ctx.closePath();
        ctx.fill();
      }

      // --- CHÂN TRƯỚC ---
      if (sit) {
        this._drawSittingLeg(ctx, 2, hipY, pantsColor, "#4a372b", 0);
      } else {
        const frontLegAngle = kickLeg !== 0 ? -kickLeg : (walkPhase !== null ? stride * 0.52 : 0.08);
        this._drawLimbLeg(ctx, 2, hipY, frontLegAngle, crouch, pantsColor, "#4a372b");
      }

      // Cặp sách xách ngang hông (satchel)
      if (bagType === "satchel") {
        ctx.strokeStyle = "#4d2f18";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-4, shoulderY + 1);
        ctx.lineTo(5, hipY + 2);
        ctx.stroke();

        ctx.fillStyle = bagColor;
        ctx.beginPath();
        ctx.roundRect(-2, hipY - 2, 13, 10, 2.5);
        ctx.fill();
        ctx.stroke();
      }

      // --- CỔ & ĐẦU KHUÔN MẶT ---
      ctx.fillStyle = skin;
      ctx.fillRect(-2.5, shoulderY - 4, 5, 5);

      ctx.beginPath();
      ctx.arc(0, headY, 9.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(70, 44, 28, 0.35)";
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Má hồng dịu & mắt miệng có hồn
      ctx.fillStyle = "rgba(230, 120, 105, 0.35)";
      ctx.beginPath();
      ctx.arc(4.2, headY + 2.2, 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#261b16";
      ctx.beginPath();
      ctx.arc(4.2, headY - 1, 1.35, 0, Math.PI * 2);
      ctx.fill();

      // Nụ cười nhỏ ấm áp
      ctx.strokeStyle = "#6e4030";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(4.2, headY + 2.6, 2.3, 0.15, Math.PI * 0.72);
      ctx.stroke();

      // --- KIỂU TÓC / MŨ ---
      ctx.fillStyle = hairStyle === "elder" ? "#cfc9be" : hairColor;
      ctx.beginPath();
      ctx.arc(-1, headY - 2.2, 9.4, Math.PI * 0.92, Math.PI * 2.08);
      ctx.fill();

      if (hairStyle === "pigtails") {
        const bounce = bob * 0.7;
        ctx.beginPath();
        ctx.ellipse(-9.5, headY + 1 - bounce, 3.5, 5.5, 0.35, 0, Math.PI * 2);
        ctx.fill();
        // Nơ buộc tóc đỏ
        ctx.fillStyle = "#d93b3b";
        ctx.beginPath();
        ctx.arc(-7.5, headY - 2, 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (hairStyle === "ponytail") {
        ctx.beginPath();
        ctx.ellipse(-10.5, headY + 2, 3.5, 7, 0.25, 0, Math.PI * 2);
        ctx.fill();
      } else if (hairStyle === "cap") {
        ctx.fillStyle = "#d49b38";
        ctx.beginPath();
        ctx.arc(0, headY - 3, 9.6, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(0, headY - 4, 13, 2.6);
      } else if (hairStyle === "hat") {
        // Nón lá Việt Nam truyền thống
        ctx.fillStyle = "#dfc38d";
        ctx.strokeStyle = "#8c6d3f";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-14, headY - 3);
        ctx.lineTo(0, headY - 15);
        ctx.lineTo(14, headY - 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // --- TAY TRƯỚC & ĐẠO CỤ TRÊN TAY ---
      const frontArmAngle = phoneGlow || teacup
        ? -0.75
        : armRaiseR !== 0
        ? -armRaiseR
        : walkPhase !== null
        ? stride * 0.48
        : 0.15;
      const handPos = this._drawLimbArm(ctx, 1.5, shoulderY + 3, frontArmAngle, shirtColor, skin);

      // Ánh sáng xanh nhẹ từ màn hình điện thoại buổi tối
      if (phoneGlow) {
        ctx.fillStyle = "#22303c";
        ctx.fillRect(handPos.x + 1, handPos.y - 5, 4, 7);

        const pGlow = ctx.createRadialGradient(handPos.x + 3, handPos.y - 3, 1, handPos.x + 1, headY + 4, 24);
        pGlow.addColorStop(0, "rgba(110, 215, 255, 0.72)");
        pGlow.addColorStop(0.5, "rgba(95, 195, 255, 0.25)");
        pGlow.addColorStop(1, "rgba(95, 195, 255, 0)");
        ctx.fillStyle = pGlow;
        ctx.beginPath();
        ctx.arc(handPos.x + 1, headY + 5, 24, 0, Math.PI * 2);
        ctx.fill();
      }

      // Chén trà nhỏ nóng ấm của các bác hàng xóm
      if (teacup) {
        ctx.fillStyle = "#f4efe1";
        ctx.strokeStyle = "#6e5a44";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(handPos.x + 1, handPos.y - 4, 5.5, 5, 1.5);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawLimbArm(ctx, sx, sy, angle, sleeveColor, skinColor) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(angle);

      // Ống tay áo
      ctx.strokeStyle = sleeveColor;
      ctx.lineWidth = 5.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 7);
      ctx.stroke();

      // Cẳng tay & Bàn tay tròn
      ctx.strokeStyle = skinColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 7);
      ctx.lineTo(2, 15);
      ctx.stroke();

      ctx.fillStyle = skinColor;
      ctx.beginPath();
      ctx.arc(2.2, 16, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      return {
        x: sx + Math.cos(angle + Math.PI / 2) * 15,
        y: sy + Math.sin(angle + Math.PI / 2) * 15
      };
    }

    _drawLimbLeg(ctx, hx, hy, angle, crouch, pantsColor, shoeColor) {
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(angle);

      const legLen = 21 - crouch * 7;
      ctx.strokeStyle = pantsColor;
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(crouch * 4, legLen * 0.55);
      ctx.lineTo(0, legLen);
      ctx.stroke();

      // Giày / Dép
      ctx.fillStyle = shoeColor;
      ctx.beginPath();
      ctx.ellipse(2.5, legLen + 1.5, 5.2, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawSittingLeg(ctx, hx, hy, pantsColor, shoeColor, offsetX) {
      ctx.save();
      ctx.translate(hx, hy);
      ctx.strokeStyle = pantsColor;
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(10 + offsetX, 3);
      ctx.lineTo(12 + offsetX, 13);
      ctx.stroke();

      ctx.fillStyle = shoeColor;
      ctx.beginPath();
      ctx.ellipse(14 + offsetX, 14, 4.8, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // =========================================================================
    // 9. CÁC SỰ KIỆN ĐỜI SỐNG THEO KHUNG GIỜ & 4 TRÒ CHƠI TUỔI THƠ DƯỚI GỐC CÂY
    // =========================================================================
    _updateAndDrawVillageLife(ctx, dt, worldW, H, worldState) {
      const hour = worldState.hour;
      const roadY = H * 0.752;
      const treeX = this._getTreeX();
      const treeShadeY = H * 0.692;
      const canGatherUnderTree = worldState.treeLevel >= 15 || worldState.forcePreviewScene;

      // A. NGƯỜI ĐI NGANG QUA CON ĐƯỜNG LÀNG THEO KHUNG GIỜ
      this._manageRoadWalkers(dt, worldW, roadY, hour, worldState.dailyEvents);
      this.walkers.forEach((w) => {
        w.x += w.vx * dt;
        w.phase += Math.abs(w.vx) * dt * 0.11;
        this._drawDetailedPerson(ctx, {
          ...w.style,
          x: w.x,
          y: w.y,
          facing: w.vx >= 0 ? 1 : -1,
          walkPhase: w.phase
        });
      });
      this.walkers = this.walkers.filter((w) => w.x > -90 && w.x < worldW + 90);

      // B. CHIỀU TỐI / HOÀNG HÔN (16:00 - 18:30): TRẺ EM CHƠI ĐÙA DƯỚI GỐC CÂY (Mở khóa từ Cấp 15+)
      if (canGatherUnderTree && hour >= 16 && hour < 18.5) {
        const games = worldState.dailyEvents.afternoonGames || ["da_cau"];
        games.forEach((g, idx) => {
          const offsetX = games.length === 2 ? (idx === 0 ? -75 : 70) : -12;
          const gx = clamp(treeX + offsetX, worldW * 0.54, worldW - 55);
          const gy = treeShadeY + (idx === 1 ? 6 : 0);
          if (g === "da_cau") this._drawGameDaCau(ctx, gx, gy);
          else if (g === "ban_bi") this._drawGameBanBi(ctx, gx, gy);
          else if (g === "nhay_day") this._drawGameNhayDay(ctx, gx, gy);
          else if (g === "lia_lon") this._drawGameLiaLon(ctx, gx, gy);
        });
      }

      // C. BUỔI TỐI (18:30 - 23:30): ÁNH ĐÈN VÀNG ẤM & SINH HOẠT TỐI
      if (hour >= 18.5 && hour <= 23.5) {
        const eve = worldState.dailyEvents.eveningEvent || "evening_tea_elders";
        if (eve === "evening_dog_walk") {
          this._drawEveningDogWalker(ctx, worldW, roadY);
        } else if (canGatherUnderTree && eve === "evening_students_phone") {
          this._drawEveningStudentsPhone(ctx, treeX - 36, treeShadeY - 4);
        } else if (canGatherUnderTree && eve === "evening_tea_elders") {
          this._drawEveningTeaElders(ctx, treeX - 40, treeShadeY);
        }
      }
    }

    _manageRoadWalkers(dt, worldW, roadY, hour, dailyEvents) {
      this.nextWalkerSpawn -= dt;
      if (this.nextWalkerSpawn > 0 || this.walkers.length >= 5) return;

      const treeX = this._getTreeX();
      const spanHalf = Math.max(240, this.width * 0.62);
      const fromLeft = Math.random() < 0.5;
      const startX = fromLeft
        ? Math.max(-45, treeX - spanHalf)
        : Math.min(worldW + 45, treeX + spanHalf);
      const dir = fromLeft ? 1 : -1;

      if (hour >= 5.5 && hour <= 10.5) {
        // Buổi sáng: Người tập thể dục buổi sáng / đi bộ sớm
        const variant = (dailyEvents && dailyEvents.morningEvent) || "jogger_elder";
        const isYouth = variant === "jogger_youth";
        this.walkers.push({
          x: startX,
          y: roadY + (Math.random() - 0.5) * 10,
          vx: dir * (isYouth ? 58 : 36),
          phase: 0,
          style: {
            scale: 0.96,
            hairStyle: isYouth ? "short" : (variant === "villager_hat" ? "hat" : "elder"),
            shirtColor: isYouth ? "#4a90c2" : "#e8dfc8",
            pantsColor: "#34435a"
          }
        });
        this.nextWalkerSpawn = 6.5 + Math.random() * 5;
      } else if (hour >= 11 && hour <= 15.5) {
        // Buổi trưa & đầu chiều: Học sinh xách cặp đi học ngang qua
        this.walkers.push({
          x: startX,
          y: roadY + (Math.random() - 0.5) * 8,
          vx: dir * 44,
          phase: 0,
          style: {
            scale: 0.9,
            hairStyle: Math.random() < 0.5 ? "short" : "ponytail",
            shirtColor: "#fffdf8",
            pantsColor: "#263654",
            redScarf: true,
            bagType: "satchel",
            bagColor: "#8c4f27"
          }
        });
        this.nextWalkerSpawn = 5.5 + Math.random() * 5;
      } else if (hour >= 16 && hour <= 18.5) {
        // Chiều tối cố định hàng ngày: Học sinh cấp 2, cấp 3 mặc đồng phục tan trường đi về theo nhóm
        const isHighSchoolGirl = Math.random() < 0.45;
        const baseVx = dir * 40;
        this.walkers.push({
          x: startX,
          y: roadY - 3,
          vx: baseVx,
          phase: 0,
          style: isHighSchoolGirl
            ? {
                scale: 0.98,
                hairStyle: "ponytail",
                shirtColor: "#fffdf9",
                pantsColor: "#28334a",
                isAoDai: true,
                bagType: "satchel",
                bagColor: "#6d482c"
              }
            : {
                scale: 0.88,
                hairStyle: "short",
                shirtColor: "#ffffff",
                pantsColor: "#283858",
                redScarf: true,
                bagType: "backpack",
                bagColor: "#3b5e8c"
              }
        });
        // Thêm bạn đi cùng trò chuyện
        this.walkers.push({
          x: startX - dir * 28,
          y: roadY + 4,
          vx: baseVx,
          phase: 1.4,
          style: {
            scale: 0.92,
            hairStyle: Math.random() < 0.5 ? "pigtails" : "short",
            shirtColor: "#ffffff",
            pantsColor: "#263654",
            redScarf: !isHighSchoolGirl,
            bagType: "backpack",
            bagColor: "#8a4638"
          }
        });
        this.nextWalkerSpawn = 5.0 + Math.random() * 4;
      } else {
        this.nextWalkerSpawn = 4;
      }
    }

    // --- TRÒ CHƠI 1: ĐÁ CẦU ---
    _drawGameDaCau(ctx, cx, cy) {
      const cycle = (this.timeSec * 0.95) % 2; // 0->1: trái sang phải, 1->2: phải sang trái
      const toRight = cycle < 1;
      const p = toRight ? cycle : cycle - 1;

      const leftX = cx - 34;
      const rightX = cx + 34;
      const shuttleX = toRight ? lerp(leftX + 10, rightX - 10, p) : lerp(rightX - 10, leftX + 10, p);
      const shuttleY = cy - 20 - Math.sin(p * Math.PI) * 38;

      // Chân đá lên khi quả cầu bay tới gần
      const leftKick = (!toRight && p > 0.78) || (toRight && p < 0.16) ? 0.95 : 0;
      const rightKick = (toRight && p > 0.78) || (!toRight && p < 0.16) ? 0.95 : 0;

      this._drawDetailedPerson(ctx, {
        x: leftX,
        y: cy,
        scale: 0.84,
        facing: 1,
        kickLeg: leftKick,
        armRaiseR: leftKick * 0.5,
        hairStyle: "short",
        shirtColor: "#f2c14e",
        pantsColor: "#365478"
      });

      this._drawDetailedPerson(ctx, {
        x: rightX,
        y: cy,
        scale: 0.84,
        facing: -1,
        kickLeg: rightKick,
        armRaiseR: rightKick * 0.5,
        hairStyle: "ponytail",
        shirtColor: "#e87461",
        pantsColor: "#2f4858"
      });

      // Vẽ quả cầu lông đỏ
      ctx.save();
      ctx.translate(shuttleX, shuttleY);
      ctx.rotate((toRight ? 1 : -1) * (p - 0.5) * 1.4);
      ctx.fillStyle = "#2b2b2b";
      ctx.fillRect(-3, 0, 6, 3);
      ctx.fillStyle = "#e63946";
      ctx.beginPath();
      ctx.moveTo(-2, 0);
      ctx.lineTo(-5, -8);
      ctx.lineTo(5, -8);
      ctx.lineTo(2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // --- TRÒ CHƠI 2: BẮN BI ---
    _drawGameBanBi(ctx, cx, cy) {
      // Vòng tròn bắn bi vẽ trên đất
      ctx.save();
      ctx.strokeStyle = "rgba(245, 226, 190, 0.65)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 1, 22, 7.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Các viên bi ve nhiều màu trong vòng và 1 viên bi cái bắn đi
      const shootP = (this.timeSec * 0.8) % 1.6;
      const marbleColors = ["#3aaed8", "#e05a47", "#f2c14e", "#52b788"];
      marbleColors.forEach((mc, i) => {
        const hitShift = shootP > 0.6 && shootP < 1.2 && i === 1 ? (shootP - 0.6) * 18 : 0;
        ctx.fillStyle = mc;
        ctx.beginPath();
        ctx.arc(cx - 7 + i * 5 + hitShift, cy - 1 + (i % 2) * 2, 2.3, 0, Math.PI * 2);
        ctx.fill();
      });

      if (shootP < 0.9) {
        const shooterX = lerp(cx - 26, cx + 6, clamp(shootP / 0.65, 0, 1));
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(shooterX, cy - 1, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Hai bé ngồi xổm chăm chú ngắm bắn bi
      this._drawDetailedPerson(ctx, {
        x: cx - 34,
        y: cy + 2,
        scale: 0.8,
        facing: 1,
        crouch: 0.85,
        armRaiseR: shootP < 0.35 ? 0.85 : 0.35,
        hairStyle: "short",
        shirtColor: "#63a375",
        pantsColor: "#3d405b"
      });

      this._drawDetailedPerson(ctx, {
        x: cx + 34,
        y: cy + 2,
        scale: 0.8,
        facing: -1,
        crouch: 0.65,
        armRaiseR: shootP > 0.65 && shootP < 1.1 ? 1.2 : 0.2,
        hairStyle: "pigtails",
        shirtColor: "#f4a261",
        pantsColor: "#455e89",
        isSkirt: true
      });
    }

    // --- TRÒ CHƠI 3: NHẢY DÂY ---
    _drawGameNhayDay(ctx, cx, cy) {
      const ropeAngle = this.timeSec * 5.2;
      const ropeSin = Math.sin(ropeAngle); // >0 dây vòng xuống trước, <0 dây vòng lên sau
      const ropeCos = Math.cos(ropeAngle);

      const leftX = cx - 46;
      const rightX = cx + 46;
      const handY = cy - 26;
      const peakY = handY + ropeSin * 30;

      const drawRope = () => {
        ctx.save();
        ctx.strokeStyle = "#e8d5b5";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(leftX + 8, handY);
        ctx.quadraticCurveTo(cx, peakY, rightX - 8, handY);
        ctx.stroke();
        ctx.restore();
      };

      // Nếu dây đang ở phía sau người nhảy, vẽ dây trước
      if (ropeCos < 0) drawRope();

      // Hai bạn quay dây 2 đầu
      this._drawDetailedPerson(ctx, {
        x: leftX,
        y: cy,
        scale: 0.82,
        facing: 1,
        armRaiseR: 0.55 + ropeSin * 0.25,
        hairStyle: "ponytail",
        shirtColor: "#8ecae6",
        pantsColor: "#354f52"
      });

      this._drawDetailedPerson(ctx, {
        x: rightX,
        y: cy,
        scale: 0.82,
        facing: -1,
        armRaiseR: 0.55 + ropeSin * 0.25,
        hairStyle: "short",
        shirtColor: "#bde0fe",
        pantsColor: "#2b2d42"
      });

      // Bạn nhỏ ở giữa bật nhảy nhịp nhàng khi dây chạm đất
      const jumpLift = Math.max(0, ropeSin) * 14;
      this._drawDetailedPerson(ctx, {
        x: cx,
        y: cy - jumpLift,
        scale: 0.82,
        facing: 1,
        crouch: jumpLift > 3 ? 0.25 : 0,
        armRaiseR: 0.4 + jumpLift * 0.04,
        armRaiseL: 0.4 + jumpLift * 0.04,
        hairStyle: "pigtails",
        shirtColor: "#ffafcc",
        pantsColor: "#4a4e69",
        isSkirt: true
      });

      // Nếu dây ở phía trước mặt, vẽ đè lên sau
      if (ropeCos >= 0) drawRope();
    }

    // --- TRÒ CHƠI 4: LIA LON (TẠT LON) ---
    _drawGameLiaLon(ctx, cx, cy) {
      const cycle = (this.timeSec * 0.75) % 2.4;
      const throwX = cx - 44;
      const canBaseX = cx + 28;
      const isHit = cycle >= 0.85 && cycle < 1.9;

      // Viên gạch kê lon & chiếc lon sữa bò
      ctx.save();
      ctx.fillStyle = "#a64b35";
      ctx.fillRect(canBaseX - 8, cy - 4, 16, 5);

      ctx.fillStyle = "#cfd8dc";
      ctx.strokeStyle = "#607d8b";
      ctx.lineWidth = 1.2;
      if (!isHit) {
        ctx.fillRect(canBaseX - 4, cy - 15, 8, 11);
        ctx.strokeRect(canBaseX - 4, cy - 15, 8, 11);
      } else {
        const roll = Math.min(1, (cycle - 0.85) * 2.5);
        ctx.translate(canBaseX + roll * 18, cy - 3);
        ctx.rotate(1.4 + roll * 3);
        ctx.fillRect(-4, -5, 8, 11);
        ctx.strokeRect(-4, -5, 8, 11);
      }
      ctx.restore();

      // Chiếc dép bay tới tạt lon
      if (cycle >= 0.3 && cycle < 1.0) {
        const sp = (cycle - 0.3) / 0.55;
        const sx = lerp(throwX + 10, canBaseX + 6, clamp(sp, 0, 1));
        const sy = cy - 22 + sp * 16 - Math.sin(clamp(sp, 0, 1) * Math.PI) * 14;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(sp * 7);
        ctx.fillStyle = "#e9c46a";
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.5, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Bé ném dép & bé đứng cổ vũ canh lon
      this._drawDetailedPerson(ctx, {
        x: throwX,
        y: cy + 2,
        scale: 0.84,
        facing: 1,
        armRaiseR: cycle < 0.35 ? 1.35 : 0.25,
        hairStyle: "short",
        shirtColor: "#e76f51",
        pantsColor: "#264653"
      });

      this._drawDetailedPerson(ctx, {
        x: canBaseX + 24,
        y: cy,
        scale: 0.82,
        facing: -1,
        armRaiseR: isHit ? 1.2 : 0.1,
        hairStyle: "ponytail",
        shirtColor: "#2a9d8f",
        pantsColor: "#2e3a46"
      });
    }

    // --- BUỔI TỐI 1: NHÓM HỌC SINH NGỒI XEM ĐIỆN THOẠI DƯỚI GỐC CÂY ---
    _drawEveningStudentsPhone(ctx, cx, cy) {
      this._drawDetailedPerson(ctx, {
        x: cx - 18,
        y: cy,
        scale: 0.9,
        facing: 1,
        sit: true,
        phoneGlow: true,
        hairStyle: "short",
        shirtColor: "#d8e2dc",
        pantsColor: "#28364a"
      });

      this._drawDetailedPerson(ctx, {
        x: cx + 22,
        y: cy + 2,
        scale: 0.88,
        facing: -1,
        sit: true,
        phoneGlow: true,
        hairStyle: "ponytail",
        shirtColor: "#ffe5d9",
        pantsColor: "#2f3e56"
      });
    }

    // --- BUỔI TỐI 2: CÁC BÁC HÀNG XÓM NGỒI UỐNG TRÀ BUÔN CHUYỆN ---
    _drawEveningTeaElders(ctx, cx, cy) {
      // Chiếu cói / bàn gỗ thấp và ấm trà bốc khói nhẹ
      ctx.save();
      ctx.fillStyle = "#8c6239";
      ctx.fillRect(cx - 12, cy - 11, 24, 5);
      ctx.fillRect(cx - 9, cy - 6, 3, 7);
      ctx.fillRect(cx + 6, cy - 6, 3, 7);

      // Ấm trà gốm
      ctx.fillStyle = "#c97b4b";
      ctx.beginPath();
      ctx.arc(cx, cy - 14, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Khói trà bay nhẹ dưới ánh đèn vàng
      ctx.strokeStyle = "rgba(255, 245, 220, 0.45)";
      ctx.lineWidth = 1.2;
      const wisp = Math.sin(this.timeSec * 2.2) * 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 19);
      ctx.quadraticCurveTo(cx + wisp, cy - 26, cx - wisp * 0.6, cy - 32);
      ctx.stroke();

      // Hai ghế đẩu gỗ
      ctx.fillStyle = "#6e492a";
      ctx.fillRect(cx - 34, cy - 9, 13, 9);
      ctx.fillRect(cx + 21, cy - 9, 13, 9);
      ctx.restore();

      const sipL = Math.sin(this.timeSec * 0.9) > 0.4;
      const sipR = Math.cos(this.timeSec * 0.85) > 0.45;

      this._drawDetailedPerson(ctx, {
        x: cx - 28,
        y: cy,
        scale: 0.92,
        facing: 1,
        sit: true,
        teacup: sipL,
        hairStyle: "elder",
        shirtColor: "#d9ceb8",
        pantsColor: "#3b3a36"
      });

      this._drawDetailedPerson(ctx, {
        x: cx + 28,
        y: cy,
        scale: 0.92,
        facing: -1,
        sit: true,
        teacup: sipR,
        hairStyle: "elder",
        shirtColor: "#b8c4b0",
        pantsColor: "#32383d"
      });
    }

    // --- BUỔI TỐI 3: NGƯỜI DẮT CHÓ ĐI DẠO ---
    _drawEveningDogWalker(ctx, worldW, roadY) {
      const minX = Math.max(40, this._getTreeX() - Math.max(260, this.width * 0.7));
      const maxX = Math.min(worldW - 40, this._getTreeX() + Math.max(160, this.width * 0.35));
      const span = Math.max(220, maxX - minX);
      const raw = (this.timeSec * 34) % (span * 2);
      const goingRight = raw < span;
      const px = goingRight ? minX + raw : maxX - (raw - span);
      const dir = goingRight ? 1 : -1;
      const phase = this.timeSec * 3.8;

      this._drawDetailedPerson(ctx, {
        x: px,
        y: roadY,
        scale: 0.95,
        facing: dir,
        walkPhase: phase,
        hairStyle: "short",
        shirtColor: "#e6ccb2",
        pantsColor: "#2f3e46"
      });

      // Chú chó cỏ vàng lon ton phía trước + dây dắt
      const dogX = px + dir * 38;
      const dogY = roadY + 2;
      ctx.save();
      ctx.strokeStyle = "#8d5524";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px + dir * 8, roadY - 25);
      ctx.quadraticCurveTo(px + dir * 22, roadY - 12, dogX - dir * 4, dogY - 13);
      ctx.stroke();

      ctx.translate(dogX, dogY);
      ctx.scale(dir, 1);
      const trot = Math.sin(phase * 1.8) * 3.5;

      // Chân chó
      ctx.strokeStyle = "#b87d32";
      ctx.lineWidth = 2.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-6, -7);
      ctx.lineTo(-6 - trot, 0);
      ctx.moveTo(5, -7);
      ctx.lineTo(5 + trot, 0);
      ctx.stroke();

      // Thân, Đuôi cong vẫy & Đầu chó vàng
      ctx.fillStyle = "#d99b43";
      ctx.beginPath();
      ctx.ellipse(0, -10, 10, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Đuôi vẫy
      ctx.strokeStyle = "#d99b43";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-9, -12);
      ctx.quadraticCurveTo(-15, -18 + Math.sin(this.timeSec * 12) * 3, -12, -21);
      ctx.stroke();

      // Đầu & tai cụp dễ thương
      ctx.beginPath();
      ctx.arc(9, -15, 5.2, 0, Math.PI * 2);
      ctx.ellipse(13, -14, 3.5, 2.4, 0.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#8c5820";
      ctx.beginPath();
      ctx.ellipse(7, -15, 2.2, 4, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // =========================================================================
    // 10. HOẠT CẢNH ĐẶC BIỆT TỐI 12/01/2027: HỘI THỢ CƯA CHẶT CÂY CỔ THỤ
    // =========================================================================
    _spawnSawChips(x, y) {
      for (let i = 0; i < 6; i++) {
        this.sawChips.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 85,
          vy: -(35 + Math.random() * 55),
          life: 0.7
        });
      }
    }

    _draw2027LumberjackCutscene(ctx, dt, worldW, H) {
      const t = this.cutscene.elapsed;
      const treeX = this._getTreeX();
      const groundY = H * 0.675;
      const enterX = Math.max(40, treeX - Math.max(210, this.width * 0.55));

      let leadX;
      let facing = 1;
      let walking = false;
      let sawing = false;

      if (t < 3.5) {
        // Kéo đến gốc cây
        const p = t / 3.5;
        leadX = lerp(enterX, treeX - 46, p);
        facing = 1;
        walking = true;
      } else if (t <= 9.2) {
        // Cưa gốc cây
        leadX = treeX - 46;
        sawing = true;
      } else if (t <= 12.2) {
        // Lùi lại nhìn cây đổ
        leadX = treeX - 82;
        facing = 1;
      } else {
        // Rời đi trong đêm tĩnh lặng
        const p = (t - 12.2) / 3.0;
        leadX = lerp(treeX - 82, enterX - 70, clamp(p, 0, 1));
        facing = -1;
        walking = true;
      }

      const sawStroke = sawing ? Math.sin(this.timeSec * 14) * 7 : 0;
      const walkPhase = walking ? this.timeSec * 5.2 : null;

      // Thợ cưa 1 (bên trái thân cây)
      this._drawDetailedPerson(ctx, {
        x: leadX + sawStroke * 0.5,
        y: groundY,
        scale: 1.0,
        facing,
        walkPhase,
        crouch: sawing ? 0.45 : 0,
        armRaiseR: sawing ? 0.65 : 0,
        hairStyle: "cap",
        shirtColor: "#8c4a32",
        pantsColor: "#2d353b"
      });

      // Thợ cưa 2 (đối diện bên phải gốc cây khi đang cưa, hoặc đi theo đoàn)
      const secondX = sawing ? treeX + 46 + sawStroke * 0.5 : leadX - 36;
      const secondFacing = sawing ? -1 : facing;
      this._drawDetailedPerson(ctx, {
        x: secondX,
        y: groundY + 3,
        scale: 0.98,
        facing: secondFacing,
        walkPhase: walking ? walkPhase + 1.2 : null,
        crouch: sawing ? 0.45 : 0,
        armRaiseR: sawing ? 0.65 : 0,
        hairStyle: "cap",
        shirtColor: "#5e6b4c",
        pantsColor: "#2b303a"
      });

      // Thợ cưa 3 cầm đèn đứng canh
      const thirdX = sawing ? treeX - 96 : leadX - 72;
      this._drawDetailedPerson(ctx, {
        x: thirdX,
        y: groundY + 5,
        scale: 0.96,
        facing,
        walkPhase: walking ? walkPhase + 2.3 : null,
        armRaiseR: 0.45,
        hairStyle: "cap",
        shirtColor: "#6e5a47",
        pantsColor: "#262b30"
      });

      // Lưỡi cưa thép kéo qua thân cây
      if (sawing) {
        ctx.save();
        ctx.strokeStyle = "#cfd8dc";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(leadX + 14 + sawStroke * 0.5, groundY - 22);
        ctx.lineTo(secondX - 14 + sawStroke * 0.5, groundY - 22);
        ctx.stroke();
        ctx.restore();
      }

      // Mùn cưa bắn ra
      for (let i = this.sawChips.length - 1; i >= 0; i--) {
        const ch = this.sawChips[i];
        ch.life -= dt;
        if (ch.life <= 0) {
          this.sawChips.splice(i, 1);
          continue;
        }
        ch.x += ch.vx * dt;
        ch.y += ch.vy * dt;
        ch.vy += 180 * dt;
        ctx.fillStyle = "#dfc08e";
        ctx.fillRect(ch.x, ch.y, 3, 3);
      }
    }

    // =========================================================================
    // 11. HIỆU ỨNG MƯA RƠI NGHIÊNG & GỢN NƯỚC DƯỚI ĐẤT
    // =========================================================================
    _updateAndDrawRain(ctx, dt, W, H) {
      while (this.rainDrops.length < 85) {
        this.rainDrops.push({
          x: Math.random() * (W + 180),
          y: Math.random() * H,
          len: 12 + Math.random() * 12,
          speed: 440 + Math.random() * 160
        });
      }

      ctx.save();
      ctx.strokeStyle = "rgba(210, 228, 238, 0.45)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (let i = 0; i < this.rainDrops.length; i++) {
        const d = this.rainDrops[i];
        d.x -= d.speed * 0.24 * dt;
        d.y += d.speed * dt;

        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.len * 0.24, d.y + d.len);

        const groundHit = H * (0.68 + (i % 5) * 0.045);
        if (d.y > groundHit) {
          if (this.ripples.length < 28 && Math.random() < 0.35) {
            this.ripples.push({ x: d.x, y: groundHit, r: 1, maxR: 9 + Math.random() * 7 });
          }
          d.y = -20;
          d.x = Math.random() * (W + 180);
        }
      }
      ctx.stroke();

      // Gợn nước lan tròn dưới đất
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.r += dt * 18;
        if (rp.r >= rp.maxR) {
          this.ripples.splice(i, 1);
          continue;
        }
        const alpha = (1 - rp.r / rp.maxR) * 0.45;
        ctx.strokeStyle = `rgba(225, 240, 246, ${alpha})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawRetroFilmOverlay(ctx, W, H, hour, isRainy, isChopped) {
      // Lớp ánh ấm hoài niệm nhẹ + viền tối mềm ở 4 góc như phim hoạt hình xưa
      const vig = ctx.createRadialGradient(W * 0.5, H * 0.48, W * 0.28, W * 0.5, H * 0.5, W * 0.78);
      vig.addColorStop(0, "rgba(0, 0, 0, 0)");
      vig.addColorStop(1, isChopped ? "rgba(12, 10, 14, 0.38)" : "rgba(38, 24, 10, 0.22)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    }

    // Kiểm tra vị trí chuột/chạm trên Canvas (quy đổi về tọa độ World-space theo cameraX)
    hitTest(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const x = (clientX - rect.left) + this.cameraX;
      const y = clientY - rect.top;

      if (this.hitBoxes.stump) {
        const s = this.hitBoxes.stump;
        if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) {
          return { type: "stump" };
        }
      }

      if (this.hitBoxes.barn) {
        const bn = this.hitBoxes.barn;
        if (x >= bn.x && x <= bn.x + bn.w && y >= bn.y && y <= bn.y + bn.h) {
          return { type: "barn" };
        }
      }

      for (let i = 0; i < 2; i++) {
        const b = this.hitBoxes.plots[i];
        if (b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
          return { type: "plot", index: i };
        }
      }

      if (this.hitBoxes.tree && !this.hitBoxes.stump) {
        const t = this.hitBoxes.tree;
        if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) {
          return { type: "tree" };
        }
      }

      return null;
    }
  }

  window.WorldRenderer = WorldRenderer;
})();
