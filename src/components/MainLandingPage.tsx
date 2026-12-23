import { useState, useRef } from "react";
import { Activity, Volume2, VolumeX } from "lucide-react";
import { GAME_META, INITIAL_LOOP_COUNT } from "../constants";

interface MainLandingPageProps {
  onStartGame: () => void;
}

const cornerText = "font-mono text-zinc-500 leading-relaxed tracking-[0.2em] font-medium";

export default function MainLandingPage({ onStartGame }: MainLandingPageProps) {
  const [isMuted, setIsMuted] = useState(true); // 소리가 꺼져 있어야 자동 재생이 막히지 않는다
  const videoRef = useRef<HTMLVideoElement>(null);

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  return (
    <div className="min-h-screen w-full bg-void flex flex-col items-center justify-start p-4 md:p-8 font-mono select-none overflow-x-hidden relative">
      {/* 감시 카메라 자막 */}
      <div className="absolute inset-x-4 md:inset-x-8 top-4 md:top-8 flex justify-between z-30 pointer-events-none text-[10px] md:text-xs">
        <div className={cornerText}>
          <div>1997-12-12</div>
          <div>AM 00:17:36</div>
        </div>
        <div className={`${cornerText} text-right`}>
          <div>LAB-317</div>
          <div>CAM-03</div>
        </div>
      </div>
      <div className="absolute inset-x-4 md:inset-x-8 bottom-4 md:bottom-8 flex justify-between items-end z-30 pointer-events-none text-[10px] md:text-xs">
        <div className={cornerText}>TAPE-33</div>
        <div className={`${cornerText} text-right`}>LOOP {String(INITIAL_LOOP_COUNT).padStart(3, "0")}</div>
      </div>

      {/* Main tracking sweep line across the screen simulating CRT camera */}
      <div 
        className="fixed top-0 left-0 w-full h-[3px] bg-[#8faf2a]/5 opacity-60 pointer-events-none z-40 shadow-[0_0_12px_rgba(143,175,42,0.15)] animate-[scanline-sweep_7s_linear_infinite]"
      />

      {/* FULL-ROOM LABORATORY CCTV SURVEILLANCE BACKGROUND */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none">
        
        {/* Deep ambient dark tone resembling laboratory space at night */}
        <div className="absolute inset-0 bg-[#060804]" />
        
        {/* Spot lamps & Ambient Phosphor overlays */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(184,212,74,0.08)_0%,rgba(0,0,0,0)_70%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_35%,rgba(184,212,74,0.04)_0%,rgba(0,0,0,0)_60%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_50%,rgba(184,212,74,0.05)_0%,rgba(0,0,0,0)_50%)]" />
        
        {/* Animated Static Grain Overlay */}
        <div 
          className="absolute inset-0 opacity-[0.06] bg-repeat pointer-events-none mix-blend-difference" 
          style={{
            backgroundImage: "url('https://www.transparenttextures.com/patterns/dark-matter.png')",
          }} 
        />

        {/* --- LEFT SIDE: THE LIGHTED BOOKSHELF SILHOUETTE --- */}
        <div className="absolute left-[3%] top-[15%] w-[25%] h-[70%] border-r border-t border-dashed border-[#b3cc41]/10 hidden xl:flex flex-col p-4 opacity-40 justify-start space-y-6">
          <div className="text-[9px] text-[#b3cc41]/40 tracking-widest uppercase font-extrabold border-b border-[#b3cc41]/10 pb-1 flex justify-between items-center">
            <span>LAB_SHELF_A.317</span>
            <span className="text-[8px] opacity-75">ROW_E_04</span>
          </div>
          {/* Shelf Rows with styled binders and books */}
          <div className="flex-grow flex flex-col justify-around">
            {/* Row 1 */}
            <div className="border-b border-[#b3cc41]/10 pb-2 flex items-end gap-1 h-[25%]">
              <div className="w-5 h-[80%] bg-[#12160b] border border-[#b3cc41]/20 rounded-t" />
              <div className="w-4 h-[90%] bg-[#0f1109] border border-[#b3cc41]/15 rounded-t" />
              <div className="w-4 h-[75%] bg-[#1c2310] border border-[#b3cc41]/25 rounded-t transform -rotate-6 origin-bottom-left" />
              <div className="w-6 h-[85%] bg-[#12160b] border border-[#b3cc41]/20 rounded-t" />
            </div>
            {/* Row 2 */}
            <div className="border-b border-[#b3cc41]/10 pb-2 flex items-end gap-1 h-[25%]">
              <div className="w-4 h-[65%] bg-[#0e1108] border border-[#b3cc41]/15 rounded-t" />
              <div className="w-5 h-[85%] bg-[#181f0d] border border-[#b3cc41]/25 rounded-t" />
              <div className="w-5 h-[90%] bg-[#12160b] border border-[#b3cc41]/20 rounded-t" />
              <div className="w-4 h-[80%] bg-[#12160b] border border-[#b3cc41]/15 rounded-t transform rotate-3" />
            </div>
            {/* Row 3 */}
            <div className="border-b border-[#b3cc41]/10 pb-2 flex items-end gap-1.5 h-[25%]">
              <div className="w-6 h-[75%] bg-[#0c1007] border border-[#b3cc41]/15 rounded-t" />
              <div className="w-4 h-[85%] bg-[#1a210c] border border-[#b3cc41]/25 rounded-t" />
              <div className="w-5 h-[60%] bg-[#12160b] border border-[#b3cc41]/20 rounded-t" />
            </div>
          </div>
        </div>

        {/* --- RIGHT SIDE: WHITEBOARD SCHEMATICS OF "PROJECT CLIO" --- */}
        <div className="absolute right-[4%] top-[15%] w-[25%] h-[70%] border border-[#b3cc41]/10 bg-[#080b05]/60 rounded p-6 hidden xl:flex flex-col opacity-30 select-none">
          <div className="text-[9px] text-[#b3cc41]/40 tracking-widest uppercase font-extrabold border-b border-[#b3cc41]/15 pb-2 mb-4 flex justify-between items-center">
            <span>PROJECT CLIO SCHEMATIC</span>
            <span className="text-[8px] opacity-75">SURV_REG_317</span>
          </div>
          
          {/* Diagrams made using vector styling */}
          <div className="flex-grow flex flex-col justify-around font-mono text-[8px] text-[#b3cc41]/40 space-y-4 select-none">
            {/* System topology wireframe */}
            <div className="border border-[#b3cc41]/10 p-3 rounded bg-[#030502]/50 space-y-2">
              <div className="font-bold flex items-center justify-between">
                <span>[ CORE PROCESSOR ]</span>
                <span className="text-[7px] text-red-signal scale-90">v1.07</span>
              </div>
              <div className="grid grid-cols-3 gap-1 text-[7px] opacity-80">
                <div className="border border-[#b3cc41]/10 p-1 text-center bg-card">INPUT</div>
                <div className="border border-[#b3cc41]/20 p-1 text-center bg-card font-extrabold text-[#b8d44a]">CLIO</div>
                <div className="border border-[#b3cc41]/10 p-1 text-center bg-card">OUTPUT</div>
              </div>
            </div>

            {/* Neural weights flow chart */}
            <div className="flex-grow flex items-center justify-center relative border border-dashed border-[#b3cc41]/10 rounded bg-[#030502]/30 p-2 min-h-[140px]">
              <svg className="absolute inset-0 w-full h-full opacity-60 pointer-events-none" viewBox="0 0 160 140" fill="none" stroke="currentColor" strokeWidth="0.75">
                {/* Node Circles */}
                <circle cx="25" cy="70" r="9" className="stroke-[#b8d44a]/35 fill-[#11170a]" />
                <circle cx="80" cy="35" r="9" className="stroke-[#b8d44a]/35 fill-[#11170a]" />
                <circle cx="80" cy="105" r="9" className="stroke-[#b8d44a]/55 fill-[#11170a]" strokeDasharray="2 1" />
                <circle cx="135" cy="70" r="9" className="stroke-[#b8d44a]/35 fill-[#11170a]" />
                
                {/* Connection Lines & Arrows */}
                <path d="M34,66 L71,39 M34,74 L71,101" className="stroke-[#b8d44a]/25" />
                <path d="M89,39 L126,66 M89,101 L126,74" className="stroke-[#b8d44a]/25" />
                <path d="M25,79 L80,105" className="stroke-[#b8d44a]/15" strokeDasharray="2 2" />

                {/* Arrow heads */}
                <polygon points="71,39 67,42 70,45" className="fill-[#b8d44a]/35" />
                <polygon points="126,66 122,69 125,72" className="fill-[#b8d44a]/35" />
              </svg>

              <div className="absolute top-2 left-3 font-bold uppercase tracking-wider scale-90 text-[7.5px] text-[#b3cc41]/30">A.I. BROADCAST INTERFACE</div>
              <div className="absolute left-[20px] top-[40%] text-[8px] tracking-widest text-[#b3cc41]/40 scale-75 uppercase">COGNITIVE_SENSORS</div>
              <div className="absolute right-[12px] bottom-3 text-[7.5px] text-[#b3cc41]/30 font-bold">DECAY_THRESHOLD: 0.94</div>
            </div>

            {/* Technical bullet list */}
            <div className="text-[7.5px] tracking-wider leading-relaxed px-1 text-[#b3cc41]/45 uppercase space-y-1">
              <div>// TRANS-TRANSPONDING SHIELD</div>
              <div>// RESIDUAL FREQUENCY CODE: v1.07</div>
            </div>
          </div>
        </div>

        {/* --- CENTRAL WORK DESK lamp flare effect underneath the CRT --- */}
        <div className="absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-t from-[#020301] to-transparent border-t border-[#b3cc41]/5 z-0 flex flex-col justify-end">
          {/* Virtual Desk Lamp glow casting on the work platform */}
          <div className="absolute top-[-40px] left-1/2 transform -translate-x-1/2 w-[350px] h-[150px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(184,212,74,0.08)_0%,rgba(0,0,0,0)_65%)]" />
        </div>
      </div>

      <main className="max-w-2xl w-full flex flex-col items-center gap-6 z-10 flex-1 justify-center py-14">
        <div className="text-center space-y-3">
          <h1
            style={{
              fontFamily: 'var(--font-vt323), "VT323", monospace',
              color: "var(--ph-core)",
              textShadow: "0 0 25px rgba(184,212,74,0.4)"
            }}
            className="text-[64px] font-black tracking-[0.25em] -mr-[0.25em] leading-none"
          >
            CLIO
          </h1>
          <p className="text-sm md:text-[15px] text-mid leading-relaxed">{GAME_META.tagline}</p>
        </div>

        {/* 브라운관 */}
        <div className="w-full max-w-[min(42rem,64vh)] aspect-[4/3] rounded-3xl p-4 md:p-6 border-4 border-(--ph-dark) bg-[#0d0f0a] shadow-[0_0_30px_rgba(0,0,0,0.8)] relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-white/10 pointer-events-none z-30 rounded-3xl" />
          <div className="absolute inset-0 shadow-[inset_0_0_80px_rgba(0,0,0,0.95)] pointer-events-none z-20 rounded-2xl" />
          <div className="w-full h-full rounded-2xl border border-dim/40 bg-void relative overflow-hidden">
            <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,_rgba(0,0,0,0.25)_50%)] bg-[size:100%_4px] pointer-events-none z-20" />
            <video
              ref={videoRef}
              src="CLIO teaser.mp4"
              className="w-full h-full object-contain"
              autoPlay
              loop
              playsInline
              muted={isMuted}
            />
          </div>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? "예고 영상 소리 켜기" : "예고 영상 소리 끄기"}
            className="absolute bottom-6 right-6 md:bottom-9 md:right-9 z-40 p-2 rounded border cursor-pointer text-(--ph-bright)!"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>

        <div className="w-full max-w-md space-y-5 text-center">
          <p className="text-[13px] text-mid leading-relaxed break-keep">
            연구실 LAB-317의 방송이 아직 꺼지지 않았습니다. 안에 남은 기록을 살펴 CLIO에게 무슨 일이 있었는지 알아내세요.
          </p>
          <button
            type="button"
            onClick={onStartGame}
            style={{ boxShadow: "0 0 16px var(--glow)" }}
            className="w-full py-4 border border-(--ph-bright)! text-(--ph-bright)! tracking-[0.25em] font-black text-sm flex items-center justify-center gap-2 rounded cursor-pointer"
          >
            <Activity className="w-5 h-5 animate-pulse" />
            [ 클리오 접속 ]
          </button>
        </div>
      </main>
    </div>
  );
}
