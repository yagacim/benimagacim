import type {
  BackdropStyle,
  ColorPresetId,
  DecorationCategory,
  DecorationKind,
  DecorationPublic,
  Lang,
  LightsStyle,
  RevealMode,
  TopperType,
  TreePublic,
  TreeTheme,
} from '../shared/types';

export interface TreeRow {
  id: string;
  slug: string;
  owner_name: string;
  title: string;
  greeting: string;
  theme: string;
  topper: string;
  lights: string;
  backdrop: string;
  reveal_mode: string;
  owner_token_hash: string;
  language: string;
  visit_count: number;
  created_at: string;
}

export interface DecorationRow {
  id: string;
  tree_id: string;
  category: string;
  kind: string;
  color: string;
  accent_color: string;
  sender_name: string;
  is_anonymous: number;
  message: string;
  mood_emoji: string;
  pos_x: number;
  pos_y: number;
  pos_z: number;
  rotation_y: number;
  is_opened: number;
  owner_liked: number;
  owner_reply: string | null;
  created_at: string;
}

const SLUG_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

function randomChars(length: number): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += SLUG_ALPHABET[bytes[i] % SLUG_ALPHABET.length];
  }
  return out;
}

const TURKISH_MAP: Record<string, string> = {
  ç: 'c',
  Ç: 'c',
  ğ: 'g',
  Ğ: 'g',
  ı: 'i',
  İ: 'i',
  ö: 'o',
  Ö: 'o',
  ş: 's',
  Ş: 's',
  ü: 'u',
  Ü: 'u',
};

export function generateSlug(ownerName: string): string {
  const normalized = ownerName
    .split('')
    .map((ch) => TURKISH_MAP[ch] ?? ch)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 18);

  const prefix = normalized.length >= 2 ? normalized : 'tree';
  return `${prefix}-${randomChars(5)}`;
}

export function generateOwnerToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function hashToken(token: string): Promise<string> {
  const data = new TextEncoder().encode(token);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function computeUnlockState(
  revealMode: RevealMode,
  createdAtIso: string,
): { isUnlocked: boolean; unlockDateIso: string | null } {
  if (revealMode === 'instant') {
    return { isUnlocked: true, unlockDateIso: null };
  }
  const created = new Date(createdAtIso);
  const year = Number.isNaN(created.getTime()) ? new Date().getUTCFullYear() : created.getUTCFullYear();
  const month = Number.isNaN(created.getTime()) ? new Date().getUTCMonth() : created.getUTCMonth();

  let target: Date;
  if (revealMode === 'christmas') {
    // Dec 25 of current season (if created after Dec 25, next year)
    const targetYear = month === 11 && created.getUTCDate() > 25 ? year + 1 : year;
    target = new Date(Date.UTC(targetYear, 11, 25, 0, 0, 0));
  } else {
    // Jan 1 of next year (if created in Jan 1-7, unlock immediately)
    const targetYear = month === 0 && created.getUTCDate() <= 7 ? year : year + 1;
    target = new Date(Date.UTC(targetYear, 0, 1, 0, 0, 0));
  }

  return {
    isUnlocked: Date.now() >= target.getTime(),
    unlockDateIso: target.toISOString(),
  };
}

export function treeRadiusAtY(y: number): number {
  const baseY = 0.78;
  const topY = 5.45;
  const t = Math.max(0, Math.min(1, (y - baseY) / (topY - baseY)));
  return (1 - t) * 1.98 + 0.14;
}

export function computeAutoPlacement(
  category: DecorationCategory,
  existing: Array<{ pos_x: number; pos_y: number; pos_z: number; category: string }>,
): { posX: number; posY: number; posZ: number; rotationY: number } {
  const randBytes = new Uint32Array(4);
  crypto.getRandomValues(randBytes);
  const rand = (idx: number) => randBytes[idx % randBytes.length] / 0xffffffff;

  // Room corner walls sit at x = -3.2 and z = -3.2; camera views from (+x, +z) around angle = PI/4.
  // Distribute decorations across the front 145-degree living-room arc so every piece is visible and clickable!
  const arcCenter = Math.PI / 4; // 45 deg (+X, +Z)

  if (category === 'gift') {
    const existingGifts = existing.filter((e) => e.category === 'gift');
    const count = existingGifts.length;
    for (let attempt = 0; attempt < 42; attempt++) {
      const idx = count + attempt;
      // Golden-ratio sweep across front floor arc [-0.30 .. +1.85] rad
      const u = ((idx * 0.6180339887 + rand(0) * 0.18) % 1);
      const angle = arcCenter - 1.05 + u * 2.1;
      const ring = Math.floor(idx / 6) % 3;
      const radius = 1.28 + ring * 0.52 + (attempt % 3) * 0.1;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const tooClose = existingGifts.some((g) => {
        const dx = g.pos_x - x;
        const dz = g.pos_z - z;
        return dx * dx + dz * dz < 0.36;
      });
      if (!tooClose || attempt === 41) {
        return {
          posX: Number(x.toFixed(3)),
          posY: 0,
          posZ: Number(z.toFixed(3)),
          rotationY: Number((Math.atan2(x, z) + (rand(1) - 0.5) * 0.7).toFixed(3)),
        };
      }
    }
  }

  // Ornaments & Letters sit gracefully on the front & sides of the tree branches
  const onTree = existing.filter((e) => e.category !== 'gift');
  const count = onTree.length;
  for (let attempt = 0; attempt < 56; attempt++) {
    const idx = count + attempt;
    const hBand = ((idx * 0.6180339887) % 1);
    const y = 1.28 + hBand * 3.55;
    const aBand = (((idx * 0.3819660113) + rand(0) * 0.12) % 1);
    const angle = arcCenter - 1.32 + aBand * 2.64; // ~150 deg visible arc
    const r = treeRadiusAtY(y) + (category === 'letter' ? 0.13 : 0.06);
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;

    const tooClose = onTree.some((o) => {
      const dx = o.pos_x - x;
      const dy = o.pos_y - y;
      const dz = o.pos_z - z;
      return dx * dx + dy * dy + dz * dz < 0.26;
    });
    if (!tooClose || attempt === 55) {
      return {
        posX: Number(x.toFixed(3)),
        posY: Number(y.toFixed(3)),
        posZ: Number(z.toFixed(3)),
        rotationY: Number(Math.atan2(x, z).toFixed(3)),
      };
    }
  }

  return { posX: 1.15, posY: 2.5, posZ: 1.15, rotationY: 0.78 };
}

export function serializeTree(
  row: TreeRow,
  decorationCount: number,
  isOwner: boolean,
): TreePublic {
  const revealMode = row.reveal_mode as RevealMode;
  const { isUnlocked, unlockDateIso } = computeUnlockState(revealMode, row.created_at);
  return {
    id: row.id,
    slug: row.slug,
    ownerName: row.owner_name,
    title: row.title,
    greeting: row.greeting,
    theme: row.theme as TreeTheme,
    topper: row.topper as TopperType,
    lights: row.lights as LightsStyle,
    backdrop: row.backdrop as BackdropStyle,
    revealMode,
    language: (row.language === 'en' ? 'en' : 'tr') as Lang,
    visitCount: row.visit_count,
    createdAt: row.created_at,
    isOwner,
    isUnlocked,
    unlockDateIso,
    decorationCount,
  };
}

export function serializeDecoration(
  row: DecorationRow,
  canReadMessage: boolean,
): DecorationPublic {
  return {
    id: row.id,
    treeId: row.tree_id,
    category: row.category as DecorationCategory,
    kind: row.kind as DecorationKind,
    color: row.color as ColorPresetId,
    accentColor: row.accent_color as ColorPresetId,
    senderName: row.is_anonymous ? '' : row.sender_name,
    isAnonymous: Boolean(row.is_anonymous),
    message: canReadMessage ? row.message : null,
    isSealed: !canReadMessage,
    moodEmoji: row.mood_emoji,
    posX: row.pos_x,
    posY: row.pos_y,
    posZ: row.pos_z,
    rotationY: row.rotation_y,
    isOpened: Boolean(row.is_opened),
    ownerLiked: Boolean(row.owner_liked),
    ownerReply: row.owner_reply,
    createdAt: row.created_at,
  };
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
