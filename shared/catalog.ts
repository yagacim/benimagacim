import type {
  BackdropStyle,
  ColorPresetId,
  DecorationCategory,
  DecorationKind,
  LightsStyle,
  RevealMode,
  TopperType,
  TreeTheme,
} from './types';

export const COLOR_PRESETS: Record<
  ColorPresetId,
  { hex: string; emissive: string; tr: string; en: string }
> = {
  burgundy: { hex: '#7c1c28', emissive: '#26060a', tr: 'Bordo Kadife', en: 'Heritage Burgundy' },
  ruby: { hex: '#b82534', emissive: '#38070d', tr: 'Noel Kırmızısı', en: 'Holly Crimson' },
  gold: { hex: '#d4a64a', emissive: '#42300b', tr: 'Antik Pirinç', en: 'Antique Brass' },
  emerald: { hex: '#1c5c3e', emissive: '#071f13', tr: 'Çam Yeşili', en: 'Pine Forest' },
  sage: { hex: '#7b9481', emissive: '#1e2921', tr: 'Adaçayı Yeşili', en: 'Eucalyptus Sage' },
  pearl: { hex: '#f4efe6', emissive: '#38332c', tr: 'Krem Fildişi', en: 'Warm Ivory' },
  copper: { hex: '#b8683c', emissive: '#361a0a', tr: 'Tarçın Bakır', en: 'Cinnamon Copper' },
  sapphire: { hex: '#284c7c', emissive: '#0b182b', tr: 'Kış Laciverti', en: 'Winter Navy' },
  rose: { hex: '#c87e8e', emissive: '#3b1e25', tr: 'Pudra Gül', en: 'Dusty Rose' },
  amethyst: { hex: '#6c4d78', emissive: '#221429', tr: 'Erik Moru', en: 'Plum Velvet' },
};

export const TREE_THEMES: Record<
  TreeTheme,
  {
    foliageBase: string;
    foliageTip: string;
    snowAmount: number;
    swatch: string;
    tr: string;
    en: string;
  }
> = {
  emerald: {
    foliageBase: '#123321',
    foliageTip: '#265c3e',
    snowAmount: 0.08,
    swatch: 'linear-gradient(135deg, #123321, #2e6d4a)',
    tr: 'Nordmann Göknarı',
    en: 'Nordmann Fir',
  },
  nordic: {
    foliageBase: '#214037',
    foliageTip: '#6b8f86',
    snowAmount: 0.72,
    swatch: 'linear-gradient(135deg, #35594f, #eaf2ee)',
    tr: 'Karlı Alp Çamı',
    en: 'Snow-Flocked Alpine',
  },
  champagne: {
    foliageBase: '#19373a',
    foliageTip: '#48797e',
    snowAmount: 0.24,
    swatch: 'linear-gradient(135deg, #19373a, #72a5aa)',
    tr: 'Mavi Ladin',
    en: 'Blue Spruce',
  },
  rose: {
    foliageBase: '#49373d',
    foliageTip: '#ad8994',
    snowAmount: 0.44,
    swatch: 'linear-gradient(135deg, #5e444d, #ebd3da)',
    tr: 'Kış Gülü Çamı',
    en: 'Winter Blush Fir',
  },
  aurora: {
    foliageBase: '#1e3a26',
    foliageTip: '#4d6f45',
    snowAmount: 0.16,
    swatch: 'linear-gradient(135deg, #1e3a26, #7a945b)',
    tr: 'Hinoki Sediri',
    en: 'Japanese Hinoki Cedar',
  },
};

export const TOPPER_OPTIONS: Array<{ id: TopperType; emoji: string; tr: string; en: string }> = [
  { id: 'star', emoji: '✦', tr: 'Pirinç Yıldız', en: 'Brass Star' },
  { id: 'snowflake', emoji: '❄', tr: 'Kristal Kar Tanesi', en: 'Crystal Snowflake' },
  { id: 'crown', emoji: '♛', tr: 'Kraliyet Tacı', en: 'Heritage Crown' },
  { id: 'bow', emoji: '🎀', tr: 'Kadife Kurdele', en: 'Velvet Ribbon Bow' },
];

export const LIGHTS_OPTIONS: Array<{
  id: LightsStyle;
  colors: string[];
  tr: string;
  en: string;
}> = [
  { id: 'warm', colors: ['#ffe2a8', '#ffca72', '#fff3d6'], tr: 'Mum Işığı Sıcak', en: 'Warm Candlelight' },
  {
    id: 'festive',
    colors: ['#ffd17a', '#e85d5d', '#68c98a', '#f7b267'],
    tr: 'Klasik Renkli',
    en: 'Classic Festive',
  },
  { id: 'ice', colors: ['#eef8ff', '#cce7ff', '#fff7e6'], tr: 'Buz Kristali', en: 'Winter Frost' },
  { id: 'rose', colors: ['#ffd8d8', '#f5c29b', '#fff0e6'], tr: 'Şampanya Gül', en: 'Champagne Rose' },
];

/**
 * 4 Cultural Holiday Home Scenes (keys keep full DB backwards compatibility):
 * - midnight -> Turkish Holiday Home (İstanbul / Boğaz Salonu)
 * - cabin    -> European Holiday Home (Paris / Viyana Salonu)
 * - aurora   -> American Holiday Lodge (Brick Hearth & Suburban Snow)
 * - sunset   -> Asian Winter Pavilion (Tokyo / Kyoto Shoji & Tatami)
 */
export const BACKDROP_OPTIONS: Array<{
  id: BackdropStyle;
  culture: 'turkish' | 'european' | 'american' | 'asian';
  swatch: string;
  tr: string;
  en: string;
  subTr: string;
  subEn: string;
}> = [
  {
    id: 'midnight',
    culture: 'turkish',
    swatch: 'linear-gradient(135deg, #17838e 0%, #b86238 52%, #7c1a28 100%)',
    tr: 'Türk Tipi Yılbaşı Evi',
    en: 'Turkish Holiday Home',
    subTr: 'İznik çinisi, modern şömine, sedir, çaydanlık, baklava & Boğaz',
    subEn: 'Iznik tiles, modern hearth, Ottoman sedir, Turkish tea & Bosphorus',
  },
  {
    id: 'cabin',
    culture: 'european',
    swatch: 'linear-gradient(135deg, #465c50 0%, #f6f2ea 55%, #d4a64a 100%)',
    tr: 'Avrupai Tip Yılbaşı Evi',
    en: 'European Classic Salon',
    subTr: 'Adaçayı duvar, Paris boiserie, Carrara mermer şömine & Fındıkkıran',
    subEn: 'Sage Haussmann walls, white boiserie, Carrara marble & Nutcracker',
  },
  {
    id: 'aurora',
    culture: 'american',
    swatch: 'linear-gradient(135deg, #8f3a2a 0%, #1c5438 55%, #8a6443 100%)',
    tr: 'Amerikan Tarzı Yılbaşı Evi',
    en: 'American Cozy Lodge',
    subTr: 'Tuğla şömine, ekose halı & ışıklı banliyö sokağı',
    subEn: 'Brick fireplace, tartan rug & lit suburban street',
  },
  {
    id: 'sunset',
    culture: 'asian',
    swatch: 'linear-gradient(135deg, #d8c39e 0%, #8c6d4a 55%, #a82828 100%)',
    tr: 'Asya Tarzı Yılbaşı Evi',
    en: 'Asian Winter Pavilion',
    subTr: 'Shoji pencere, tatami, fenerli karlı sokak & andon',
    subEn: 'Shoji screen, tatami, snowy lantern street & andon lamp',
  },
];

export const REVEAL_OPTIONS: Array<{
  id: RevealMode;
  tr: string;
  en: string;
  descTr: string;
  descEn: string;
}> = [
  {
    id: 'instant',
    tr: 'Hemen Açık',
    en: 'Open Anytime',
    descTr: 'Gelen hediye ve mektupları anında okuyabilirsin.',
    descEn: 'Read gifts and letters as soon as friends leave them.',
  },
  {
    id: 'newyear',
    tr: '1 Ocak Yılbaşı',
    en: "New Year's Day",
    descTr: 'Notlar 1 Ocak gecesine kadar mühürlü kalır (süsler görünür).',
    descEn: 'Notes stay wax-sealed until Jan 1 (ornaments stay visible).',
  },
  {
    id: 'christmas',
    tr: '25 Aralık Noel',
    en: 'Christmas Day',
    descTr: 'Notlar 25 Aralık sabahına kadar mühürlü kalır.',
    descEn: 'Notes stay wax-sealed until Dec 25.',
  },
];

export interface DecorationCatalogItem {
  category: DecorationCategory;
  kind: DecorationKind;
  emoji: string;
  defaultColor: ColorPresetId;
  defaultAccent: ColorPresetId;
  tr: string;
  en: string;
}

export const DECORATION_CATALOG: DecorationCatalogItem[] = [
  // ---- 23 Detailed Ornaments ----
  { category: 'ornament', kind: 'bauble', emoji: '🔴', defaultColor: 'burgundy', defaultAccent: 'gold', tr: 'Üfleme Cam Top', en: 'Blown-Glass Bauble' },
  { category: 'ornament', kind: 'snow_globe', emoji: '🔮', defaultColor: 'emerald', defaultAccent: 'gold', tr: 'Cam Kar Küresi', en: 'Glass Snow Globe' },
  { category: 'ornament', kind: 'evil_eye', emoji: '🧿', defaultColor: 'sapphire', defaultAccent: 'gold', tr: 'Nazar Boncuğu Süsü', en: 'Turkish Evil Eye' },
  { category: 'ornament', kind: 'mini_lantern', emoji: '🏮', defaultColor: 'gold', defaultAccent: 'burgundy', tr: 'Antika Kış Feneri', en: 'Vintage Cabin Lantern' },
  { category: 'ornament', kind: 'cocoa_mug', emoji: '☕', defaultColor: 'ruby', defaultAccent: 'pearl', tr: 'Sıcak Kakao Kupası', en: 'Hot Cocoa Mug' },
  { category: 'ornament', kind: 'wooden_sled', emoji: '🛷', defaultColor: 'copper', defaultAccent: 'ruby', tr: 'Nostaljik Ahşap Kızak', en: 'Vintage Wooden Sled' },
  { category: 'ornament', kind: 'violin', emoji: '🎻', defaultColor: 'copper', defaultAccent: 'gold', tr: 'Minyatür Keman', en: 'Concert Violin' },
  { category: 'ornament', kind: 'woodland_mushroom', emoji: '🍄', defaultColor: 'ruby', defaultAccent: 'pearl', tr: 'Orman Mantarı', en: 'Woodland Mushroom' },
  { category: 'ornament', kind: 'winter_bird', emoji: '🐦', defaultColor: 'ruby', defaultAccent: 'gold', tr: 'Kış Kardinal Kuşu', en: 'Winter Cardinal Bird' },
  { category: 'ornament', kind: 'ice_skate', emoji: '⛸️', defaultColor: 'pearl', defaultAccent: 'gold', tr: 'Kış Buz Pateni', en: 'Vintage Ice Skate' },
  { category: 'ornament', kind: 'velvet_bow', emoji: '🎀', defaultColor: 'burgundy', defaultAccent: 'gold', tr: 'Büyük Kadife Fiyonk', en: 'Heirloom Velvet Bow' },
  { category: 'ornament', kind: 'finial', emoji: '🫖', defaultColor: 'gold', defaultAccent: 'burgundy', tr: 'Antika Damla Süs', en: 'Vintage Glass Finial' },
  { category: 'ornament', kind: 'nutcracker', emoji: '💂', defaultColor: 'ruby', defaultAccent: 'gold', tr: 'Fındıkkıran Asker', en: 'Nutcracker Soldier' },
  { category: 'ornament', kind: 'bell', emoji: '🔔', defaultColor: 'gold', defaultAccent: 'burgundy', tr: 'Pirinç Kızak Çanı', en: 'Brass Sleigh Bell' },
  { category: 'ornament', kind: 'pinecone', emoji: '🌲', defaultColor: 'copper', defaultAccent: 'gold', tr: 'Altın Çam Kozalağı', en: 'Gilded Pinecone' },
  { category: 'ornament', kind: 'angel', emoji: '👼', defaultColor: 'pearl', defaultAccent: 'gold', tr: 'Porselen Melek', en: 'Porcelain Angel' },
  { category: 'ornament', kind: 'candycane', emoji: '🍬', defaultColor: 'ruby', defaultAccent: 'pearl', tr: 'Baston Şeker', en: 'Peppermint Cane' },
  { category: 'ornament', kind: 'snowman', emoji: '⛄', defaultColor: 'pearl', defaultAccent: 'burgundy', tr: 'Porselen Kardan Adam', en: 'Porcelain Snowman' },
  { category: 'ornament', kind: 'reindeer', emoji: '🦌', defaultColor: 'gold', defaultAccent: 'burgundy', tr: 'İskandinav Geyik', en: 'Nordic Reindeer' },
  { category: 'ornament', kind: 'heart', emoji: '❤️', defaultColor: 'burgundy', defaultAccent: 'gold', tr: 'Kristal Kalp', en: 'Glass Heart' },
  { category: 'ornament', kind: 'snowflake', emoji: '❄️', defaultColor: 'pearl', defaultAccent: 'gold', tr: 'Filigran Kar Tanesi', en: 'Filigree Snowflake' },
  { category: 'ornament', kind: 'gingerbread', emoji: '🍪', defaultColor: 'copper', defaultAccent: 'pearl', tr: 'Zencefilli Kurabiye', en: 'Gingerbread Man' },
  { category: 'ornament', kind: 'stocking', emoji: '🧦', defaultColor: 'burgundy', defaultAccent: 'pearl', tr: 'Kadife Çorap', en: 'Velvet Stocking' },

  // ---- 11 Detailed Wrapped Gifts ----
  { category: 'gift', kind: 'classic_box', emoji: '🎁', defaultColor: 'burgundy', defaultAccent: 'gold', tr: 'Klasik Kurdeleli Kutu', en: 'Heritage Gift Box' },
  { category: 'gift', kind: 'toy_train', emoji: '🚂', defaultColor: 'ruby', defaultAccent: 'gold', tr: 'Nostaljik Oyuncak Tren', en: 'Holiday Toy Train' },
  { category: 'gift', kind: 'gift_hamper', emoji: '🧺', defaultColor: 'copper', defaultAccent: 'burgundy', tr: 'Yılbaşı Hediye Sepeti', en: 'Festive Gift Hamper' },
  { category: 'gift', kind: 'music_box', emoji: '🎶', defaultColor: 'burgundy', defaultAccent: 'gold', tr: 'Antika Müzik Kutusu', en: 'Heirloom Music Box' },
  { category: 'gift', kind: 'tall_box', emoji: '🎀', defaultColor: 'emerald', defaultAccent: 'gold', tr: 'Butik Uzun Kutu', en: 'Boutique Tall Box' },
  { category: 'gift', kind: 'round_hatbox', emoji: '👒', defaultColor: 'pearl', defaultAccent: 'burgundy', tr: 'Paris Yuvarlak Kutu', en: 'Parisian Hatbox' },
  { category: 'gift', kind: 'stacked_duo', emoji: '📦', defaultColor: 'ruby', defaultAccent: 'gold', tr: 'Çift Katlı Hediye', en: 'Stacked Gift Duo' },
  { category: 'gift', kind: 'star_parcel', emoji: '🌟', defaultColor: 'sapphire', defaultAccent: 'gold', tr: 'Yıldızlı Paket', en: 'Starlit Parcel' },
  { category: 'gift', kind: 'gift_bag', emoji: '🛍️', defaultColor: 'emerald', defaultAccent: 'pearl', tr: 'Yılbaşı Hediye Çantası', en: 'Boutique Gift Bag' },
  { category: 'gift', kind: 'champagne_box', emoji: '🍾', defaultColor: 'copper', defaultAccent: 'burgundy', tr: 'Ahşap Kutlama Kutusu', en: 'Celebration Crate' },
  { category: 'gift', kind: 'plush_bear', emoji: '🧸', defaultColor: 'copper', defaultAccent: 'burgundy', tr: 'Papyonlu Ayıcık', en: 'Holiday Teddy Bear' },

  // ---- 8 Detailed Letters & Notes ----
  { category: 'letter', kind: 'wax_envelope', emoji: '💌', defaultColor: 'pearl', defaultAccent: 'burgundy', tr: 'Balmumu Mühürlü Zarf', en: 'Wax-Sealed Envelope' },
  { category: 'letter', kind: 'wish_bottle', emoji: '🍾', defaultColor: 'pearl', defaultAccent: 'gold', tr: 'Cam Dilek Şişesi', en: 'Glass Wish Bottle' },
  { category: 'letter', kind: 'wax_booklet', emoji: '📖', defaultColor: 'burgundy', defaultAccent: 'gold', tr: 'Minyatür Anı Defteri', en: 'Mini Keepsake Book' },
  { category: 'letter', kind: 'gold_scroll', emoji: '📜', defaultColor: 'gold', defaultAccent: 'burgundy', tr: 'Dilek Parşömeni', en: 'Wish Parchment Scroll' },
  { category: 'letter', kind: 'star_card', emoji: '✨', defaultColor: 'emerald', defaultAccent: 'gold', tr: 'Yaldızlı Tebrik Kartı', en: 'Gold-Foil Card' },
  { category: 'letter', kind: 'post_card', emoji: '📮', defaultColor: 'pearl', defaultAccent: 'ruby', tr: 'Kış Kartpostalı', en: 'Winter Postcard' },
  { category: 'letter', kind: 'locket_note', emoji: '🗝️', defaultColor: 'gold', defaultAccent: 'burgundy', tr: 'Pirinç Dilek Madalyonu', en: 'Brass Wish Locket' },
  { category: 'letter', kind: 'ribbon_tag', emoji: '🏷️', defaultColor: 'pearl', defaultAccent: 'emerald', tr: 'Çam Dallı Dilek Etiketi', en: 'Pine Sprig Wish Tag' },
];

export const MOOD_EMOJIS = ['🎄', '✨', '❤️', '🎁', '🥂', '❄️', '🕯️', '🌟', '🦌', '🫶'];

export const VALID_THEMES = new Set<string>(Object.keys(TREE_THEMES));
export const VALID_TOPPERS = new Set<string>(TOPPER_OPTIONS.map((o) => o.id));
export const VALID_LIGHTS = new Set<string>(LIGHTS_OPTIONS.map((o) => o.id));
export const VALID_BACKDROPS = new Set<string>(BACKDROP_OPTIONS.map((o) => o.id));
export const VALID_REVEALS = new Set<string>(REVEAL_OPTIONS.map((o) => o.id));
export const VALID_COLORS = new Set<string>(Object.keys(COLOR_PRESETS));
export const VALID_CATEGORIES = new Set<string>(['ornament', 'gift', 'letter']);
export const VALID_KINDS_BY_CATEGORY: Record<DecorationCategory, Set<string>> = {
  ornament: new Set(DECORATION_CATALOG.filter((c) => c.category === 'ornament').map((c) => c.kind)),
  gift: new Set(DECORATION_CATALOG.filter((c) => c.category === 'gift').map((c) => c.kind)),
  letter: new Set(DECORATION_CATALOG.filter((c) => c.category === 'letter').map((c) => c.kind)),
};
