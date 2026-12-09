import React, {useEffect, useRef, useState} from 'react';
import {Pause, Play, RotateCcw} from 'lucide-react';
import type {CoffeeItem} from '../types/coffee.ts';

interface HeroVideoShowcaseProps {
  items: CoffeeItem[];
  onSelectCoffeeForVote: (coffeeId: number) => void;
}

const HERO_IMAGE_URL = '/src/assets/images/hero_espresso_bar_1796794175739.jpg';
const TOTAL_DURATION_SEC = 15;

interface ChapterMeta {
  index: number;
  label: string;
  startSec: number;
  caption: string;
}

const CHAPTERS: ChapterMeta[] = [
  {
    index: 0,
    label: '01. Browse Lineup',
    startSec: 0,
    caption: 'Compare single-origin tasting notes, roast profiles, and live tallies.',
  },
  {
    index: 1,
    label: '02. Cast Account Vote',
    startSec: 5,
    caption: 'One verified vote per coffee per account increments totals atomically.',
  },
  {
    index: 2,
    label: '03. Live Leader Sort',
    startSec: 10,
    caption: 'Rankings resort automatically and promote the top-voted roast.',
  },
];

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
}

export const HeroVideoShowcase: React.FC<HeroVideoShowcaseProps> = ({
  items,
  onSelectCoffeeForVote,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const heroImgRef = useRef<HTMLImageElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [selectedGalleryId, setSelectedGalleryId] = useState<number>(1);
  const [heroImgLoaded, setHeroImgLoaded] = useState(false);

  const elapsedRef = useRef(0);
  const isPlayingRef = useRef(true);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  // Preload hero espresso bar photo for canvas rendering
  useEffect(() => {
    const img = new Image();
    img.src = HERO_IMAGE_URL;
    img.onload = () => {
      heroImgRef.current = img;
      setHeroImgLoaded(true);
    };
  }, []);

  // Attach canvas stream to <video> element when captureStream is supported
  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) {
      return;
    }
    const canvasWithStream = canvas as HTMLCanvasElement & {
      captureStream?: (fps?: number) => MediaStream;
    };
    if (typeof canvasWithStream.captureStream === 'function') {
      try {
        const stream = canvasWithStream.captureStream(30);
        video.srcObject = stream;
        void video.play().catch(() => {
          // Canvas underneath remains visible if autoplay is restricted
        });
      } catch {
        // Fallback to direct canvas rendering
      }
    }
  }, []);

  // Animation loop for interactive demonstration video
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setIsPlaying(false);
      isPlayingRef.current = false;
    }

    let rafId = 0;
    let lastTs = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;

      if (isPlayingRef.current) {
        elapsedRef.current = (elapsedRef.current + dt) % TOTAL_DURATION_SEC;
        setElapsedSec(elapsedRef.current);
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const w = canvas.width;
        const h = canvas.height;
        const t = elapsedRef.current;

        // 1. Background: Hero espresso extraction photo with subtle Ken Burns zoom
        ctx.fillStyle = '#0A0908';
        ctx.fillRect(0, 0, w, h);

        if (heroImgRef.current) {
          const zoom = 1 + 0.06 * Math.sin((t / TOTAL_DURATION_SEC) * Math.PI);
          const drawW = w * zoom;
          const drawH = h * zoom;
          const dx = (w - drawW) / 2;
          const dy = (h - drawH) / 2;
          ctx.save();
          ctx.globalAlpha = 0.48;
          ctx.drawImage(heroImgRef.current, dx, dy, drawW, drawH);
          ctx.restore();
        }

        // Contrast scrim gradient
        const scrim = ctx.createLinearGradient(0, 0, w, h);
        scrim.addColorStop(0, 'rgba(10, 9, 8, 0.86)');
        scrim.addColorStop(0.55, 'rgba(10, 9, 8, 0.62)');
        scrim.addColorStop(1, 'rgba(10, 9, 8, 0.90)');
        ctx.fillStyle = scrim;
        ctx.fillRect(0, 0, w, h);

        // 2. Embedded interactive app preview frame inside the video
        const panelX = 48;
        const panelY = 44;
        const panelW = w - 96;
        const panelH = h - 116;

        // Outer glass/dark card
        ctx.fillStyle = 'rgba(20, 18, 16, 0.88)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(panelX, panelY, panelW, panelH, 16);
        ctx.fill();
        ctx.stroke();

        // Top header inside demo frame
        ctx.fillStyle = '#A8A29E';
        ctx.font = '500 13px "JetBrains Mono", monospace';
        const stepLabel =
          t < 5 ? 'STEP 01 · BROWSE LINEUP' : t < 10 ? 'STEP 02 · POST /items/2/vote' : 'STEP 03 · LEADER PROMOTED';
        ctx.fillText(stepLabel, panelX + 24, panelY + 34);

        ctx.fillStyle = '#F59E0B';
        ctx.font = '500 13px "JetBrains Mono", monospace';
        const statusLabel = t < 5 ? 'GET /items -> 200 OK' : t < 10 ? 'SQL: votes = votes + 1' : 'SORT BY votes DESC';
        const statusMetrics = ctx.measureText(statusLabel);
        ctx.fillText(statusLabel, panelX + panelW - 24 - statusMetrics.width, panelY + 34);

        // Hairline divider
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.beginPath();
        ctx.moveTo(panelX + 24, panelY + 50);
        ctx.lineTo(panelX + panelW - 24, panelY + 50);
        ctx.stroke();

        // Simulated 3 leaderboard rows animating smoothly
        const voteProgress = t >= 6.2 ? easeOutCubic((t - 6.2) / 1.4) : 0;
        const swapProgress = t >= 10.2 ? easeOutCubic((t - 10.2) / 1.2) : 0;

        const ethiopiaVotes = 42;
        const colombiaVotes = Math.round(38 + voteProgress * 6); // 38 -> 44
        const guatemalaVotes = 34;

        const rowHeight = 68;
        const rowGap = 14;
        const baseRowsY = panelY + 72;

        const rows = [
          {
            id: 1,
            name: 'Ethiopian Yirgacheffe',
            meta: 'Light Roast · Bergamot, jasmine',
            votes: ethiopiaVotes,
            yIndex: swapProgress, // moves 0 -> 1
            isTarget: false,
            isWinner: swapProgress < 0.5,
          },
          {
            id: 2,
            name: 'Colombian Huila Espresso',
            meta: 'Medium Roast · Dark cacao, caramel',
            votes: colombiaVotes,
            yIndex: 1 - swapProgress, // moves 1 -> 0
            isTarget: true,
            isWinner: swapProgress >= 0.5,
          },
          {
            id: 3,
            name: 'Guatemala Antigua',
            meta: 'Medium-Light · Hazelnut, plum',
            votes: guatemalaVotes,
            yIndex: 2,
            isTarget: false,
            isWinner: false,
          },
        ];

        // Sort draw order so moving winner renders on top
        const orderedRows = [...rows].sort((a, b) => (a.isTarget ? 1 : 0) - (b.isTarget ? 1 : 0));

        for (const row of orderedRows) {
          const ry = baseRowsY + row.yIndex * (rowHeight + rowGap);
          const rx = panelX + 24;
          const rw = panelW - 48;

          ctx.fillStyle = row.isWinner ? 'rgba(245, 158, 11, 0.12)' : 'rgba(28, 25, 23, 0.85)';
          ctx.strokeStyle = row.isWinner ? 'rgba(245, 158, 11, 0.55)' : 'rgba(255, 255, 255, 0.08)';
          ctx.lineWidth = row.isWinner ? 1.5 : 1;
          ctx.beginPath();
          ctx.roundRect(rx, ry, rw, rowHeight, 10);
          ctx.fill();
          ctx.stroke();

          // Rank number
          ctx.fillStyle = row.isWinner ? '#FBBF24' : '#78716C';
          ctx.font = '600 15px "JetBrains Mono", monospace';
          const rankNum = row.yIndex < 0.5 ? '#1' : row.yIndex < 1.5 ? '#2' : '#3';
          ctx.fillText(rankNum, rx + 18, ry + 40);

          // Coffee name & meta
          ctx.fillStyle = '#F5F5F4';
          ctx.font = '600 17px "Outfit", sans-serif';
          ctx.fillText(row.name, rx + 56, ry + 31);

          ctx.fillStyle = '#A8A29E';
          ctx.font = '400 13px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(row.meta, rx + 56, ry + 51);

          // Vote count
          ctx.fillStyle = row.isWinner ? '#FBBF24' : '#E7E5E4';
          ctx.font = '600 20px "JetBrains Mono", monospace';
          const voteText = `${row.votes}`;
          ctx.fillText(voteText, rx + rw - 160, ry + 41);

          // Vote button inside video demo
          const btnX = rx + rw - 104;
          const btnY = ry + 17;
          const btnW = 86;
          const btnH = 34;

          const btnClicked = row.isTarget && t >= 6.0;
          ctx.fillStyle = btnClicked ? '#F59E0B' : 'rgba(255, 255, 255, 0.08)';
          ctx.beginPath();
          ctx.roundRect(btnX, btnY, btnW, btnH, 7);
          ctx.fill();

          ctx.fillStyle = btnClicked ? '#0A0908' : '#F5F5F4';
          ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
          const btnText = btnClicked ? 'Voted' : 'Vote +1';
          const btnTextW = ctx.measureText(btnText).width;
          ctx.fillText(btnText, btnX + (btnW - btnTextW) / 2, btnY + 22);

          // Ripple pulse on click around t = 6.0s
          if (row.isTarget && t >= 5.9 && t <= 7.1) {
            const p = (t - 5.9) / 1.2;
            ctx.strokeStyle = `rgba(245, 158, 11, ${1 - p})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(btnX + btnW / 2, btnY + btnH / 2, 16 + p * 28, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        // Animated pointer cursor during Step 2 (t = 4.6 -> 6.8)
        if (t >= 4.2 && t <= 7.5) {
          const moveT = easeOutCubic((t - 4.2) / 1.5);
          const startX = panelX + panelW - 220;
          const startY = panelY + 260;
          const targetX = panelX + panelW - 84;
          const targetY = baseRowsY + rowHeight + rowGap + 34;
          const cx = startX + (targetX - startX) * moveT;
          const cy = startY + (targetY - startY) * moveT;

          ctx.save();
          ctx.translate(cx, cy);
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#0A0908';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, 18);
          ctx.lineTo(5, 14);
          ctx.lineTo(10, 22);
          ctx.lineTo(13, 20);
          ctx.lineTo(8, 12);
          ctx.lineTo(14, 12);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const activeChapter =
    CHAPTERS.find((c, i) => {
      const nextStart = CHAPTERS[i + 1]?.startSec ?? TOTAL_DURATION_SEC + 1;
      return elapsedSec >= c.startSec && elapsedSec < nextStart;
    }) ?? CHAPTERS[0];

  const handleSeek = (sec: number) => {
    elapsedRef.current = sec;
    setElapsedSec(sec);
  };

  const galleryCoffees = items.slice(0, 4);
  const activeGalleryCoffee =
    galleryCoffees.find((c) => c.id === selectedGalleryId) ?? galleryCoffees[0];

  return (
    <div className="flex flex-col gap-4">
      {/* Main 16:9 Video Demonstration Frame */}
      <div className="relative overflow-hidden rounded-2xl border border-stone-800 bg-[#141210] shadow-2xl">
        <div className="relative aspect-video w-full overflow-hidden bg-[#0A0908]">
          {/* Immediate photographic backdrop before canvas/video hydrates */}
          {!heroImgLoaded && (
            <img
              src={HERO_IMAGE_URL}
              alt="Specialty espresso extraction at a dark minimalist coffee bar"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover opacity-50"
            />
          )}

          {/* Crisp procedural demonstration canvas */}
          <canvas
            ref={canvasRef}
            width={960}
            height={540}
            aria-label="Interactive video demonstration of browsing coffees, voting once per account, and live leaderboard updates"
            className="h-full w-full object-cover"
          />

          {/* Synchronized HTML5 video layer (active when MediaStream supported) */}
          <video
            ref={videoRef}
            muted
            playsInline
            loop
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0"
          />
        </div>

        {/* Video Controls & Chapter Bar */}
        <div className="border-t border-stone-800/90 bg-[#12100E] px-4 py-3">
          {/* Progress Scrubber */}
          <div className="mb-3 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsPlaying((prev) => !prev)}
              aria-label={isPlaying ? 'Pause walkthrough video' : 'Play walkthrough video'}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-stone-700 bg-stone-900 text-stone-100 transition-colors hover:border-amber-500/60 hover:text-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                handleSeek(0);
                setIsPlaying(true);
              }}
              aria-label="Restart walkthrough video"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-stone-800 bg-stone-900/70 text-stone-300 transition-colors hover:border-stone-700 hover:text-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <div className="relative flex-1">
              <input
                type="range"
                min={0}
                max={TOTAL_DURATION_SEC}
                step={0.1}
                value={elapsedSec}
                aria-label="Video demonstration timeline"
                onChange={(e) => handleSeek(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-stone-800 accent-amber-500"
              />
            </div>

            <span className="font-mono text-xs tabular-nums text-stone-400 shrink-0">
              0:{String(Math.floor(elapsedSec)).padStart(2, '0')} / 0:{TOTAL_DURATION_SEC}
            </span>
          </div>

          {/* Clickable Chapter Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {CHAPTERS.map((chapter) => {
                const isActive = activeChapter.index === chapter.index;
                return (
                  <button
                    key={chapter.index}
                    type="button"
                    onClick={() => {
                      handleSeek(chapter.startSec);
                      setIsPlaying(true);
                    }}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                      isActive
                        ? 'bg-amber-500/15 text-amber-400 border border-amber-500/40'
                        : 'text-stone-400 hover:text-stone-200 border border-transparent'
                    }`}
                  >
                    {chapter.label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-stone-400">{activeChapter.caption}</p>
          </div>
        </div>
      </div>

      {/* Photography Showcase Strip (4 studio roast shots) */}
      {galleryCoffees.length > 0 && (
        <div className="rounded-xl border border-stone-800/80 bg-[#12100E] p-3">
          <div className="grid grid-cols-4 gap-2.5">
            {galleryCoffees.map((coffee) => {
              const selected = activeGalleryCoffee?.id === coffee.id;
              return (
                <button
                  key={coffee.id}
                  type="button"
                  onClick={() => setSelectedGalleryId(coffee.id)}
                  className={`group relative overflow-hidden rounded-lg border text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    selected
                      ? 'border-amber-500/80 ring-1 ring-amber-500/40'
                      : 'border-stone-800 hover:border-stone-700'
                  }`}
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-stone-900">
                    <img
                      src={coffee.imageUrl}
                      alt={coffee.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="bg-gradient-to-t from-black/90 via-black/40 to-transparent px-2 py-1.5">
                    <p className="truncate text-[11px] font-medium text-stone-100">{coffee.name}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {activeGalleryCoffee && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-stone-800/80 pt-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2 text-stone-300">
                <span className="font-medium text-stone-100">{activeGalleryCoffee.name}</span>
                <span aria-hidden="true" className="text-stone-600">·</span>
                <span className="text-stone-400">{activeGalleryCoffee.origin}</span>
                <span aria-hidden="true" className="text-stone-600">·</span>
                <span className="text-stone-400">{activeGalleryCoffee.notes}</span>
              </div>
              <button
                type="button"
                onClick={() => onSelectCoffeeForVote(activeGalleryCoffee.id)}
                className="font-medium text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
              >
                Vote on this roast →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
