import { MapPin, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { COLOR_PRESETS, DECORATION_CATALOG, MOOD_EMOJIS } from '../../shared/catalog';
import type {
  ColorPresetId,
  CreateDecorationPayload,
  DecorationCategory,
  DecorationKind,
  Lang,
} from '../../shared/types';
import { getTranslations } from '../lib/i18n';
import { IconBauble, IconNorthStar, IconRibbonGift, IconWaxEnvelope } from './FestiveIcons';

interface AddDecorationModalProps {
  lang: Lang;
  ownerName: string;
  pickedSpot: { posX: number; posY: number; posZ: number; rotationY: number } | null;
  submitting: boolean;
  error: string | null;
  onStartPickSpot: (category: DecorationCategory) => void;
  onClearPickedSpot: () => void;
  onSubmit: (payload: CreateDecorationPayload) => void;
  onClose: () => void;
}

export function AddDecorationModal({
  lang,
  ownerName,
  pickedSpot,
  submitting,
  error,
  onStartPickSpot,
  onClearPickedSpot,
  onSubmit,
  onClose,
}: AddDecorationModalProps) {
  const t = getTranslations(lang);
  const [category, setCategory] = useState<DecorationCategory>('ornament');
  const [kind, setKind] = useState<DecorationKind>('bauble');
  const [color, setColor] = useState<ColorPresetId>('burgundy');
  const [accentColor, setAccentColor] = useState<ColorPresetId>('gold');
  const [senderName, setSenderName] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [moodEmoji, setMoodEmoji] = useState('🎄');
  const [message, setMessage] = useState('');

  const itemsInCategory = useMemo(
    () => DECORATION_CATALOG.filter((c) => c.category === category),
    [category],
  );

  const handleSelectCategory = (nextCat: DecorationCategory) => {
    setCategory(nextCat);
    const first = DECORATION_CATALOG.find((c) => c.category === nextCat);
    if (first) {
      setKind(first.kind);
      setColor(first.defaultColor);
      setAccentColor(first.defaultAccent);
    }
    onClearPickedSpot();
  };

  const handleSelectKind = (nextKind: DecorationKind) => {
    setKind(nextKind);
    const item = DECORATION_CATALOG.find((c) => c.kind === nextKind);
    if (item) {
      setColor(item.defaultColor);
      setAccentColor(item.defaultAccent);
    }
  };

  const canSubmit =
    !submitting &&
    message.trim().length > 0 &&
    (isAnonymous || senderName.trim().length > 0);

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit({
      category,
      kind,
      color,
      accentColor,
      senderName: senderName.trim(),
      isAnonymous,
      message: message.trim(),
      moodEmoji,
      ...(pickedSpot ?? {}),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#140e0a]/60 p-2 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="atelier-card flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-[28px]">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#c8a252]/30 px-6 py-4">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8f2030]">
              {ownerName}
            </div>
            <h2 className="font-display mt-0.5 text-2xl font-semibold text-[#2b211a]">
              {t.addTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[#6d5a47]">{t.addSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#6d5a47] transition hover:bg-[#2b211a]/8 hover:text-[#2b211a]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-4">
          {/* 3 Category Tabs */}
          <div>
            <label className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#6d5a47]">
              {t.chooseCategory}
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  { id: 'ornament', label: t.catOrnament, Icon: IconBauble, count: 13 },
                  { id: 'gift', label: t.catGift, Icon: IconRibbonGift, count: 8 },
                  { id: 'letter', label: t.catLetter, Icon: IconWaxEnvelope, count: 6 },
                ] as const
              ).map(({ id, label, Icon, count }) => {
                const active = category === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectCategory(id)}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border px-2.5 py-3 text-center transition ${
                      active
                        ? 'border-[#1d4e38] bg-[#1d4e38] text-[#faf4e8] shadow-md'
                        : 'border-[#c8a252]/35 bg-white/60 text-[#3c2f24] hover:border-[#9e7530]'
                    }`}
                  >
                    <Icon className={`h-5 w-5 ${active ? 'text-[#e5c476]' : 'text-[#8f2030]'}`} />
                    <span className="text-xs font-semibold leading-tight">{label}</span>
                    <span
                      className={`text-[10px] ${active ? 'text-[#faf4e8]/75' : 'text-[#7c6956]'}`}
                    >
                      {count} {lang === 'tr' ? 'model' : 'styles'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Expanded 3D Catalog Grid */}
          <div>
            <label className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#6d5a47]">
              {t.chooseDesign}
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {itemsInCategory.map((item) => {
                const active = kind === item.kind;
                return (
                  <button
                    key={item.kind}
                    type="button"
                    onClick={() => handleSelectKind(item.kind)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                      active
                        ? 'border-[#8f2030] bg-[#8f2030]/10 text-[#6d1421] ring-1 ring-[#8f2030]/35'
                        : 'border-[#c8a252]/30 bg-white/60 text-[#3c2f24] hover:border-[#9e7530]'
                    }`}
                  >
                    <span className="text-lg">{item.emoji}</span>
                    <span className="text-[11px] font-semibold leading-tight">
                      {lang === 'tr' ? item.tr : item.en}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* European Heritage Color Pickers */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#6d5a47]">
                {t.primaryColor}
              </label>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(COLOR_PRESETS) as ColorPresetId[]).map((cid) => (
                  <button
                    key={cid}
                    type="button"
                    title={lang === 'tr' ? COLOR_PRESETS[cid].tr : COLOR_PRESETS[cid].en}
                    onClick={() => setColor(cid)}
                    className={`h-7 w-7 rounded-full border-2 transition ${
                      color === cid
                        ? 'scale-110 border-[#2b211a] ring-2 ring-[#c8a252]'
                        : 'border-white/90 shadow-sm hover:scale-105'
                    }`}
                    style={{ backgroundColor: COLOR_PRESETS[cid].hex }}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#6d5a47]">
                {t.accentColor}
              </label>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(COLOR_PRESETS) as ColorPresetId[]).map((cid) => (
                  <button
                    key={cid}
                    type="button"
                    title={lang === 'tr' ? COLOR_PRESETS[cid].tr : COLOR_PRESETS[cid].en}
                    onClick={() => setAccentColor(cid)}
                    className={`h-7 w-7 rounded-full border-2 transition ${
                      accentColor === cid
                        ? 'scale-110 border-[#2b211a] ring-2 ring-[#c8a252]'
                        : 'border-white/90 shadow-sm hover:scale-105'
                    }`}
                    style={{ backgroundColor: COLOR_PRESETS[cid].hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Placement Choice */}
          <div>
            <label className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#6d5a47]">
              {t.placementLabel}
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClearPickedSpot}
                className={`flex-1 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  !pickedSpot
                    ? 'border-[#1d4e38] bg-[#1d4e38]/12 text-[#143626]'
                    : 'border-[#c8a252]/30 bg-white/55 text-[#5c4a3a]'
                }`}
              >
                ✦ {t.placementAuto}
              </button>
              <button
                type="button"
                onClick={() => onStartPickSpot(category)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  pickedSpot
                    ? 'border-[#1d4e38] bg-[#1d4e38] text-[#faf4e8]'
                    : 'border-[#c8a252]/40 bg-white/65 text-[#3c2f24] hover:border-[#8f2030]'
                }`}
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>{pickedSpot ? t.placementPicked : t.placementCustom}</span>
              </button>
            </div>
          </div>

          {/* Sender Name & Anonymous */}
          <div className="space-y-2">
            <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#6d5a47]">
              {t.senderNameLabel}
            </label>
            <input
              type="text"
              maxLength={32}
              disabled={isAnonymous}
              value={isAnonymous ? '' : senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder={isAnonymous ? t.anonymousName : t.senderNamePlaceholder}
              className="atelier-input w-full rounded-xl px-3.5 py-2.5 text-sm disabled:opacity-50"
            />
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[#5c4a3a]">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="h-4 w-4 rounded accent-[#8f2030]"
              />
              <span>{t.anonymousLabel}</span>
            </label>
          </div>

          {/* Mood */}
          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#6d5a47]">
              {t.moodLabel}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {MOOD_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setMoodEmoji(em)}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border text-base transition ${
                    moodEmoji === em
                      ? 'scale-105 border-[#8f2030] bg-[#8f2030]/12'
                      : 'border-[#c8a252]/30 bg-white/60 hover:border-[#9e7530]'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          {/* Message */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6d5a47]">
                {t.messageLabel} *
              </label>
              <span className="text-[11px] text-[#8a7560]">{message.length}/500</span>
            </div>
            <textarea
              rows={3}
              maxLength={500}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t.messagePlaceholder}
              className="atelier-input w-full resize-none rounded-xl px-3.5 py-2.5 text-sm"
            />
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
            disabled={!canSubmit}
            onClick={handleSubmit}
            className="burgundy-btn flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-semibold tracking-wide transition disabled:cursor-not-allowed disabled:opacity-45"
          >
            <IconNorthStar className="h-4 w-4 text-[#e7c77a]" />
            <span>{submitting ? t.submittingDecoration : t.submitDecoration}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
