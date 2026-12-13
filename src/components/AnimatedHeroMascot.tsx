import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { MascotImage } from "./BrandMark";

interface AnimatedHeroMascotProps {
  src: string;
  alt: string;
  interactLabel: string;
  celebrateTrigger?: number;
}

interface BurstParticle {
  id: number;
  kind: "heart" | "sparkle";
  left: string;
  top: string;
  dx: string;
  dy: string;
  rot: string;
  color: string;
  size: number;
  delayMs: number;
}

const BURST_PRESETS: Array<Omit<BurstParticle, "id">> = [
  {
    kind: "heart",
    left: "18%",
    top: "24%",
    dx: "-22px",
    dy: "-52px",
    rot: "-16deg",
    color: "#FF7E9D",
    size: 16,
    delayMs: 0,
  },
  {
    kind: "sparkle",
    left: "84%",
    top: "22%",
    dx: "20px",
    dy: "-48px",
    rot: "22deg",
    color: "#FFD166",
    size: 15,
    delayMs: 40,
  },
  {
    kind: "heart",
    left: "52%",
    top: "12%",
    dx: "6px",
    dy: "-58px",
    rot: "12deg",
    color: "#FF5C8A",
    size: 18,
    delayMs: 70,
  },
  {
    kind: "sparkle",
    left: "12%",
    top: "52%",
    dx: "-24px",
    dy: "-38px",
    rot: "-24deg",
    color: "#5AA9FF",
    size: 13,
    delayMs: 90,
  },
  {
    kind: "heart",
    left: "88%",
    top: "48%",
    dx: "22px",
    dy: "-40px",
    rot: "18deg",
    color: "#FFA6BE",
    size: 14,
    delayMs: 110,
  },
  {
    kind: "sparkle",
    left: "36%",
    top: "14%",
    dx: "-10px",
    dy: "-54px",
    rot: "-14deg",
    color: "#43C6A8",
    size: 13,
    delayMs: 130,
  },
];

function HeartSvg({ size, color }: { size: number; color: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color}
      aria-hidden="true"
    >
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  );
}

function SparkleSvg({ size, color }: { size: number; color: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color}
      aria-hidden="true"
    >
      <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
    </svg>
  );
}

export function AnimatedHeroMascot({
  src,
  alt,
  interactLabel,
  celebrateTrigger = 0,
}: AnimatedHeroMascotProps) {
  const [bouncing, setBouncing] = useState(false);
  const [bounceKey, setBounceKey] = useState(0);
  const [particles, setParticles] = useState<BurstParticle[]>([]);
  const bounceTimerRef = useRef<number | null>(null);
  const particleTimerRef = useRef<number | null>(null);
  const particleSeqRef = useRef(0);
  const prevCelebrateRef = useRef(celebrateTrigger);

  const triggerJumpAndHearts = useCallback(() => {
    setBouncing(true);
    setBounceKey((k) => k + 1);

    const baseId = ++particleSeqRef.current * 100;
    const nextBatch: BurstParticle[] = BURST_PRESETS.map((preset, index) => ({
      ...preset,
      id: baseId + index,
    }));
    setParticles(nextBatch);

    if (bounceTimerRef.current !== null) {
      window.clearTimeout(bounceTimerRef.current);
    }
    bounceTimerRef.current = window.setTimeout(() => {
      setBouncing(false);
    }, 760);

    if (particleTimerRef.current !== null) {
      window.clearTimeout(particleTimerRef.current);
    }
    particleTimerRef.current = window.setTimeout(() => {
      setParticles([]);
    }, 1150);
  }, []);

  // Trigger joyful bounce + hearts when a code is successfully claimed or submitted
  useEffect(() => {
    if (celebrateTrigger > prevCelebrateRef.current) {
      prevCelebrateRef.current = celebrateTrigger;
      triggerJumpAndHearts();
    }
  }, [celebrateTrigger, triggerJumpAndHearts]);

  useEffect(() => {
    return () => {
      if (bounceTimerRef.current !== null) {
        window.clearTimeout(bounceTimerRef.current);
      }
      if (particleTimerRef.current !== null) {
        window.clearTimeout(particleTimerRef.current);
      }
    };
  }, []);

  return (
    <div className="relative shrink-0 select-none">
      {/* 常駐柔和浮動小愛心與小星星裝飾 */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-2 -right-2 z-20 mascot-ambient-float drop-shadow-[0_4px_8px_rgba(255,126,157,0.38)]"
      >
        <HeartSvg size={18} color="#FF7E9D" />
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-1.5 -left-2 z-20 mascot-ambient-float-delayed drop-shadow-[0_4px_8px_rgba(255,209,102,0.45)]"
      >
        <SparkleSvg size={16} color="#FFCA52" />
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1.5 -right-1.5 z-20 mascot-ambient-float-delayed drop-shadow-[0_4px_8px_rgba(90,169,255,0.35)]"
      >
        <SparkleSvg size={13} color="#6AB4FF" />
      </span>

      {/* 點擊／慶祝時飄出的愛心與星星特效 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 overflow-visible"
      >
        {particles.map((p) => {
          const style: CSSProperties & Record<string, string> = {
            left: p.left,
            top: p.top,
            animationDelay: `${p.delayMs}ms`,
            "--dx": p.dx,
            "--dy": p.dy,
            "--rot": p.rot,
          };
          return (
            <span
              key={p.id}
              style={style}
              className="absolute mascot-particle drop-shadow-[0_3px_6px_rgba(255,126,157,0.3)]"
            >
              {p.kind === "heart" ? (
                <HeartSvg size={p.size} color={p.color} />
              ) : (
                <SparkleSvg size={p.size} color={p.color} />
              )}
            </span>
          );
        })}
      </div>

      {/* 可點擊互動的毛絨吉祥物主體 */}
      <button
        type="button"
        onClick={triggerJumpAndHearts}
        aria-label={interactLabel}
        title={interactLabel}
        className="group relative block p-2.5 rounded-[2rem] bg-gradient-to-br from-[#FFEBF2] via-[#FFF9F2] to-[#E9F5FF] border-2 border-white shadow-[0_14px_30px_-8px_rgba(240,126,162,0.28),inset_0_3px_6px_rgba(255,255,255,0.95)] cursor-pointer transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7E9D] focus-visible:ring-offset-2"
      >
        <div className="w-44 h-44 sm:w-48 sm:h-48 rounded-[1.5rem] bg-white overflow-hidden flex items-center justify-center">
          <div
            key={bouncing ? `bounce-${bounceKey}` : "idle"}
            className={bouncing ? "w-full h-full mascot-bounce" : "w-full h-full mascot-idle"}
          >
            <MascotImage
              src={src}
              alt={alt}
              className="w-full h-full rounded-[1.5rem]"
            />
          </div>
        </div>
      </button>
    </div>
  );
}
