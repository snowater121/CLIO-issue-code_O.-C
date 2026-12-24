// Native Web Audio API Synthesizer for retro sci-fi sound effects
// Does not require any external audio files.

/** 지하 통로에 흐르는 끊긴 방송 소리 */
export interface Broadcast {
  /** talking이 false면 뚝 끊긴다. near는 0(멀다)~5(붙잡혔다). */
  set: (talking: boolean, near: number, fading?: boolean) => void;
  stop: () => void;
}

class AudioService {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;

  constructor() {
    // Lazy initialize on first interaction to comply with browser autoplay policies
  }

  private initContext() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        this.ctx = new AudioContextClass();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    return this.ctx;
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    return this.isMuted;
  }

  public getMuteState(): boolean {
    return this.isMuted;
  }

  // Mini short click for button clicks and general interactions
  public playClick() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(1400, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.05);

    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  }

  // Keystroke typing sound with randomized vintage frequency pitch
  public playTypewriter() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    // Random vintage typewriter/relay frequency
    const freq = 600 + Math.random() * 800;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.03);

    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.035);
  }

  // Realistic dull, heavy shoe steps ('터벅, 터벅' / '또박, 또박' footsteps with comfortable weight)
  public playFootsteps() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    
    // Play two steps spaced apart for walking cadence
    [0, 0.28].forEach((delay) => {
      const time = now + delay;
      
      // Part A: Deep heavy sole thud (160Hz -> 70Hz)
      const oscThump = ctx.createOscillator();
      const gainThump = ctx.createGain();
      const filterThump = ctx.createBiquadFilter();

      oscThump.type = "triangle";
      oscThump.frequency.setValueAtTime(160, time);
      oscThump.frequency.exponentialRampToValueAtTime(70, time + 0.12);

      filterThump.type = "lowpass";
      filterThump.frequency.setValueAtTime(200, time);

      gainThump.gain.setValueAtTime(0.40, time);
      gainThump.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

      oscThump.connect(filterThump);
      filterThump.connect(gainThump);
      gainThump.connect(ctx.destination);

      oscThump.start(time);
      oscThump.stop(time + 0.13);

      // Part B: Slighter shoe impact / friction texture (380Hz -> 180Hz)
      const oscImpact = ctx.createOscillator();
      const gainImpact = ctx.createGain();
      const filterImpact = ctx.createBiquadFilter();

      oscImpact.type = "sine";
      oscImpact.frequency.setValueAtTime(380, time);
      oscImpact.frequency.exponentialRampToValueAtTime(180, time + 0.08);

      filterImpact.type = "bandpass";
      filterImpact.frequency.setValueAtTime(280, time);
      filterImpact.Q.setValueAtTime(1.5, time);

      gainImpact.gain.setValueAtTime(0.25, time);
      gainImpact.gain.exponentialRampToValueAtTime(0.001, time + 0.08);

      oscImpact.connect(filterImpact);
      filterImpact.connect(gainImpact);
      gainImpact.connect(ctx.destination);

      oscImpact.start(time);
      oscImpact.stop(time + 0.09);
    });
  }

  // Triad rising chime for a successful puzzle solve
  public playSuccess() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const time = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, time + idx * 0.12);
      
      gain.gain.setValueAtTime(0, time + idx * 0.12);
      gain.gain.linearRampToValueAtTime(0.28, time + idx * 0.12 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, time + idx * 0.12 + 0.4);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(time + idx * 0.12);
      osc.stop(time + idx * 0.12 + 0.5);
    });
  }

  // Dissonant dual buzz representing a wrong dial lock/code error
  public playFailure() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const time = ctx.currentTime;
    const freqs = [180, 185]; // Low beats dissonance

    freqs.forEach(freq => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, time);

      // Lowpass filter to muffle the sawtooth harshness
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(700, time);

      gain.gain.setValueAtTime(0.35, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.35);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(time);
      osc.stop(time + 0.35);
    });
  }

  // 다음 물건에 전기가 들어오는 소리: 스위치가 붙는 '딱'과 낮게 깔리는 웅 소리
  public playCue() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;
    const time = ctx.currentTime;
    for (const [type, from, to, volume, length] of [
      ["square", 1400, 300, 0.05, 0.04],
      ["triangle", 118, 122, 0.12, 1.1],
      ["sine", 236, 240, 0.05, 0.9],
    ] as [OscillatorType, number, number, number, number][]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, time);
      osc.frequency.linearRampToValueAtTime(to, time + length);
      gain.gain.setValueAtTime(volume, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + length);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(time);
      osc.stop(time + length);
    }
  }

  // High pitch signal frequency glitch sound
  public playGlitch() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(300, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(3000, ctx.currentTime + 0.15);
    osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.3);

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1000, ctx.currentTime);
    filter.Q.setValueAtTime(10, ctx.currentTime);

    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  }

  /** 알아들을 수 없는 말소리. 톱니파와 잡음을 입 모양처럼 움직이는 필터에 통과시킨다. */
  public startBroadcast(): Broadcast {
    const ctx = this.isMuted ? null : this.initContext();
    if (!ctx) return { set: () => {}, stop: () => {} };

    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    const syllable = ctx.createGain();
    syllable.gain.value = 0;
    syllable.connect(master);

    const noise = ctx.createBufferSource();
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.35;
    noise.buffer = buffer;
    noise.loop = true;

    // 같은 목소리가 조금씩 어긋나 겹친다
    const voices = [92, 94.5, 138].map(frequency => {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = frequency;
      return osc;
    });
    const mouths = [520, 1500].map(frequency => {
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = frequency;
      filter.Q.value = 6;
      filter.connect(syllable);
      return filter;
    });
    for (const source of [noise, ...voices]) {
      for (const mouth of mouths) source.connect(mouth);
      source.start();
    }

    let fading = false;
    const interval = setInterval(() => {
      const now = ctx.currentTime;
      const open = Math.random() > (fading ? 0.6 : 0.22);
      syllable.gain.setTargetAtTime(open ? 0.5 + Math.random() * 0.5 : 0.04, now, 0.025);
      mouths[0].frequency.setTargetAtTime(320 + Math.random() * 480, now, 0.04);
      mouths[1].frequency.setTargetAtTime(1000 + Math.random() * 1300, now, 0.04);
    }, 130);

    let stopped = false;
    return {
      set: (talking, near, isFading = false) => {
        if (stopped) return;
        fading = isFading;
        master.gain.setTargetAtTime(talking ? 0.05 + near * 0.07 : 0, ctx.currentTime, talking ? 0.12 : 0.012);
      },
      stop: () => {
        if (stopped) return;
        stopped = true;
        clearInterval(interval);
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
        for (const source of [noise, ...voices]) source.stop(ctx.currentTime + 0.25);
        setTimeout(() => master.disconnect(), 400);
      },
    };
  }

  private tone(type: OscillatorType, from: number, to: number, volume: number, length: number, delay = 0) {
    const ctx = this.isMuted ? null : this.initContext();
    if (!ctx) return;
    const time = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, time);
    osc.frequency.exponentialRampToValueAtTime(to, time + length);
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + length);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + length);
  }

  /** 두근. 가까울수록 크게 뛴다. */
  public playHeartbeat(near: number) {
    this.tone("sine", 62, 38, 0.18 + near * 0.12, 0.16);
    this.tone("sine", 52, 34, 0.12 + near * 0.09, 0.2, 0.19);
  }

  /** 무거운 것이 떨어지는 소리 */
  public playThud() {
    this.tone("sine", 72, 14, 1.1, 0.9);
    this.tone("triangle", 36, 10, 0.6, 0.55);
  }

  /** 어둠 속에서 CLIO가 한마디 하는 소리. pan은 -1(왼쪽)~1(오른쪽), near는 0~1 */
  public playVoice(pan: number, near: number) {
    const ctx = this.isMuted ? null : this.initContext();
    if (!ctx) return;
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    panner.connect(ctx.destination);
    [0, 0.09, 0.17].forEach((delay, i) => {
      const time = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520 + (i % 2) * 90 + Math.random() * 60, time);
      osc.frequency.exponentialRampToValueAtTime(430, time + 0.08);
      gain.gain.setValueAtTime(0.05 + near * 0.16, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
      osc.connect(gain);
      gain.connect(panner);
      osc.start(time);
      osc.stop(time + 0.09);
    });
  }

  /** 뻑뻑한 쇠가 한 칸 넘어가는 소리 */
  public playRatchet() {
    this.tone("square", 150, 60, 0.07, 0.05);
  }

  /** 펜촉이 종이를 긁는 소리 */
  public playScratch() {
    this.tone("sawtooth", 2100 + Math.random() * 700, 1300, 0.018, 0.06);
  }

  /** 접촉이 나쁜 전원이 붙는 소리 */
  public playPowerFlicker() {
    for (const delay of [0, 0.12, 0.2, 0.42]) this.tone("sawtooth", 60, 58, 0.09, delay === 0.42 ? 0.7 : 0.06, delay);
  }

  // Low mechanical boom + metal sliding scrape for unlocks
  public playUnlock() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const time = ctx.currentTime;

    // Part A: Base heavy rumble boom
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(110, time);
    osc1.frequency.exponentialRampToValueAtTime(45, time + 0.7);

    gain1.gain.setValueAtTime(0.42, time);
    gain1.gain.exponentialRampToValueAtTime(0.001, time + 0.8);

    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(time);
    osc1.stop(time + 0.84);

    // Part B: Slit mechanical scrape sliding chirp
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "sawtooth";
    osc2.frequency.setValueAtTime(150, time);
    osc2.frequency.linearRampToValueAtTime(480, time + 0.5);

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(400, time);
    filter.frequency.exponentialRampToValueAtTime(1200, time + 0.5);

    gain2.gain.setValueAtTime(0.15, time);
    gain2.gain.exponentialRampToValueAtTime(0.001, time + 0.55);

    osc2.connect(filter);
    filter.connect(gain2);
    gain2.connect(ctx.destination);

    osc2.start(time);
    osc2.stop(time + 0.58);
  }
}

export const audioSynth = new AudioService();
export default audioSynth;
