"use client";

/*
 * Distro launch film — a self-playing, deterministic 92-second cinematic
 * sequence rendered as real UI. Composed on a 1920x1080 stage scaled to the
 * viewport; screen-record full-screen for the 4K/16:9 master.
 *
 * Everything is driven by one master clock (seconds), so playback is
 * frame-stable and seekable. Sound is procedural (Web Audio): ambient pad,
 * soft clicks, confirmation chimes. No assets, no network.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

/* ------------------------------------------------------------------ */
/* Timeline                                                            */
/* ------------------------------------------------------------------ */

const SCENES = [
  { name: "The problem", start: 0 },
  { name: "The insight", start: 10 },
  { name: "Product reveal", start: 17 },
  { name: "The workflow", start: 27 },
  { name: "Execution", start: 49 },
  { name: "Why it matters", start: 63 },
  { name: "Why Monad", start: 75 },
  { name: "Closing", start: 83 },
] as const;
const TOTAL = 92;

const EASE = [0.16, 1, 0.3, 1] as const;

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
/** 0→1 progress of t across [a,b] */
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

function sceneIndexAt(t: number) {
  for (let i = SCENES.length - 1; i >= 0; i--) {
    if (t >= SCENES[i].start) return i;
  }
  return 0;
}

/* ------------------------------------------------------------------ */
/* Deterministic data                                                  */
/* ------------------------------------------------------------------ */

function addr(i: number) {
  // Deterministic pseudo-address; stable across renders and playbacks.
  let h = 0x9e3779b9 ^ (i * 2654435761);
  const hex = () => {
    // xorshift keeps the low bits noisy (an LCG's low bits degrade to zeros)
    h ^= h << 13;
    h >>>= 0;
    h ^= h >> 17;
    h ^= h << 5;
    h >>>= 0;
    return h.toString(16).padStart(8, "0");
  };
  const full = hex() + hex();
  return `0x${full.slice(0, 4)}…${full.slice(-4)}`;
}
function txHash(i: number) {
  let h = 0x85ebca6b ^ (i * 40503);
  h = (h * 2246822519 + 3266489917) >>> 0;
  const a = h.toString(16).padStart(8, "0");
  const b = ((h * 668265263) >>> 0).toString(16).padStart(8, "0");
  return `0x${a.slice(0, 6)}…${b.slice(0, 4)}`;
}
const AMOUNTS = [
  "1,250.00",
  "840.00",
  "2,400.00",
  "615.50",
  "1,975.00",
  "530.00",
  "3,120.00",
  "1,088.25",
  "760.00",
  "1,500.00",
];

/* ------------------------------------------------------------------ */
/* Procedural audio                                                    */
/* ------------------------------------------------------------------ */

type FilmAudio = ReturnType<typeof createAudio>;

function createAudio() {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let padGain: GainNode | null = null;
  const padOscs: OscillatorNode[] = [];
  let muted = false;

  // One calm chord per scene — Ab-major-ish pads drifting upward, resolving home.
  const CHORDS: number[][] = [
    [138.59, 207.65, 261.63], // problem — slightly tense
    [130.81, 196.0, 329.63], // insight — opens up
    [174.61, 220.0, 261.63], // reveal
    [146.83, 220.0, 293.66], // workflow
    [164.81, 246.94, 329.63], // execution — lifted
    [174.61, 261.63, 349.23], // use cases
    [196.0, 246.94, 293.66], // monad
    [130.81, 196.0, 261.63], // closing — home
  ];

  const ensure = () => {
    if (ctx) return ctx;
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.55;
    master.connect(ctx.destination);
    return ctx;
  };

  const startPad = () => {
    const c = ensure();
    if (!master || padOscs.length) return;
    padGain = c.createGain();
    padGain.gain.value = 0;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 900;
    lp.Q.value = 0.4;
    padGain.connect(lp);
    lp.connect(master);
    // slow breathing LFO on the filter
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoAmt = c.createGain();
    lfoAmt.gain.value = 260;
    lfo.connect(lfoAmt);
    lfoAmt.connect(lp.frequency);
    lfo.start();
    for (let v = 0; v < 3; v++) {
      const o = c.createOscillator();
      o.type = v === 2 ? "triangle" : "sine";
      o.frequency.value = CHORDS[0][v];
      o.detune.value = v === 1 ? 4 : v === 2 ? -3 : 0;
      const g = c.createGain();
      g.gain.value = v === 2 ? 0.05 : 0.09;
      o.connect(g);
      g.connect(padGain);
      o.start();
      padOscs.push(o);
    }
    padGain.gain.linearRampToValueAtTime(1, c.currentTime + 2.5);
  };

  const setScene = (i: number) => {
    if (!ctx || !padOscs.length) return;
    const chord = CHORDS[Math.min(i, CHORDS.length - 1)];
    padOscs.forEach((o, v) => {
      o.frequency.cancelScheduledValues(ctx!.currentTime);
      o.frequency.setTargetAtTime(chord[v], ctx!.currentTime, 1.2);
    });
  };

  const blip = (freq: number, dur: number, gain: number, type: OscillatorType = "sine") => {
    if (!ctx || !master || muted) return;
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  };

  return {
    start() {
      const c = ensure();
      if (c.state === "suspended") void c.resume();
      startPad();
    },
    suspend() {
      if (ctx?.state === "running") void ctx.suspend();
    },
    resume() {
      if (ctx?.state === "suspended") void ctx.resume();
    },
    setScene,
    click() {
      blip(2600, 0.05, 0.06);
      blip(1400, 0.04, 0.05);
    },
    type() {
      blip(3800, 0.02, 0.018);
    },
    tick() {
      blip(1900, 0.03, 0.025);
    },
    chime() {
      blip(660, 0.5, 0.07);
      setTimeout(() => blip(880, 0.7, 0.07), 110);
    },
    whoosh() {
      blip(220, 0.9, 0.05, "triangle");
    },
    setMuted(m: boolean) {
      muted = m;
      if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 0.55, ctx.currentTime, 0.1);
    },
  };
}

/* ------------------------------------------------------------------ */
/* Small shared pieces                                                 */
/* ------------------------------------------------------------------ */

/** The distribution motif: one node branching to many. */
function DistroMark({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" fill="none" aria-hidden>
      <rect width="44" height="44" rx="12" fill="#6D5EF7" />
      <circle cx="14" cy="22" r="3.4" fill="#fff" />
      <path
        d="M17 22h5m0 0c4 0 4-8 8-8m-8 8c4 0 4 8 8 8m-8-8h10"
        stroke="#fff"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <circle cx="32.5" cy="14" r="2.6" fill="#fff" />
      <circle cx="34.5" cy="22" r="2.6" fill="#fff" />
      <circle cx="32.5" cy="30" r="2.6" fill="#fff" />
    </svg>
  );
}

/** Approximate Monad mark — rounded rotated square. */
function MonadMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" fill="none" aria-hidden>
      <path
        d="M13 1.5c-2.9 0-11.5 8.6-11.5 11.5S10.1 24.5 13 24.5 24.5 15.9 24.5 13 15.9 1.5 13 1.5Zm0 17.8c-1.6-1-4.3-4.7-4.3-6.3S11.4 7.7 13 6.7c1.6 1 4.3 4.7 4.3 6.3s-2.7 5.3-4.3 6.3Z"
        fill="#6D5EF7"
      />
    </svg>
  );
}

function Fade({
  show,
  children,
  y = 20,
  d = 0.8,
  delay = 0,
  blur = false,
  className,
  style,
}: {
  show: boolean;
  children: React.ReactNode;
  y?: number;
  d?: number;
  delay?: number;
  blur?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  const reduced = useReducedMotion();
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className={className}
          style={style}
          initial={{ opacity: 0, y: reduced ? 0 : y, filter: blur ? "blur(8px)" : "blur(0px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: reduced ? 0 : -y * 0.6, filter: blur ? "blur(6px)" : "blur(0px)" }}
          transition={{ duration: reduced ? 0.2 : d, delay, ease: EASE }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function StatusPill({
  tone,
  children,
}: {
  tone: "scheduled" | "executing" | "completed";
  children: React.ReactNode;
}) {
  const styles = {
    scheduled: { color: "#5646D6", background: "#F4F1FF" },
    executing: { color: "#5646D6", background: "#EFEAFF" },
    completed: { color: "#1B8A5A", background: "#E8F7EF" },
  }[tone];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-medium"
      style={styles}
    >
      <span className="size-1.5 rounded-full" style={{ background: "currentColor" }} />
      {children}
    </span>
  );
}

function Check({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle cx="8" cy="8" r="8" fill="#E8F7EF" />
      <path
        d="M4.5 8.2l2.3 2.3 4.7-5"
        stroke="#1B8A5A"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Cursor({ x, y, click }: { x: number; y: number; click: boolean }) {
  return (
    <motion.div
      className="pointer-events-none absolute z-40"
      animate={{ left: x, top: y }}
      transition={{ type: "spring", stiffness: 120, damping: 22 }}
      style={{ left: x, top: y }}
    >
      <motion.div animate={{ scale: click ? 0.82 : 1 }} transition={{ duration: 0.12 }}>
        <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden>
          <path
            d="M6 3l14 8.5-6.2 1.6L17 20l-3.2 1.4-3.2-6.9L6 18.5V3Z"
            fill="#2a2a33"
            stroke="#fff"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      </motion.div>
      <AnimatePresence>
        {click && (
          <motion.div
            className="absolute -top-3 -left-3 size-12 rounded-full"
            style={{ border: "2px solid rgba(109,94,247,0.5)" }}
            initial={{ scale: 0.3, opacity: 1 }}
            animate={{ scale: 1.4, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

const CARD_SHADOW =
  "0 2px 8px rgba(42,42,51,0.04), 0 24px 64px rgba(109,94,247,0.16), 0 8px 24px rgba(109,94,247,0.08)";
const SOFT_SHADOW =
  "0 1px 2px rgba(42,42,51,0.04), 0 4px 12px rgba(109,94,247,0.05), 0 8px 24px rgba(109,94,247,0.04)";

/* ------------------------------------------------------------------ */
/* Scene 1 — The problem (0–10)                                        */
/* ------------------------------------------------------------------ */

function SceneProblem({ t }: { t: number }) {
  const rows = 9;
  const chaos = seg(t, 4.5, 9); // clutter ramps up
  const popups = [
    { at: 1.6, x: 1180, y: 210, r: 2 },
    { at: 2.8, x: 1260, y: 420, r: -2.5 },
    { at: 3.9, x: 1120, y: 610, r: 1.5 },
    { at: 5.6, x: 1330, y: 300, r: -1 },
    { at: 6.8, x: 1210, y: 520, r: 3 },
  ];
  return (
    <div
      className="absolute inset-0"
      style={{ background: "linear-gradient(180deg,#ffffff 0%,#f4f1ff 100%)" }}
    >
      {/* Spreadsheet */}
      <motion.div
        className="absolute top-[130px] left-[140px] w-[880px] overflow-hidden rounded-2xl bg-white"
        style={{ boxShadow: SOFT_SHADOW, border: "1px solid #E8E4F7" }}
        initial={{ opacity: 0, y: 26 }}
        animate={{ opacity: 1, y: 0, rotate: chaos * -0.8 }}
        transition={{ duration: 0.9, ease: EASE }}
      >
        <div className="flex items-center gap-2 border-b border-[#E8E4F7] px-5 py-3">
          <span className="size-2.5 rounded-full bg-[#E8E4F7]" />
          <span className="size-2.5 rounded-full bg-[#E8E4F7]" />
          <span className="size-2.5 rounded-full bg-[#E8E4F7]" />
          <span className="ml-3 text-[13px] font-medium text-[#5B6270]">
            payouts_final_v7_REALLY_FINAL.xlsx
          </span>
        </div>
        <div className="grid grid-cols-[52px_1fr_180px_150px] text-[14px]">
          <div className="border-b border-[#EFEAFF] bg-[#FAF9FF] px-3 py-2 text-[#5B6270]" />
          <div className="border-b border-[#EFEAFF] bg-[#FAF9FF] px-3 py-2 font-medium text-[#5B6270]">
            wallet_address
          </div>
          <div className="border-b border-[#EFEAFF] bg-[#FAF9FF] px-3 py-2 font-medium text-[#5B6270]">
            amount
          </div>
          <div className="border-b border-[#EFEAFF] bg-[#FAF9FF] px-3 py-2 font-medium text-[#5B6270]">
            sent?
          </div>
          {Array.from({ length: rows }).map((_, i) => {
            const copied = t > 0.8 + i * 0.55 && t < 1.6 + i * 0.55;
            return (
              <div key={i} className="contents">
                <div className="border-b border-[#F4F1FF] px-3 py-2 text-[#9aa0ad]">{i + 2}</div>
                <div
                  className="border-b border-[#F4F1FF] px-3 py-2 font-mono text-[13px] text-[#2a2a33] transition-colors duration-200"
                  style={{
                    background: copied ? "#EFEAFF" : "transparent",
                    fontFeatureSettings: "'tnum' 1",
                  }}
                >
                  {addr(i)}
                </div>
                <div className="border-b border-[#F4F1FF] px-3 py-2 font-mono text-[13px] text-[#2a2a33]">
                  {t > 1.4 + i * 0.5 ? AMOUNTS[i % AMOUNTS.length] : ""}
                </div>
                <div className="border-b border-[#F4F1FF] px-3 py-2 text-[13px] text-[#9A6B00]">
                  {i < 3 ? "yes??" : i === 3 ? "pending" : "—"}
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* Copied toast */}
      <Fade show={t > 1.2 && t < 4.2} y={8} d={0.35} className="absolute top-[92px] left-[420px]">
        <div
          className="rounded-full bg-white px-4 py-1.5 text-[13px] font-medium text-[#5646D6]"
          style={{ boxShadow: SOFT_SHADOW }}
        >
          Address copied — again
        </div>
      </Fade>

      {/* Wallet sign popups piling up */}
      {popups.map((p, i) => (
        <Fade
          key={i}
          show={t > p.at}
          y={30}
          d={0.55}
          className="absolute"
          style={{ left: p.x, top: p.y }}
        >
          <div
            className="w-[330px] rounded-2xl bg-white p-5"
            style={{
              boxShadow: CARD_SHADOW,
              border: "1px solid #E8E4F7",
              transform: `rotate(${p.r}deg)`,
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-semibold text-[#2a2a33]">Confirm transaction</span>
              <span className="text-[12px] text-[#5B6270]">{i + 1} of 247</span>
            </div>
            <div className="mt-2 font-mono text-[12.5px] text-[#5B6270]">{addr(i + 20)}</div>
            <div className="mt-1 font-mono text-[13px] text-[#2a2a33]">
              {AMOUNTS[(i + 2) % AMOUNTS.length]} MON
            </div>
            <div className="mt-3 flex gap-2">
              <div className="flex-1 rounded-xl bg-[#6D5EF7] py-2 text-center text-[13px] font-medium text-white">
                Sign
              </div>
              <div className="flex-1 rounded-xl border border-[#E8E4F7] py-2 text-center text-[13px] font-medium text-[#5B6270]">
                Reject
              </div>
            </div>
          </div>
        </Fade>
      ))}

      {/* Status-checking tab */}
      <Fade show={t > 4.6} y={26} d={0.6} className="absolute top-[690px] left-[210px]">
        <div
          className="flex items-center gap-3 rounded-2xl bg-white px-5 py-3.5"
          style={{
            boxShadow: SOFT_SHADOW,
            border: "1px solid #E8E4F7",
            transform: "rotate(-1.2deg)",
          }}
        >
          <span className="size-2 animate-pulse rounded-full bg-[#9A6B00]" />
          <span className="text-[14px] text-[#2a2a33]">
            explorer — did payment 61 land? checking manually…
          </span>
        </div>
      </Fade>

      {/* Headline overlays */}
      <div className="absolute inset-x-0 top-[820px] flex flex-col items-center gap-3 text-center">
        <Fade show={t > 5.2} y={26} blur>
          <div className="text-[44px] font-semibold tracking-[-0.03em] text-[#2a2a33]">
            Community rewards. Airdrops. Grants. Payroll.
          </div>
        </Fade>
        <Fade show={t > 7.4} y={20} blur>
          <div className="text-[30px] font-medium tracking-[-0.02em] text-[#5646D6]">
            Why is this still done manually?
          </div>
        </Fade>
      </div>

      {/* Clutter vignette — the screen tightens as chaos grows */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          opacity: chaos * 0.5,
          background:
            "radial-gradient(ellipse 60% 55% at 50% 45%, transparent 55%, rgba(109,94,247,0.10) 100%)",
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 2 — The insight (10–17)                                       */
/* ------------------------------------------------------------------ */

function SceneInsight({ t }: { t: number }) {
  const light = easeOut(seg(t, 0, 2.2));
  return (
    <div className="absolute inset-0 bg-white">
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          width: 2600 * light,
          height: 2600 * light,
          background:
            "radial-gradient(circle, rgba(139,124,255,0.16) 0%, rgba(109,94,247,0.07) 45%, transparent 70%)",
        }}
      />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 text-center">
        <Fade show={t > 0.7 && t < 4.4} y={16} blur d={1}>
          <div className="text-[52px] font-semibold tracking-[-0.03em] text-[#2a2a33]">
            Sending one payment is easy.
          </div>
        </Fade>
        <Fade show={t > 2.5 && t < 4.4} y={16} blur d={1}>
          <div className="text-[52px] font-semibold tracking-[-0.03em] text-[#5646D6]">
            Sending hundreds still {"isn't"}.
          </div>
        </Fade>
        <Fade show={t > 4.9} y={24} blur d={1.1} className="flex flex-col items-center gap-6">
          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1, ease: EASE, delay: 0.1 }}
          >
            <DistroMark size={84} />
          </motion.div>
          <div>
            <div className="text-[76px] leading-none font-semibold tracking-[-0.035em] text-[#2a2a33]">
              Distro
            </div>
            <div className="mt-4 text-[24px] font-medium tracking-[-0.01em] text-[#5B6270]">
              Onchain Distribution Engine
            </div>
          </div>
        </Fade>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* App frame used by scenes 3 & 5                                      */
/* ------------------------------------------------------------------ */

function AppFrame({
  children,
  active = "Distributions",
}: {
  children: React.ReactNode;
  active?: string;
}) {
  return (
    <div
      className="mx-auto h-[880px] w-[1560px] overflow-hidden rounded-[28px] bg-white"
      style={{ boxShadow: CARD_SHADOW, border: "1px solid #E8E4F7" }}
    >
      <div className="flex items-center gap-2 border-b border-[#E8E4F7] px-6 py-3.5">
        <span className="size-3 rounded-full bg-[#EFEAFF]" />
        <span className="size-3 rounded-full bg-[#EFEAFF]" />
        <span className="size-3 rounded-full bg-[#EFEAFF]" />
        <div className="mx-auto flex items-center gap-2 rounded-full bg-[#FAF9FF] px-5 py-1.5 text-[13px] text-[#5B6270]">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
            <rect x="2" y="5" width="8" height="6" rx="1.5" stroke="#5B6270" strokeWidth="1.2" />
            <path d="M4 5V3.8a2 2 0 1 1 4 0V5" stroke="#5B6270" strokeWidth="1.2" />
          </svg>
          app.distro.xyz
        </div>
        <span className="w-[76px]" />
      </div>
      <div className="flex h-full">
        <div className="w-[250px] border-r border-[#F0EDFB] px-5 py-6">
          <div className="flex items-center gap-2.5 px-2">
            <DistroMark size={30} />
            <span className="text-[17px] font-semibold tracking-[-0.02em] text-[#2a2a33]">
              Distro
            </span>
          </div>
          <div className="mt-8 flex flex-col gap-1">
            {["Distributions", "Recipients", "Activity", "Settings"].map((item) => (
              <div
                key={item}
                className="rounded-xl px-3.5 py-2.5 text-[14px] font-medium"
                style={
                  item === active
                    ? { background: "#F4F1FF", color: "#5646D6" }
                    : { color: "#5B6270" }
                }
              >
                {item}
              </div>
            ))}
          </div>
          <div className="mt-10 rounded-xl border border-[#E8E4F7] px-3.5 py-3">
            <div className="text-[11px] font-medium text-[#5B6270]">Connected</div>
            <div className="mt-0.5 font-mono text-[12px] text-[#2a2a33]">0x7bA4…f21D</div>
          </div>
        </div>
        <div className="flex-1 px-10 py-8">{children}</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 3 — Product reveal (17–27)                                    */
/* ------------------------------------------------------------------ */

function SceneReveal({ t }: { t: number }) {
  return (
    <div
      className="absolute inset-0"
      style={{ background: "linear-gradient(180deg,#ffffff 0%,#f4f1ff 100%)" }}
    >
      <motion.div
        className="pt-[54px]"
        initial={{ scale: 1.12, y: 60, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ duration: 2.6, ease: EASE }}
      >
        <AppFrame>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[28px] font-semibold tracking-[-0.02em] text-[#2a2a33]">
                Distributions
              </div>
              <div className="mt-1 text-[14px] text-[#5B6270]">
                Everything you send, in one place.
              </div>
            </div>
            <div
              className="rounded-2xl bg-[#6D5EF7] px-5 py-2.5 text-[14px] font-medium text-white"
              style={{ boxShadow: "0 6px 18px rgba(109,94,247,0.35)" }}
            >
              Create distribution
            </div>
          </div>

          <motion.div
            className="mt-8 rounded-3xl bg-white p-8"
            style={{ boxShadow: CARD_SHADOW, border: "1px solid #E8E4F7" }}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: EASE, delay: 1.2 }}
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[22px] font-semibold tracking-[-0.02em] text-[#2a2a33]">
                  Monthly Contributor Payroll
                </div>
                <div className="mt-1.5 text-[14px] text-[#5B6270]">
                  Recurring · created by 0x7bA4…f21D
                </div>
              </div>
              <StatusPill tone="scheduled">Scheduled</StatusPill>
            </div>
            <div className="mt-7 grid grid-cols-3 gap-6">
              {[
                { label: "Recipients", value: "247" },
                { label: "Token", value: "MON" },
                { label: "Executes", value: "Tomorrow, 10:00 UTC" },
              ].map((s, i) => (
                <motion.div
                  key={s.label}
                  className="rounded-2xl bg-[#FAF9FF] px-5 py-4"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, ease: EASE, delay: 1.7 + i * 0.15 }}
                >
                  <div className="text-[12.5px] font-medium text-[#5B6270]">{s.label}</div>
                  <div
                    className="mt-1 font-mono text-[19px] font-medium text-[#2a2a33]"
                    style={{ fontFeatureSettings: "'tnum' 1" }}
                  >
                    {s.value}
                  </div>
                </motion.div>
              ))}
            </div>
            <div className="mt-6 flex items-center justify-between rounded-2xl border border-[#EFEAFF] px-5 py-3.5">
              <span className="text-[13.5px] text-[#5B6270]">Total</span>
              <span className="font-mono text-[16px] font-medium text-[#2a2a33]">
                184,250.00 MON
              </span>
            </div>
          </motion.div>

          <motion.div
            className="mt-5 flex gap-5 opacity-60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.55 }}
            transition={{ delay: 2.4, duration: 0.8 }}
          >
            {["Hackathon Prizes — Completed", "Community Rewards S2 — Draft"].map((titleText) => (
              <div
                key={titleText}
                className="flex-1 rounded-2xl border border-[#E8E4F7] bg-white px-6 py-4 text-[14px] text-[#5B6270]"
              >
                {titleText}
              </div>
            ))}
          </motion.div>
        </AppFrame>
      </motion.div>

      <Fade show={t > 4.4} y={22} blur className="absolute inset-x-0 bottom-[52px] text-center">
        <div className="text-[40px] font-semibold tracking-[-0.03em] text-[#2a2a33]">
          One workflow. <span className="text-[#5646D6]">Hundreds of payments.</span>
        </div>
      </Fade>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 4 — The workflow (27–49)                                      */
/* ------------------------------------------------------------------ */

const STEP_TIMES = [0, 3.2, 6.6, 11.2, 14.4, 17.2, 19.6]; // local starts of steps 1..7
const STEP_LABELS = ["Create", "Import", "Schedule", "Approve"];

function SceneWorkflow({ t }: { t: number }) {
  const step = STEP_TIMES.reduce((acc, s, i) => (t >= s ? i : acc), 0);

  // Which side-rail word is active
  const railActive = step <= 1 ? 0 : step === 2 ? 1 : step <= 4 ? 2 : 3;

  const NAME = "Monthly Contributor Payroll";
  const typed = NAME.slice(
    0,
    Math.floor(seg(t, STEP_TIMES[1] + 0.5, STEP_TIMES[2] - 0.6) * NAME.length),
  );

  const count = Math.round(247 * easeInOut(seg(t, STEP_TIMES[2] + 1.6, STEP_TIMES[3] - 0.8)));

  const cursorSpots: Record<number, { x: number; y: number }> = {
    0: { x: 985, y: 560 },
    1: { x: 1050, y: 545 },
    2: { x: 960, y: 600 },
    3: { x: 1010, y: 505 },
    4: { x: 1000, y: 560 },
    5: { x: 1030, y: 660 },
    6: { x: 962, y: 636 },
  };
  const clickAt = [0.9, 0, 2.4, 1.6, 1.9, 0, 1.4];
  const lt = t - STEP_TIMES[step];
  const clicking = clickAt[step] > 0 && lt > clickAt[step] && lt < clickAt[step] + 0.35;

  return (
    <div
      className="absolute inset-0"
      style={{ background: "linear-gradient(180deg,#ffffff 30%,#f4f1ff 100%)" }}
    >
      {/* Side rail */}
      <div className="absolute top-1/2 left-[150px] -translate-y-1/2">
        <Fade show={t > 0.6} y={18}>
          <div className="text-[15px] font-medium text-[#5B6270]">The workflow</div>
          <div className="mt-5 flex flex-col gap-4">
            {STEP_LABELS.map((w, i) => (
              <div key={w} className="flex items-center gap-3.5">
                <div
                  className="flex size-8 items-center justify-center rounded-full text-[13px] font-semibold transition-all duration-500"
                  style={
                    i < railActive
                      ? { background: "#E8F7EF", color: "#1B8A5A" }
                      : i === railActive
                        ? {
                            background: "#6D5EF7",
                            color: "#fff",
                            boxShadow: "0 6px 16px rgba(109,94,247,0.4)",
                          }
                        : { background: "#F4F1FF", color: "#5B6270" }
                  }
                >
                  {i < railActive ? "✓" : i + 1}
                </div>
                <span
                  className="text-[26px] font-semibold tracking-[-0.02em] transition-colors duration-500"
                  style={{ color: i === railActive ? "#2a2a33" : "#B9B4D6" }}
                >
                  {w}
                </span>
              </div>
            ))}
          </div>
        </Fade>
      </div>

      {/* Floating panel */}
      <div className="absolute top-1/2 left-[560px] w-[880px] -translate-y-1/2">
        <motion.div
          className="relative min-h-[460px] rounded-[28px] bg-white p-10"
          style={{ boxShadow: CARD_SHADOW, border: "1px solid #E8E4F7" }}
          initial={{ opacity: 0, y: 40, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, ease: EASE }}
        >
          <AnimatePresence mode="wait">
            {/* Step 1 — create button */}
            {step === 0 && (
              <motion.div
                key="s0"
                {...panelStep}
                className="flex min-h-[380px] flex-col items-center justify-center gap-6"
              >
                <div className="text-[15px] text-[#5B6270]">Start from zero</div>
                <motion.div
                  className="rounded-2xl bg-[#6D5EF7] px-8 py-4 text-[18px] font-medium text-white"
                  style={{ boxShadow: "0 10px 28px rgba(109,94,247,0.4)" }}
                  animate={{ scale: clicking ? 0.96 : 1 }}
                >
                  Create distribution
                </motion.div>
              </motion.div>
            )}

            {/* Step 2 — name */}
            {step === 1 && (
              <motion.div key="s1" {...panelStep}>
                <PanelHeading step="Step 1 of 5" title="Name your distribution" />
                <div
                  className="mt-8 rounded-2xl border-2 border-[#6D5EF7] bg-white px-6 py-5"
                  style={{ boxShadow: "0 0 0 4px rgba(109,94,247,0.12)" }}
                >
                  <div className="text-[12.5px] font-medium text-[#5646D6]">Distribution name</div>
                  <div className="mt-1 flex items-center text-[22px] font-medium text-[#2a2a33]">
                    {typed}
                    <span className="ml-0.5 h-[26px] w-[2px] animate-pulse bg-[#6D5EF7]" />
                  </div>
                </div>
                <div className="mt-4 text-[13.5px] text-[#5B6270]">
                  Recipients will see nothing — Distro pushes tokens straight to their wallets.
                </div>
              </motion.div>
            )}

            {/* Step 3 — CSV import */}
            {step === 2 && (
              <motion.div key="s2" {...panelStep}>
                <PanelHeading step="Step 2 of 5" title="Import recipients" />
                <div className="mt-7 rounded-2xl border-2 border-dashed border-[#C9C0F5] bg-[#FAF9FF] px-8 py-8 text-center">
                  <AnimatePresence mode="wait">
                    {lt < 1.4 ? (
                      <motion.div
                        key="drop"
                        exit={{ opacity: 0, y: -10 }}
                        className="text-[15px] text-[#5B6270]"
                      >
                        Drop a CSV of addresses and amounts
                      </motion.div>
                    ) : (
                      <motion.div
                        key="file"
                        initial={{ opacity: 0, y: 22, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.5, ease: EASE }}
                        className="mx-auto flex w-[420px] items-center gap-4 rounded-2xl bg-white px-5 py-4 text-left"
                        style={{ boxShadow: SOFT_SHADOW, border: "1px solid #E8E4F7" }}
                      >
                        <div className="flex size-11 items-center justify-center rounded-xl bg-[#F4F1FF] font-mono text-[11px] font-semibold text-[#5646D6]">
                          CSV
                        </div>
                        <div className="flex-1">
                          <div className="text-[15px] font-medium text-[#2a2a33]">
                            contributors_july.csv
                          </div>
                          <div className="text-[12.5px] text-[#5B6270]">
                            addresses + amounts · validated
                          </div>
                        </div>
                        <Check size={22} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <div className="mt-7 flex items-end justify-between">
                  <div>
                    <div className="text-[13px] font-medium text-[#5B6270]">
                      Recipients imported
                    </div>
                    <div
                      className="font-mono text-[56px] leading-none font-semibold tracking-[-0.02em] text-[#2a2a33]"
                      style={{ fontFeatureSettings: "'tnum' 1" }}
                    >
                      {count}
                    </div>
                  </div>
                  <div className="text-[14px] text-[#1B8A5A]">
                    {count === 247 ? "247 valid addresses · 0 duplicates" : "validating…"}
                  </div>
                </div>
              </motion.div>
            )}

            {/* Step 4 — token */}
            {step === 3 && (
              <motion.div key="s3" {...panelStep}>
                <PanelHeading step="Step 3 of 5" title="Select a token" />
                <div
                  className="mt-8 rounded-2xl border border-[#E8E4F7] bg-white"
                  style={{ boxShadow: SOFT_SHADOW }}
                >
                  {[
                    { sym: "MON", name: "Monad", bal: "212,400.18", pick: true },
                    { sym: "USDC", name: "USD Coin", bal: "48,090.00", pick: false },
                    { sym: "WMON", name: "Wrapped Monad", bal: "9,215.50", pick: false },
                  ].map((tok) => {
                    const selected = tok.pick && lt > 1.75;
                    return (
                      <div
                        key={tok.sym}
                        className="flex items-center gap-4 border-b border-[#F4F1FF] px-6 py-4 transition-colors duration-300 last:border-0"
                        style={{ background: selected ? "#F4F1FF" : "transparent" }}
                      >
                        <div
                          className="flex size-10 items-center justify-center rounded-full text-[12px] font-semibold"
                          style={{ background: "#EFEAFF", color: "#5646D6" }}
                        >
                          {tok.sym.slice(0, 1)}
                        </div>
                        <div className="flex-1">
                          <div className="text-[16px] font-medium text-[#2a2a33]">{tok.sym}</div>
                          <div className="text-[12.5px] text-[#5B6270]">{tok.name}</div>
                        </div>
                        <div className="font-mono text-[14px] text-[#5B6270]">{tok.bal}</div>
                        {selected && (
                          <motion.div
                            initial={{ scale: 0.4, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                          >
                            <Check size={22} />
                          </motion.div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* Step 5 — schedule */}
            {step === 4 && (
              <motion.div key="s4" {...panelStep}>
                <PanelHeading step="Step 4 of 5" title="Schedule execution" />
                <div className="mt-8 grid grid-cols-2 gap-5">
                  <div className="rounded-2xl border border-[#E8E4F7] px-6 py-5">
                    <div className="text-[12.5px] font-medium text-[#5B6270]">Date</div>
                    <div className="mt-1 text-[22px] font-medium text-[#2a2a33]">Tomorrow</div>
                  </div>
                  <div
                    className="rounded-2xl px-6 py-5 transition-all duration-300"
                    style={
                      lt > 2.1
                        ? {
                            border: "2px solid #6D5EF7",
                            boxShadow: "0 0 0 4px rgba(109,94,247,0.12)",
                          }
                        : { border: "1px solid #E8E4F7" }
                    }
                  >
                    <div className="text-[12.5px] font-medium text-[#5B6270]">Time</div>
                    <div className="mt-1 font-mono text-[22px] font-medium text-[#2a2a33]">
                      10:00 UTC
                    </div>
                  </div>
                </div>
                <div className="mt-5 flex items-center gap-2.5 rounded-2xl bg-[#F4F1FF] px-5 py-3.5 text-[13.5px] text-[#5646D6]">
                  <MonadMark size={16} />
                  Executes onchain at the scheduled block — even if you{"'"}re asleep.
                </div>
              </motion.div>
            )}

            {/* Step 6 — review */}
            {step === 5 && (
              <motion.div key="s5" {...panelStep}>
                <PanelHeading step="Step 5 of 5" title="Review" />
                <div className="mt-7 flex flex-col gap-0 rounded-2xl border border-[#E8E4F7]">
                  {[
                    ["Distribution", "Monthly Contributor Payroll"],
                    ["Recipients", "247"],
                    ["Token", "MON"],
                    ["Total", "184,250.00 MON"],
                    ["Executes", "Tomorrow, 10:00 UTC"],
                  ].map(([k, v], i) => (
                    <motion.div
                      key={k}
                      className="flex items-center justify-between border-b border-[#F4F1FF] px-6 py-3.5 last:border-0"
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.15 + i * 0.12, duration: 0.45, ease: EASE }}
                    >
                      <span className="text-[14px] text-[#5B6270]">{k}</span>
                      <span
                        className="font-mono text-[15px] font-medium text-[#2a2a33]"
                        style={{ fontFeatureSettings: "'tnum' 1" }}
                      >
                        {v}
                      </span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Step 7 — approve */}
            {step === 6 && (
              <motion.div
                key="s6"
                {...panelStep}
                className="flex min-h-[380px] flex-col items-center justify-center gap-7"
              >
                <div className="text-center">
                  <div className="text-[15px] text-[#5B6270]">
                    One signature covers all 247 payments
                  </div>
                  <div className="mt-1 font-mono text-[20px] font-medium text-[#2a2a33]">
                    184,250.00 MON · 247 recipients
                  </div>
                </div>
                <motion.div
                  className="relative rounded-2xl px-10 py-4 text-[18px] font-medium text-white"
                  style={{
                    background: lt > 1.6 ? "#1B8A5A" : "#6D5EF7",
                    boxShadow: "0 10px 28px rgba(109,94,247,0.4)",
                    transition: "background 0.4s",
                  }}
                  animate={{ scale: clicking ? 0.96 : 1 }}
                >
                  {lt > 1.6 ? "Approved ✓" : "Approve distribution"}
                </motion.div>
                {lt > 1.9 && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-[14px] text-[#1B8A5A]"
                  >
                    Scheduled. Distro takes it from here.
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      <Cursor x={cursorSpots[step].x + 380} y={cursorSpots[step].y} click={clicking} />
    </div>
  );
}

const panelStep = {
  initial: { opacity: 0, y: 26, filter: "blur(6px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -20, filter: "blur(6px)" },
  transition: { duration: 0.55, ease: EASE },
} as const;

function PanelHeading({ step, title }: { step: string; title: string }) {
  return (
    <div>
      <div className="text-[13px] font-medium text-[#5646D6]">{step}</div>
      <div className="mt-1 text-[30px] font-semibold tracking-[-0.02em] text-[#2a2a33]">
        {title}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 5 — Execution (49–63)                                         */
/* ------------------------------------------------------------------ */

function SceneExecution({ t }: { t: number }) {
  const n = Math.round(247 * easeInOut(seg(t, 1.4, 9.2)));
  const done = n >= 247;
  const visible = 8;
  return (
    <div
      className="absolute inset-0"
      style={{ background: "linear-gradient(180deg,#ffffff 0%,#f4f1ff 100%)" }}
    >
      <motion.div
        className="pt-[54px]"
        initial={{ opacity: 0, y: 34 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: EASE }}
      >
        <AppFrame active="Distributions">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[24px] font-semibold tracking-[-0.02em] text-[#2a2a33]">
                Monthly Contributor Payroll
              </div>
              <div className="mt-1 text-[14px] text-[#5B6270]">Executing onchain · Monad</div>
            </div>
            <AnimatePresence mode="wait">
              <motion.div
                key={done ? "done" : "run"}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
              >
                {done ? (
                  <StatusPill tone="completed">Completed</StatusPill>
                ) : (
                  <StatusPill tone="executing">Executing</StatusPill>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Progress */}
          <div
            className="mt-7 rounded-2xl border border-[#E8E4F7] bg-white px-7 py-5"
            style={{ boxShadow: SOFT_SHADOW }}
          >
            <div className="flex items-end justify-between">
              <div
                className="font-mono text-[40px] leading-none font-semibold tracking-[-0.02em]"
                style={{ color: done ? "#1B8A5A" : "#2a2a33", fontFeatureSettings: "'tnum' 1" }}
              >
                {n}
                <span className="text-[22px] font-medium text-[#5B6270]">/247</span>
              </div>
              <div className="text-[13.5px] text-[#5B6270]">
                {done ? "All payments confirmed onchain" : "payments confirmed"}
              </div>
            </div>
            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[#F4F1FF]">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${(n / 247) * 100}%`,
                  background: done ? "#1B8A5A" : "linear-gradient(90deg,#6D5EF7,#8B7CFF)",
                  transition: "background 0.6s",
                }}
              />
            </div>
          </div>

          {/* Recipient rows */}
          <div
            className="mt-5 overflow-hidden rounded-2xl border border-[#E8E4F7] bg-white"
            style={{ boxShadow: SOFT_SHADOW }}
          >
            {Array.from({ length: visible }).map((_, i) => {
              const rowDone = n > (i + 1) * (247 / (visible + 1));
              return (
                <div
                  key={i}
                  className="flex items-center gap-5 border-b border-[#F4F1FF] px-7 py-[13px] last:border-0"
                >
                  <div className="w-[180px] font-mono text-[13.5px] text-[#2a2a33]">
                    {addr(i + 3)}
                  </div>
                  <div
                    className="w-[130px] font-mono text-[13.5px] text-[#2a2a33]"
                    style={{ fontFeatureSettings: "'tnum' 1" }}
                  >
                    {AMOUNTS[i % AMOUNTS.length]} MON
                  </div>
                  <div className="flex-1 font-mono text-[12.5px] text-[#5646D6]">
                    <AnimatePresence>
                      {rowDone && (
                        <motion.span
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.4 }}
                        >
                          {txHash(i)}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>
                  <div className="flex w-[30px] justify-end">
                    <AnimatePresence mode="wait">
                      {rowDone ? (
                        <motion.div
                          key="c"
                          initial={{ scale: 0.3, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ type: "spring", stiffness: 400, damping: 20 }}
                        >
                          <Check size={20} />
                        </motion.div>
                      ) : (
                        <motion.div
                          key="s"
                          exit={{ opacity: 0 }}
                          className="size-[18px] animate-spin rounded-full border-2 border-[#EFEAFF] border-t-[#6D5EF7]"
                        />
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              );
            })}
            <div className="bg-[#FAF9FF] px-7 py-2.5 text-center text-[12.5px] text-[#5B6270]">
              + 239 more recipients
            </div>
          </div>
        </AppFrame>
      </motion.div>

      <Fade show={t > 10.6} y={22} blur className="absolute inset-x-0 bottom-[46px] text-center">
        <div className="text-[38px] font-semibold tracking-[-0.03em] text-[#2a2a33]">
          Every payment tracked.{" "}
          <span className="text-[#5646D6]">Every transaction verifiable.</span>
        </div>
      </Fade>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 6 — Why it matters (63–75)                                    */
/* ------------------------------------------------------------------ */

const USE_CASES = [
  { label: "Community Rewards", x: 330, y: 240 },
  { label: "Airdrops", x: 1370, y: 210 },
  { label: "Grants", x: 250, y: 610 },
  { label: "DAO Contributor Payments", x: 1330, y: 640 },
  { label: "Hackathon Prizes", x: 560, y: 830 },
  { label: "Monthly Payroll", x: 1130, y: 850 },
];

function SceneUseCases({ t }: { t: number }) {
  const cx = 960,
    cy = 505;
  return (
    <div
      className="absolute inset-0"
      style={{
        background:
          "radial-gradient(ellipse 60% 50% at 20% 20%, rgba(109,94,247,0.10) 0%, transparent 60%), radial-gradient(ellipse 55% 45% at 85% 30%, rgba(139,124,255,0.09) 0%, transparent 60%), radial-gradient(ellipse 70% 60% at 50% 90%, rgba(109,94,247,0.06) 0%, transparent 65%), #ffffff",
      }}
    >
      {/* connection lines */}
      <svg className="absolute inset-0" width="1920" height="1080" aria-hidden>
        {USE_CASES.map((u, i) => {
          const p = seg(t, 1.4 + i * 0.35, 2.6 + i * 0.35);
          const tx = u.x + 110,
            ty = u.y + 34;
          return (
            <line
              key={u.label}
              x1={cx}
              y1={cy}
              x2={cx + (tx - cx) * easeOut(p)}
              y2={cy + (ty - cy) * easeOut(p)}
              stroke="rgba(109,94,247,0.28)"
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />
          );
        })}
      </svg>

      {/* nucleus — mini dashboard */}
      <Fade
        show={t > 0.4}
        y={26}
        d={1}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
      >
        <div
          className="w-[400px] rounded-3xl bg-white p-7"
          style={{ boxShadow: CARD_SHADOW, border: "1px solid #E8E4F7" }}
        >
          <div className="flex items-center gap-2.5">
            <DistroMark size={30} />
            <span className="text-[16px] font-semibold text-[#2a2a33]">Distro</span>
            <span className="ml-auto">
              <StatusPill tone="completed">Completed</StatusPill>
            </span>
          </div>
          <div className="mt-5 flex items-center justify-between rounded-2xl bg-[#FAF9FF] px-5 py-3.5">
            <span className="text-[13.5px] text-[#5B6270]">247 payments</span>
            <span className="font-mono text-[14px] font-medium text-[#2a2a33]">one approval</span>
          </div>
        </div>
      </Fade>

      {/* floating use-case cards */}
      {USE_CASES.map((u, i) => (
        <Fade
          key={u.label}
          show={t > 1.6 + i * 0.35}
          y={30}
          d={0.9}
          className="absolute"
          style={{ left: u.x, top: u.y }}
        >
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{
              duration: 5 + i * 0.6,
              repeat: Infinity,
              ease: "easeInOut",
              delay: i * 0.4,
            }}
            className="rounded-2xl px-7 py-4 text-[17px] font-medium text-[#2a2a33]"
            style={{
              background: "rgba(255,255,255,0.62)",
              backdropFilter: "blur(20px)",
              border: "1px solid rgba(109,94,247,0.16)",
              boxShadow: SOFT_SHADOW,
            }}
          >
            {u.label}
          </motion.div>
        </Fade>
      ))}

      <Fade show={t > 5.6} y={22} blur className="absolute inset-x-0 bottom-[60px] text-center">
        <div className="text-[40px] font-semibold tracking-[-0.03em] text-[#2a2a33]">
          Built for the teams moving value onchain.
        </div>
      </Fade>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 7 — Why Monad (75–83)                                         */
/* ------------------------------------------------------------------ */

function SceneMonad({ t }: { t: number }) {
  const lines = ["Fast finality", "Low fees", "High throughput"];
  return (
    <div className="absolute inset-0 bg-white">
      {/* dimmed dashboard backdrop */}
      <div className="absolute inset-0 scale-[1.04] opacity-[0.16] blur-[3px]">
        <div className="pt-[54px]">
          <AppFrame>
            <div className="text-[24px] font-semibold text-[#2a2a33]">
              Monthly Contributor Payroll
            </div>
            <div className="mt-6 h-2.5 w-full rounded-full bg-[#6D5EF7]" />
          </AppFrame>
        </div>
      </div>
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(255,255,255,0.92) 30%, rgba(244,241,255,0.95) 100%)",
        }}
      />
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          {lines.map((l, i) => (
            <Fade key={l} show={t > 0.8 + i * 1.35} y={18} blur d={0.9}>
              <div className="text-[46px] font-semibold tracking-[-0.03em] text-[#2a2a33]">{l}</div>
            </Fade>
          ))}
          <Fade show={t > 5.4} y={20} blur d={1}>
            <div
              className="mt-4 flex items-center gap-3 rounded-full bg-white px-7 py-3.5"
              style={{ boxShadow: SOFT_SHADOW, border: "1px solid #E8E4F7" }}
            >
              <MonadMark size={24} />
              <span className="text-[22px] font-medium tracking-[-0.01em] text-[#5646D6]">
                Built on Monad
              </span>
            </div>
          </Fade>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 8 — Closing (83–92)                                           */
/* ------------------------------------------------------------------ */

function SceneClosing({ t }: { t: number }) {
  const fade = seg(t, 7.6, 9);
  return (
    <div className="absolute inset-0 bg-white">
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-8 text-center">
        <Fade show={t > 0.5} y={0} d={1.4}>
          <motion.div
            className="relative"
            initial={{ scale: 0.85 }}
            animate={{ scale: 1 }}
            transition={{ duration: 1.6, ease: EASE }}
          >
            <div
              className="absolute top-1/2 left-1/2 size-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                background: "radial-gradient(circle, rgba(139,124,255,0.22) 0%, transparent 65%)",
              }}
            />
            <DistroMark size={96} />
          </motion.div>
        </Fade>
        <Fade show={t > 1.6} y={20} blur d={1}>
          <div className="max-w-[1100px] text-[54px] leading-[1.1] font-semibold tracking-[-0.035em] text-[#2a2a33]">
            One Distribution. Hundreds of Payments.{" "}
            <span className="text-[#5646D6]">One Approval.</span>
          </div>
        </Fade>
        <Fade show={t > 3.8} y={16} d={1}>
          <div className="text-[40px] font-semibold tracking-[-0.03em] text-[#2a2a33]">Distro</div>
          <div className="mt-2 text-[19px] font-medium text-[#5B6270]">
            Onchain Distribution Engine
          </div>
        </Fade>
        <Fade show={t > 5.2} y={10} d={1} className="absolute bottom-[64px]">
          <div className="flex items-center gap-2 text-[15px] text-[#5B6270]">
            <MonadMark size={16} /> Built on Monad
          </div>
        </Fade>
      </div>
      {/* final fade to white */}
      <div className="pointer-events-none absolute inset-0 bg-white" style={{ opacity: fade }} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Player                                                              */
/* ------------------------------------------------------------------ */

// Sound cue sheet: absolute film time → sound
const CUES: { at: number; s: "click" | "chime" | "tick" | "whoosh" }[] = [
  { at: 10.0, s: "whoosh" },
  { at: 17.0, s: "whoosh" },
  { at: 27 + STEP_TIMES[0] + 0.9, s: "click" },
  { at: 27 + STEP_TIMES[2] + 2.4, s: "click" },
  { at: 27 + STEP_TIMES[3] + 1.6, s: "click" },
  { at: 27 + STEP_TIMES[4] + 1.9, s: "click" },
  { at: 27 + STEP_TIMES[6] + 1.4, s: "click" },
  { at: 27 + STEP_TIMES[6] + 1.7, s: "chime" },
  { at: 49 + 2.5, s: "tick" },
  { at: 49 + 3.6, s: "tick" },
  { at: 49 + 4.7, s: "tick" },
  { at: 49 + 5.8, s: "tick" },
  { at: 49 + 6.9, s: "tick" },
  { at: 49 + 8.0, s: "tick" },
  { at: 49 + 9.3, s: "chime" },
  { at: 83 + 0.6, s: "chime" },
];

export function FilmPlayer() {
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [muted, setMuted] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  const tRef = useRef(0);
  const lastFrame = useRef<number | null>(null);
  const audioRef = useRef<FilmAudio | null>(null);
  const sceneRef = useRef(0);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scene = sceneIndexAt(t);
  const local = t - SCENES[scene].start;

  // Master clock
  useEffect(() => {
    if (!playing) {
      lastFrame.current = null;
      return;
    }
    let raf: number;
    const loop = (now: number) => {
      if (lastFrame.current !== null) {
        const dt = (now - lastFrame.current) / 1000;
        const prev = tRef.current;
        const next = Math.min(prev + dt, TOTAL);
        tRef.current = next;
        // sound cues
        for (const c of CUES) {
          if (prev < c.at && next >= c.at) audioRef.current?.[c.s]();
        }
        // pad chord per scene
        const si = sceneIndexAt(next);
        if (si !== sceneRef.current) {
          sceneRef.current = si;
          audioRef.current?.setScene(si);
        }
        setT(next);
        if (next >= TOTAL) {
          setPlaying(false);
          setControlsVisible(true);
        }
      }
      lastFrame.current = now;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const begin = useCallback(() => {
    if (!audioRef.current) audioRef.current = createAudio();
    audioRef.current.start();
    audioRef.current.setMuted(muted);
    setStarted(true);
    setPlaying(true);
    scheduleHide();
  }, [muted]);

  const seekTo = (time: number) => {
    tRef.current = time;
    setT(time);
    sceneRef.current = sceneIndexAt(time);
    audioRef.current?.setScene(sceneRef.current);
  };

  const scheduleHide = () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setControlsVisible(false), 2600);
  };
  const poke = () => {
    setControlsVisible(true);
    scheduleHide();
  };

  useEffect(
    () => () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    },
    [],
  );

  // Keyboard: space play/pause · 1-8 jump to scene · arrows ±5s · M mute · R restart
  useEffect(() => {
    if (!started) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " ") {
        e.preventDefault();
        setPlaying((p) => {
          if (p) audioRef.current?.suspend();
          else audioRef.current?.resume();
          return !p;
        });
      } else if (e.key >= "1" && e.key <= "8") {
        seekTo(SCENES[Number(e.key) - 1].start);
      } else if (e.key === "ArrowRight") {
        seekTo(Math.min(tRef.current + 5, TOTAL));
      } else if (e.key === "ArrowLeft") {
        seekTo(Math.max(tRef.current - 5, 0));
      } else if (e.key.toLowerCase() === "m") {
        setMuted((m) => {
          audioRef.current?.setMuted(!m);
          return !m;
        });
      } else if (e.key.toLowerCase() === "r") {
        seekTo(0);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started]);

  // Stage scaling
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const onResize = () => setScale(Math.min(window.innerWidth / 1920, window.innerHeight / 1080));
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const sceneEl = useMemo(() => {
    switch (scene) {
      case 0:
        return <SceneProblem t={local} />;
      case 1:
        return <SceneInsight t={local} />;
      case 2:
        return <SceneReveal t={local} />;
      case 3:
        return <SceneWorkflow t={local} />;
      case 4:
        return <SceneExecution t={local} />;
      case 5:
        return <SceneUseCases t={local} />;
      case 6:
        return <SceneMonad t={local} />;
      default:
        return <SceneClosing t={local} />;
    }
  }, [scene, local]);

  const mm = Math.floor(t / 60);
  const ss = String(Math.floor(t % 60)).padStart(2, "0");

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-white font-sans select-none"
      onMouseMove={started ? poke : undefined}
    >
      {/* Stage */}
      <div
        className="absolute top-1/2 left-1/2"
        style={{
          width: 1920,
          height: 1080,
          transform: `translate(-50%, -50%) scale(${scale})`,
        }}
      >
        {started ? (
          <AnimatePresence mode="popLayout">
            <motion.div
              key={scene}
              className="absolute inset-0"
              initial={{ opacity: 0, scale: 1.015 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.995 }}
              transition={{ duration: 0.8, ease: EASE }}
            >
              {sceneEl}
            </motion.div>
          </AnimatePresence>
        ) : (
          /* Poster */
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-9"
            style={{ background: "linear-gradient(180deg,#ffffff 0%,#f4f1ff 100%)" }}
          >
            <DistroMark size={76} />
            <div className="text-center">
              <div className="text-[58px] font-semibold tracking-[-0.035em] text-[#2a2a33]">
                The Distro launch film
              </div>
              <div className="mt-3 text-[19px] text-[#5B6270]">
                1:32 · sound on · record full-screen for the 16:9 master
              </div>
            </div>
            <button
              onClick={begin}
              className="flex items-center gap-3 rounded-2xl bg-[#6D5EF7] px-9 py-4 text-[18px] font-medium text-white transition-transform hover:scale-[1.03]"
              style={{ boxShadow: "0 12px 32px rgba(109,94,247,0.4)" }}
            >
              <svg width="16" height="18" viewBox="0 0 16 18" fill="none" aria-hidden>
                <path
                  d="M1.5 2.2v13.6c0 1 1.1 1.6 1.9 1.1l11-6.8c.8-.5.8-1.7 0-2.2l-11-6.8c-.8-.5-1.9.1-1.9 1.1Z"
                  fill="#fff"
                />
              </svg>
              Play film
            </button>
            <button
              onClick={() => document.documentElement.requestFullscreen?.()}
              className="text-[14px] font-medium text-[#5646D6] underline-offset-4 hover:underline"
            >
              Enter full-screen first
            </button>
          </div>
        )}
      </div>

      {/* Controls */}
      {started && (
        <div
          className="absolute inset-x-0 bottom-0 z-50 transition-opacity duration-500"
          style={{
            opacity: controlsVisible ? 1 : 0,
            pointerEvents: controlsVisible ? "auto" : "none",
          }}
        >
          <div
            className="mx-auto mb-5 flex w-[720px] flex-col gap-2 rounded-2xl bg-white/85 px-5 py-3 backdrop-blur-xl"
            style={{ boxShadow: CARD_SHADOW, border: "1px solid #E8E4F7" }}
          >
            {/* scrub bar */}
            <div
              className="group relative h-5 cursor-pointer"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                seekTo(((e.clientX - r.left) / r.width) * TOTAL);
              }}
            >
              <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[#F4F1FF]">
                <div
                  className="h-full rounded-full bg-[#6D5EF7]"
                  style={{ width: `${(t / TOTAL) * 100}%` }}
                />
              </div>
              {SCENES.map((s) => (
                <div
                  key={s.start}
                  className="absolute top-1/2 size-[7px] -translate-y-1/2 rounded-full border border-white bg-[#C9C0F5]"
                  style={{ left: `${(s.start / TOTAL) * 100}%` }}
                  title={s.name}
                />
              ))}
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  if (t >= TOTAL) seekTo(0);
                  setPlaying((p) => {
                    if (p) audioRef.current?.suspend();
                    else audioRef.current?.resume();
                    return !p;
                  });
                }}
                className="rounded-xl bg-[#6D5EF7] px-4 py-1.5 text-[13px] font-medium text-white"
              >
                {playing ? "Pause" : t >= TOTAL ? "Replay" : "Play"}
              </button>
              <button
                onClick={() => seekTo(0)}
                className="text-[13px] font-medium text-[#5B6270] hover:text-[#2a2a33]"
              >
                Restart
              </button>
              <button
                onClick={() => {
                  setMuted((m) => {
                    audioRef.current?.setMuted(!m);
                    return !m;
                  });
                }}
                className="text-[13px] font-medium text-[#5B6270] hover:text-[#2a2a33]"
              >
                {muted ? "Unmute" : "Mute"}
              </button>
              <span className="text-[13px] font-medium text-[#5646D6]">{SCENES[scene].name}</span>
              <span
                className="ml-auto font-mono text-[13px] text-[#5B6270]"
                style={{ fontFeatureSettings: "'tnum' 1" }}
              >
                {mm}:{ss} / 1:32
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
