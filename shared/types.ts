export type Lang = 'tr' | 'en';

export type TreeTheme = 'emerald' | 'nordic' | 'champagne' | 'rose' | 'aurora';
export type TopperType = 'star' | 'snowflake' | 'crown' | 'bow';
export type LightsStyle = 'warm' | 'festive' | 'ice' | 'rose';
/** Architectural European room palettes (keeps legacy keys valid for existing DB rows) */
export type BackdropStyle = 'midnight' | 'cabin' | 'aurora' | 'sunset';
export type RevealMode = 'instant' | 'christmas' | 'newyear';

export type DecorationCategory = 'ornament' | 'gift' | 'letter';

export type OrnamentKind =
  | 'bauble'
  | 'finial'
  | 'nutcracker'
  | 'candycane'
  | 'snowman'
  | 'bell'
  | 'pinecone'
  | 'angel'
  | 'heart'
  | 'snowflake'
  | 'gingerbread'
  | 'stocking'
  | 'reindeer'
  | 'snow_globe'
  | 'mini_lantern'
  | 'cocoa_mug'
  | 'wooden_sled'
  | 'violin'
  | 'woodland_mushroom'
  | 'winter_bird'
  | 'evil_eye'
  | 'ice_skate'
  | 'velvet_bow';

export type GiftKind =
  | 'classic_box'
  | 'tall_box'
  | 'round_hatbox'
  | 'star_parcel'
  | 'stacked_duo'
  | 'gift_bag'
  | 'champagne_box'
  | 'plush_bear'
  | 'toy_train'
  | 'gift_hamper'
  | 'music_box';

export type LetterKind =
  | 'wax_envelope'
  | 'gold_scroll'
  | 'star_card'
  | 'post_card'
  | 'locket_note'
  | 'ribbon_tag'
  | 'wish_bottle'
  | 'wax_booklet';

export type DecorationKind = OrnamentKind | GiftKind | LetterKind;

export type ColorPresetId =
  | 'ruby'
  | 'gold'
  | 'emerald'
  | 'sapphire'
  | 'rose'
  | 'pearl'
  | 'amethyst'
  | 'copper'
  | 'burgundy'
  | 'sage';

export interface TreePublic {
  id: string;
  slug: string;
  ownerName: string;
  title: string;
  greeting: string;
  theme: TreeTheme;
  topper: TopperType;
  lights: LightsStyle;
  backdrop: BackdropStyle;
  revealMode: RevealMode;
  language: Lang;
  visitCount: number;
  createdAt: string;
  isOwner: boolean;
  isUnlocked: boolean;
  unlockDateIso: string | null;
  decorationCount: number;
}

export interface DecorationPublic {
  id: string;
  treeId: string;
  category: DecorationCategory;
  kind: DecorationKind;
  color: ColorPresetId;
  accentColor: ColorPresetId;
  senderName: string;
  isAnonymous: boolean;
  message: string | null;
  isSealed: boolean;
  moodEmoji: string;
  posX: number;
  posY: number;
  posZ: number;
  rotationY: number;
  isOpened: boolean;
  ownerLiked: boolean;
  ownerReply: string | null;
  createdAt: string;
}

export interface TreeDetailResponse {
  tree: TreePublic;
  decorations: DecorationPublic[];
}

export interface CreateTreePayload {
  ownerName: string;
  title?: string;
  greeting?: string;
  theme: TreeTheme;
  topper: TopperType;
  lights: LightsStyle;
  backdrop: BackdropStyle;
  revealMode: RevealMode;
  language: Lang;
}

export interface CreateTreeResponse {
  tree: TreePublic;
  ownerToken: string;
}

export interface UpdateTreePayload {
  title?: string;
  greeting?: string;
  theme?: TreeTheme;
  topper?: TopperType;
  lights?: LightsStyle;
  backdrop?: BackdropStyle;
  revealMode?: RevealMode;
}

export interface CreateDecorationPayload {
  category: DecorationCategory;
  kind: DecorationKind;
  color: ColorPresetId;
  accentColor: ColorPresetId;
  senderName: string;
  isAnonymous: boolean;
  message: string;
  moodEmoji: string;
  posX?: number;
  posY?: number;
  posZ?: number;
  rotationY?: number;
}

export interface OwnerReactPayload {
  isOpened?: boolean;
  ownerLiked?: boolean;
  ownerReply?: string;
}
