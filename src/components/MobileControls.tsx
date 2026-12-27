import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowUp, Hand, Zap } from 'lucide-react';
import type { DuckDetectiveEngine } from '../game/engine';
import { useGameStore } from '../store/gameStore';

interface MobileControlsProps {
  engineRef: React.RefObject<DuckDetectiveEngine | null>;
}

const STICK_RADIUS = 44;

function useIsTouchOrCompact(): boolean {
  const [show, setShow] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth <= 900
    );
  });

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => {
      setShow(mq.matches || navigator.maxTouchPoints > 0 || window.innerWidth <= 900);
    };
    update();
    window.addEventListener('resize', update);
    mq.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('resize', update);
      mq.removeEventListener?.('change', update);
    };
  }, []);

  return show;
}

export function MobileControls({ engineRef }: MobileControlsProps) {
  const { t } = useTranslation();
  const visible = useIsTouchOrCompact();
  const nearbyPrompt = useGameStore((s) => s.nearbyPrompt);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [runActive, setRunActive] = useState(false);
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      engineRef.current?.setTouchMove(0, 0);
      engineRef.current?.setTouchRun(false);
    };
  }, [engineRef]);

  if (!visible) return null;

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > STICK_RADIUS) {
      dx = (dx / dist) * STICK_RADIUS;
      dy = (dy / dist) * STICK_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    // Screen up (-dy) maps to forward (+z)
    engineRef.current?.setTouchMove(dx / STICK_RADIUS, -dy / STICK_RADIUS);
  };

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (pointerIdRef.current !== null) return;
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const handleStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    engineRef.current?.setTouchMove(0, 0);
  };

  const toggleRun = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const next = !runActive;
    setRunActive(next);
    engineRef.current?.setTouchRun(next);
  };

  const handleJump = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    engineRef.current?.triggerJump();
  };

  const handleInteract = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    engineRef.current?.triggerInteract();
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-5 pb-6 sm:px-7 sm:pb-7">
      {/* Left Virtual Thumbstick */}
      <div
        ref={baseRef}
        data-testid="mobile-joystick"
        aria-label={t('hud.touchMove')}
        role="application"
        onPointerDown={handleStickDown}
        onPointerMove={handleStickMove}
        onPointerUp={handleStickUp}
        onPointerCancel={handleStickUp}
        className="pointer-events-auto relative flex h-28 w-28 touch-none select-none items-center justify-center rounded-full border-2 border-amber-200/45 bg-[#231811]/70 shadow-[0_6px_22px_rgba(0,0,0,0.45)]"
      >
        {/* Subtle cardinal direction pips */}
        <span className="pointer-events-none absolute top-2.5 h-1.5 w-1.5 rounded-full bg-amber-200/45" />
        <span className="pointer-events-none absolute bottom-2.5 h-1.5 w-1.5 rounded-full bg-amber-200/45" />
        <span className="pointer-events-none absolute left-2.5 h-1.5 w-1.5 rounded-full bg-amber-200/45" />
        <span className="pointer-events-none absolute right-2.5 h-1.5 w-1.5 rounded-full bg-amber-200/45" />

        {/* Brass Thumb Knob */}
        <div
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
          className="pointer-events-none flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#f4cb66] bg-[#c98422]/95 shadow-[0_4px_12px_rgba(0,0,0,0.5)]"
        >
          <span className="h-4 w-4 rounded-full border border-[#543211]/60 bg-[#f7d881]/70" />
        </div>
      </div>

      {/* Right Action Buttons: Run, Jump, Interact */}
      <div className="pointer-events-auto flex items-end gap-3 touch-none select-none">
        <div className="flex flex-col items-center gap-2.5">
          <button
            type="button"
            data-testid="mobile-run-btn"
            aria-label={t('hud.touchRun')}
            aria-pressed={runActive}
            onPointerDown={toggleRun}
            className={`flex h-12 w-12 cursor-pointer flex-col items-center justify-center rounded-full border-2 shadow-lg transition active:scale-95 ${
              runActive
                ? 'border-[#f4cb66] bg-[#d1871f] text-[#1f130a]'
                : 'border-amber-200/40 bg-[#231811]/75 text-amber-100'
            }`}
          >
            <Zap className="h-4 w-4" aria-hidden="true" />
            <span className="text-[10px] font-bold leading-none">{t('hud.touchRun')}</span>
          </button>

          <button
            type="button"
            data-testid="mobile-jump-btn"
            aria-label={t('hud.touchJump')}
            onPointerDown={handleJump}
            className="flex h-14 w-14 cursor-pointer flex-col items-center justify-center rounded-full border-2 border-amber-200/45 bg-[#231811]/80 text-amber-50 shadow-lg transition active:scale-95 active:bg-[#3a281c]"
          >
            <ArrowUp className="h-5 w-5 text-amber-300" aria-hidden="true" />
            <span className="text-[10px] font-semibold leading-none">{t('hud.touchJump')}</span>
          </button>
        </div>

        <button
          type="button"
          data-testid="mobile-interact-btn"
          aria-label={t('hud.touchInteract')}
          onPointerDown={handleInteract}
          className={`flex h-18 w-18 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full border-2 shadow-[0_6px_22px_rgba(0,0,0,0.45)] transition active:scale-95 ${
            nearbyPrompt
              ? 'border-[#ffe184] bg-[#d98c1e] text-[#1f130a] ring-4 ring-[#f4cb66]/35'
              : 'border-amber-200/45 bg-[#2d1f16]/85 text-amber-100'
          }`}
        >
          <Hand className="h-6 w-6" aria-hidden="true" />
          <span className="text-[11px] font-bold leading-none">{t('hud.touchInteract')}</span>
        </button>
      </div>
    </div>
  );
}
