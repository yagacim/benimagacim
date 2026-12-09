import { Eye, Heart, Lock, X } from 'lucide-react';
import { useState } from 'react';
import { COLOR_PRESETS, DECORATION_CATALOG } from '../../shared/catalog';
import type { DecorationCategory, DecorationPublic, Lang } from '../../shared/types';
import { getTranslations } from '../lib/i18n';

interface InboxDrawerProps {
  lang: Lang;
  isOwner: boolean;
  decorations: DecorationPublic[];
  onSelect: (item: DecorationPublic) => void;
  onClose: () => void;
}

export function InboxDrawer({
  lang,
  isOwner,
  decorations,
  onSelect,
  onClose,
}: InboxDrawerProps) {
  const t = getTranslations(lang);
  const [filter, setFilter] = useState<'all' | DecorationCategory>('all');

  const filtered =
    filter === 'all' ? decorations : decorations.filter((d) => d.category === filter);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#140e0a]/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="atelier-card flex h-full w-full max-w-md flex-col border-l border-[#c8a252]/45"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#c8a252]/30 px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#2b211a]">{t.inboxTitle}</h2>
            <p className="text-xs text-[#6d5a47]">
              {decorations.length} {t.decorationsCount}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#6d5a47] transition hover:bg-[#2b211a]/8 hover:text-[#2b211a]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Filter Pills */}
        <div className="flex gap-1.5 border-b border-[#c8a252]/20 px-6 py-3">
          {(
            [
              { id: 'all', label: t.catAll },
              { id: 'ornament', label: t.catOrnament },
              { id: 'gift', label: t.catGift },
              { id: 'letter', label: t.catLetter },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                filter === tab.id
                  ? 'bg-[#1d4e38] text-[#faf4e8]'
                  : 'bg-[#e9dfd0] text-[#5c4a3a] hover:bg-[#dfd2be]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* List */}
        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#c8a252]/50 p-8 text-center text-xs leading-relaxed text-[#6d5a47]">
              {t.inboxEmpty}
            </div>
          ) : (
            filtered.map((item) => {
              const catalog = DECORATION_CATALOG.find((c) => c.kind === item.kind);
              const colorDef = COLOR_PRESETS[item.color] ?? COLOR_PRESETS.burgundy;
              const unread = isOwner && !item.isOpened;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item);
                    onClose();
                  }}
                  className="group flex w-full items-start gap-3 rounded-2xl border border-[#c8a252]/30 bg-white/70 p-3.5 text-left transition hover:border-[#8f2030]/50 hover:bg-white"
                >
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#c8a252]/35 text-xl"
                    style={{ backgroundColor: `${colorDef.hex}22` }}
                  >
                    {item.moodEmoji || catalog?.emoji || '🎄'}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-display text-base font-semibold text-[#2b211a]">
                        {item.isAnonymous ? t.anonymousName : item.senderName}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {unread && (
                          <span className="rounded-full bg-[#8f2030] px-2 py-0.5 text-[10px] font-bold text-[#faf4e8]">
                            {t.unreadBadge}
                          </span>
                        )}
                        {item.ownerLiked && (
                          <Heart className="h-3.5 w-3.5 fill-[#8f2030] text-[#8f2030]" />
                        )}
                      </div>
                    </div>

                    <div className="text-[11px] text-[#7c6956]">
                      {catalog ? (lang === 'tr' ? catalog.tr : catalog.en) : item.kind}
                    </div>

                    {item.message ? (
                      <p className="mt-1.5 line-clamp-2 text-xs text-[#3c2f24]">{item.message}</p>
                    ) : (
                      <div className="mt-1.5 flex items-center gap-1 text-[11px] text-[#8f2030]">
                        <Lock className="h-3 w-3" />
                        <span>{t.sealedTitle}</span>
                      </div>
                    )}

                    <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#1d4e38] group-hover:text-[#8f2030]">
                      <Eye className="h-3 w-3" />
                      <span>{t.viewOnTree}</span>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
