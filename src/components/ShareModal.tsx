import { Check, Copy, Download, KeyRound, MessageCircle, Share2, X } from 'lucide-react';
import { useState } from 'react';
import type { Lang, TreePublic } from '../../shared/types';
import { getStoredOwnerToken } from '../lib/api';
import { getTranslations } from '../lib/i18n';
import { generateInstagramStoryCard } from '../lib/storyCard';

interface ShareModalProps {
  lang: Lang;
  tree: TreePublic;
  onCaptureCanvas: () => string | null;
  onClose: () => void;
}

export function ShareModal({ lang, tree, onCaptureCanvas, onClose }: ShareModalProps) {
  const t = getTranslations(lang);
  const [copiedPublic, setCopiedPublic] = useState(false);
  const [copiedOwner, setCopiedOwner] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const publicUrl = `${origin}/t/${tree.slug}`;
  const ownerToken = tree.isOwner ? getStoredOwnerToken(tree.slug) : null;
  const ownerUrl = ownerToken ? `${publicUrl}?key=${encodeURIComponent(ownerToken)}` : null;

  const shareText = t.shareMessage(tree.ownerName);

  const copyText = async (text: string, which: 'public' | 'owner') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    if (which === 'public') {
      setCopiedPublic(true);
      setTimeout(() => setCopiedPublic(false), 2200);
    } else {
      setCopiedOwner(true);
      setTimeout(() => setCopiedOwner(false), 2200);
    }
  };

  const handleShareX = () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(publicUrl)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleShareWhatsapp = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${publicUrl}`)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadStory = async () => {
    const snap = onCaptureCanvas();
    if (!snap) return;
    setDownloading(true);
    try {
      const cardDataUrl = await generateInstagramStoryCard(snap, tree, publicUrl, lang);
      const a = document.createElement('a');
      a.href = cardDataUrl;
      a.download = `${tree.slug}-instagram-story.png`;
      a.click();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#140e0a]/65 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="atelier-card w-full max-w-md overflow-hidden rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#c8a252]/30 px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#2b211a]">{t.shareTitle}</h2>
            <p className="mt-0.5 text-xs text-[#6d5a47]">{t.shareSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#6d5a47] transition hover:bg-[#2b211a]/8 hover:text-[#2b211a]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          {/* Public Link Copy Row */}
          <div className="flex items-center gap-2 rounded-2xl border border-[#c8a252]/40 bg-[#fffdf8] p-2">
            <input
              readOnly
              value={publicUrl}
              className="min-w-0 flex-1 bg-transparent px-2 text-xs font-medium text-[#2b211a] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => copyText(publicUrl, 'public')}
              className="forest-btn flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition"
            >
              {copiedPublic ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedPublic ? t.copied : t.copyLink}</span>
            </button>
          </div>

          {/* X & WhatsApp */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleShareX}
              className="flex items-center justify-center gap-2 rounded-2xl border border-[#2b211a]/20 bg-[#231d19] px-4 py-3 text-xs font-semibold text-[#faf4e8] transition hover:bg-[#14100d]"
            >
              <Share2 className="h-4 w-4 text-[#e4c170]" />
              <span>{t.shareX}</span>
            </button>

            <button
              type="button"
              onClick={handleShareWhatsapp}
              className="flex items-center justify-center gap-2 rounded-2xl border border-[#1c5c3e]/40 bg-[#1e6a46] px-4 py-3 text-xs font-semibold text-[#faf4e8] transition hover:bg-[#175538]"
            >
              <MessageCircle className="h-4 w-4" />
              <span>{t.shareWhatsapp}</span>
            </button>
          </div>

          {/* Instagram Story Card Download */}
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadStory}
            className="burgundy-btn flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-xs font-semibold tracking-wide transition disabled:opacity-55"
          >
            <Download className="h-4 w-4 text-[#e7c77a]" />
            <span>{downloading ? t.downloadingStory : t.downloadStory}</span>
          </button>

          {/* Private Owner Key */}
          {ownerUrl && (
            <div className="rounded-2xl border border-[#c8a252]/40 bg-[#f3ead9] p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#6d1421]">
                <KeyRound className="h-3.5 w-3.5" />
                <span>{t.ownerSecretTitle}</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#6d5a47]">
                {t.ownerSecretDesc}
              </p>
              <button
                type="button"
                onClick={() => copyText(ownerUrl, 'owner')}
                className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#9e7530]/40 bg-white/80 px-3 py-2 text-xs font-semibold text-[#2b211a] transition hover:bg-white"
              >
                {copiedOwner ? (
                  <Check className="h-3.5 w-3.5 text-[#1d4e38]" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-[#8f2030]" />
                )}
                <span>{copiedOwner ? t.copied : t.copyOwnerLink}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
