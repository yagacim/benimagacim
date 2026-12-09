import { Heart, Lock, Send, Trash2, Unlock, X } from 'lucide-react';
import { useState } from 'react';
import { COLOR_PRESETS, DECORATION_CATALOG } from '../../shared/catalog';
import type { DecorationPublic, Lang, TreePublic } from '../../shared/types';
import { getMySentDecorationMap } from '../lib/api';
import { getTranslations } from '../lib/i18n';

interface InspectDecorationModalProps {
  lang: Lang;
  tree: TreePublic;
  item: DecorationPublic;
  onToggleLike: (item: DecorationPublic) => void;
  onSendReply: (item: DecorationPublic, reply: string) => Promise<void>;
  onDelete: (item: DecorationPublic) => Promise<void>;
  onUnlockEarly: () => Promise<void>;
  onClose: () => void;
}

export function InspectDecorationModal({
  lang,
  tree,
  item,
  onToggleLike,
  onSendReply,
  onDelete,
  onUnlockEarly,
  onClose,
}: InspectDecorationModalProps) {
  const t = getTranslations(lang);
  const [replyText, setReplyText] = useState(item.ownerReply ?? '');
  const [sendingReply, setSendingReply] = useState(false);
  const [unlocking, setUnlocking] = useState(false);

  const catalog = DECORATION_CATALOG.find((c) => c.kind === item.kind);
  const colorDef = COLOR_PRESETS[item.color] ?? COLOR_PRESETS.burgundy;

  const localSent = getMySentDecorationMap()[item.id];
  const visibleMessage = item.message ?? localSent?.message ?? null;
  const displaySender = item.isAnonymous ? t.anonymousName : item.senderName || t.anonymousName;

  const formattedDate = (() => {
    try {
      return new Intl.DateTimeFormat(lang === 'tr' ? 'tr-TR' : 'en-US', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(item.createdAt));
    } catch {
      return '';
    }
  })();

  const formattedUnlockDate = (() => {
    if (!tree.unlockDateIso) return '';
    try {
      return new Intl.DateTimeFormat(lang === 'tr' ? 'tr-TR' : 'en-US', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date(tree.unlockDateIso));
    } catch {
      return tree.unlockDateIso;
    }
  })();

  const handleReplySubmit = async () => {
    if (!replyText.trim() || sendingReply) return;
    setSendingReply(true);
    try {
      await onSendReply(item, replyText.trim());
    } finally {
      setSendingReply(false);
    }
  };

  const handleUnlock = async () => {
    setUnlocking(true);
    try {
      await onUnlockEarly();
    } finally {
      setUnlocking(false);
    }
  };

  const handleDeleteClick = async () => {
    if (!window.confirm(t.deleteConfirm)) return;
    await onDelete(item);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#140e0a]/65 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="atelier-card relative w-full max-w-md overflow-hidden rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Heritage top bar */}
        <div
          className="h-2 w-full"
          style={{
            background: `linear-gradient(90deg, ${colorDef.hex}, #d4a64a, ${colorDef.hex})`,
          }}
        />

        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-5 rounded-full p-1.5 text-[#6d5a47] transition hover:bg-[#2b211a]/8 hover:text-[#2b211a]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="p-6">
          {/* Sender Header */}
          <div className="flex items-center gap-3.5">
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#c8a252]/45 text-2xl shadow-md"
              style={{
                background: `linear-gradient(145deg, ${colorDef.hex}28, #faf4e8)`,
              }}
            >
              {item.moodEmoji || catalog?.emoji || '🎄'}
            </div>
            <div className="min-w-0 pr-6">
              <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#8f2030]">
                {t.fromLabel}
              </div>
              <h3 className="truncate font-display text-2xl font-semibold text-[#2b211a]">
                {displaySender}
              </h3>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#6d5a47]">
                <span>{catalog ? (lang === 'tr' ? catalog.tr : catalog.en) : item.kind}</span>
                {formattedDate && <span>• {formattedDate}</span>}
              </div>
            </div>
          </div>

          <div className="ornament-divider my-4 text-xs text-[#b89242]">✦</div>

          {/* Letter Content OR Wax-Sealed Card */}
          {visibleMessage !== null ? (
            <div className="rounded-2xl border border-[#c8a252]/35 bg-[#fffdf8] p-5 shadow-inner">
              <p className="font-display whitespace-pre-wrap text-lg italic leading-relaxed text-[#2b211a]">
                “{visibleMessage}”
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#c8a252]/40 bg-[#f5ede0] p-5 text-center">
              <div className="mx-auto mb-2.5 flex h-12 w-12 items-center justify-center rounded-full bg-[#8f2030] text-[#faf4e8] shadow-md">
                <Lock className="h-5 w-5" />
              </div>
              <h4 className="font-display text-xl font-semibold text-[#2b211a]">{t.sealedTitle}</h4>
              {tree.isOwner ? (
                <>
                  <p className="mt-1.5 text-xs text-[#6d5a47]">
                    {t.sealedOwnerWait}{' '}
                    <strong className="text-[#2b211a]">{formattedUnlockDate}</strong>
                  </p>
                  <button
                    type="button"
                    disabled={unlocking}
                    onClick={handleUnlock}
                    className="burgundy-btn mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
                  >
                    <Unlock className="h-3.5 w-3.5" />
                    <span>{t.unlockEarlyBtn}</span>
                  </button>
                </>
              ) : (
                <p className="mt-1.5 text-xs leading-relaxed text-[#6d5a47]">
                  {t.sealedVisitorHint}
                </p>
              )}
            </div>
          )}

          {/* Owner Reply Display for Visitors */}
          {item.ownerReply && !tree.isOwner && (
            <div className="mt-4 rounded-xl border border-[#8f2030]/25 bg-[#8f2030]/8 px-4 py-3">
              <div className="text-[11px] font-bold text-[#8f2030]">
                ♥ {t.ownerReplyTitle} ({tree.ownerName})
              </div>
              <p className="mt-1 text-xs text-[#2b211a]">{item.ownerReply}</p>
            </div>
          )}

          {/* Owner Controls */}
          {tree.isOwner && (
            <div className="mt-5 space-y-3 border-t border-[#c8a252]/30 pt-4">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onToggleLike(item)}
                  className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                    item.ownerLiked
                      ? 'border-[#8f2030] bg-[#8f2030] text-[#faf4e8]'
                      : 'border-[#c8a252]/40 bg-white/75 text-[#2b211a] hover:border-[#8f2030]'
                  }`}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${item.ownerLiked ? 'fill-[#faf4e8] text-[#faf4e8]' : 'text-[#8f2030]'}`}
                  />
                  <span>{item.ownerLiked ? t.likedBtn : t.likeBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDeleteClick}
                  className="flex items-center gap-1.5 rounded-xl border border-[#c8a252]/30 px-3 py-2 text-xs text-[#8f2030]/80 transition hover:border-[#8f2030] hover:bg-[#8f2030]/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t.deleteBtn}</span>
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={180}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={t.replyPlaceholder}
                  className="atelier-input flex-1 rounded-xl px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  disabled={!replyText.trim() || sendingReply}
                  onClick={handleReplySubmit}
                  className="forest-btn flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-45"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{t.replySave}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
