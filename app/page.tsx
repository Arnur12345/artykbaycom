"use client";

import { useEffect, useRef, useState } from "react";

const LETTERS: string[][] = [
  [
    "    _    ",
    "   / \\   ",
    "  / _ \\  ",
    " / ___ \\ ",
    "/_/   \\_\\",
  ],
  [
    " ____    ",
    "|  _ \\   ",
    "| |_) |  ",
    "|  _ <   ",
    "|_| \\_\\  ",
  ],
  [
    " _____   ",
    "|_   _|  ",
    "  | |    ",
    "  | |    ",
    "  |_|    ",
  ],
  [
    "__   __  ",
    "\\ \\ / /  ",
    " \\ V /   ",
    "  | |    ",
    "  |_|    ",
  ],
  [
    " _  __   ",
    "| |/ /   ",
    "| ' /    ",
    "| . \\    ",
    "|_|\\_\\   ",
  ],
  [
    " ____    ",
    "| __ )   ",
    "|  _ \\   ",
    "| |_) |  ",
    "|____/   ",
  ],
  [
    "    _    ",
    "   / \\   ",
    "  / _ \\  ",
    " / ___ \\ ",
    "/_/   \\_\\",
  ],
  [
    "__   __  ",
    "\\ \\ / /  ",
    " \\ V /   ",
    "  | |    ",
    "  |_|    ",
  ],
];

const SCRAMBLE_CHARS = "!@#$%&*+=<>?/|\\_-01:;.,^~";
const STAGGER = 130;
const SCRAMBLE_MS = 650;
const DECODE_END = (LETTERS.length - 1) * STAGGER + SCRAMBLE_MS;
const HOLD1_END = DECODE_END + 380;
const WAVE_END = HOLD1_END + 950;
const HOLD2_END = WAVE_END + 480;
const SETTLE_END = HOLD2_END + 780;

const HERO_CLASS =
  "whitespace-pre font-mono select-none text-[7px] leading-[1.05] sm:text-[11px] md:text-sm lg:text-base";
const HERO_TOP_PX = 80;

type Phase = "decode" | "hold1" | "wave" | "hold2" | "settle" | "done";

function hashSeed(a: number, b: number, c: number) {
  let h = 2166136261 ^ a;
  h = Math.imul(h, 16777619) ^ b;
  h = Math.imul(h, 16777619) ^ c;
  h = Math.imul(h, 16777619);
  return (h >>> 0) % 10_000;
}

function randChar(n: number) {
  return SCRAMBLE_CHARS[n % SCRAMBLE_CHARS.length];
}

function LetterGrid({
  elapsed,
  scramble,
}: {
  elapsed: number;
  scramble: boolean;
}) {
  return (
    <div className="flex">
      {LETTERS.map((letter, li) => {
        const revealStart = li * STAGGER;
        return (
          <div key={li}>
            {letter.map((line, ri) => {
              let row = "";
              for (let ci = 0; ci < line.length; ci++) {
                const ch = line[ci];
                if (ch === " ") {
                  row += " ";
                  continue;
                }
                if (!scramble) {
                  row += ch;
                  continue;
                }
                const seed = hashSeed(li, ri, ci);
                const revealAt =
                  revealStart + ((seed % 1000) / 1000) * SCRAMBLE_MS;
                row +=
                  elapsed < revealAt
                    ? randChar(Math.floor(elapsed / 40) + seed)
                    : ch;
              }
              return <div key={ri}>{row}</div>;
            })}
          </div>
        );
      })}
    </div>
  );
}

function LaunchOverlay({ onDone }: { onDone: () => void }) {
  const [elapsed, setElapsed] = useState(0);
  const doneRef = useRef(false);

  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    let alive = true;
    const loop = () => {
      if (!alive) return;
      const t = performance.now() - start;
      setElapsed(t);
      if (t >= SETTLE_END && !doneRef.current) {
        doneRef.current = true;
        onDone();
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
    };
  }, [onDone]);

  const phase: Phase =
    elapsed < DECODE_END
      ? "decode"
      : elapsed < HOLD1_END
        ? "hold1"
        : elapsed < WAVE_END
          ? "wave"
          : elapsed < HOLD2_END
            ? "hold2"
            : elapsed < SETTLE_END
              ? "settle"
              : "done";

  const wavePct =
    phase === "wave"
      ? Math.min(1, (elapsed - HOLD1_END) / (WAVE_END - HOLD1_END))
      : phase === "decode" || phase === "hold1"
        ? 0
        : 1;

  const settling = phase === "settle" || phase === "done";
  const showBlack = phase === "decode" || phase === "hold1" || phase === "wave";
  const showGreen = phase === "wave" || phase === "hold2" || phase === "settle";

  const statusLine =
    phase === "decode"
      ? "/ decoding identity"
      : phase === "hold1"
        ? "/ identity resolved"
        : phase === "wave"
          ? "/ reconstructing protocol"
          : phase === "hold2"
            ? "/ system online"
            : "/ booting portfolio";

  const pct =
    phase === "decode"
      ? Math.min(99, Math.floor((elapsed / DECODE_END) * 60))
      : phase === "hold1"
        ? 60
        : phase === "wave"
          ? 60 + Math.floor(wavePct * 35)
          : phase === "hold2"
            ? 95
            : 100;

  return (
    <>
      {/* white base */}
      <div
        className="fixed inset-0 z-40 pointer-events-none bg-white"
        style={{
          opacity: settling ? 0 : 1,
          transition: settling ? "opacity 620ms ease-out" : undefined,
        }}
      />

      {/* dark wipe, clipped by wave progress */}
      <div
        className="fixed inset-0 z-41 pointer-events-none"
        style={{
          background: "#0a0a0a",
          clipPath: `inset(0 0 ${(1 - wavePct) * 100}% 0)`,
          opacity: settling ? 0 : 1,
          transition: settling ? "opacity 620ms ease-out" : undefined,
        }}
      />

      {/* letters container with FLIP transition */}
      <div
        className="fixed z-50 pointer-events-none"
        style={{
          top: settling ? `${HERO_TOP_PX}px` : "50%",
          left: "50%",
          transform: settling
            ? "translate(-50%, 0)"
            : "translate(-50%, -50%)",
          transition:
            phase === "settle"
              ? "top 720ms cubic-bezier(.72,0,.22,1), transform 720ms cubic-bezier(.72,0,.22,1)"
              : undefined,
        }}
      >
        <div className="relative inline-block">
          <pre
            className={HERO_CLASS}
            style={{
              color: "black",
              visibility: showBlack ? "visible" : "hidden",
            }}
          >
            <LetterGrid elapsed={elapsed} scramble={phase === "decode"} />
          </pre>
          <div
            className="absolute top-0 left-0"
            style={{
              clipPath:
                phase === "wave"
                  ? `inset(0 0 ${(1 - wavePct) * 100}% 0)`
                  : undefined,
              visibility: showGreen ? "visible" : "hidden",
            }}
          >
            <pre className={HERO_CLASS} style={{ color: "#7ee787" }}>
              <LetterGrid elapsed={elapsed} scramble={false} />
            </pre>
          </div>
        </div>
      </div>

      {/* status line (hidden during settle) */}
      <div
        className="fixed left-1/2 z-50 pointer-events-none whitespace-nowrap text-[9px] sm:text-xs font-mono"
        style={{
          bottom: "10%",
          transform: "translateX(-50%)",
          color: phase === "decode" || phase === "hold1" ? "#6b6b6b" : "#7ee787",
          opacity: settling ? 0 : Math.min(1, elapsed / 300),
          transition: settling ? "opacity 400ms ease-out" : undefined,
          letterSpacing: "0.1em",
        }}
      >
        <span className="mr-3 sm:mr-4">{statusLine}</span>
        <span>{pct.toString().padStart(3, "0")}%</span>
      </div>
    </>
  );
}

const PROJECTS = [
  {
    id: "01",
    name: "ravenai",
    tag: "ai / productivity",
    blurb: "meeting notetaker → auto-tasks in Slack, Jira, Trello, Bitrix24.",
    url: "https://ravenai.site",
  },
  {
    id: "02",
    name: "Axel",
    tag: "systems / rust",
    blurb: "low-level project written in Rust.",
    url: "https://github.com/Arnur12345/Axel",
  },
  {
    id: "03",
    name: "CluelyOSS",
    tag: "open source",
    blurb: "open-source TypeScript project.",
    url: "https://github.com/Arnur12345/CluelyOSS",
  },
  {
    id: "04",
    name: "face-recognition",
    tag: "ml / vision",
    blurb: "realtime face recognition — SCRFD + ArcFace + ByteTrack.",
    url: "https://github.com/Arnur12345/face-recognition",
  },
];

const STACK: [string, number][] = [
  ["python", 0.92],
  ["typescript", 0.88],
  ["react", 0.85],
  ["fastapi", 0.82],
  ["rust", 0.6],
  ["docker", 0.78],
];

function bar(pct: number, width = 18) {
  const filled = Math.round(pct * width);
  return "█".repeat(filled) + "░".repeat(width - filled);
}

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return isMobile;
}

function Prompt({ cmd }: { cmd: string }) {
  return (
    <div className="flex flex-wrap gap-x-2 text-xs sm:text-sm">
      <span className="text-[#7ee787]">artykbay@web</span>
      <span className="text-[#6a737d]">~</span>
      <span className="text-[#7ee787]">$</span>
      <span className="text-[#e6edf3] break-all">{cmd}</span>
    </div>
  );
}

function Block({
  cmd,
  children,
}: {
  cmd: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-10">
      <Prompt cmd={cmd} />
      <div className="mt-2 text-sm leading-6 text-[#c9d1d9]">{children}</div>
    </section>
  );
}

function ScrambleText({ text }: { text: string }) {
  const [scrambled, setScrambled] = useState<string | null>(null);
  const timers = useRef<number[]>([]);

  const start = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    const duration = 320;
    const steps = 8;
    for (let i = 0; i < steps; i++) {
      const t = window.setTimeout(() => {
        const progress = (i + 1) / steps;
        const locked = Math.floor(text.length * progress);
        const out = Array.from(text)
          .map((ch, idx) => {
            if (idx < locked || ch === " " || ch === "-" || ch === "/") return ch;
            return randChar(
              Math.floor(performance.now() / 30) + idx * 13 + i * 7,
            );
          })
          .join("");
        setScrambled(out);
      }, (i * duration) / steps);
      timers.current.push(t);
    }
    const clear = window.setTimeout(() => setScrambled(null), duration + 20);
    timers.current.push(clear);
  };

  useEffect(() => {
    return () => {
      timers.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  return (
    <span
      onMouseEnter={start}
      className="cursor-default font-semibold text-[#e6edf3]"
    >
      {scrambled ?? text}
    </span>
  );
}

function StackList() {
  const isMobile = useIsMobile();
  const width = isMobile ? 10 : 18;
  return (
    <ul className="space-y-1">
      {STACK.map(([name, pct]) => (
        <li
          key={name}
          className="grid grid-cols-[6rem_1fr_2.75rem] items-center gap-x-2 sm:grid-cols-[8rem_1fr_3rem] sm:gap-x-3"
        >
          <span className="text-[#c9d1d9]">{name}</span>
          <span className="text-[#7ee787] text-[11px] sm:text-sm">
            {bar(pct, width)}
          </span>
          <span className="text-right text-[#8b949e]">
            {Math.round(pct * 100)}%
          </span>
        </li>
      ))}
    </ul>
  );
}

function Portfolio({ revealed }: { revealed: boolean }) {
  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-[#0a0a0a] text-[#c9d1d9] font-mono">
      <div
        className="w-full flex justify-center overflow-hidden px-2"
        style={{ paddingTop: `${HERO_TOP_PX}px` }}
      >
        <pre className={HERO_CLASS} style={{ color: "#7ee787" }}>
          <LetterGrid elapsed={0} scramble={false} />
        </pre>
      </div>

      <div
        className="mx-auto w-full max-w-3xl px-5 pb-24 pt-10 sm:px-6 sm:pt-12 transition-opacity"
        style={{
          opacity: revealed ? 1 : 0,
          transitionDuration: "700ms",
          transitionDelay: revealed ? "150ms" : "0ms",
        }}
      >
        <div className="mb-10 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-[#6a737d] sm:mb-12 sm:text-[11px]">
          <span className="text-[#7ee787]">[ ready ]</span>
          <span>software engineer :: portfolio v.1</span>
          <span className="hidden h-px flex-1 bg-[#1f2a20] sm:block" />
          <span>{new Date().getFullYear()}</span>
        </div>

        <Block cmd="whoami">
          <p className="max-w-xl">
            arnur artykbay. 17. researcher, ex-startuper, developer.
            school student who builds real things — from ai systems to
            low-level rust. based in kz, operating on the internet.
          </p>
          <p className="mt-2 text-[#8b949e]">
            finalist @ ISEF &apos;26 · participant @ IOAI Qualification &apos;26
          </p>
          <p className="mt-2 text-[#8b949e]">
            currently deep in: llm security &amp; alignment.
          </p>
        </Block>

        <Block cmd="ls -la projects/">
          <ul className="space-y-3 sm:space-y-1.5">
            {PROJECTS.map((p) => (
              <li key={p.id} className="sm:grid sm:grid-cols-[auto_auto_1fr_auto] sm:gap-x-4">
                <div className="flex items-center gap-2 sm:contents">
                  <span className="hidden text-[#6a737d] sm:inline">drwx------</span>
                  <span className="text-[#6a737d]">[{p.id}]</span>
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline-offset-4 hover:underline hover:text-[#7ee787] sm:hidden"
                  >
                    <ScrambleText text={p.name} />
                  </a>
                  <span className="ml-auto text-[10px] text-[#6a737d] sm:hidden">
                    {p.tag}
                  </span>
                </div>
                <div className="mt-0.5 sm:mt-0">
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden underline-offset-4 hover:underline hover:text-[#7ee787] sm:inline"
                  >
                    <ScrambleText text={p.name} />
                  </a>
                  <span className="text-[#8b949e] sm:ml-2">// {p.blurb}</span>
                </div>
                <span className="hidden text-[#6a737d] sm:inline">{p.tag}</span>
              </li>
            ))}
          </ul>
        </Block>

        <Block cmd="cat stack.txt">
          <StackList />
        </Block>

        <Block cmd="contact --list">
          <ul className="grid grid-cols-[4.5rem_1fr] gap-x-3 gap-y-1 break-all sm:grid-cols-[5rem_1fr]">
            <span className="text-[#6a737d]">email</span>
            <a
              href="mailto:arnurartyqbay@gmail.com"
              className="underline underline-offset-4 hover:text-[#7ee787]"
            >
              arnurartyqbay@gmail.com
            </a>
            <span className="text-[#6a737d]">github</span>
            <a
              href="https://github.com/Arnur12345"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 hover:text-[#7ee787]"
            >
              github.com/Arnur12345
            </a>
            <span className="text-[#6a737d]">x</span>
            <a
              href="https://x.com/arnurartykbay"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 hover:text-[#7ee787]"
            >
              x.com/arnurartykbay
            </a>
            <span className="text-[#6a737d]">insta</span>
            <a
              href="https://instagram.com/artyqbay_"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 hover:text-[#7ee787]"
            >
              @artyqbay_
            </a>
          </ul>
        </Block>

        <div className="flex items-center gap-2 text-sm">
          <span className="text-[#7ee787]">artykbay@web</span>
          <span className="text-[#6a737d]">~</span>
          <span className="text-[#7ee787]">$</span>
          <span aria-hidden className="blinking-cursor">
            █
          </span>
        </div>

        <footer className="mt-20 text-[10px] text-[#4a5058]">
          <pre className="whitespace-pre">{`// eof. built in a terminal state of mind.`}</pre>
        </footer>
      </div>
    </main>
  );
}

export default function Home() {
  const [introDone, setIntroDone] = useState(false);

  return (
    <>
      <Portfolio revealed={introDone} />
      {!introDone && <LaunchOverlay onDone={() => setIntroDone(true)} />}
    </>
  );
}
