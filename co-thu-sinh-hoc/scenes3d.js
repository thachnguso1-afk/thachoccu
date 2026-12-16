/**
 * SCENES 3D & INTERIOR RENDERERS (scenes3d.js)
 * 1. BarnInteriorRenderer: Không gian bên trong Nhà Kho Nông Trại Mỹ (American Red Barn)
 *    - 4 góc tương tác trực quan:
 *      + "harvest": Thùng gỗ & bao tải nông sản thu hoạch (Cải ngọt, Cà rốt, Lúa, Ngô, Cà chua)
 *      + "window": Cửa sổ nhìn ra Cây Cổ Thụ thực tế ở phần Ngắm Cây (bầu trời, thời tiết, cấp cây)
 *      + "zoo": Góc chuồng gỗ hiển thị các loài động vật Vườn Thú
 *      + "medical_book": Bàn gỗ với Quyển Sách ghi Lịch sử Khám Bệnh
 * 2. Clinic3DRenderer: Phòng Khám Bệnh Viện góc nhìn 3D thứ nhất của Bác Sĩ
 *    - 5 điểm tương tác:
 *      + "bed_1": Giường bệnh 1 (trái) + máy đo ECG hoạt động + cột truyền dịch
 *      + "bed_2": Giường bệnh 2 (phải) + rèm y tế + bảng di truyền
 *      + "patient_chair": Ghế bệnh nhân ngồi đối diện bàn bác sĩ
 *      + "human_book": Cuốn sổ kiến thức về Người đặt trên bàn (bên trái)
 *      + "diary": Cuốn nhật ký & bút để người chơi tự ghi chú vấn đề gặp phải (bên phải)
 */

(function () {
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function drawRoundedTag(ctx, cx, cy, text, bgColor, borderColor, textColor, isHovered) {
    ctx.save();
    ctx.font = "700 11px 'Be Vietnam Pro', sans-serif";
    const padX = 10;
    const textW = ctx.measureText(text).width;
    const bw = textW + padX * 2;
    const bh = 23;
    const x = cx - bw / 2;
    const y = cy - bh / 2;

    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = isHovered ? 12 : 6;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = isHovered ? "#fff3c4" : bgColor;
    ctx.strokeStyle = isHovered ? "#f59f00" : borderColor;
    ctx.lineWidth = isHovered ? 2.4 : 1.7;
    ctx.beginPath();
    ctx.roundRect(x, y, bw, bh, 999);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, cx, cy + 0.5);
    ctx.restore();
  }

  // ===========================================================================
  // 1. NHÀ KHO NÔNG TRẠI MỸ (AMERICAN RED BARN INTERIOR)
  // ===========================================================================
  class BarnInteriorRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = 390;
      this.height = 700;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.timeSec = 0;
      this.parallaxTarget = 0;
      this.parallax = 0;
      this.hoverId = null;
      this.hitBoxes = {};

      this.dustMotes = Array.from({ length: 28 }, (_, i) => ({
        x: ((i * 73) % 100) / 100,
        y: ((i * 41) % 100) / 100,
        r: 1.1 + (i % 3) * 0.7,
        spd: 0.014 + (i % 5) * 0.004,
        phase: i * 0.9
      }));

      this.resize();
      window.addEventListener("resize", () => this.resize());
    }

    resize() {
      if (!this.canvas || !this.canvas.parentElement) return;
      const rect = this.canvas.parentElement.getBoundingClientRect();
      this.width = Math.max(300, rect.width || window.innerWidth);
      this.height = Math.max(360, rect.height || window.innerHeight);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
    }

    setParallax(nx) {
      this.parallaxTarget = clamp(nx, -1, 1);
    }

    hitTest(clientX, clientY) {
      if (!this.canvas) return null;
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const order = ["medical_book", "harvest", "zoo", "window"];
      for (let i = 0; i < order.length; i++) {
        const key = order[i];
        const b = this.hitBoxes[key];
        if (b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
          return key;
        }
      }
      return null;
    }

    render(dt, snap) {
      const ctx = this.ctx;
      const W = this.width;
      const H = this.height;
      this.timeSec += dt;
      this.parallax = lerp(this.parallax, this.parallaxTarget, Math.min(1, dt * 6));
      const px = this.parallax * 14;

      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.clearRect(0, 0, W, H);

      const s = snap || {};
      const hour = typeof s.hour === "number" ? s.hour : 10;
      const isNight = hour >= 18 || hour < 5.75;
      const isGolden = (hour >= 16.5 && hour < 18.2) || (hour >= 5.75 && hour < 7.5);
      const vpX = W * 0.5 + px * 0.55;
      const backLeft = W * 0.14 + px * 0.3;
      const backRight = W * 0.86 + px * 0.3;
      const backTop = H * 0.22;
      const backBottom = H * 0.62;

      // 1. Vách sau & trần mái gãy Gambrel
      const wallGrad = ctx.createLinearGradient(0, 0, 0, backBottom);
      wallGrad.addColorStop(0, "#461813");
      wallGrad.addColorStop(0.5, "#6b231c");
      wallGrad.addColorStop(1, "#511b15");
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, W, backBottom);

      // Các tấm ván gỗ đỏ chạy dọc trên tường sau
      ctx.strokeStyle = "rgba(30, 8, 6, 0.38)";
      ctx.lineWidth = 1.4;
      for (let x = 0; x <= W; x += 26) {
        ctx.beginPath();
        ctx.moveTo(x + px * 0.25, 0);
        ctx.lineTo(x + px * 0.25, backBottom);
        ctx.stroke();
      }

      // Mái nghiêng trái & phải tạo chiều sâu 3D
      ctx.fillStyle = "#3a1b13";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(backLeft, backTop);
      ctx.lineTo(backLeft, backBottom);
      ctx.lineTo(0, H * 0.72);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(W, 0);
      ctx.lineTo(backRight, backTop);
      ctx.lineTo(backRight, backBottom);
      ctx.lineTo(W, H * 0.72);
      ctx.closePath();
      ctx.fill();

      // Xà gỗ sồi lớn ngang & chéo
      ctx.strokeStyle = "#5b3722";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.12);
      ctx.lineTo(backLeft, backTop);
      ctx.lineTo(backRight, backTop);
      ctx.lineTo(W, H * 0.12);
      ctx.stroke();

      ctx.strokeStyle = "#7a4a2d";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(backLeft, backTop);
      ctx.lineTo(vpX, H * 0.04);
      ctx.lineTo(backRight, backTop);
      ctx.stroke();

      // 2. Sàn gỗ sồi phối cảnh 1 điểm tụ
      const floorGrad = ctx.createLinearGradient(0, backBottom, 0, H);
      floorGrad.addColorStop(0, "#5e3b24");
      floorGrad.addColorStop(0.45, "#7b4e30");
      floorGrad.addColorStop(1, "#4e2f1c");
      ctx.fillStyle = floorGrad;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.72);
      ctx.lineTo(backLeft, backBottom);
      ctx.lineTo(backRight, backBottom);
      ctx.lineTo(W, H * 0.72);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      // Đường ghép ván sàn hội tụ về tâm
      ctx.strokeStyle = "rgba(38, 20, 10, 0.42)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i <= 8; i++) {
        const bx = lerp(backLeft, backRight, i / 8);
        const fx = lerp(-W * 0.18, W * 1.18, i / 8);
        ctx.beginPath();
        ctx.moveTo(bx, backBottom);
        ctx.lineTo(fx, H);
        ctx.stroke();
      }

      // Đống rơm vàng ấm áp ở 2 góc nền
      this._drawHayBale(ctx, backLeft + 8, backBottom - 10, 56, 32);
      this._drawHayBale(ctx, backRight - 64, backBottom - 10, 56, 32);

      // 3. CỬA SỔ NHÌN RA CÂY CỔ THỤ (GÓC TRÊN GIỮA)
      this._drawBarnTreeWindow(ctx, vpX, backTop + 56, W, H, s);

      // 4. ĐÈN BÃO TREO TRẦN (TỎA ÁNH VÀNG ẤM)
      const swing = Math.sin(this.timeSec * 1.4) * 3;
      const lampX = vpX + swing;
      const lampY = backTop - 6;
      ctx.strokeStyle = "#2b1d14";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(vpX, 0);
      ctx.lineTo(lampX, lampY);
      ctx.stroke();

      const glowR = isNight ? 185 : 120;
      const lGlow = ctx.createRadialGradient(lampX, lampY + 10, 4, lampX, lampY + 10, glowR);
      lGlow.addColorStop(0, isNight ? "rgba(255, 224, 130, 0.65)" : "rgba(255, 232, 165, 0.34)");
      lGlow.addColorStop(1, "rgba(255, 195, 90, 0)");
      ctx.fillStyle = lGlow;
      ctx.beginPath();
      ctx.arc(lampX, lampY + 10, glowR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#3a281d";
      ctx.beginPath();
      ctx.moveTo(lampX - 12, lampY + 5);
      ctx.lineTo(lampX + 12, lampY + 5);
      ctx.lineTo(lampX + 6, lampY - 4);
      ctx.lineTo(lampX - 6, lampY - 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffe694";
      ctx.beginPath();
      ctx.arc(lampX, lampY + 8, 5, 0, Math.PI * 2);
      ctx.fill();

      // Tia nắng xiên qua cửa sổ vào ban ngày
      if (!isNight) {
        ctx.save();
        const beamGrad = ctx.createLinearGradient(vpX, backTop + 60, vpX + 40, H * 0.78);
        beamGrad.addColorStop(0, isGolden ? "rgba(255, 214, 128, 0.22)" : "rgba(255, 246, 208, 0.18)");
        beamGrad.addColorStop(1, "rgba(255, 246, 208, 0)");
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(vpX - 48, backTop + 98);
        ctx.lineTo(vpX + 48, backTop + 98);
        ctx.lineTo(vpX + 118, H * 0.82);
        ctx.lineTo(vpX - 96, H * 0.82);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 5. GÓC NÔNG SẢN THU HOẠCH (TRÁI)
      this._drawHarvestCorner(ctx, W * 0.21 + px * 0.7, H * 0.65, W, H, s);

      // 6. GÓC VƯỜN THÚ (PHẢI SAU)
      this._drawZooCorner(ctx, W * 0.78 + px * 0.65, H * 0.57, W, H, s);

      // 7. QUYỂN SÁCH GHI LỊCH SỬ KHÁM BỆNH (BÀN GỖ PHÍA TRƯỚC BÊN PHẢI)
      this._drawMedicalBookCorner(ctx, W * 0.72 + px * 0.85, H * 0.73, W, H, s);

      // Hạt bụi nắng lơ lửng
      ctx.fillStyle = "rgba(255, 244, 198, 0.55)";
      this.dustMotes.forEach((m) => {
        const mx = ((m.x + Math.sin(this.timeSec * 0.35 + m.phase) * 0.03) * W + W) % W;
        const my = ((m.y - this.timeSec * m.spd) % 0.72 + 0.72) % 0.72 * H + H * 0.12;
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
    }

    _drawHayBale(ctx, x, y, w, h) {
      ctx.save();
      ctx.fillStyle = "#d9a941";
      ctx.strokeStyle = "#8a6116";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 5);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#9c6d1b";
      ctx.beginPath();
      ctx.moveTo(x + w * 0.32, y);
      ctx.lineTo(x + w * 0.32, y + h);
      ctx.moveTo(x + w * 0.68, y);
      ctx.lineTo(x + w * 0.68, y + h);
      ctx.stroke();
      ctx.restore();
    }

    _drawBarnTreeWindow(ctx, cx, cy, W, H, snap) {
      const ww = clamp(W * 0.27, 96, 134);
      const wh = ww * 0.92;
      const x = cx - ww / 2;
      const y = cy - wh / 2;
      const isHovered = this.hoverId === "window";
      this.hitBoxes.window = { x: x - 10, y: y - 10, w: ww + 20, h: wh + 38 };

      const hour = typeof snap.hour === "number" ? snap.hour : 10;
      const isRainy = snap.weather === "rainy";
      const isNight = hour >= 18 || hour < 5.75;
      const isSunset = hour >= 16.5 && hour < 18.2;
      const lv = clamp(Number(snap.treeLevel) || 1, 1, 30);
      const chopped = !!snap.treeChopped;

      ctx.save();
      // Khung gỗ trắng bên ngoài
      ctx.fillStyle = isHovered ? "#fff3c4" : "#f5ebd4";
      ctx.strokeStyle = isHovered ? "#f59f00" : "#4a2e1b";
      ctx.lineWidth = isHovered ? 3 : 2;
      ctx.beginPath();
      ctx.roundRect(x - 6, y - 6, ww + 12, wh + 12, 6);
      ctx.fill();
      ctx.stroke();

      // Nền trời thực tế ngoài cửa sổ
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, ww, wh);
      ctx.clip();

      const skyGrad = ctx.createLinearGradient(0, y, 0, y + wh);
      if (isNight) {
        skyGrad.addColorStop(0, "#101b33");
        skyGrad.addColorStop(1, "#223456");
      } else if (isSunset) {
        skyGrad.addColorStop(0, "#5e507e");
        skyGrad.addColorStop(0.65, "#df8757");
        skyGrad.addColorStop(1, "#f7c47a");
      } else if (isRainy) {
        skyGrad.addColorStop(0, "#5c6f7f");
        skyGrad.addColorStop(1, "#90a2b0");
      } else {
        skyGrad.addColorStop(0, "#4c8ec2");
        skyGrad.addColorStop(1, "#b8dfee");
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(x, y, ww, wh);

      // Mặt trời / Mặt trăng mini
      ctx.fillStyle = isNight ? "#f4e8c1" : "#fff1a8";
      ctx.beginPath();
      ctx.arc(x + ww * 0.25, y + wh * 0.25, 7, 0, Math.PI * 2);
      ctx.fill();

      // Mặt đất xanh ngoài sân
      const gY = y + wh * 0.76;
      ctx.fillStyle = isNight ? "#1f3a25" : "#4e8a45";
      ctx.fillRect(x, gY, ww, wh - (gY - y));

      // Cây Cổ Thụ thực tế theo cấp 1–30
      const tx = cx;
      const ty = gY + 3;
      if (chopped) {
        ctx.fillStyle = "#5c3b24";
        ctx.fillRect(tx - 8, ty - 10, 16, 12);
      } else if (lv <= 3) {
        ctx.strokeStyle = "#4fa347";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo(tx + 3, ty - 9, tx + 1, ty - 14);
        ctx.stroke();
        ctx.fillStyle = "#7ed957";
        ctx.beginPath();
        ctx.ellipse(tx - 4, ty - 13, 5, 2.8, -0.4, 0, Math.PI * 2);
        ctx.ellipse(tx + 5, ty - 12, 5, 2.8, 0.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const ratio = (lv - 3) / 27;
        const trunkH = lerp(18, 44, ratio);
        const trunkW = lerp(3, 12, ratio);
        const crownR = lerp(12, 34, ratio);
        ctx.fillStyle = "#5e3c24";
        ctx.beginPath();
        ctx.moveTo(tx - trunkW * 0.65, ty);
        ctx.lineTo(tx - trunkW * 0.35, ty - trunkH);
        ctx.lineTo(tx + trunkW * 0.35, ty - trunkH);
        ctx.lineTo(tx + trunkW * 0.65, ty);
        ctx.closePath();
        ctx.fill();

        const sway = Math.sin(this.timeSec * 1.5) * 1.2;
        ctx.fillStyle = isNight ? "#214f2d" : "#3a8543";
        ctx.beginPath();
        ctx.arc(tx + sway, ty - trunkH - crownR * 0.25, crownR, 0, Math.PI * 2);
        ctx.arc(tx - crownR * 0.55 + sway, ty - trunkH + 3, crownR * 0.72, 0, Math.PI * 2);
        ctx.arc(tx + crownR * 0.55 + sway, ty - trunkH + 3, crownR * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }

      if (isRainy) {
        ctx.strokeStyle = "rgba(210, 232, 255, 0.65)";
        ctx.lineWidth = 1;
        for (let i = 0; i < 8; i++) {
          const rx = x + ((i * 17 + this.timeSec * 45) % ww);
          const ry = y + ((i * 23 + this.timeSec * 90) % wh);
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 2, ry + 6);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Song cửa sổ chữ thập
      ctx.strokeStyle = "#f5ebd4";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(cx, y + wh);
      ctx.moveTo(x, cy);
      ctx.lineTo(x + ww, cy);
      ctx.stroke();
      ctx.restore();

      const label = chopped ? "🪟 Cửa Sổ: Gốc Cây" : `🪟 Cửa Sổ Cây Cấp ${lv}`;
      drawRoundedTag(ctx, cx, y + wh + 18, label, "rgba(255, 250, 238, 0.94)", "#2f6e8c", "#1d3d4f", isHovered);
    }

    _drawHarvestCorner(ctx, cx, cy, W, H, snap) {
      const cw = clamp(W * 0.34, 112, 165);
      const ch = 92;
      const x = cx - cw / 2;
      const y = cy - ch / 2;
      const isHovered = this.hoverId === "harvest";
      this.hitBoxes.harvest = { x: x - 8, y: y - 18, w: cw + 16, h: ch + 40 };

      const inv = snap.harvestInventory || {};
      const totalHarvest = Object.values(inv).reduce((a, b) => a + (Number(b) || 0), 0);

      ctx.save();
      // Thùng gỗ đựng nông sản (2 tầng)
      const drawCrate = (bx, by, bw, bh, tone) => {
        ctx.fillStyle = tone;
        ctx.strokeStyle = isHovered ? "#f59f00" : "#4a2e1a";
        ctx.lineWidth = isHovered ? 2.4 : 1.7;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 4);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "rgba(55, 30, 14, 0.35)";
        ctx.beginPath();
        ctx.moveTo(bx + 3, by + bh * 0.5);
        ctx.lineTo(bx + bw - 3, by + bh * 0.5);
        ctx.stroke();
      };

      drawCrate(x, y + 30, cw * 0.56, 48, "#b07645");
      drawCrate(x + cw * 0.48, y + 36, cw * 0.5, 42, "#9a6338");
      drawCrate(x + cw * 0.16, y - 2, cw * 0.54, 38, "#c2854f");

      // Vẽ biểu tượng nông sản bên trên thùng
      const icons = ["🌾", "🥕", "🥬", "🌽", "🍅"];
      ctx.font = "18px 'Segoe UI Emoji', sans-serif";
      ctx.textAlign = "center";
      icons.forEach((em, idx) => {
        const ix = x + 18 + idx * ((cw - 30) / 4);
        const iy = idx % 2 === 0 ? y + 10 : y + 32;
        ctx.fillText(em, ix, iy);
      });
      ctx.restore();

      drawRoundedTag(
        ctx,
        cx,
        y + ch + 4,
        `🌾 Nông Sản (${totalHarvest})`,
        "rgba(255, 250, 238, 0.94)",
        "#3b7a45",
        "#234b29",
        isHovered
      );
    }

    _drawZooCorner(ctx, cx, cy, W, H, snap) {
      const zw = clamp(W * 0.32, 108, 160);
      const zh = 76;
      const x = cx - zw / 2;
      const y = cy - zh / 2;
      const isHovered = this.hoverId === "zoo";
      this.hitBoxes.zoo = { x: x - 8, y: y - 14, w: zw + 16, h: zh + 34 };

      const owned = Array.isArray(snap.adoptedPets) ? snap.adoptedPets : [];

      ctx.save();
      // Khung chuồng gỗ mini bên phải
      ctx.fillStyle = "rgba(88, 52, 28, 0.85)";
      ctx.strokeStyle = isHovered ? "#f59f00" : "#3f2412";
      ctx.lineWidth = isHovered ? 2.4 : 1.8;
      ctx.beginPath();
      ctx.roundRect(x, y, zw, zh, 8);
      ctx.fill();
      ctx.stroke();

      // Thanh rào ngang
      ctx.fillStyle = "#b87f4c";
      ctx.fillRect(x + 4, y + zh - 16, zw - 8, 5);
      ctx.fillRect(x + 4, y + zh - 28, zw - 8, 5);

      const animals = [
        { id: "bird", em: "🐦" },
        { id: "dog", em: "🐕" },
        { id: "cat", em: "🐈" },
        { id: "turtle", em: "🐢" }
      ];
      ctx.font = "21px 'Segoe UI Emoji', sans-serif";
      ctx.textAlign = "center";
      animals.forEach((a, i) => {
        const isOwned = owned.includes(a.id);
        const ax = x + zw * (0.16 + i * 0.22);
        const bob = isOwned ? Math.sin(this.timeSec * 3 + i) * 2.5 : 0;
        ctx.globalAlpha = isOwned ? 1 : 0.42;
        ctx.fillText(a.em, ax, y + 36 + bob);
      });
      ctx.globalAlpha = 1;
      ctx.restore();

      drawRoundedTag(
        ctx,
        cx,
        y + zh + 12,
        `🐾 Vườn Thú (${owned.length}/4)`,
        "rgba(255, 250, 238, 0.94)",
        "#b85a35",
        "#6e2d15",
        isHovered
      );
    }

    _drawMedicalBookCorner(ctx, cx, cy, W, H, snap) {
      const bw = clamp(W * 0.34, 114, 166);
      const bh = 64;
      const x = cx - bw / 2;
      const y = cy - bh / 2;
      const isHovered = this.hoverId === "medical_book";
      this.hitBoxes.medical_book = { x: x - 10, y: y - 16, w: bw + 20, h: bh + 36 };

      ctx.save();
      // Bàn gỗ nhỏ phía trước bên phải
      ctx.fillStyle = "#8a5632";
      ctx.strokeStyle = isHovered ? "#f59f00" : "#442815";
      ctx.lineWidth = isHovered ? 2.5 : 1.8;
      ctx.beginPath();
      ctx.roundRect(x, y + 18, bw, 36, 5);
      ctx.fill();
      ctx.stroke();

      // Chân bàn
      ctx.fillStyle = "#5c361d";
      ctx.fillRect(x + 10, y + 54, 8, 22);
      ctx.fillRect(x + bw - 18, y + 54, 8, 22);

      // Quyển sách y học mở rộng trên bàn
      const bookX = cx - 28;
      const bookY = y + 4;
      ctx.fillStyle = "#7c3026";
      ctx.fillRect(bookX - 3, bookY - 2, 62, 30);
      ctx.fillStyle = "#fff8e8";
      ctx.strokeStyle = "#b8a07a";
      ctx.lineWidth = 1.2;
      ctx.fillRect(bookX, bookY, 27, 25);
      ctx.strokeRect(bookX, bookY, 27, 25);
      ctx.fillRect(bookX + 29, bookY, 27, 25);
      ctx.strokeRect(bookX + 29, bookY, 27, 25);

      // Chữ thập đỏ trên trang sách
      ctx.fillStyle = "#c93b2b";
      ctx.fillRect(bookX + 11, bookY + 7, 5, 11);
      ctx.fillRect(bookX + 8, bookY + 10, 11, 5);

      ctx.strokeStyle = "#7c6850";
      ctx.beginPath();
      ctx.moveTo(bookX + 33, bookY + 8);
      ctx.lineTo(bookX + 51, bookY + 8);
      ctx.moveTo(bookX + 33, bookY + 13);
      ctx.lineTo(bookX + 51, bookY + 13);
      ctx.moveTo(bookX + 33, bookY + 18);
      ctx.lineTo(bookX + 47, bookY + 18);
      ctx.stroke();
      ctx.restore();

      const medCount = Number(snap.clinicTotal) || 0;
      drawRoundedTag(
        ctx,
        cx,
        y + bh + 12,
        `📖 Sổ Bệnh Viện (${medCount})`,
        "rgba(255, 250, 238, 0.95)",
        "#7e4a8c",
        "#4c2457",
        isHovered
      );
    }
  }

  // ===========================================================================
  // 2. BỆNH VIỆN 3D GÓC NHÌN BÁC SĨ (3D FIRST-PERSON HOSPITAL OFFICE)
  // ===========================================================================
  class Clinic3DRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = 390;
      this.height = 700;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.timeSec = 0;
      this.panTarget = 0;
      this.pan = 0;
      this.hoverId = null;
      this.hitBoxes = {};

      this.resize();
      window.addEventListener("resize", () => this.resize());
    }

    resize() {
      if (!this.canvas || !this.canvas.parentElement) return;
      const rect = this.canvas.parentElement.getBoundingClientRect();
      this.width = Math.max(300, rect.width || window.innerWidth);
      this.height = Math.max(360, rect.height || window.innerHeight);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
    }

    setPan(nx) {
      this.panTarget = clamp(nx, -1, 1);
    }

    hitTest(clientX, clientY) {
      if (!this.canvas) return null;
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const order = ["human_book", "diary", "patient_chair", "bed_1", "bed_2"];
      for (let i = 0; i < order.length; i++) {
        const key = order[i];
        const b = this.hitBoxes[key];
        if (b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
          return key;
        }
      }
      return null;
    }

    render(dt, snap) {
      const ctx = this.ctx;
      const W = this.width;
      const H = this.height;
      this.timeSec += dt;
      this.pan = lerp(this.pan, this.panTarget, Math.min(1, dt * 6));
      const panPx = this.pan * 22;

      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.clearRect(0, 0, W, H);

      const s = snap || {};
      const hour = typeof s.hour === "number" ? s.hour : 10;
      const isNight = hour >= 18 || hour < 5.75;

      // Tọa độ phối cảnh 1 điểm tụ của phòng khám
      const vpX = W * 0.5 + panPx * 0.45;
      const wallL = W * 0.16 + panPx * 0.3;
      const wallR = W * 0.84 + panPx * 0.3;
      const wallT = H * 0.14;
      const wallB = H * 0.58;

      // 1. Trần & tường sau (xanh bạc hà dịu kiểu phòng khám ấm áp)
      ctx.fillStyle = isNight ? "#dce5de" : "#eff6ee";
      ctx.fillRect(0, 0, W, wallT + 4);

      const backGrad = ctx.createLinearGradient(0, wallT, 0, wallB);
      backGrad.addColorStop(0, isNight ? "#c8d7cc" : "#e3efe3");
      backGrad.addColorStop(1, isNight ? "#b1c6b8" : "#d0e2d1");
      ctx.fillStyle = backGrad;
      ctx.fillRect(wallL, wallT, wallR - wallL, wallB - wallT);

      // Tường trái & phải tạo chiều sâu 3D
      ctx.fillStyle = isNight ? "#b8c9bc" : "#d6e5d6";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(wallL, wallT);
      ctx.lineTo(wallL, wallB);
      ctx.lineTo(0, H * 0.72);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(W, 0);
      ctx.lineTo(wallR, wallT);
      ctx.lineTo(wallR, wallB);
      ctx.lineTo(W, H * 0.72);
      ctx.closePath();
      ctx.fill();

      // Chân tường gỗ ấm
      ctx.strokeStyle = "#8a684b";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.72);
      ctx.lineTo(wallL, wallB);
      ctx.lineTo(wallR, wallB);
      ctx.lineTo(W, H * 0.72);
      ctx.stroke();

      // 2. Sàn gạch caro y tế phối cảnh 3D
      ctx.fillStyle = "#e8e3d5";
      ctx.beginPath();
      ctx.moveTo(0, H * 0.72);
      ctx.lineTo(wallL, wallB);
      ctx.lineTo(wallR, wallB);
      ctx.lineTo(W, H * 0.72);
      ctx.lineTo(W, H * 0.85);
      ctx.lineTo(0, H * 0.85);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(120, 140, 125, 0.25)";
      ctx.lineWidth = 1.2;
      for (let i = 0; i <= 8; i++) {
        const bx = lerp(wallL, wallR, i / 8);
        const fx = lerp(-W * 0.15, W * 1.15, i / 8);
        ctx.beginPath();
        ctx.moveTo(bx, wallB);
        ctx.lineTo(fx, H * 0.85);
        ctx.stroke();
      }
      for (let r = 1; r <= 4; r++) {
        const y = lerp(wallB, H * 0.76, r / 4);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // 3. Cửa sổ phòng khám + Biểu tượng chữ thập đỏ + Áp phích Giải phẫu trên tường sau
      const winW = clamp((wallR - wallL) * 0.34, 72, 120);
      const winH = (wallB - wallT) * 0.34;
      const winX = vpX - winW / 2;
      const winY = wallT + 18;
      ctx.fillStyle = isNight ? "#1b2c47" : "#9bd4ee";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      ctx.fillRect(winX, winY, winW, winH);
      ctx.strokeRect(winX, winY, winW, winH);
      ctx.beginPath();
      ctx.moveTo(vpX, winY);
      ctx.lineTo(vpX, winY + winH);
      ctx.stroke();

      // Áp phích trái (Tim) & phải (DNA)
      ctx.fillStyle = "#fffaf0";
      ctx.strokeStyle = "#7a9e82";
      ctx.lineWidth = 1.5;
      if (winX - wallL > 44) {
        ctx.fillRect(wallL + 12, wallT + 22, 32, 42);
        ctx.strokeRect(wallL + 12, wallT + 22, 32, 42);
        ctx.font = "16px 'Segoe UI Emoji', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("🫀", wallL + 28, wallT + 48);
      }
      if (wallR - (winX + winW) > 44) {
        ctx.fillRect(wallR - 44, wallT + 22, 32, 42);
        ctx.strokeRect(wallR - 44, wallT + 22, 32, 42);
        ctx.font = "16px 'Segoe UI Emoji', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("🧬", wallR - 28, wallT + 48);
      }

      // 4. HAI GIƯỜNG BỆNH (TRÁI & PHẢI)
      this._drawHospitalBed1(ctx, wallL, wallB, W, H, panPx);
      this._drawHospitalBed2(ctx, wallR, wallB, W, H, panPx);

      // 5. GHẾ BỆNH NHÂN ĐỐI DIỆN BÀN BÁC SĨ (GIỮA)
      this._drawPatientChair(ctx, vpX, wallB + (H * 0.68 - wallB) * 0.42, W, H, s);

      // 6. BÀN LÀM VIỆC CỦA BÁC SĨ Ở TIỀN CẢNH (GÓC NHÌN THỨ NHẤT)
      const deskY = H * 0.715;
      const deskGrad = ctx.createLinearGradient(0, deskY, 0, H);
      deskGrad.addColorStop(0, "#a87045");
      deskGrad.addColorStop(0.18, "#8c5731");
      deskGrad.addColorStop(1, "#5c361b");
      ctx.fillStyle = deskGrad;
      ctx.beginPath();
      ctx.moveTo(0, deskY + 14);
      ctx.lineTo(W * 0.14, deskY);
      ctx.lineTo(W * 0.86, deskY);
      ctx.lineTo(W, deskY + 14);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      // Viền cạnh bàn
      ctx.strokeStyle = "#4d2c15";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, deskY + 14);
      ctx.lineTo(W * 0.14, deskY);
      ctx.lineTo(W * 0.86, deskY);
      ctx.lineTo(W, deskY + 14);
      ctx.stroke();

      // Ống nghe bác sĩ đặt hờ giữa bàn
      ctx.strokeStyle = "#2d353a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(vpX, deskY + 34, 14, 0.2, Math.PI - 0.2);
      ctx.stroke();
      ctx.fillStyle = "#b8c2c7";
      ctx.beginPath();
      ctx.arc(vpX + 16, deskY + 42, 6, 0, Math.PI * 2);
      ctx.fill();

      // 7. CUỐN SỔ KIẾN THỨC VỀ NGƯỜI (TRÊN BÀN BÊN TRÁI)
      this._drawHumanBookOnDesk(ctx, W * 0.27, deskY + 36, W, H);

      // 8. NHẬT KÝ BÁC SĨ TỰ NOTE (TRÊN BÀN BÊN PHẢI)
      this._drawDiaryOnDesk(ctx, W * 0.73, deskY + 36, W, H, s);

      ctx.restore();
    }

    _drawHospitalBed1(ctx, wallL, wallB, W, H, panPx) {
      const bx = Math.max(12, wallL - 16 + panPx * 0.45);
      const by = wallB + 6;
      const bw = clamp(W * 0.27, 86, 128);
      const bh = 62;
      const isHovered = this.hoverId === "bed_1";
      this.hitBoxes.bed_1 = { x: bx - 6, y: by - 44, w: bw + 14, h: bh + 60 };

      ctx.save();
      // Đệm giường nghiêng 3D về phía tiền cảnh
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = isHovered ? "#f59f00" : "#5c7a6b";
      ctx.lineWidth = isHovered ? 2.6 : 1.7;
      ctx.beginPath();
      ctx.moveTo(bx, by - 14);
      ctx.lineTo(bx + bw * 0.76, by - 18);
      ctx.lineTo(bx + bw, by + 18);
      ctx.lineTo(bx + bw * 0.24, by + 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Chăn xanh y tế
      ctx.fillStyle = "#76b59c";
      ctx.beginPath();
      ctx.moveTo(bx + bw * 0.22, by + 2);
      ctx.lineTo(bx + bw * 0.88, by - 3);
      ctx.lineTo(bx + bw, by + 18);
      ctx.lineTo(bx + bw * 0.24, by + 26);
      ctx.closePath();
      ctx.fill();

      // Gối đầu giường
      ctx.fillStyle = "#eef6f0";
      ctx.strokeStyle = "#8aa797";
      ctx.beginPath();
      ctx.ellipse(bx + bw * 0.36, by - 9, 14, 6, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Thành giường & chân giường
      ctx.strokeStyle = "#486357";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(bx, by - 26);
      ctx.lineTo(bx, by + 32);
      ctx.moveTo(bx + bw * 0.24, by + 26);
      ctx.lineTo(bx + bw * 0.24, by + 40);
      ctx.moveTo(bx + bw, by + 18);
      ctx.lineTo(bx + bw, by + 34);
      ctx.stroke();

      // Máy đo ECG mini bên cạnh giường 1
      const mx = bx + 6;
      const my = by - 50;
      ctx.fillStyle = "#162622";
      ctx.strokeStyle = "#4d6b5d";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(mx, my, 34, 22, 4);
      ctx.fill();
      ctx.stroke();

      // Sóng ECG xanh chạy
      ctx.strokeStyle = "#5cf29c";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      const phase = (this.timeSec * 3.2) % 1;
      for (let i = 0; i <= 26; i++) {
        const px = mx + 4 + i;
        const t = ((i / 26) - phase + 1) % 1;
        const spike = t > 0.45 && t < 0.55 ? -7 : t >= 0.55 && t < 0.62 ? 4 : 0;
        const py = my + 12 + spike;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      drawRoundedTag(ctx, bx + bw * 0.5, by + 48, "🛏️ Giường 1", "rgba(255, 252, 244, 0.94)", "#3f7a58", "#1d442d", isHovered);
    }

    _drawHospitalBed2(ctx, wallR, wallB, W, H, panPx) {
      const bw = clamp(W * 0.27, 86, 128);
      const bx = Math.min(W - bw - 12, wallR - bw + 16 + panPx * 0.45);
      const by = wallB + 6;
      const isHovered = this.hoverId === "bed_2";
      this.hitBoxes.bed_2 = { x: bx - 8, y: by - 44, w: bw + 14, h: 108 };

      ctx.save();
      // Đệm giường 2 nghiêng đối xứng
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = isHovered ? "#f59f00" : "#5c7a6b";
      ctx.lineWidth = isHovered ? 2.6 : 1.7;
      ctx.beginPath();
      ctx.moveTo(bx + bw * 0.24, by - 18);
      ctx.lineTo(bx + bw, by - 14);
      ctx.lineTo(bx + bw * 0.76, by + 26);
      ctx.lineTo(bx, by + 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Chăn màu xanh dương dịu
      ctx.fillStyle = "#7da8c9";
      ctx.beginPath();
      ctx.moveTo(bx + bw * 0.12, by - 3);
      ctx.lineTo(bx + bw * 0.78, by + 2);
      ctx.lineTo(bx + bw * 0.76, by + 26);
      ctx.lineTo(bx, by + 18);
      ctx.closePath();
      ctx.fill();

      // Gối đầu giường
      ctx.fillStyle = "#eef6fa";
      ctx.strokeStyle = "#8ca5b8";
      ctx.beginPath();
      ctx.ellipse(bx + bw * 0.64, by - 9, 14, 6, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Thành & chân giường
      ctx.strokeStyle = "#486357";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(bx + bw, by - 26);
      ctx.lineTo(bx + bw, by + 32);
      ctx.moveTo(bx + bw * 0.76, by + 26);
      ctx.lineTo(bx + bw * 0.76, by + 40);
      ctx.moveTo(bx, by + 18);
      ctx.lineTo(bx, by + 34);
      ctx.stroke();

      // Cây truyền dịch (IV stand) bên cạnh giường 2
      const ivX = bx + bw - 10;
      ctx.strokeStyle = "#6e7f85";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ivX, by - 58);
      ctx.lineTo(ivX, by + 22);
      ctx.moveTo(ivX - 9, by - 58);
      ctx.lineTo(ivX + 9, by - 58);
      ctx.stroke();
      ctx.fillStyle = "#c9ecff";
      ctx.fillRect(ivX - 11, by - 54, 7, 13);
      ctx.restore();

      drawRoundedTag(ctx, bx + bw * 0.5, by + 48, "🛏️ Giường 2", "rgba(255, 252, 244, 0.94)", "#3f7a58", "#1d442d", isHovered);
    }

    _drawPatientChair(ctx, cx, cy, W, H, snap) {
      const isHovered = this.hoverId === "patient_chair";
      this.hitBoxes.patient_chair = { x: cx - 44, y: cy - 68, w: 88, h: 110 };
      const bob = Math.sin(this.timeSec * 2.1) * 1.5;

      ctx.save();
      // Ghế bệnh nhân ngồi đối diện bàn bác sĩ
      ctx.fillStyle = "#5c4028";
      ctx.strokeStyle = isHovered ? "#f59f00" : "#3a2515";
      ctx.lineWidth = isHovered ? 2.4 : 1.6;
      ctx.beginPath();
      ctx.roundRect(cx - 24, cy - 36, 48, 36, 8);
      ctx.fill();
      ctx.stroke();

      // Đệm ghế
      ctx.fillStyle = "#4d8a67";
      ctx.beginPath();
      ctx.roundRect(cx - 26, cy - 4, 52, 12, 4);
      ctx.fill();

      // Bệnh nhân ngồi đối diện (áo bà ba/sơ mi quê ấm áp)
      ctx.fillStyle = "#e0b36a";
      ctx.beginPath();
      ctx.roundRect(cx - 18, cy - 26 + bob, 36, 28, 10);
      ctx.fill();

      // Cổ & đầu
      ctx.fillStyle = "#f2c6a0";
      ctx.beginPath();
      ctx.arc(cx, cy - 40 + bob, 13.5, 0, Math.PI * 2);
      ctx.fill();

      // Tóc
      ctx.fillStyle = "#2d211b";
      ctx.beginPath();
      ctx.arc(cx, cy - 44 + bob, 13.5, Math.PI, Math.PI * 2);
      ctx.fill();

      // Mắt & nụ cười hiền
      ctx.fillStyle = "#2b1d14";
      ctx.beginPath();
      ctx.arc(cx - 4.5, cy - 40 + bob, 1.5, 0, Math.PI * 2);
      ctx.arc(cx + 4.5, cy - 40 + bob, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#9c5540";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy - 36 + bob, 4, 0.15, Math.PI - 0.15);
      ctx.stroke();
      ctx.restore();

      drawRoundedTag(
        ctx,
        cx,
        cy - 68,
        "🪑 Ghế Khám Bệnh",
        "rgba(255, 252, 244, 0.96)",
        "#2e6b4a",
        "#1b472f",
        isHovered
      );
    }

    _drawHumanBookOnDesk(ctx, cx, cy, W, H) {
      const bw = clamp(W * 0.34, 108, 146);
      const bh = 56;
      const x = cx - bw / 2;
      const y = cy - bh / 2;
      const isHovered = this.hoverId === "human_book";
      this.hitBoxes.human_book = { x: x - 8, y: y - 10, w: bw + 16, h: bh + 38 };

      ctx.save();
      // Bìa sách xanh lam đậm
      ctx.fillStyle = "#24546b";
      ctx.strokeStyle = isHovered ? "#f59f00" : "#153647";
      ctx.lineWidth = isHovered ? 2.6 : 1.8;
      ctx.beginPath();
      ctx.roundRect(x, y, bw, bh, 5);
      ctx.fill();
      ctx.stroke();

      // Hai trang giấy mở
      ctx.fillStyle = "#fffdf5";
      ctx.strokeStyle = "#c8b99c";
      ctx.lineWidth = 1.1;
      ctx.fillRect(x + 5, y + 4, bw * 0.45, bh - 8);
      ctx.strokeRect(x + 5, y + 4, bw * 0.45, bh - 8);
      ctx.fillRect(x + bw * 0.5, y + 4, bw * 0.45, bh - 8);
      ctx.strokeRect(x + bw * 0.5, y + 4, bw * 0.45, bh - 8);

      ctx.font = "15px 'Segoe UI Emoji', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("🫀", x + bw * 0.27, y + 27);
      ctx.fillText("🧬", x + bw * 0.72, y + 27);

      ctx.strokeStyle = "#8a7961";
      ctx.beginPath();
      ctx.moveTo(x + 12, y + 38);
      ctx.lineTo(x + bw * 0.44, y + 38);
      ctx.moveTo(x + bw * 0.54, y + 38);
      ctx.lineTo(x + bw - 12, y + 38);
      ctx.stroke();
      ctx.restore();

      drawRoundedTag(
        ctx,
        cx,
        y + bh + 16,
        "📘 Sổ Sinh Học Người",
        "rgba(255, 252, 244, 0.96)",
        "#24546b",
        "#163848",
        isHovered
      );
    }

    _drawDiaryOnDesk(ctx, cx, cy, W, H, snap) {
      const dw = clamp(W * 0.28, 92, 128);
      const dh = 58;
      const x = cx - dw / 2;
      const y = cy - dh / 2;
      const isHovered = this.hoverId === "diary";
      this.hitBoxes.diary = { x: x - 8, y: y - 10, w: dw + 16, h: dh + 38 };

      ctx.save();
      // Bìa sổ nhật ký da nâu ấm + gáy lò xo
      ctx.fillStyle = "#6e3b28";
      ctx.strokeStyle = isHovered ? "#f59f00" : "#3b1d12";
      ctx.lineWidth = isHovered ? 2.6 : 1.8;
      ctx.beginPath();
      ctx.roundRect(x, y, dw, dh, 6);
      ctx.fill();
      ctx.stroke();

      // Trang note kem
      ctx.fillStyle = "#fff8e4";
      ctx.beginPath();
      ctx.roundRect(x + 8, y + 5, dw - 14, dh - 10, 3);
      ctx.fill();

      // Dòng kẻ sổ
      ctx.strokeStyle = "#d9c8a5";
      ctx.lineWidth = 1;
      for (let r = 1; r <= 3; r++) {
        const ly = y + 10 + r * 10;
        ctx.beginPath();
        ctx.moveTo(x + 14, ly);
        ctx.lineTo(x + dw - 12, ly);
        ctx.stroke();
      }

      // Gáy lò xo bên trái
      ctx.strokeStyle = "#d0d5dd";
      ctx.lineWidth = 2;
      for (let k = 0; k < 5; k++) {
        const ky = y + 9 + k * 10;
        ctx.beginPath();
        ctx.arc(x + 5, ky, 3.5, Math.PI * 0.5, Math.PI * 1.5);
        ctx.stroke();
      }

      // Cây bút đặt chéo trên sổ
      ctx.strokeStyle = "#2b4b75";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x + dw - 24, y + 40);
      ctx.lineTo(x + dw + 2, y + 10);
      ctx.stroke();
      ctx.restore();

      const dCount = Number(snap.diaryCount) || 0;
      drawRoundedTag(
        ctx,
        cx,
        y + dh + 16,
        `📓 Nhật Ký (${dCount})`,
        "rgba(255, 252, 244, 0.96)",
        "#7d4126",
        "#4d2312",
        isHovered
      );
    }
  }

  window.BarnInteriorRenderer = BarnInteriorRenderer;
  window.Clinic3DRenderer = Clinic3DRenderer;
})();
