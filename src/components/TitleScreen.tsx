import { useTranslation } from 'react-i18next';
import { Globe, Settings, Play, FolderOpen, BookOpen } from 'lucide-react';
import { SUPPORTED_LOCALES, type LocaleCode } from '../types/game';
import { useGameStore } from '../store/gameStore';

interface TitleScreenProps {
  onStart: () => void;
  onContinue: () => void;
  onOpenCases: () => void;
  onOpenSettings: () => void;
  hasSave: boolean;
}

export function TitleScreen({
  onStart,
  onContinue,
  onOpenCases,
  onOpenSettings,
  hasSave,
}: TitleScreenProps) {
  const { t } = useTranslation();
  const locale = useGameStore((s) => s.settings.locale);
  const setLocale = useGameStore((s) => s.setLocale);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* Subtle left-side scrim for crisp typography while leaving right 65% live 3D town unobstructed */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(24,16,11,0.82) 0%, rgba(24,16,11,0.52) 34%, rgba(24,16,11,0.0) 64%)',
        }}
      />

      {/* Top utility bar: Language selector + Settings icon */}
      <div className="relative z-10 flex items-center justify-end gap-3 px-6 pt-5">
        <label className="pointer-events-auto flex items-center gap-2 rounded-lg border border-amber-200/35 bg-[#241811]/90 px-3 py-1.5 text-sm text-amber-50 shadow-lg">
          <Globe className="h-4 w-4 text-amber-300" aria-hidden="true" />
          <span className="sr-only">{t('menu.language')}</span>
          <select
            aria-label={t('menu.language')}
            value={locale}
            onChange={(e) => void setLocale(e.target.value as LocaleCode)}
            className="cursor-pointer bg-transparent text-sm font-medium text-amber-50 focus:outline-none"
          >
            {SUPPORTED_LOCALES.map((loc) => (
              <option key={loc.code} value={loc.code} className="bg-[#241811] text-amber-50">
                {loc.nativeLabel}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label={t('menu.settings')}
          className="pointer-events-auto flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-amber-200/35 bg-[#241811]/90 text-amber-100 shadow-lg transition hover:bg-[#3a271c] focus-visible:outline-2 focus-visible:outline-amber-300"
        >
          <Settings className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Left-third Title Emblem & Actions */}
      <div className="relative z-10 flex max-w-lg flex-col items-start px-8 sm:px-14">
        {/* Custom SVG Detective Duck Emblem */}
        <svg
          viewBox="0 0 120 72"
          className="mb-3 h-16 w-28 drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)]"
          aria-hidden="true"
        >
          {/* Detective Hat */}
          <path d="M18 42 Q60 32 102 42 Q60 50 18 42 Z" fill="#5e3a20" stroke="#24150a" strokeWidth="2.5" />
          <path d="M36 39 L42 14 Q60 8 78 14 L84 39 Z" fill="#704728" stroke="#24150a" strokeWidth="2.5" />
          <path d="M38 33 Q60 28 82 33 L83 38 Q60 33 37 38 Z" fill="#a82d27" />
          {/* Duck Silhouette + Bill */}
          <circle cx="60" cy="54" r="14" fill="#f8c826" stroke="#24150a" strokeWidth="2.2" />
          <ellipse cx="75" cy="56" rx="10" ry="5" fill="#ee721a" stroke="#24150a" strokeWidth="2" />
          <circle cx="62" cy="51" r="2.8" fill="#18120e" />
          <circle cx="61" cy="50" r="1" fill="#ffffff" />
          {/* Magnifying glass */}
          <circle cx="28" cy="55" r="8" fill="#bde4f5" stroke="#d9a441" strokeWidth="3" />
          <line x1="34" y1="61" x2="42" y2="69" stroke="#3c2514" strokeWidth="3.5" strokeLinecap="round" />
        </svg>

        <h1 className="font-display text-4xl font-bold tracking-tight text-amber-50 drop-shadow-[0_3px_14px_rgba(0,0,0,0.55)] sm:text-6xl">
          {t('app.title')}
        </h1>
        <p className="mt-2 text-base font-medium text-amber-200/95 drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]">
          {t('app.subtitle')}
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:w-64">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="pointer-events-auto flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border-2 border-[#f4cb66] bg-[#d1871f] px-6 py-3 text-base font-bold text-[#1f130a] shadow-[0_8px_24px_rgba(0,0,0,0.42)] transition hover:bg-[#e19729] active:translate-y-px focus-visible:outline-2 focus-visible:outline-amber-200"
          >
            <Play className="h-5 w-5 fill-current" aria-hidden="true" />
            <span className="whitespace-nowrap">{t('menu.newGame')}</span>
          </button>

          {hasSave && (
            <button
              type="button"
              onClick={onContinue}
              className="pointer-events-auto flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-amber-200/45 bg-[#2a1d15]/92 px-6 py-2.5 text-sm font-semibold text-amber-50 shadow-lg transition hover:bg-[#3d2b20] focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              <FolderOpen className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span className="whitespace-nowrap">{t('menu.continue')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCases}
            className="pointer-events-auto flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-amber-200/35 bg-[#2a1d15]/88 px-6 py-2.5 text-sm font-semibold text-amber-100 shadow-lg transition hover:bg-[#3d2b20] focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <BookOpen className="h-4 w-4 text-amber-300" aria-hidden="true" />
            <span className="whitespace-nowrap">{t('menu.caseSelect')}</span>
          </button>
        </div>
      </div>

      {/* Bottom flat control hint */}
      <div
        className="relative z-10 px-6 pt-6 pb-4 text-center"
        style={{
          background: 'linear-gradient(0deg, rgba(20,13,9,0.72) 0%, rgba(20,13,9,0.0) 100%)',
        }}
      >
        <p className="text-xs font-medium tracking-wide text-amber-50 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
          {t('app.controlHint')}
        </p>
      </div>
    </div>
  );
}
