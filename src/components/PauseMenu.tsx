import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Play, Settings, Save, Home, Globe, X } from 'lucide-react';
import { SUPPORTED_LOCALES, type LocaleCode, type QualityPreset } from '../types/game';
import { useGameStore } from '../store/gameStore';

interface PauseMenuProps {
  mode?: 'pause' | 'settingsOnly';
  onCloseSettings?: () => void;
}

export function PauseMenu({ mode = 'pause', onCloseSettings }: PauseMenuProps) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<'main' | 'settings' | 'save'>(mode === 'settingsOnly' ? 'settings' : 'main');

  const settings = useGameStore((s) => s.settings);
  const saveSlots = useGameStore((s) => s.saveSlots);
  const setPhase = useGameStore((s) => s.setPhase);
  const setLocale = useGameStore((s) => s.setLocale);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const saveToSlot = useGameStore((s) => s.saveToSlot);
  const loadFromSlot = useGameStore((s) => s.loadFromSlot);

  const handleClose = () => {
    if (mode === 'settingsOnly' && onCloseSettings) {
      onCloseSettings();
    } else {
      setPhase('playing');
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
      <div
        role="dialog"
        aria-label={mode === 'settingsOnly' ? t('settings.title') : t('hud.pause')}
        className="paper-panel animate-panel w-full max-w-lg rounded-xl p-5 sm:p-6"
      >
        <div className="flex items-center justify-between border-b border-[#6b4c30]/30 pb-3">
          <h2 className="font-display text-2xl font-bold text-[#231811]">
            {tab === 'settings'
              ? t('settings.title')
              : tab === 'save'
                ? t('save.title')
                : t('hud.pause')}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label={t('menu.close')}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#8a653f]/50 bg-[#fff9ec] text-[#3b281a] hover:bg-[#f2e2c2]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {mode === 'pause' && (
          <div className="mt-3 flex gap-1.5">
            {(['main', 'save', 'settings'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-bold transition ${
                  tab === k ? 'bg-[#2a1d15] text-amber-100' : 'bg-[#e6d7b9] text-[#3b281a] hover:bg-[#d8c49e]'
                }`}
              >
                {k === 'main' ? t('menu.resume') : k === 'save' ? t('menu.saveLoad') : t('menu.settings')}
              </button>
            ))}
          </div>
        )}

        {tab === 'main' && mode === 'pause' && (
          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => setPhase('playing')}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#f4cb66] bg-[#d1871f] py-2.5 text-sm font-bold text-[#1f130a] hover:bg-[#e19729]"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              {t('menu.resume')}
            </button>
            <button
              type="button"
              onClick={() => setTab('save')}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#8a653f]/50 bg-[#fff9ec] py-2.5 text-sm font-semibold text-[#231811] hover:bg-[#f2e2c2]"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {t('menu.saveLoad')}
            </button>
            <button
              type="button"
              onClick={() => setTab('settings')}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#8a653f]/50 bg-[#fff9ec] py-2.5 text-sm font-semibold text-[#231811] hover:bg-[#f2e2c2]"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
              {t('menu.settings')}
            </button>
            <button
              type="button"
              onClick={() => setPhase('title')}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#8a653f]/40 bg-transparent py-2.5 text-sm font-semibold text-[#5d4a3a] hover:bg-[#e6d7b9]"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              {t('menu.backToTitle')}
            </button>
          </div>
        )}

        {tab === 'save' && (
          <div className="mt-4 space-y-2.5">
            {(['auto', 'slot_1', 'slot_2', 'slot_3'] as const).map((slotId, idx) => {
              const saved = saveSlots[slotId];
              const label = idx === 0 ? t('save.auto') : t('save.slot', { num: idx });
              return (
                <div
                  key={slotId}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[#8a653f]/40 bg-[#fff9ec] p-3"
                >
                  <div>
                    <div className="text-sm font-bold text-[#231811]">{label}</div>
                    <div className="font-mono-num text-xs text-[#6b4c30]">
                      {saved
                        ? `${saved.currentCaseId.replace('case_', '#')} · ${new Date(saved.savedAt).toLocaleString(settings.locale)}`
                        : t('save.empty')}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {slotId !== 'auto' && (
                      <button
                        type="button"
                        onClick={() =>
                          void saveToSlot(slotId, t('hud.saved', { slot: idx }))
                        }
                        className="cursor-pointer rounded-md border border-[#8a653f]/50 bg-[#d1871f] px-3 py-1.5 text-xs font-bold text-[#1f130a] hover:bg-[#e19729]"
                      >
                        {t('save.saveBtn')}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!saved}
                      onClick={() =>
                        void loadFromSlot(
                          slotId,
                          t('hud.loaded', { slot: label }),
                          t('hud.noSave'),
                        )
                      }
                      className="cursor-pointer rounded-md border border-[#8a653f]/50 bg-[#2a1d15] px-3 py-1.5 text-xs font-bold text-amber-50 hover:bg-[#3f2c20] disabled:opacity-35"
                    >
                      {t('save.loadBtn')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'settings' && (
          <div className="mt-4 space-y-3.5 text-sm">
            {/* Language Switcher */}
            <label className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 font-semibold text-[#231811]">
                <Globe className="h-4 w-4 text-[#7c5838]" aria-hidden="true" />
                {t('settings.language')}
              </span>
              <select
                value={settings.locale}
                onChange={(e) => void setLocale(e.target.value as LocaleCode)}
                className="cursor-pointer rounded-md border border-[#8a653f] bg-[#fff9ec] px-2.5 py-1.5 text-sm font-medium text-[#231811]"
              >
                {SUPPORTED_LOCALES.map((loc) => (
                  <option key={loc.code} value={loc.code}>
                    {loc.nativeLabel}
                  </option>
                ))}
              </select>
            </label>

            {/* Quality Preset */}
            <div className="flex items-center justify-between gap-4">
              <span className="font-semibold text-[#231811]">{t('settings.quality')}</span>
              <div className="flex gap-1 rounded-lg bg-[#e6d7b9] p-1">
                {(['low', 'medium', 'high'] as QualityPreset[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void updateSettings({ quality: q })}
                    className={`cursor-pointer rounded px-2.5 py-1 text-xs font-bold transition ${
                      settings.quality === q ? 'bg-[#2a1d15] text-amber-100' : 'text-[#4a3525]'
                    }`}
                  >
                    {q === 'low'
                      ? t('settings.qualityLow')
                      : q === 'medium'
                        ? t('settings.qualityMedium')
                        : t('settings.qualityHigh')}
                  </button>
                ))}
              </div>
            </div>

            {/* Volume sliders */}
            <label className="block">
              <div className="mb-1 flex justify-between text-xs font-semibold text-[#3b281a]">
                <span>{t('settings.masterVolume')}</span>
                <span className="font-mono-num">{Math.round(settings.masterVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.masterVolume}
                onChange={(e) => void updateSettings({ masterVolume: Number(e.target.value) })}
                className="w-full accent-[#b5721d]"
              />
            </label>

            <label className="block">
              <div className="mb-1 flex justify-between text-xs font-semibold text-[#3b281a]">
                <span>{t('settings.musicVolume')}</span>
                <span className="font-mono-num">{Math.round(settings.musicVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.musicVolume}
                onChange={(e) => void updateSettings({ musicVolume: Number(e.target.value) })}
                className="w-full accent-[#b5721d]"
              />
            </label>

            <label className="block">
              <div className="mb-1 flex justify-between text-xs font-semibold text-[#3b281a]">
                <span>{t('settings.sfxVolume')}</span>
                <span className="font-mono-num">{Math.round(settings.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.sfxVolume}
                onChange={(e) => void updateSettings({ sfxVolume: Number(e.target.value) })}
                className="w-full accent-[#b5721d]"
              />
            </label>

            <label className="block">
              <div className="mb-1 flex justify-between text-xs font-semibold text-[#3b281a]">
                <span>{t('settings.sensitivity')}</span>
                <span className="font-mono-num">{settings.mouseSensitivity.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={2.2}
                step={0.1}
                value={settings.mouseSensitivity}
                onChange={(e) => void updateSettings({ mouseSensitivity: Number(e.target.value) })}
                className="w-full accent-[#b5721d]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between pt-1">
              <span className="font-semibold text-[#231811]">{t('settings.invertY')}</span>
              <input
                type="checkbox"
                checked={settings.invertY}
                onChange={(e) => void updateSettings({ invertY: e.target.checked })}
                className="h-4 w-4 accent-[#b5721d]"
              />
            </label>
          </div>
        )}
      </div>
    </div>
  );
}
