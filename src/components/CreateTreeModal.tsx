import { X } from 'lucide-react';
import {
  BACKDROP_OPTIONS,
  LIGHTS_OPTIONS,
  REVEAL_OPTIONS,
  TOPPER_OPTIONS,
  TREE_THEMES,
} from '../../shared/catalog';
import type {
  BackdropStyle,
  Lang,
  LightsStyle,
  RevealMode,
  TopperType,
  TreeTheme,
} from '../../shared/types';
import { getTranslations } from '../lib/i18n';
import { IconNorthStar } from './FestiveIcons';

export interface TreeDesignDraft {
  ownerName: string;
  title: string;
  greeting: string;
  theme: TreeTheme;
  topper: TopperType;
  lights: LightsStyle;
  backdrop: BackdropStyle;
  revealMode: RevealMode;
}

interface CreateTreeModalProps {
  mode: 'create' | 'edit';
  lang: Lang;
  draft: TreeDesignDraft;
  submitting: boolean;
  error: string | null;
  onChange: (next: TreeDesignDraft) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function CreateTreeModal({
  mode,
  lang,
  draft,
  submitting,
  error,
  onChange,
  onSubmit,
  onClose,
}: CreateTreeModalProps) {
  const t = getTranslations(lang);

  return (
    <div className="pointer-events-auto fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col p-3 sm:p-5">
      <div className="atelier-card flex h-full flex-col overflow-hidden rounded-[28px]">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#c8a252]/30 px-6 py-4">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#8f2030]">
              <IconNorthStar className="h-3 w-3" />
              <span>benimagacim</span>
            </div>
            <h2 className="font-display mt-1 text-2xl font-semibold text-[#2b211a]">
              {mode === 'create' ? t.createModalTitle : t.customizeTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[#6d5a47]">{t.createModalSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#6d5a47] transition hover:bg-[#2b211a]/8 hover:text-[#2b211a]"
            aria-label={t.closeBtn}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable form */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-4">
          {mode === 'create' && (
            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#6d5a47]">
                {t.yourNameLabel} *
              </label>
              <input
                type="text"
                maxLength={40}
                value={draft.ownerName}
                onChange={(e) => onChange({ ...draft, ownerName: e.target.value })}
                placeholder={t.yourNamePlaceholder}
                className="atelier-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#6d5a47]">
              {t.treeTitleLabel}
            </label>
            <input
              type="text"
              maxLength={64}
              value={draft.title}
              onChange={(e) => onChange({ ...draft, title: e.target.value })}
              placeholder={t.treeTitlePlaceholder}
              className="atelier-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#6d5a47]">
              {t.greetingLabel}
            </label>
            <textarea
              rows={2}
              maxLength={220}
              value={draft.greeting}
              onChange={(e) => onChange({ ...draft, greeting: e.target.value })}
              placeholder={t.greetingPlaceholder}
              className="atelier-input w-full resize-none rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* 4 Cultural Holiday Home Scenes */}
          <div>
            <label className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#6d5a47]">
              {t.backdropLabel}
            </label>
            <div className="grid grid-cols-1 gap-2">
              {BACKDROP_OPTIONS.map((opt) => {
                const active = draft.backdrop === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ ...draft, backdrop: opt.id })}
                    className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                      active
                        ? 'border-[#1d4e38] bg-[#1d4e38]/10 text-[#143626] ring-1 ring-[#1d4e38]/40'
                        : 'border-[#c8a252]/30 bg-white/55 text-[#4a3a2d] hover:border-[#9e7530]'
                    }`}
                  >
                    <span
                      className="h-7 w-7 shrink-0 rounded-full border border-[#2b211a]/20 shadow-inner"
                      style={{ background: opt.swatch }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold leading-tight">
                        {lang === 'tr' ? opt.tr : opt.en}
                      </div>
                      <div className="mt-0.5 truncate text-[10px] text-[#6d5a47]">
                        {lang === 'tr' ? opt.subTr : opt.subEn}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tree Variety */}
          <div>
            <label className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#6d5a47]">
              {t.themeLabel}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(TREE_THEMES) as TreeTheme[]).map((themeId) => {
                const item = TREE_THEMES[themeId];
                const active = draft.theme === themeId;
                return (
                  <button
                    key={themeId}
                    type="button"
                    onClick={() => onChange({ ...draft, theme: themeId })}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                      active
                        ? 'border-[#1d4e38] bg-[#1d4e38]/10 text-[#143626] ring-1 ring-[#1d4e38]/40'
                        : 'border-[#c8a252]/30 bg-white/55 text-[#4a3a2d] hover:border-[#9e7530]'
                    }`}
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                      style={{ background: item.swatch }}
                    />
                    <span className="truncate">{lang === 'tr' ? item.tr : item.en}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Topper Selector */}
          <div>
            <label className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#6d5a47]">
              {t.topperLabel}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {TOPPER_OPTIONS.map((opt) => {
                const active = draft.topper === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ ...draft, topper: opt.id })}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                      active
                        ? 'border-[#8f2030] bg-[#8f2030]/10 text-[#6d1421] ring-1 ring-[#8f2030]/35'
                        : 'border-[#c8a252]/30 bg-white/55 text-[#4a3a2d] hover:border-[#9e7530]'
                    }`}
                  >
                    <span className="text-sm text-[#9e7530]">{opt.emoji}</span>
                    <span>{lang === 'tr' ? opt.tr : opt.en}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lights Selector */}
          <div>
            <label className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#6d5a47]">
              {t.lightsLabel}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {LIGHTS_OPTIONS.map((opt) => {
                const active = draft.lights === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ ...draft, lights: opt.id })}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                      active
                        ? 'border-[#8f2030] bg-[#8f2030]/10 text-[#6d1421] ring-1 ring-[#8f2030]/35'
                        : 'border-[#c8a252]/30 bg-white/55 text-[#4a3a2d] hover:border-[#9e7530]'
                    }`}
                  >
                    <span className="flex gap-1">
                      {opt.colors.slice(0, 3).map((hex) => (
                        <span
                          key={hex}
                          className="h-2.5 w-2.5 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </span>
                    <span>{lang === 'tr' ? opt.tr : opt.en}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reveal Mode */}
          <div>
            <label className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#6d5a47]">
              {t.revealLabel}
            </label>
            <div className="space-y-2">
              {REVEAL_OPTIONS.map((opt) => {
                const active = draft.revealMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ ...draft, revealMode: opt.id })}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-left transition ${
                      active
                        ? 'border-[#1d4e38] bg-[#1d4e38]/10 text-[#143626]'
                        : 'border-[#c8a252]/30 bg-white/55 text-[#4a3a2d] hover:border-[#9e7530]'
                    }`}
                  >
                    <div className="text-xs font-bold">{lang === 'tr' ? opt.tr : opt.en}</div>
                    <div className="mt-0.5 text-[11px] text-[#6d5a47]">
                      {lang === 'tr' ? opt.descTr : opt.descEn}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-[#8f2030]/40 bg-[#8f2030]/10 px-3.5 py-2.5 text-xs text-[#7c1c28]">
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[#c8a252]/30 bg-[#f6efe2]/70 p-4">
          <button
            type="button"
            disabled={submitting || (mode === 'create' && draft.ownerName.trim().length === 0)}
            onClick={onSubmit}
            className="forest-btn flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-semibold tracking-wide transition disabled:cursor-not-allowed disabled:opacity-45"
          >
            <IconNorthStar className="h-4 w-4 text-[#e4c170]" />
            <span>
              {submitting
                ? mode === 'create'
                  ? t.creating
                  : t.saving
                : mode === 'create'
                  ? t.createSubmit
                  : t.saveChanges}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
