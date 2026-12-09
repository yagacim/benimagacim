import {
  Camera,
  Gauge,
  Home,
  Inbox,
  Lightbulb,
  Maximize2,
  Minimize2,
  MoonStar,
  Music,
  Palette,
  Pause,
  Play,
  Share2,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BACKDROP_OPTIONS } from '../shared/catalog';
import type {
  BackdropStyle,
  CreateDecorationPayload,
  DecorationCategory,
  DecorationPublic,
  Lang,
  TreePublic,
} from '../shared/types';
import { AddDecorationModal } from './components/AddDecorationModal';
import { BenimAgacimLogo } from './components/BenimAgacimLogo';
import { CreateTreeModal, type TreeDesignDraft } from './components/CreateTreeModal';
import {
  FlagEN,
  FlagTR,
  IconHollyWreath,
  IconNorthStar,
  IconRibbonGift,
  IconSpruceTree,
} from './components/FestiveIcons';
import { InboxDrawer } from './components/InboxDrawer';
import { InspectDecorationModal } from './components/InspectDecorationModal';
import { MusicPlayer } from './components/MusicPlayer';
import { ShareModal } from './components/ShareModal';
import {
  createDecorationApi,
  createTreeApi,
  deleteDecorationApi,
  fetchTreeApi,
  getMyTrees,
  reactDecorationApi,
  saveOwnerToken,
  updateTreeApi,
  type SavedTreeSummary,
} from './lib/api';
import { detectInitialLang, getTranslations } from './lib/i18n';
import { holidayOrchestra } from './lib/holidayMusic';
import {
  isSoundEnabled,
  playHeartChime,
  playOpenChime,
  playPlaceChime,
  setSoundEnabled,
} from './lib/sound';
import { detectDefaultQuality, type QualityPreset } from './scene/lightingStudio';
import { TreeScene3D, type TreeSceneHandle } from './scene/TreeScene3D';

/** Curated European heirloom showcase ornaments facing the living room camera (+X, +Z) */
const LANDING_PREVIEW_DECORATIONS: DecorationPublic[] = [
  {
    id: 'preview-1',
    treeId: 'preview',
    category: 'ornament',
    kind: 'bauble',
    color: 'burgundy',
    accentColor: 'gold',
    senderName: 'Selin',
    isAnonymous: false,
    message: null,
    isSealed: false,
    moodEmoji: '🎄',
    posX: 1.15,
    posY: 2.1,
    posZ: 1.05,
    rotationY: 0.78,
    isOpened: true,
    ownerLiked: true,
    ownerReply: null,
    createdAt: '',
  },
  {
    id: 'preview-2',
    treeId: 'preview',
    category: 'ornament',
    kind: 'finial',
    color: 'gold',
    accentColor: 'burgundy',
    senderName: 'Mert',
    isAnonymous: false,
    message: null,
    isSealed: false,
    moodEmoji: '✨',
    posX: 0.35,
    posY: 3.15,
    posZ: 1.12,
    rotationY: 0.3,
    isOpened: true,
    ownerLiked: false,
    ownerReply: null,
    createdAt: '',
  },
  {
    id: 'preview-3',
    treeId: 'preview',
    category: 'ornament',
    kind: 'nutcracker',
    color: 'ruby',
    accentColor: 'gold',
    senderName: 'Emma',
    isAnonymous: false,
    message: null,
    isSealed: false,
    moodEmoji: '💂',
    posX: 1.25,
    posY: 2.85,
    posZ: 0.25,
    rotationY: 1.35,
    isOpened: true,
    ownerLiked: false,
    ownerReply: null,
    createdAt: '',
  },
  {
    id: 'preview-4',
    treeId: 'preview',
    category: 'ornament',
    kind: 'angel',
    color: 'pearl',
    accentColor: 'gold',
    senderName: 'Lucas',
    isAnonymous: false,
    message: null,
    isSealed: false,
    moodEmoji: '👼',
    posX: 0.62,
    posY: 4.0,
    posZ: 0.56,
    rotationY: 0.78,
    isOpened: true,
    ownerLiked: false,
    ownerReply: null,
    createdAt: '',
  },
  {
    id: 'preview-5',
    treeId: 'preview',
    category: 'letter',
    kind: 'wax_envelope',
    color: 'pearl',
    accentColor: 'burgundy',
    senderName: 'Kaan',
    isAnonymous: false,
    message: null,
    isSealed: false,
    moodEmoji: '💌',
    posX: 0.65,
    posY: 1.75,
    posZ: 1.55,
    rotationY: 0.4,
    isOpened: true,
    ownerLiked: true,
    ownerReply: null,
    createdAt: '',
  },
  {
    id: 'preview-6',
    treeId: 'preview',
    category: 'ornament',
    kind: 'bell',
    color: 'gold',
    accentColor: 'burgundy',
    senderName: 'Clara',
    isAnonymous: false,
    message: null,
    isSealed: false,
    moodEmoji: '🔔',
    posX: 1.68,
    posY: 1.5,
    posZ: 0.58,
    rotationY: 1.2,
    isOpened: true,
    ownerLiked: false,
    ownerReply: null,
    createdAt: '',
  },
  {
    id: 'preview-7',
    treeId: 'preview',
    category: 'gift',
    kind: 'stacked_duo',
    color: 'burgundy',
    accentColor: 'gold',
    senderName: 'Zeynep',
    isAnonymous: false,
    message: null,
    isSealed: false,
    moodEmoji: '🎁',
    posX: 1.32,
    posY: 0,
    posZ: 1.12,
    rotationY: 0.62,
    isOpened: true,
    ownerLiked: false,
    ownerReply: null,
    createdAt: '',
  },
  {
    id: 'preview-8',
    treeId: 'preview',
    category: 'gift',
    kind: 'round_hatbox',
    color: 'pearl',
    accentColor: 'burgundy',
    senderName: 'Sofia',
    isAnonymous: false,
    message: null,
    isSealed: false,
    moodEmoji: '🎀',
    posX: 0.25,
    posY: 0,
    posZ: 1.68,
    rotationY: 0.2,
    isOpened: true,
    ownerLiked: false,
    ownerReply: null,
    createdAt: '',
  },
  {
    id: 'preview-9',
    treeId: 'preview',
    category: 'gift',
    kind: 'toy_train',
    color: 'ruby',
    accentColor: 'gold',
    senderName: 'Emre',
    isAnonymous: false,
    message: null,
    isSealed: false,
    moodEmoji: '🚂',
    posX: 1.75,
    posY: 0,
    posZ: 0.35,
    rotationY: 0.92,
    isOpened: true,
    ownerLiked: false,
    ownerReply: null,
    createdAt: '',
  },
  {
    id: 'preview-10',
    treeId: 'preview',
    category: 'ornament',
    kind: 'snow_globe',
    color: 'emerald',
    accentColor: 'gold',
    senderName: 'Defne',
    isAnonymous: false,
    message: null,
    isSealed: false,
    moodEmoji: '🔮',
    posX: -0.15,
    posY: 2.45,
    posZ: 1.48,
    rotationY: -0.1,
    isOpened: true,
    ownerLiked: true,
    ownerReply: null,
    createdAt: '',
  },
  {
    id: 'preview-11',
    treeId: 'preview',
    category: 'ornament',
    kind: 'evil_eye',
    color: 'sapphire',
    accentColor: 'gold',
    senderName: 'Deniz',
    isAnonymous: false,
    message: null,
    isSealed: false,
    moodEmoji: '🧿',
    posX: 0.92,
    posY: 3.55,
    posZ: 0.65,
    rotationY: 0.92,
    isOpened: true,
    ownerLiked: false,
    ownerReply: null,
    createdAt: '',
  },
  {
    id: 'preview-12',
    treeId: 'preview',
    category: 'letter',
    kind: 'wish_bottle',
    color: 'pearl',
    accentColor: 'gold',
    senderName: 'Ada',
    isAnonymous: false,
    message: null,
    isSealed: false,
    moodEmoji: '✨',
    posX: 1.42,
    posY: 2.25,
    posZ: 0.55,
    rotationY: 1.15,
    isOpened: true,
    ownerLiked: false,
    ownerReply: null,
    createdAt: '',
  },
];

function parseSlugFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/t\/([a-zA-Z0-9-]+)\/?$/);
  return match ? match[1].toLowerCase() : null;
}

const DEFAULT_DRAFT: TreeDesignDraft = {
  ownerName: '',
  title: '',
  greeting: '',
  theme: 'emerald',
  topper: 'star',
  lights: 'warm',
  backdrop: 'midnight',
  revealMode: 'instant',
};

export function App() {
  const [lang, setLang] = useState<Lang>(() => detectInitialLang());
  const t = getTranslations(lang);

  const [slug, setSlug] = useState<string | null>(() => parseSlugFromPath(window.location.pathname));
  const [myTrees, setMyTrees] = useState<SavedTreeSummary[]>(() => getMyTrees());

  const [tree, setTree] = useState<TreePublic | null>(null);
  const [decorations, setDecorations] = useState<DecorationPublic[]>([]);
  const [loadingTree, setLoadingTree] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [previewScene, setPreviewScene] = useState<BackdropStyle | null>(null);

  const sceneRef = useRef<TreeSceneHandle | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [quality, setQuality] = useState<QualityPreset>(() => detectDefaultQuality());
  const [roomLightsOn, setRoomLightsOn] = useState(true);
  const [treeLightsOn, setTreeLightsOn] = useState(true);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [musicAwaitingTap, setMusicAwaitingTap] = useState(
    () => holidayOrchestra.getState().awaitingGesture,
  );

  const changeQuality = (next: QualityPreset) => {
    setQuality(next);
    try {
      localStorage.setItem('benimagacim_quality', next);
    } catch {
      // ignore
    }
    const labels: Record<QualityPreset, { tr: string; en: string }> = {
      performance: { tr: 'Performans modu (Akıcı 60 FPS)', en: 'Performance mode (Smooth 60 FPS)' },
      balanced: { tr: 'Dengeli grafik modu aktif', en: 'Balanced graphics mode active' },
      ultra: { tr: 'Çok Yüksek Kalite modu aktif', en: 'Ultra Quality mode active' },
    };
    showToast(lang === 'tr' ? labels[next].tr : labels[next].en);
  };

  const canFullscreen =
    typeof document !== 'undefined' &&
    Boolean(
      document.documentElement.requestFullscreen ||
        (document.documentElement as unknown as { webkitRequestFullscreen?: () => Promise<void> })
          .webkitRequestFullscreen,
    );

  useEffect(() => {
    const onFsChange = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(document.fullscreenElement || doc.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
        webkitExitFullscreen?: () => Promise<void>;
      };
      const el = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };
      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      } else {
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      }
    } catch {
      // gracefully ignore on browsers restricting fullscreen
    }
  };

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [welcomeCollapsed, setWelcomeCollapsed] = useState(false);
  const [draft, setDraft] = useState<TreeDesignDraft>(DEFAULT_DRAFT);
  const [savingTree, setSavingTree] = useState(false);
  const [treeFormError, setTreeFormError] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [placementCategory, setPlacementCategory] = useState<DecorationCategory | null>(null);
  const [pickedSpot, setPickedSpot] = useState<{
    posX: number;
    posY: number;
    posZ: number;
    rotationY: number;
  } | null>(null);
  const [addingDeco, setAddingDeco] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const [selectedDecoration, setSelectedDecoration] = useState<DecorationPublic | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showInbox, setShowInbox] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3400);
  }, []);

  const switchLang = (next: Lang) => {
    setLang(next);
    try {
      localStorage.setItem('noeltree_lang', next);
    } catch {
      // ignore
    }
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
  };

  const navigate = useCallback((path: string) => {
    window.history.pushState({}, '', path);
    setSlug(parseSlugFromPath(path));
    setShowCreateModal(false);
    setShowEditModal(false);
    setShowAddModal(false);
    setShowInbox(false);
    setShowShareModal(false);
    setSelectedDecoration(null);
    setPlacementCategory(null);
    setPickedSpot(null);
  }, []);

  useEffect(() => {
    const onPop = () => {
      setSlug(parseSlugFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const loadTree = useCallback(async (targetSlug: string) => {
    setLoadingTree(true);
    setNotFound(false);

    const params = new URLSearchParams(window.location.search);
    const keyParam = params.get('key');
    if (keyParam) {
      saveOwnerToken(targetSlug, keyParam);
      window.history.replaceState({}, '', `/t/${targetSlug}`);
    }

    try {
      const data = await fetchTreeApi(targetSlug, keyParam);
      setTree(data.tree);
      setDecorations(data.decorations);
      setMyTrees(getMyTrees());
    } catch {
      setTree(null);
      setDecorations([]);
      setNotFound(true);
    } finally {
      setLoadingTree(false);
    }
  }, []);

  useEffect(() => {
    if (slug) {
      void loadTree(slug);
    } else {
      setTree(null);
      setDecorations([]);
      setNotFound(false);
    }
  }, [slug, loadTree]);

  const handleCreateTree = async () => {
    if (!draft.ownerName.trim() || savingTree) return;
    setSavingTree(true);
    setTreeFormError(null);
    try {
      const res = await createTreeApi({
        ownerName: draft.ownerName.trim(),
        title: draft.title.trim() || undefined,
        greeting: draft.greeting.trim() || undefined,
        theme: draft.theme,
        topper: draft.topper,
        lights: draft.lights,
        backdrop: draft.backdrop,
        revealMode: draft.revealMode,
        language: lang,
      });
      playPlaceChime();
      setMyTrees(getMyTrees());
      setTree(res.tree);
      setDecorations([]);
      setShowCreateModal(false);
      window.history.pushState({}, '', `/t/${res.tree.slug}`);
      setSlug(res.tree.slug);
      setShowShareModal(true);
    } catch (err) {
      setTreeFormError(err instanceof Error ? err.message : 'Error creating tree');
    } finally {
      setSavingTree(false);
    }
  };

  const handleUpdateTree = async () => {
    if (!tree || savingTree) return;
    setSavingTree(true);
    setTreeFormError(null);
    try {
      const res = await updateTreeApi(tree.slug, {
        title: draft.title.trim() || tree.title,
        greeting: draft.greeting.trim(),
        theme: draft.theme,
        topper: draft.topper,
        lights: draft.lights,
        backdrop: draft.backdrop,
        revealMode: draft.revealMode,
      });
      setTree(res.tree);
      setShowEditModal(false);
      showToast(t.savedToast);
      if (res.tree.isUnlocked && !tree.isUnlocked) {
        void loadTree(tree.slug);
      }
    } catch (err) {
      setTreeFormError(err instanceof Error ? err.message : 'Error saving tree');
    } finally {
      setSavingTree(false);
    }
  };

  const handleAddDecoration = async (payload: CreateDecorationPayload) => {
    if (!tree || addingDeco) return;
    setAddingDeco(true);
    setAddError(null);
    try {
      const res = await createDecorationApi(tree.slug, payload);
      const added = res.decoration;
      setDecorations((prev) => [added, ...prev]);
      setTree((prev) => (prev ? { ...prev, decorationCount: prev.decorationCount + 1 } : prev));
      setShowAddModal(false);
      setPickedSpot(null);
      setPlacementCategory(null);
      playPlaceChime();
      showToast(t.addedSuccessToast);
      setTimeout(() => {
        sceneRef.current?.focusOnDecoration(added);
      }, 150);
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Could not place decoration');
    } finally {
      setAddingDeco(false);
    }
  };

  const handleSelectDecoration = useCallback(
    async (item: DecorationPublic) => {
      if (!tree) return;
      playOpenChime();
      setSelectedDecoration(item);
      sceneRef.current?.focusOnDecoration(item);

      if (tree.isOwner && !item.isOpened) {
        try {
          const res = await reactDecorationApi(tree.slug, item.id, { isOpened: true });
          setDecorations((prev) =>
            prev.map((d) => (d.id === item.id ? { ...d, isOpened: true } : d)),
          );
          setSelectedDecoration((cur) =>
            cur && cur.id === item.id ? { ...cur, isOpened: res.decoration.isOpened } : cur,
          );
        } catch {
          // ignore
        }
      }
    },
    [tree],
  );

  const handleToggleLike = async (item: DecorationPublic) => {
    if (!tree || !tree.isOwner) return;
    const nextLiked = !item.ownerLiked;
    if (nextLiked) playHeartChime();
    try {
      const res = await reactDecorationApi(tree.slug, item.id, { ownerLiked: nextLiked });
      setDecorations((prev) =>
        prev.map((d) => (d.id === item.id ? { ...d, ownerLiked: res.decoration.ownerLiked } : d)),
      );
      setSelectedDecoration((cur) =>
        cur && cur.id === item.id ? { ...cur, ownerLiked: res.decoration.ownerLiked } : cur,
      );
    } catch {
      // ignore
    }
  };

  const handleSendReply = async (item: DecorationPublic, reply: string) => {
    if (!tree || !tree.isOwner) return;
    const res = await reactDecorationApi(tree.slug, item.id, { ownerReply: reply });
    setDecorations((prev) =>
      prev.map((d) => (d.id === item.id ? { ...d, ownerReply: res.decoration.ownerReply } : d)),
    );
    setSelectedDecoration((cur) =>
      cur && cur.id === item.id ? { ...cur, ownerReply: res.decoration.ownerReply } : cur,
    );
    playHeartChime();
  };

  const handleDeleteDecoration = async (item: DecorationPublic) => {
    if (!tree || !tree.isOwner) return;
    await deleteDecorationApi(tree.slug, item.id);
    setDecorations((prev) => prev.filter((d) => d.id !== item.id));
    setTree((prev) =>
      prev ? { ...prev, decorationCount: Math.max(0, prev.decorationCount - 1) } : prev,
    );
    setSelectedDecoration(null);
  };

  const handleUnlockEarly = async () => {
    if (!tree || !tree.isOwner) return;
    await updateTreeApi(tree.slug, { revealMode: 'instant' });
    await loadTree(tree.slug);
    setSelectedDecoration(null);
    playOpenChime();
  };

  const handleQuickSnapshot = () => {
    const dataUrl = sceneRef.current?.captureSnapshot();
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${tree?.slug ?? 'noel-atelier'}.png`;
    a.click();
  };

  const activeTheme = showCreateModal || showEditModal ? draft.theme : (tree?.theme ?? draft.theme);
  const activeTopper =
    showCreateModal || showEditModal ? draft.topper : (tree?.topper ?? draft.topper);
  const activeLights =
    showCreateModal || showEditModal ? draft.lights : (tree?.lights ?? draft.lights);
  const activeBackdrop =
    showCreateModal || showEditModal
      ? draft.backdrop
      : (previewScene ?? tree?.backdrop ?? draft.backdrop);

  // Sync the 12-track studio orchestra to the active cultural home & arm seamless Turkish autoplay on load
  useEffect(() => {
    const opt = BACKDROP_OPTIONS.find((b) => b.id === activeBackdrop) ?? BACKDROP_OPTIONS[0];
    holidayOrchestra.setCulture(opt.culture);
  }, [activeBackdrop]);

  useEffect(() => {
    holidayOrchestra.armAutoplay();
    const unsub = holidayOrchestra.subscribe(() => {
      const st = holidayOrchestra.getState();
      setMusicAwaitingTap(st.awaitingGesture && !st.isPlaying);
    });
    return unsub;
  }, []);

  const visibleDecorations = slug ? decorations : LANDING_PREVIEW_DECORATIONS;
  const unreadCount = tree?.isOwner ? decorations.filter((d) => !d.isOpened).length : 0;

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#181310] text-[#faf4e8]">
      {/* FULL-VIEWPORT ARCHITECTURAL EUROPEAN 3D SALON */}
      <div className="absolute inset-0 z-0">
        <TreeScene3D
          ref={sceneRef}
          theme={activeTheme}
          topper={activeTopper}
          lights={activeLights}
          backdrop={activeBackdrop}
          decorations={visibleDecorations}
          isOwner={Boolean(tree?.isOwner)}
          lang={lang}
          autoRotate={autoRotate}
          quality={quality}
          roomLightsOn={roomLightsOn}
          treeLightsOn={treeLightsOn}
          placementCategory={placementCategory}
          pickedSpot={pickedSpot}
          onPickSpot={(spot) => {
            setPickedSpot(spot);
            setPlacementCategory(null);
            setShowAddModal(true);
            playPlaceChime();
          }}
          onSelectDecoration={slug ? handleSelectDecoration : undefined}
        />
      </div>

      {/* TOP BENIMAGACIM BAR */}
      <header className="safe-top pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-1 px-2 pb-2 sm:gap-2 sm:px-5">
        <div className="pointer-events-auto flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPreviewScene(null);
              navigate('/');
            }}
            className="pine-pill flex shrink-0 items-center rounded-full py-1.5 pl-2 pr-2.5 transition hover:border-[#e6c576] sm:pl-2.5 sm:pr-4"
          >
            <BenimAgacimLogo />
          </button>

          {slug && tree && (
            <div className="pine-pill hidden items-center gap-2.5 rounded-full px-4 py-2 text-xs lg:flex">
              <span className="font-display text-sm font-semibold text-[#faf4e8]">
                {tree.title}
              </span>
              <span className="text-[#d4a64a]/50">•</span>
              <span className="text-[#ebe1ce]">
                {tree.decorationCount} {t.decorationsCount}
              </span>
              {tree.isOwner && (
                <span className="rounded-full bg-[#c8a252]/25 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#f0d188]">
                  {t.ownerBadge}
                </span>
              )}
              {tree.slug === 'demo' && (
                <span className="rounded-full bg-[#faf4e8]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#f0d188]">
                  {t.demoBadge}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Right Controls: Room & Tree Light Switches + Orchestra + SVG Flags + Fullscreen */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5">
          {/* Interactive Room Light & Tree Fairy-Light Switches (always accessible on desktop & mobile!) */}
          <div className="pine-pill flex items-center gap-0.5 rounded-full p-0.5 sm:p-1">
            <button
              type="button"
              onClick={() => setRoomLightsOn((v) => !v)}
              className={`flex h-7 items-center gap-1 rounded-full px-2 text-[11px] font-semibold transition sm:h-7.5 sm:px-2.5 ${
                roomLightsOn
                  ? 'bg-[#faf4e8]/12 text-[#f3d485] hover:bg-[#faf4e8]/20'
                  : 'bg-[#192844] text-[#9ec5ff] ring-1 ring-[#78a8ff]/45'
              }`}
              title={roomLightsOn ? t.roomLightsOn : t.roomLightsOff}
              aria-label={roomLightsOn ? t.roomLightsOn : t.roomLightsOff}
            >
              {roomLightsOn ? (
                <Lightbulb className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <MoonStar className="h-3.5 w-3.5 shrink-0" />
              )}
              <span className="hidden xl:inline">
                {lang === 'tr' ? (roomLightsOn ? 'Oda' : 'Gece') : roomLightsOn ? 'Room' : 'Night'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTreeLightsOn((v) => !v)}
              className={`flex h-7 items-center gap-1 rounded-full px-2 text-[11px] font-semibold transition sm:h-7.5 sm:px-2.5 ${
                treeLightsOn
                  ? 'bg-[#e4c170] text-[#1c130b] shadow-sm'
                  : 'text-[#faf4e8]/55 hover:text-[#faf4e8]/85'
              }`}
              title={treeLightsOn ? t.treeLightsOn : t.treeLightsOff}
              aria-label={treeLightsOn ? t.treeLightsOn : t.treeLightsOff}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden xl:inline">
                {lang === 'tr' ? 'Ağaç' : 'Tree'}
              </span>
            </button>
          </div>

          <MusicPlayer lang={lang} />

          {/* Compact Single-Tap Flag Switcher on Mobile (<640px) to guarantee ZERO overflow on 375px screens */}
          <button
            type="button"
            onClick={() => switchLang(lang === 'tr' ? 'en' : 'tr')}
            className="pine-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition hover:border-[#e6c576] sm:hidden"
            title={lang === 'tr' ? 'Switch to English' : 'Türkçeye Geç'}
            aria-label={lang === 'tr' ? 'Switch to English' : 'Türkçeye Geç'}
          >
            {lang === 'tr' ? (
              <FlagTR className="h-3.5 w-5 rounded-[2px] shadow-xs" />
            ) : (
              <FlagEN className="h-3.5 w-5 rounded-[2px] shadow-xs" />
            )}
          </button>

          {/* Crisp SVG Flag Segmented Language Switcher on Desktop/Tablet */}
          <div className="pine-pill hidden items-center gap-0.5 rounded-full p-1 text-[11px] font-bold sm:flex">
            <button
              type="button"
              onClick={() => switchLang('tr')}
              className={`flex items-center gap-1 rounded-full px-2 py-1 transition ${
                lang === 'tr'
                  ? 'bg-[#e4c170] text-[#1c130b] shadow-sm'
                  : 'text-[#faf4e8]/80 hover:text-[#faf4e8]'
              }`}
              title="Türkçe"
            >
              <FlagTR className="h-3.5 w-5 shrink-0 rounded-[2px] shadow-xs" />
              <span>TR</span>
            </button>
            <button
              type="button"
              onClick={() => switchLang('en')}
              className={`flex items-center gap-1 rounded-full px-2 py-1 transition ${
                lang === 'en'
                  ? 'bg-[#e4c170] text-[#1c130b] shadow-sm'
                  : 'text-[#faf4e8]/80 hover:text-[#faf4e8]'
              }`}
              title="English"
            >
              <FlagEN className="h-3.5 w-5 shrink-0 rounded-[2px] shadow-xs" />
              <span>EN</span>
            </button>
          </div>

          {canFullscreen && (
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="pine-pill flex h-8 w-8 items-center justify-center rounded-full transition hover:border-[#e6c576] sm:h-9 sm:w-9"
              title={
                isFullscreen
                  ? lang === 'tr'
                    ? 'Tam Ekrandan Çık'
                    : 'Exit Fullscreen'
                  : lang === 'tr'
                    ? 'Tam Ekran'
                    : 'Fullscreen'
              }
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5 text-[#e4c170]" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5 text-[#e4c170]" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className="pine-pill hidden h-9 w-9 items-center justify-center rounded-full transition hover:border-[#e6c576] md:flex"
            title={autoRotate ? t.autoRotateOn : t.autoRotateOff}
          >
            {autoRotate ? <Pause className="h-3.5 w-3.5 text-[#e4c170]" /> : <Play className="h-3.5 w-3.5 text-[#e4c170]" />}
          </button>

          <button
            type="button"
            onClick={toggleSound}
            className="pine-pill hidden h-9 w-9 items-center justify-center rounded-full transition hover:border-[#e6c576] lg:flex"
            title={soundOn ? t.soundOn : t.soundOff}
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5 text-[#e4c170]" /> : <VolumeX className="h-3.5 w-3.5 text-[#faf4e8]/60" />}
          </button>

          {slug && tree && (
            <button
              type="button"
              onClick={handleQuickSnapshot}
              className="pine-pill hidden h-9 w-9 items-center justify-center rounded-full transition hover:border-[#e6c576] md:flex"
              title={t.snapshotBtn}
            >
              <Camera className="h-3.5 w-3.5 text-[#e4c170]" />
            </button>
          )}
        </div>
      </header>

      {/* PLACEMENT PICKING BANNER */}
      {placementCategory && (
        <div className="pointer-events-auto fixed left-1/2 top-20 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full border border-[#e4c170] bg-[#163427]/95 px-5 py-2.5 text-xs font-semibold text-[#faf4e8] shadow-2xl backdrop-blur-md">
          <IconNorthStar className="h-4 w-4 animate-pulse text-[#e4c170]" />
          <span>{t.tapTreeBanner}</span>
          <button
            type="button"
            onClick={() => {
              setPlacementCategory(null);
              setShowAddModal(true);
            }}
            className="rounded-full bg-[#faf4e8]/15 px-3 py-1 text-[11px] text-[#f0d188] hover:bg-[#faf4e8]/25"
          >
            {t.cancelPick}
          </button>
        </div>
      )}

      {/* ONE-TAP AUTOPLAY AUDIO PROMPT (Shown only if mobile/web browser blocked autoplay before first gesture) */}
      {musicAwaitingTap && !placementCategory && !showCreateModal && !showAddModal && (
        <div className="pointer-events-none fixed inset-x-0 bottom-20 z-40 flex justify-center px-3 sm:bottom-6 sm:left-6 sm:right-auto sm:justify-start sm:px-0">
          <button
            type="button"
            onClick={() => void holidayOrchestra.play()}
            className="pointer-events-auto brass-btn flex animate-pulse items-center gap-2 rounded-full px-4 py-2 text-xs font-bold shadow-2xl"
          >
            <Music className="h-3.5 w-3.5" />
            <span>
              {lang === 'tr' ? 'Müziği Başlat • Yılbaşı Orkestrası' : 'Tap to Start Holiday Orchestra'}
            </span>
          </button>
        </div>
      )}

      {/* 3-WAY GRAPHICS QUALITY SELECTOR (Desktop Bottom-Right — always accessible!) */}
      <div className="pointer-events-none fixed bottom-4 right-5 z-30 hidden sm:block">
        <div
          className="pine-pill pointer-events-auto grid grid-cols-3 gap-0.5 rounded-full p-1 text-[11px] font-semibold"
          role="group"
          aria-label={lang === 'tr' ? 'Grafik Kalitesi' : 'Graphics Quality'}
        >
          {(
            [
              { id: 'performance', tr: 'Performans', en: 'Performance', icon: Zap },
              { id: 'balanced', tr: 'Dengeli', en: 'Balanced', icon: Gauge },
              { id: 'ultra', tr: 'Çok Yüksek', en: 'Ultra', icon: Sparkles },
            ] as const
          ).map((q) => {
            const Icon = q.icon;
            const active = quality === q.id;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => changeQuality(q.id)}
                className={`flex items-center justify-center gap-1 rounded-full px-2.5 py-1 transition ${
                  active
                    ? 'bg-[#e4c170] text-[#1c130b] shadow-sm'
                    : 'text-[#faf4e8]/80 hover:text-[#faf4e8]'
                }`}
              >
                <Icon className="h-3 w-3 shrink-0" />
                <span>{lang === 'tr' ? q.tr : q.en}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* LANDING WELCOME HERO OVERLAY (Clearly explains site logic + prominent Create Tree CTA!) */}
      {!slug && !showCreateModal && (
        <main className="safe-bottom pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 pt-16 sm:p-7 sm:pt-22">
          {welcomeCollapsed ? (
            <div className="pointer-events-auto flex w-full flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDraft({ ...DEFAULT_DRAFT, backdrop: activeBackdrop });
                    setTreeFormError(null);
                    setShowCreateModal(true);
                  }}
                  className="burgundy-btn flex items-center gap-2 rounded-2xl px-5 py-3 text-xs font-semibold tracking-wide transition sm:text-sm"
                >
                  <IconNorthStar className="h-4 w-4 text-[#e7c77a]" />
                  <span>{t.createMyTree}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setWelcomeCollapsed(false)}
                  className="pine-pill rounded-2xl px-4 py-3 text-xs font-semibold transition hover:border-[#e6c576]"
                >
                  {lang === 'tr' ? 'Nasıl Çalışır?' : 'How It Works'}
                </button>
              </div>
              {/* Mobile 3-way Quality Bar when exploring the scene */}
              <div className="pine-pill grid w-full max-w-sm grid-cols-3 gap-0.5 rounded-full p-1 text-[11px] font-bold sm:hidden">
                {(
                  [
                    { id: 'performance', tr: 'Performans', en: 'Perf', icon: Zap },
                    { id: 'balanced', tr: 'Dengeli', en: 'Balanced', icon: Gauge },
                    { id: 'ultra', tr: 'Yüksek', en: 'Ultra', icon: Sparkles },
                  ] as const
                ).map((q) => {
                  const Icon = q.icon;
                  const active = quality === q.id;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => changeQuality(q.id)}
                      className={`flex items-center justify-center gap-1 rounded-full py-1.5 transition ${
                        active ? 'bg-[#e4c170] text-[#1c130b] shadow-sm' : 'text-[#faf4e8]/80'
                      }`}
                    >
                      <Icon className="h-3 w-3 shrink-0" />
                      <span>{lang === 'tr' ? q.tr : q.en}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="pointer-events-auto hearth-panel max-h-[82dvh] max-w-md overflow-y-auto rounded-[28px] p-5 sm:p-7">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#e5c476]">
                  <IconHollyWreath className="h-4 w-4" />
                  <span>{t.heroBadge}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setWelcomeCollapsed(true)}
                  className="rounded-full border border-[#c8a252]/30 px-2.5 py-1 text-[10px] font-semibold text-[#e6dac6]/80 transition hover:border-[#e5c476] hover:text-[#faf4e8]"
                >
                  {lang === 'tr' ? 'Sahneyi Gör' : 'View Room'}
                </button>
              </div>

              <h1 className="font-display mt-3 text-3xl font-semibold leading-[1.12] text-[#faf4e8] sm:text-4xl">
                {t.heroTitle}
              </h1>

              <p className="mt-2.5 text-xs leading-relaxed text-[#ece0cc]/92 sm:text-sm">
                {t.heroSubtitle}
              </p>

              {/* Crystal-clear 3-Step Logic Explainer right inside Welcome Card (visible on Desktop & Mobile!) */}
              <div className="mt-4 space-y-2 rounded-2xl border border-[#c8a252]/25 bg-[#faf4e8]/6 p-3.5">
                {[
                  { num: '1', title: t.step1Title, desc: t.step1Desc },
                  { num: '2', title: t.step2Title, desc: t.step2Desc },
                  { num: '3', title: t.step3Title, desc: t.step3Desc },
                ].map((step) => (
                  <div key={step.num} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#e4c170] text-[11px] font-extrabold text-[#1c130b]">
                      {step.num}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-[#f3d997]">
                        {step.title.replace(/^\d+\.\s*/, '')}
                      </div>
                      <div className="text-[11px] leading-snug text-[#e6dac6]/80">{step.desc}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Prominent Primary CTA + Demo Button */}
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setDraft({ ...DEFAULT_DRAFT, backdrop: activeBackdrop });
                    setTreeFormError(null);
                    setShowCreateModal(true);
                  }}
                  className="burgundy-btn flex flex-1 items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold tracking-wide transition"
                >
                  <IconNorthStar className="h-4 w-4 text-[#e7c77a]" />
                  <span>{lang === 'tr' ? 'Ağacını Oluştur' : 'Create Your Tree'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPreviewScene(null);
                    navigate('/t/demo');
                  }}
                  className="pine-pill flex items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-xs font-semibold transition hover:border-[#e6c576] sm:text-sm"
                >
                  <IconRibbonGift className="h-4 w-4 text-[#e4c170]" />
                  <span>{t.exploreDemo}</span>
                </button>
              </div>

              {/* Instant 4-Culture Holiday Home Live Switcher */}
              <div className="mt-4 border-t border-[#c8a252]/25 pt-3.5">
                <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#e5c476]/85">
                  {lang === 'tr' ? '4 FARKLI YILBAŞI EVİNİ CANLI DENE' : 'PREVIEW ALL 4 HOLIDAY HOMES LIVE'}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {BACKDROP_OPTIONS.map((opt) => {
                    const active = activeBackdrop === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setDraft((d) => ({ ...d, backdrop: opt.id }));
                          setPreviewScene(opt.id);
                        }}
                        className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-[11px] font-semibold transition ${
                          active
                            ? 'border-[#e5c476] bg-[#e5c476]/20 text-[#faf4e8]'
                            : 'border-[#c8a252]/25 bg-white/5 text-[#e6dac6]/80 hover:border-[#e5c476]/60'
                        }`}
                      >
                        <span
                          className="h-4 w-4 shrink-0 rounded-full border border-white/25"
                          style={{ background: opt.swatch }}
                        />
                        <span className="truncate">{lang === 'tr' ? opt.tr : opt.en}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3-Way Graphics Quality Selector (Mobile & Quick Access inside Welcome Card) */}
              <div className="mt-3.5 border-t border-[#c8a252]/25 pt-3">
                <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#e5c476]/85">
                  {lang === 'tr' ? 'GRAFİK MODU (CİHAZINA GÖRE SEÇ)' : 'GRAPHICS MODE'}
                </div>
                <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#c8a252]/25 bg-[#120d0a]/55 p-1">
                  {(
                    [
                      { id: 'performance', tr: 'Performans', en: 'Perf', icon: Zap },
                      { id: 'balanced', tr: 'Dengeli', en: 'Balanced', icon: Gauge },
                      { id: 'ultra', tr: 'Yüksek', en: 'Ultra', icon: Sparkles },
                    ] as const
                  ).map((q) => {
                    const Icon = q.icon;
                    const active = quality === q.id;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => changeQuality(q.id)}
                        className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition ${
                          active
                            ? 'bg-[#e4c170] text-[#1c130b] shadow-sm'
                            : 'text-[#e6dac6]/80 hover:text-[#faf4e8]'
                        }`}
                      >
                        <Icon className="h-3 w-3 shrink-0" />
                        <span>{lang === 'tr' ? q.tr : q.en}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {myTrees.length > 0 && (
                <div className="mt-4 border-t border-[#c8a252]/25 pt-3.5">
                  <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#e5c476]/85">
                    {t.myTrees}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {myTrees.slice(0, 4).map((mt) => (
                      <button
                        key={mt.slug}
                        type="button"
                        onClick={() => navigate(`/t/${mt.slug}`)}
                        className="rounded-full border border-[#c8a252]/35 bg-[#faf4e8]/10 px-3 py-1 text-xs font-medium text-[#faf4e8] transition hover:bg-[#faf4e8]/20"
                      >
                        {mt.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      )}

      {/* TREE VIEW HUD */}
      {slug && !loadingTree && tree && !placementCategory && (
        <>
          {/* Greeting Ribbon + Mobile Stacked 4-Home Switcher (zero overlap on 390px!) */}
          <div className="pointer-events-none fixed inset-x-0 top-14 z-20 flex flex-col items-center gap-2 px-3 sm:top-16 sm:px-4">
            {tree.greeting && (
              <div className="pointer-events-auto hearth-panel max-w-lg rounded-2xl px-4 py-2 text-center">
                <div className="font-display text-sm font-semibold text-[#faf4e8] md:hidden">
                  {tree.title}
                </div>
                <p className="font-display text-xs italic text-[#f3e6cf] sm:text-sm">
                  {tree.greeting}
                </p>
              </div>
            )}

            {/* Mobile 2x2 Compact 4-Home Grid below greeting card (zero clipping, zero overlap!) */}
            {tree.slug === 'demo' && (
              <div className="pointer-events-auto grid w-full max-w-sm grid-cols-2 gap-1.5 sm:hidden">
                {BACKDROP_OPTIONS.map((opt) => {
                  const active = activeBackdrop === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPreviewScene(opt.id)}
                      className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-semibold backdrop-blur-md transition ${
                        active
                          ? 'border-[#e5c476] bg-[#163427]/95 text-[#faf4e8] shadow-md'
                          : 'border-[#c8a252]/30 bg-[#181310]/72 text-[#e6dac6]/85'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/25"
                        style={{ background: opt.swatch }}
                      />
                      <span className="truncate">{lang === 'tr' ? opt.tr : opt.en}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Desktop Left Quick 4-Home Scene Preview Switcher on Demo Tree */}
          {tree.slug === 'demo' && (
            <div className="pointer-events-none fixed left-4 top-20 z-20 hidden sm:block">
              <div className="pointer-events-auto flex flex-col gap-1.5">
                {BACKDROP_OPTIONS.map((opt) => {
                  const active = activeBackdrop === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPreviewScene(opt.id)}
                      className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold backdrop-blur-md transition ${
                        active
                          ? 'border-[#e5c476] bg-[#163427]/95 text-[#faf4e8] shadow-lg'
                          : 'border-[#c8a252]/30 bg-[#181310]/72 text-[#e6dac6]/85 hover:border-[#e5c476]'
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-white/25"
                        style={{ background: opt.swatch }}
                      />
                      <span>{lang === 'tr' ? opt.tr : opt.en}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Bottom Dock (Safe-Area Ready for iOS & Android) */}
          <div className="safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2 px-3 pt-2 sm:px-6">
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setAddError(null);
                  setPickedSpot(null);
                  setShowAddModal(true);
                }}
                className="burgundy-btn flex items-center gap-2 rounded-2xl px-5 py-3 text-xs font-semibold tracking-wide transition sm:text-sm"
              >
                <IconRibbonGift className="h-4 w-4 text-[#e7c77a]" />
                <span>{t.decorateBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowInbox(true)}
                className="pine-pill relative flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold transition hover:border-[#e6c576] sm:text-sm"
              >
                <Inbox className="h-4 w-4 text-[#e4c170]" />
                <span>
                  {t.inboxBtn} ({decorations.length})
                </span>
                {unreadCount > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#8f2030] px-1.5 text-[10px] font-bold text-[#faf4e8] ring-2 ring-[#e4c170]">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowShareModal(true)}
                className="brass-btn flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold tracking-wide transition sm:text-sm"
              >
                <Share2 className="h-4 w-4" />
                <span>{t.shareBtn}</span>
              </button>

              {tree.isOwner ? (
                <button
                  type="button"
                  onClick={() => {
                    setDraft({
                      ownerName: tree.ownerName,
                      title: tree.title,
                      greeting: tree.greeting,
                      theme: tree.theme,
                      topper: tree.topper,
                      lights: tree.lights,
                      backdrop: tree.backdrop,
                      revealMode: tree.revealMode,
                    });
                    setTreeFormError(null);
                    setShowEditModal(true);
                  }}
                  className="pine-pill flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold transition hover:border-[#e6c576] sm:text-sm"
                >
                  <Palette className="h-4 w-4 text-[#e4c170]" />
                  <span className="hidden sm:inline">{t.customizeBtn}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    navigate('/');
                    setTimeout(() => setShowCreateModal(true), 50);
                  }}
                  className="pine-pill flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold transition hover:border-[#e6c576]"
                >
                  <IconSpruceTree className="h-4 w-4 text-[#e4c170]" />
                  <span className="hidden sm:inline">{t.createOwnCta}</span>
                </button>
              )}
            </div>

            {/* Mobile 3-Way Graphics Quality Bar (Performans | Dengeli | Yüksek) inside Tree View */}
            <div className="pine-pill pointer-events-auto grid w-full max-w-[348px] grid-cols-3 gap-0.5 rounded-full p-1 text-[10.5px] font-bold sm:hidden">
              {(
                [
                  { id: 'performance', tr: 'Performans', en: 'Perf', icon: Zap },
                  { id: 'balanced', tr: 'Dengeli', en: 'Balanced', icon: Gauge },
                  { id: 'ultra', tr: 'Yüksek', en: 'Ultra', icon: Sparkles },
                ] as const
              ).map((q) => {
                const Icon = q.icon;
                const active = quality === q.id;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => changeQuality(q.id)}
                    className={`flex items-center justify-center gap-1 rounded-full py-1 transition ${
                      active ? 'bg-[#e4c170] text-[#1c130b] shadow-sm' : 'text-[#faf4e8]/80'
                    }`}
                  >
                    <Icon className="h-3 w-3 shrink-0" />
                    <span>{lang === 'tr' ? q.tr : q.en}</span>
                  </button>
                );
              })}
            </div>

            <div className="rounded-full bg-[#181310]/60 px-3.5 py-1 text-[11px] text-[#e6dac6]/85 backdrop-blur-xs">
              {t.rotateHint}
            </div>
          </div>
        </>
      )}

      {/* LOADING STATE */}
      {slug && loadingTree && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#140e0a]/55 backdrop-blur-xs">
          <div className="atelier-card flex items-center gap-3 rounded-2xl px-6 py-4 text-sm font-semibold text-[#2b211a]">
            <IconNorthStar className="h-5 w-5 animate-spin text-[#8f2030]" />
            <span>{t.loadingTree}</span>
          </div>
        </div>
      )}

      {/* NOT FOUND STATE */}
      {slug && !loadingTree && notFound && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#140e0a]/70 p-4 backdrop-blur-sm">
          <div className="atelier-card max-w-sm rounded-[28px] p-7 text-center">
            <IconSpruceTree className="mx-auto h-10 w-10 text-[#1d4e38]" />
            <h2 className="font-display mt-3 text-2xl font-semibold text-[#2b211a]">
              {t.notFoundTitle}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#6d5a47]">{t.notFoundDesc}</p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="forest-btn mt-5 inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-xs font-semibold"
            >
              <Home className="h-4 w-4" />
              <span>{t.goHome}</span>
            </button>
          </div>
        </div>
      )}

      {/* CREATE / EDIT TREE DRAWER */}
      {(showCreateModal || showEditModal) && (
        <CreateTreeModal
          mode={showCreateModal ? 'create' : 'edit'}
          lang={lang}
          draft={draft}
          submitting={savingTree}
          error={treeFormError}
          onChange={setDraft}
          onSubmit={showCreateModal ? handleCreateTree : handleUpdateTree}
          onClose={() => {
            setShowCreateModal(false);
            setShowEditModal(false);
          }}
        />
      )}

      {/* ADD DECORATION MODAL */}
      {showAddModal && tree && (
        <AddDecorationModal
          lang={lang}
          ownerName={tree.ownerName}
          pickedSpot={pickedSpot}
          submitting={addingDeco}
          error={addError}
          onStartPickSpot={(cat) => {
            setPlacementCategory(cat);
            setShowAddModal(false);
          }}
          onClearPickedSpot={() => setPickedSpot(null)}
          onSubmit={handleAddDecoration}
          onClose={() => {
            setShowAddModal(false);
            setPickedSpot(null);
            setPlacementCategory(null);
          }}
        />
      )}

      {/* INSPECT DECORATION MODAL */}
      {selectedDecoration && tree && (
        <InspectDecorationModal
          lang={lang}
          tree={tree}
          item={selectedDecoration}
          onToggleLike={handleToggleLike}
          onSendReply={handleSendReply}
          onDelete={handleDeleteDecoration}
          onUnlockEarly={handleUnlockEarly}
          onClose={() => setSelectedDecoration(null)}
        />
      )}

      {/* SHARE MODAL */}
      {showShareModal && tree && (
        <ShareModal
          lang={lang}
          tree={tree}
          onCaptureCanvas={() => sceneRef.current?.captureSnapshot() ?? null}
          onClose={() => setShowShareModal(false)}
        />
      )}

      {/* INBOX DRAWER */}
      {showInbox && tree && (
        <InboxDrawer
          lang={lang}
          isOwner={tree.isOwner}
          decorations={decorations}
          onSelect={(item) => void handleSelectDecoration(item)}
          onClose={() => setShowInbox(false)}
        />
      )}

      {/* TOAST */}
      {toast && (
        <div className="fixed left-1/2 top-20 z-50 -translate-x-1/2 animate-float-slow">
          <div className="atelier-card rounded-full px-5 py-2.5 text-xs font-semibold text-[#1d4e38] shadow-2xl">
            ✦ {toast}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
