/**
 * BỘ TỔNG HỢP ÂM THANH TỰ NHIÊN BẰNG WEB AUDIO API (KHÔNG DÙNG FILE MP3 NGOÀI)
 * - Tiếng mưa rơi êm dịu (Pink/Brown noise lọc thông dải + giọt mưa)
 * - Tiếng chim hót buổi sáng (FM/Sine chirp tự nhiên)
 * - Tiếng gió xào xạc qua tán lá (Filtered noise biến thiên chậm)
 * - Hiệu ứng nút bấm, trả lời Đúng / Sai, Lên cấp / Thu hoạch, và hoạt cảnh chặt cây 12/01/2027
 */

class RetroAudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.unlocked = false;

    this.rainNodes = null;
    this.windNodes = null;
    this.noiseBuffer = null;

    this.isRaining = false;
    this.isWindy = false;
    this.canBirdsSing = false;

    this.nextBirdTime = 0;
    this.nextDropTime = 0;
    this.lastHeartbeatAt = 0;
  }

  fadeOutAmbience() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.rainNodes) this.rainNodes.gain.gain.setTargetAtTime(0.0001, now, 0.18);
    if (this.windNodes) this.windNodes.gain.gain.setTargetAtTime(0.0001, now, 0.18);
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended" && this.enabled) {
        this.ctx.resume().catch(() => {});
      }
      this.unlocked = true;
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.unlocked = true;
    this._createNoiseBuffer();
    this._setupAmbientNodes();
  }

  _createNoiseBuffer() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 3; // 3 giây lặp mượt
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    // Pink-brownish soft noise
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }
    this.noiseBuffer = buffer;
  }

  _setupAmbientNodes() {
    if (!this.ctx || !this.noiseBuffer) return;

    // 1. Kênh tiếng mưa rơi dịu nhẹ
    const rainSource = this.ctx.createBufferSource();
    rainSource.buffer = this.noiseBuffer;
    rainSource.loop = true;

    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = "bandpass";
    rainFilter.frequency.value = 950;
    rainFilter.Q.value = 0.65;

    const rainLowpass = this.ctx.createBiquadFilter();
    rainLowpass.type = "lowpass";
    rainLowpass.frequency.value = 2400;

    const rainGain = this.ctx.createGain();
    rainGain.gain.value = 0.0001;

    rainSource.connect(rainFilter);
    rainFilter.connect(rainLowpass);
    rainLowpass.connect(rainGain);
    rainGain.connect(this.ctx.destination);
    rainSource.start(0);

    this.rainNodes = { source: rainSource, gain: rainGain };

    // 2. Kênh tiếng gió xào xạc qua tán lá
    const windSource = this.ctx.createBufferSource();
    windSource.buffer = this.noiseBuffer;
    windSource.loop = true;

    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 420;
    windFilter.Q.value = 2.2;

    const windLfo = this.ctx.createOscillator();
    windLfo.type = "sine";
    windLfo.frequency.value = 0.16;
    const windLfoGain = this.ctx.createGain();
    windLfoGain.gain.value = 180;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);
    windLfo.start(0);

    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.0001;

    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.ctx.destination);
    windSource.start(0);

    this.windNodes = { source: windSource, gain: windGain };
  }

  setEnabled(flag) {
    this.enabled = !!flag;
    if (!this.ctx) return;
    if (!this.enabled) {
      const now = this.ctx.currentTime;
      if (this.rainNodes) this.rainNodes.gain.gain.setTargetAtTime(0.0001, now, 0.2);
      if (this.windNodes) this.windNodes.gain.gain.setTargetAtTime(0.0001, now, 0.2);
    } else if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  /**
   * Cập nhật âm cảnh theo thời tiết, khung giờ & trạng thái cây
   * Lưu ý yêu cầu: Ngày mưa không gian tĩnh lặng CHỈ CÓ TIẾNG MƯA RƠI.
   */
  updateAmbience({ weather, hour, treeLevel, treeChopped, activePage }) {
    if (!this.ctx || !this.unlocked) return;
    const now = this.ctx.currentTime;

    if (!this.enabled || activePage !== "main") {
      if (this.rainNodes) this.rainNodes.gain.gain.setTargetAtTime(0.0001, now, 0.3);
      if (this.windNodes) this.windNodes.gain.gain.setTargetAtTime(0.0001, now, 0.3);
      return;
    }

    const raining = weather === "rainy";
    this.isRaining = raining;

    if (raining) {
      // Ngày mưa: chỉ bật tiếng mưa êm dịu, tắt hẳn gió và chim hót
      if (this.rainNodes) this.rainNodes.gain.gain.setTargetAtTime(0.24, now, 0.6);
      if (this.windNodes) this.windNodes.gain.gain.setTargetAtTime(0.0001, now, 0.4);
      this.canBirdsSing = false;

      if (now > this.nextDropTime) {
        this._playRainDrop();
        this.nextDropTime = now + 0.35 + Math.random() * 0.9;
      }
      return;
    }

    // Ngày nắng: tắt mưa
    if (this.rainNodes) this.rainNodes.gain.gain.setTargetAtTime(0.0001, now, 0.5);

    // Gió trưa & chiều nhẹ qua tán lá (nếu cây còn sống và có lá)
    const windyPeriod = !treeChopped && treeLevel >= 4 && hour >= 10.5 && hour <= 17.5;
    const targetWind = windyPeriod ? 0.065 : (!treeChopped && treeLevel >= 8 ? 0.025 : 0.0001);
    if (this.windNodes) this.windNodes.gain.gain.setTargetAtTime(targetWind, now, 0.8);

    // Tiếng chim hót buổi sáng (05:30 - 10:30) hoặc khi cây cấp 12+ vào ban ngày
    const morningBirds = !treeChopped && ((hour >= 5.5 && hour <= 10.5) || (treeLevel >= 12 && hour >= 5.5 && hour < 18));
    this.canBirdsSing = morningBirds;

    if (this.canBirdsSing && now > this.nextBirdTime) {
      this.playBirdChirp();
      const gap = hour >= 5.5 && hour <= 10.5 ? (2.6 + Math.random() * 4.2) : (5.0 + Math.random() * 7.5);
      this.nextBirdTime = now + gap;
    }
  }

  _playRainDrop() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const baseFreq = 900 + Math.random() * 700;

    osc.type = "sine";
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.045);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.014, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  playBirdChirp() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const notes = 2 + Math.floor(Math.random() * 2);

    for (let i = 0; i < notes; i++) {
      const t0 = now + i * (0.11 + Math.random() * 0.05);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const fStart = 2100 + Math.random() * 900;
      const fPeak = fStart + 450 + Math.random() * 550;

      osc.type = "sine";
      osc.frequency.setValueAtTime(fStart, t0);
      osc.frequency.exponentialRampToValueAtTime(fPeak, t0 + 0.045);
      osc.frequency.exponentialRampToValueAtTime(fStart * 0.92, t0 + 0.095);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.026, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.1);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.11);
    }
  }

  playClick() {
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);

    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playCorrect() {
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    // Giai điệu ngũ cung ấm áp (C5 - E5 - G5 - A5)
    const freqs = [523.25, 659.25, 783.99, 880.0];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.075;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.075, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  playWrong() {
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const freqs = [290, 225];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.12;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.linearRampToValueAtTime(f * 0.88, t + 0.14);

      gain.gain.setValueAtTime(0.065, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  playLevelUp() {
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((f, i) => {
      const t = now + i * 0.085;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.08, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }

  playSawStroke() {
    if (!this.ctx || !this.enabled || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.linearRampToValueAtTime(540, now + 0.22);
    filter.Q.value = 3.5;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.3);
  }

  playTreeFall() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    // Tiếng gỗ rạn trầm lắng + tiếng đổ xuống đất
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 1.4);

    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 260;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 1.65);
  }

  // =========================================================================
  // SFX TỔNG HỢP CHO BIOVALLEY: TRANG TRẠI SỰ SỐNG (COZY GAME JUICE)
  // =========================================================================
  playPopPickup() {
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(590, now + 0.065);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playWaterPour() {
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(1100, now);
      bp.frequency.linearRampToValueAtTime(750, now + 0.24);
      bp.Q.value = 1.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.ctx.destination);
      src.start(now);
      src.stop(now + 0.28);
    }
    this.playBubble(2);
  }

  playBubble(count = 3) {
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < count; i++) {
      const t = now + i * 0.065;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const f = 460 + Math.random() * 340;
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.65, t + 0.055);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.055, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.075);
    }
  }

  playPageFlip() {
    this.init();
    if (!this.ctx || !this.enabled || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(1600, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.16);
  }

  playOrderComplete() {
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const chord = [587.33, 739.99, 880.0, 1174.66]; // D5 - F#5 - A5 - D6
    chord.forEach((f, idx) => {
      const t = now + idx * 0.065;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.08, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  playHeartbeat(bpm = 72) {
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    if (now - this.lastHeartbeatAt < 0.45) return;
    this.lastHeartbeatAt = now;
    const thump = (offset, freq, peak) => {
      const t = now + offset;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(34, t + 0.09);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.12);
    };
    const gap = bpm > 110 ? 0.11 : 0.15;
    thump(0, 88, 0.11);
    thump(gap, 74, 0.08);
  }

  playEggHatch() {
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    // Tiếng vỏ trứng tách nhẹ rồi hợp âm nảy vui
    const crack = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    crack.type = "triangle";
    crack.frequency.setValueAtTime(640, now);
    crack.frequency.exponentialRampToValueAtTime(280, now + 0.05);
    cg.gain.setValueAtTime(0.06, now);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    crack.connect(cg);
    cg.connect(this.ctx.destination);
    crack.start(now);
    crack.stop(now + 0.07);

    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      const t = now + 0.07 + idx * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.065, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  playShieldDeflect() {
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(860, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.16);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.07, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  playSparkle() {
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const notes = [880, 1046.5, 1318.5, 1567.98];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.045, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  playGentleWarn() {
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.linearRampToValueAtTime(280, now + 0.16);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }
}

window.audioEngine = new RetroAudioEngine();
