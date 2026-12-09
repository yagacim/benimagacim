import { CacheStorage, Soundfont, type Smplr } from 'smplr';

/**
 * 12-Track Cultural Studio-Sampled Holiday Orchestra Engine (`smplr`)
 * 4 Cultures × 3 Authentic Distinct Tracks each:
 *  - Turkish  (turkish):  Nihavend Bosphorus Waltz, Hicaz Istanbul Snow, Festive Anatolian New Year
 *  - European (european): Silent Night Vienna Salon, O Tannenbaum Candlelight, Deck the Halls Baroque
 *  - American (american): Jingle Bells NYC Jazz Swing, We Wish You a Merry Christmas Brass, Fireside Lodge Jazz
 *  - Asian    (asian):    Kyoto First Snow (Koto & Flute), Oshogatsu Lantern Festival, Tokyo Winter Bells
 */

export type MusicCulture = 'turkish' | 'european' | 'american' | 'asian';

export interface HolidayTrackInfo {
  id: string;
  culture: MusicCulture;
  titleTr: string;
  titleEn: string;
  subtitleTr: string;
  subtitleEn: string;
  bpm: number;
  beatsPerBar: number;
  hasSleighBells: boolean;
  hasFireplace: boolean;
}

interface NoteEvent {
  beat: number;
  midi: number;
  dur: number;
  vel?: number;
}

interface ChordBar {
  bar: number;
  notes: number[];
  bass: number;
}

interface TrackScore {
  info: HolidayTrackInfo;
  totalBeats: number;
  leadInstrument:
    | 'piano'
    | 'flute'
    | 'celesta'
    | 'horn'
    | 'koto'
    | 'nylon'
    | 'violin'
    | 'kanun'
    | 'ney'
    | 'clarinet';
  accompaniment: 'orchestral' | 'turkish' | 'jazz' | 'asian';
  turkishUsul?: 'duyek' | 'sofyan' | 'longa';
  melody: NoteEvent[];
  chords: ChordBar[];
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const TRACKS: TrackScore[] = [
  // ================= TURKISH (3 Authentic Istanbul Fasıl & Makam Holiday Pieces: Clarinet, Violin, Ud, Cello & Darbuka/Bendir!) =================
  {
    info: {
      id: 'tr-bosphorus-nihavend',
      culture: 'turkish',
      titleTr: 'Boğaz’da Yılbaşı Faslı (Nihavend • Düyek)',
      titleEn: 'Bosphorus New Year Fasıl (Nihavend • Düyek)',
      subtitleTr: 'Klarnet, Keman, Ud, Çello & Bendir/Darbuka',
      subtitleEn: 'Turkish Clarinet, Violin, Ud, Cello & Bendir',
      bpm: 94,
      beatsPerBar: 4,
      hasSleighBells: false,
      hasFireplace: true,
    },
    totalBeats: 32,
    leadInstrument: 'clarinet',
    accompaniment: 'turkish',
    turkishUsul: 'duyek',
    melody: [
      { beat: 0, midi: 67, dur: 1.0, vel: 0.84 },
      { beat: 1, midi: 68, dur: 0.5, vel: 0.78 },
      { beat: 1.5, midi: 71, dur: 0.5, vel: 0.86 },
      { beat: 2, midi: 72, dur: 1.5, vel: 0.9 },
      { beat: 3.5, midi: 71, dur: 0.5, vel: 0.8 },
      { beat: 4, midi: 68, dur: 1.0, vel: 0.84 },
      { beat: 5, midi: 67, dur: 1.0, vel: 0.82 },
      { beat: 6, midi: 65, dur: 1.0, vel: 0.8 },
      { beat: 7, midi: 63, dur: 1.0, vel: 0.78 },
      { beat: 8, midi: 62, dur: 1.0, vel: 0.8 },
      { beat: 9, midi: 63, dur: 0.5, vel: 0.78 },
      { beat: 9.5, midi: 65, dur: 0.5, vel: 0.8 },
      { beat: 10, midi: 67, dur: 1.5, vel: 0.86 },
      { beat: 11.5, midi: 65, dur: 0.5, vel: 0.78 },
      { beat: 12, midi: 63, dur: 1.0, vel: 0.82 },
      { beat: 13, midi: 62, dur: 1.0, vel: 0.8 },
      { beat: 14, midi: 60, dur: 2.0, vel: 0.84 },
      { beat: 16, midi: 67, dur: 0.5, vel: 0.82 },
      { beat: 16.5, midi: 71, dur: 0.5, vel: 0.86 },
      { beat: 17, midi: 72, dur: 1.0, vel: 0.9 },
      { beat: 18, midi: 74, dur: 1.0, vel: 0.92 },
      { beat: 19, midi: 75, dur: 1.0, vel: 0.94 },
      { beat: 20, midi: 74, dur: 0.5, vel: 0.88 },
      { beat: 20.5, midi: 72, dur: 0.5, vel: 0.84 },
      { beat: 21, midi: 71, dur: 1.0, vel: 0.86 },
      { beat: 22, midi: 68, dur: 1.0, vel: 0.84 },
      { beat: 23, midi: 67, dur: 1.0, vel: 0.82 },
      { beat: 24, midi: 65, dur: 1.0, vel: 0.82 },
      { beat: 25, midi: 68, dur: 1.0, vel: 0.86 },
      { beat: 26, midi: 67, dur: 1.0, vel: 0.84 },
      { beat: 27, midi: 65, dur: 0.5, vel: 0.8 },
      { beat: 27.5, midi: 63, dur: 0.5, vel: 0.78 },
      { beat: 28, midi: 62, dur: 1.0, vel: 0.82 },
      { beat: 29, midi: 59, dur: 0.5, vel: 0.78 },
      { beat: 29.5, midi: 62, dur: 0.5, vel: 0.8 },
      { beat: 30, midi: 60, dur: 2.0, vel: 0.88 },
    ],
    chords: [
      { bar: 0, notes: [48, 55, 60], bass: 48 },
      { bar: 1, notes: [53, 56, 60], bass: 41 },
      { bar: 2, notes: [48, 51, 55], bass: 48 },
      { bar: 3, notes: [47, 50, 55], bass: 43 },
      { bar: 4, notes: [48, 55, 60], bass: 48 },
      { bar: 5, notes: [50, 56, 59], bass: 43 },
      { bar: 6, notes: [53, 56, 60], bass: 41 },
      { bar: 7, notes: [48, 55, 60], bass: 48 },
    ],
  },
  {
    info: {
      id: 'tr-istanbul-hicaz',
      culture: 'turkish',
      titleTr: 'İstanbul’da Kar Akşamı (Hicaz • Sofyan)',
      titleEn: 'Istanbul Snow Evening (Hicaz • Sofyan)',
      subtitleTr: 'Türk Kemanı, Ud, Ney, Çello & Bendir',
      subtitleEn: 'Turkish Violin, Ud, Ney, Cello & Bendir',
      bpm: 84,
      beatsPerBar: 4,
      hasSleighBells: false,
      hasFireplace: true,
    },
    totalBeats: 32,
    leadInstrument: 'violin',
    accompaniment: 'turkish',
    turkishUsul: 'sofyan',
    melody: [
      { beat: 0, midi: 69, dur: 1.0, vel: 0.84 },
      { beat: 1, midi: 70, dur: 0.5, vel: 0.8 },
      { beat: 1.5, midi: 69, dur: 0.5, vel: 0.82 },
      { beat: 2, midi: 67, dur: 1.0, vel: 0.82 },
      { beat: 3, midi: 66, dur: 1.0, vel: 0.86 },
      { beat: 4, midi: 63, dur: 1.5, vel: 0.84 },
      { beat: 5.5, midi: 66, dur: 0.5, vel: 0.82 },
      { beat: 6, midi: 67, dur: 1.0, vel: 0.84 },
      { beat: 7, midi: 66, dur: 1.0, vel: 0.8 },
      { beat: 8, midi: 63, dur: 1.0, vel: 0.8 },
      { beat: 9, midi: 62, dur: 1.0, vel: 0.82 },
      { beat: 10, midi: 63, dur: 0.5, vel: 0.8 },
      { beat: 10.5, midi: 66, dur: 0.5, vel: 0.84 },
      { beat: 11, midi: 67, dur: 1.0, vel: 0.86 },
      { beat: 12, midi: 69, dur: 2.5, vel: 0.88 },
      { beat: 14.5, midi: 67, dur: 0.5, vel: 0.8 },
      { beat: 15, midi: 66, dur: 1.0, vel: 0.82 },
      { beat: 16, midi: 69, dur: 0.5, vel: 0.84 },
      { beat: 16.5, midi: 70, dur: 0.5, vel: 0.86 },
      { beat: 17, midi: 73, dur: 1.0, vel: 0.9 },
      { beat: 18, midi: 74, dur: 1.5, vel: 0.92 },
      { beat: 19.5, midi: 73, dur: 0.5, vel: 0.86 },
      { beat: 20, midi: 70, dur: 1.0, vel: 0.84 },
      { beat: 21, midi: 69, dur: 1.0, vel: 0.84 },
      { beat: 22, midi: 67, dur: 1.0, vel: 0.82 },
      { beat: 23, midi: 66, dur: 1.0, vel: 0.82 },
      { beat: 24, midi: 67, dur: 1.0, vel: 0.84 },
      { beat: 25, midi: 66, dur: 0.5, vel: 0.82 },
      { beat: 25.5, midi: 63, dur: 0.5, vel: 0.8 },
      { beat: 26, midi: 66, dur: 1.0, vel: 0.82 },
      { beat: 27, midi: 63, dur: 1.0, vel: 0.8 },
      { beat: 28, midi: 62, dur: 4.0, vel: 0.86 },
    ],
    chords: [
      { bar: 0, notes: [50, 54, 57], bass: 50 },
      { bar: 1, notes: [51, 55, 58], bass: 51 },
      { bar: 2, notes: [50, 54, 57], bass: 50 },
      { bar: 3, notes: [50, 54, 57], bass: 50 },
      { bar: 4, notes: [50, 55, 58], bass: 43 },
      { bar: 5, notes: [50, 54, 57], bass: 50 },
      { bar: 6, notes: [51, 55, 58], bass: 51 },
      { bar: 7, notes: [50, 54, 57], bass: 50 },
    ],
  },
  {
    info: {
      id: 'tr-yeni-yil-senligi',
      culture: 'turkish',
      titleTr: 'Yeni Yıl Şenliği (Hicazkâr Longa)',
      titleEn: 'Turkish New Year Festivity (Hicazkâr Longa)',
      subtitleTr: 'Klarnet, Keman, Ud, Darbuka & Zilli Def',
      subtitleEn: 'Clarinet, Violin, Ud, Darbuka & Tambourine',
      bpm: 118,
      beatsPerBar: 4,
      hasSleighBells: false,
      hasFireplace: false,
    },
    totalBeats: 32,
    leadInstrument: 'clarinet',
    accompaniment: 'turkish',
    turkishUsul: 'longa',
    melody: [
      { beat: 0, midi: 67, dur: 0.5, vel: 0.88 },
      { beat: 0.5, midi: 68, dur: 0.5, vel: 0.84 },
      { beat: 1, midi: 71, dur: 0.5, vel: 0.9 },
      { beat: 1.5, midi: 72, dur: 0.5, vel: 0.88 },
      { beat: 2, midi: 74, dur: 1.0, vel: 0.92 },
      { beat: 3, midi: 72, dur: 0.5, vel: 0.86 },
      { beat: 3.5, midi: 71, dur: 0.5, vel: 0.84 },
      { beat: 4, midi: 68, dur: 0.5, vel: 0.84 },
      { beat: 4.5, midi: 71, dur: 0.5, vel: 0.88 },
      { beat: 5, midi: 68, dur: 0.5, vel: 0.82 },
      { beat: 5.5, midi: 67, dur: 0.5, vel: 0.82 },
      { beat: 6, midi: 66, dur: 0.5, vel: 0.84 },
      { beat: 6.5, midi: 67, dur: 1.5, vel: 0.9 },
      { beat: 8, midi: 74, dur: 0.5, vel: 0.9 },
      { beat: 8.5, midi: 75, dur: 0.5, vel: 0.88 },
      { beat: 9, midi: 78, dur: 0.5, vel: 0.94 },
      { beat: 9.5, midi: 79, dur: 0.5, vel: 0.95 },
      { beat: 10, midi: 78, dur: 0.5, vel: 0.9 },
      { beat: 10.5, midi: 75, dur: 0.5, vel: 0.86 },
      { beat: 11, midi: 74, dur: 1.0, vel: 0.9 },
      { beat: 12, midi: 72, dur: 0.5, vel: 0.88 },
      { beat: 12.5, midi: 74, dur: 0.5, vel: 0.88 },
      { beat: 13, midi: 72, dur: 0.5, vel: 0.84 },
      { beat: 13.5, midi: 71, dur: 0.5, vel: 0.84 },
      { beat: 14, midi: 68, dur: 1.0, vel: 0.86 },
      { beat: 15, midi: 67, dur: 1.0, vel: 0.88 },
      { beat: 16, midi: 72, dur: 1.0, vel: 0.9 },
      { beat: 17, midi: 74, dur: 0.5, vel: 0.88 },
      { beat: 17.5, midi: 75, dur: 0.5, vel: 0.9 },
      { beat: 18, midi: 74, dur: 1.0, vel: 0.9 },
      { beat: 19, midi: 72, dur: 1.0, vel: 0.86 },
      { beat: 20, midi: 71, dur: 0.5, vel: 0.88 },
      { beat: 20.5, midi: 72, dur: 0.5, vel: 0.88 },
      { beat: 21, midi: 71, dur: 0.5, vel: 0.86 },
      { beat: 21.5, midi: 68, dur: 0.5, vel: 0.84 },
      { beat: 22, midi: 67, dur: 2.0, vel: 0.9 },
      { beat: 24, midi: 71, dur: 0.5, vel: 0.88 },
      { beat: 24.5, midi: 72, dur: 0.5, vel: 0.88 },
      { beat: 25, midi: 74, dur: 1.0, vel: 0.92 },
      { beat: 26, midi: 72, dur: 0.5, vel: 0.88 },
      { beat: 26.5, midi: 71, dur: 0.5, vel: 0.86 },
      { beat: 27, midi: 68, dur: 1.0, vel: 0.86 },
      { beat: 28, midi: 71, dur: 0.5, vel: 0.88 },
      { beat: 28.5, midi: 68, dur: 0.5, vel: 0.86 },
      { beat: 29, midi: 66, dur: 0.5, vel: 0.84 },
      { beat: 29.5, midi: 68, dur: 0.5, vel: 0.84 },
      { beat: 30, midi: 67, dur: 2.0, vel: 0.94 },
    ],
    chords: [
      { bar: 0, notes: [43, 47, 50], bass: 43 },
      { bar: 1, notes: [44, 48, 51], bass: 44 },
      { bar: 2, notes: [43, 47, 50], bass: 43 },
      { bar: 3, notes: [43, 47, 50], bass: 43 },
      { bar: 4, notes: [48, 51, 55], bass: 48 },
      { bar: 5, notes: [43, 47, 50], bass: 43 },
      { bar: 6, notes: [44, 48, 51], bass: 44 },
      { bar: 7, notes: [43, 47, 50], bass: 43 },
    ],
  },

  // ================= EUROPEAN (3 Classic European Christmas Salon Pieces) =================
  {
    info: {
      id: 'eu-silent-night',
      culture: 'european',
      titleTr: 'Sessiz Gece (Viyana Salonu)',
      titleEn: 'Silent Night — Vienna Salon',
      subtitleTr: 'Steinway Piyano, Yaylılar, Arp & Çelesta',
      subtitleEn: 'Steinway Piano, Strings, Harp & Celesta',
      bpm: 82,
      beatsPerBar: 3,
      hasSleighBells: false,
      hasFireplace: true,
    },
    totalBeats: 36,
    leadInstrument: 'celesta',
    accompaniment: 'orchestral',
    melody: [
      { beat: 0, midi: 67, dur: 1.5, vel: 0.76 },
      { beat: 1.5, midi: 69, dur: 0.5, vel: 0.68 },
      { beat: 2, midi: 67, dur: 1, vel: 0.72 },
      { beat: 3, midi: 64, dur: 3, vel: 0.74 },
      { beat: 6, midi: 67, dur: 1.5, vel: 0.78 },
      { beat: 7.5, midi: 69, dur: 0.5, vel: 0.7 },
      { beat: 8, midi: 67, dur: 1, vel: 0.74 },
      { beat: 9, midi: 64, dur: 3, vel: 0.75 },
      { beat: 12, midi: 74, dur: 2, vel: 0.86 },
      { beat: 14, midi: 74, dur: 1, vel: 0.78 },
      { beat: 15, midi: 71, dur: 3, vel: 0.82 },
      { beat: 18, midi: 72, dur: 2, vel: 0.86 },
      { beat: 20, midi: 72, dur: 1, vel: 0.78 },
      { beat: 21, midi: 67, dur: 3, vel: 0.8 },
      { beat: 24, midi: 69, dur: 2, vel: 0.82 },
      { beat: 26, midi: 69, dur: 1, vel: 0.76 },
      { beat: 27, midi: 72, dur: 1.5, vel: 0.84 },
      { beat: 28.5, midi: 71, dur: 0.5, vel: 0.74 },
      { beat: 29, midi: 69, dur: 1, vel: 0.74 },
      { beat: 30, midi: 67, dur: 1.5, vel: 0.78 },
      { beat: 31.5, midi: 69, dur: 0.5, vel: 0.72 },
      { beat: 32, midi: 67, dur: 1, vel: 0.74 },
      { beat: 33, midi: 64, dur: 3, vel: 0.76 },
    ],
    chords: [
      { bar: 0, notes: [60, 64, 67], bass: 48 },
      { bar: 1, notes: [60, 64, 67], bass: 48 },
      { bar: 2, notes: [60, 64, 67], bass: 48 },
      { bar: 3, notes: [60, 64, 67], bass: 48 },
      { bar: 4, notes: [59, 62, 67], bass: 43 },
      { bar: 5, notes: [59, 62, 67], bass: 43 },
      { bar: 6, notes: [60, 64, 67], bass: 48 },
      { bar: 7, notes: [60, 64, 67], bass: 48 },
      { bar: 8, notes: [60, 65, 69], bass: 41 },
      { bar: 9, notes: [60, 65, 69], bass: 41 },
      { bar: 10, notes: [60, 64, 67], bass: 48 },
      { bar: 11, notes: [59, 62, 67], bass: 43 },
    ],
  },
  {
    info: {
      id: 'eu-o-tannenbaum',
      culture: 'european',
      titleTr: 'O Tannenbaum (Avrupa Baladı)',
      titleEn: 'O Christmas Tree — European Ballad',
      subtitleTr: 'Flüt, Kuyruklu Piyano, Yaylılar & Arp',
      subtitleEn: 'Concert Flute, Grand Piano, Strings & Harp',
      bpm: 90,
      beatsPerBar: 3,
      hasSleighBells: false,
      hasFireplace: true,
    },
    totalBeats: 24,
    leadInstrument: 'flute',
    accompaniment: 'orchestral',
    melody: [
      { beat: 0, midi: 60, dur: 1, vel: 0.75 },
      { beat: 1, midi: 65, dur: 0.75, vel: 0.82 },
      { beat: 1.75, midi: 65, dur: 0.25, vel: 0.7 },
      { beat: 2, midi: 65, dur: 1, vel: 0.82 },
      { beat: 3, midi: 67, dur: 1, vel: 0.84 },
      { beat: 4, midi: 69, dur: 0.75, vel: 0.88 },
      { beat: 4.75, midi: 69, dur: 0.25, vel: 0.74 },
      { beat: 5, midi: 69, dur: 1.5, vel: 0.86 },
      { beat: 6.5, midi: 69, dur: 0.5, vel: 0.74 },
      { beat: 7, midi: 67, dur: 0.5, vel: 0.76 },
      { beat: 7.5, midi: 69, dur: 0.5, vel: 0.78 },
      { beat: 8, midi: 70, dur: 1, vel: 0.84 },
      { beat: 9, midi: 64, dur: 1, vel: 0.8 },
      { beat: 10, midi: 67, dur: 1, vel: 0.82 },
      { beat: 11, midi: 65, dur: 1, vel: 0.84 },
      { beat: 12, midi: 72, dur: 0.5, vel: 0.82 },
      { beat: 12.5, midi: 72, dur: 0.5, vel: 0.8 },
      { beat: 13, midi: 69, dur: 0.5, vel: 0.78 },
      { beat: 13.5, midi: 74, dur: 1.5, vel: 0.88 },
      { beat: 15, midi: 72, dur: 0.5, vel: 0.82 },
      { beat: 15.5, midi: 72, dur: 0.5, vel: 0.78 },
      { beat: 16, midi: 70, dur: 0.5, vel: 0.8 },
      { beat: 16.5, midi: 70, dur: 1.5, vel: 0.84 },
      { beat: 18, midi: 70, dur: 0.5, vel: 0.8 },
      { beat: 18.5, midi: 70, dur: 0.5, vel: 0.78 },
      { beat: 19, midi: 67, dur: 0.5, vel: 0.76 },
      { beat: 19.5, midi: 72, dur: 1.5, vel: 0.86 },
      { beat: 21, midi: 70, dur: 0.5, vel: 0.8 },
      { beat: 21.5, midi: 69, dur: 0.5, vel: 0.78 },
      { beat: 22, midi: 67, dur: 0.5, vel: 0.76 },
      { beat: 22.5, midi: 65, dur: 1.5, vel: 0.84 },
    ],
    chords: [
      { bar: 0, notes: [60, 65, 69], bass: 41 },
      { bar: 1, notes: [60, 65, 69], bass: 41 },
      { bar: 2, notes: [58, 62, 65], bass: 46 },
      { bar: 3, notes: [60, 64, 67], bass: 48 },
      { bar: 4, notes: [60, 65, 69], bass: 41 },
      { bar: 5, notes: [58, 62, 65], bass: 46 },
      { bar: 6, notes: [60, 64, 67], bass: 48 },
      { bar: 7, notes: [60, 65, 69], bass: 41 },
    ],
  },
  {
    info: {
      id: 'eu-deck-the-halls',
      culture: 'european',
      titleTr: 'Deck the Halls (Paris Barok Oda)',
      titleEn: 'Deck the Halls — Parisian Chamber',
      subtitleTr: 'Keman, Flüt, Piyano & Kızak Çanları',
      subtitleEn: 'Violin, Flute, Piano & Sleigh Bells',
      bpm: 112,
      beatsPerBar: 4,
      hasSleighBells: true,
      hasFireplace: false,
    },
    totalBeats: 32,
    leadInstrument: 'violin',
    accompaniment: 'orchestral',
    melody: [
      { beat: 0, midi: 67, dur: 1.5, vel: 0.84 },
      { beat: 1.5, midi: 65, dur: 0.5, vel: 0.76 },
      { beat: 2, midi: 64, dur: 1, vel: 0.8 },
      { beat: 3, midi: 62, dur: 1, vel: 0.78 },
      { beat: 4, midi: 60, dur: 1, vel: 0.8 },
      { beat: 5, midi: 62, dur: 1, vel: 0.78 },
      { beat: 6, midi: 64, dur: 1, vel: 0.82 },
      { beat: 7, midi: 60, dur: 1, vel: 0.78 },
      { beat: 8, midi: 62, dur: 0.5, vel: 0.78 },
      { beat: 8.5, midi: 64, dur: 0.5, vel: 0.8 },
      { beat: 9, midi: 65, dur: 0.5, vel: 0.82 },
      { beat: 9.5, midi: 62, dur: 0.5, vel: 0.78 },
      { beat: 10, midi: 64, dur: 1.5, vel: 0.84 },
      { beat: 11.5, midi: 62, dur: 0.5, vel: 0.76 },
      { beat: 12, midi: 60, dur: 1, vel: 0.82 },
      { beat: 13, midi: 59, dur: 1, vel: 0.78 },
      { beat: 14, midi: 60, dur: 2, vel: 0.86 },
      { beat: 16, midi: 62, dur: 1.5, vel: 0.82 },
      { beat: 17.5, midi: 64, dur: 0.5, vel: 0.78 },
      { beat: 18, midi: 65, dur: 1, vel: 0.82 },
      { beat: 19, midi: 62, dur: 1, vel: 0.78 },
      { beat: 20, midi: 64, dur: 1.5, vel: 0.84 },
      { beat: 21.5, midi: 65, dur: 0.5, vel: 0.8 },
      { beat: 22, midi: 67, dur: 1, vel: 0.86 },
      { beat: 23, midi: 62, dur: 1, vel: 0.8 },
      { beat: 24, midi: 64, dur: 0.5, vel: 0.82 },
      { beat: 24.5, midi: 65, dur: 0.5, vel: 0.84 },
      { beat: 25, midi: 67, dur: 1, vel: 0.86 },
      { beat: 26, midi: 69, dur: 0.5, vel: 0.86 },
      { beat: 26.5, midi: 71, dur: 0.5, vel: 0.88 },
      { beat: 27, midi: 72, dur: 1, vel: 0.9 },
      { beat: 28, midi: 71, dur: 1, vel: 0.84 },
      { beat: 29, midi: 69, dur: 1, vel: 0.82 },
      { beat: 30, midi: 67, dur: 2, vel: 0.86 },
    ],
    chords: [
      { bar: 0, notes: [60, 64, 67], bass: 48 },
      { bar: 1, notes: [60, 64, 67], bass: 48 },
      { bar: 2, notes: [60, 65, 69], bass: 41 },
      { bar: 3, notes: [59, 62, 67], bass: 43 },
      { bar: 4, notes: [59, 62, 67], bass: 43 },
      { bar: 5, notes: [60, 64, 67], bass: 48 },
      { bar: 6, notes: [60, 65, 69], bass: 41 },
      { bar: 7, notes: [59, 62, 67], bass: 43 },
    ],
  },

  // ================= AMERICAN (3 American Jazz, Brass & Cozy Lodge Holiday Pieces) =================
  {
    info: {
      id: 'us-jingle-bells',
      culture: 'american',
      titleTr: 'Jingle Bells — New York Caz Swing',
      titleEn: 'Jingle Bells — NYC Fireside Jazz',
      subtitleTr: 'Caz Piyano, Yürüyen Kontrbas, Kızak Çanları',
      subtitleEn: 'Jazz Piano, Walking Upright Bass & Sleigh Bells',
      bpm: 118,
      beatsPerBar: 4,
      hasSleighBells: true,
      hasFireplace: false,
    },
    totalBeats: 32,
    leadInstrument: 'piano',
    accompaniment: 'jazz',
    melody: [
      { beat: 0, midi: 64, dur: 1, vel: 0.82 },
      { beat: 1, midi: 64, dur: 1, vel: 0.78 },
      { beat: 2, midi: 64, dur: 2, vel: 0.86 },
      { beat: 4, midi: 64, dur: 1, vel: 0.82 },
      { beat: 5, midi: 64, dur: 1, vel: 0.78 },
      { beat: 6, midi: 64, dur: 2, vel: 0.86 },
      { beat: 8, midi: 64, dur: 1, vel: 0.84 },
      { beat: 9, midi: 67, dur: 1, vel: 0.88 },
      { beat: 10, midi: 60, dur: 1.5, vel: 0.86 },
      { beat: 11.5, midi: 62, dur: 0.5, vel: 0.74 },
      { beat: 12, midi: 64, dur: 4, vel: 0.9 },
      { beat: 16, midi: 65, dur: 1, vel: 0.84 },
      { beat: 17, midi: 65, dur: 1, vel: 0.8 },
      { beat: 18, midi: 65, dur: 1.5, vel: 0.86 },
      { beat: 19.5, midi: 65, dur: 0.5, vel: 0.75 },
      { beat: 20, midi: 65, dur: 1, vel: 0.82 },
      { beat: 21, midi: 64, dur: 1, vel: 0.8 },
      { beat: 22, midi: 64, dur: 1, vel: 0.78 },
      { beat: 23, midi: 64, dur: 1, vel: 0.78 },
      { beat: 24, midi: 67, dur: 1, vel: 0.86 },
      { beat: 25, midi: 67, dur: 1, vel: 0.84 },
      { beat: 26, midi: 65, dur: 1, vel: 0.82 },
      { beat: 27, midi: 62, dur: 1, vel: 0.82 },
      { beat: 28, midi: 60, dur: 4, vel: 0.9 },
    ],
    chords: [
      { bar: 0, notes: [60, 64, 67, 71], bass: 48 },
      { bar: 1, notes: [60, 64, 67, 71], bass: 48 },
      { bar: 2, notes: [60, 64, 67], bass: 48 },
      { bar: 3, notes: [60, 64, 67], bass: 48 },
      { bar: 4, notes: [60, 65, 69], bass: 41 },
      { bar: 5, notes: [60, 64, 67], bass: 48 },
      { bar: 6, notes: [59, 62, 67], bass: 43 },
      { bar: 7, notes: [60, 64, 67], bass: 48 },
    ],
  },
  {
    info: {
      id: 'us-merry-christmas',
      culture: 'american',
      titleTr: 'We Wish You a Merry Christmas (Brass)',
      titleEn: 'We Wish You a Merry Christmas — Holiday Brass',
      subtitleTr: 'Korno, Caz Piyano, Yaylılar & Kızak Çanları',
      subtitleEn: 'French Horn, Piano, Strings & Sleigh Bells',
      bpm: 112,
      beatsPerBar: 3,
      hasSleighBells: true,
      hasFireplace: false,
    },
    totalBeats: 24,
    leadInstrument: 'horn',
    accompaniment: 'jazz',
    melody: [
      { beat: 0, midi: 62, dur: 1, vel: 0.78 },
      { beat: 1, midi: 67, dur: 1, vel: 0.86 },
      { beat: 2, midi: 67, dur: 0.5, vel: 0.78 },
      { beat: 2.5, midi: 69, dur: 0.5, vel: 0.8 },
      { beat: 3, midi: 67, dur: 0.5, vel: 0.82 },
      { beat: 3.5, midi: 66, dur: 0.5, vel: 0.76 },
      { beat: 4, midi: 64, dur: 1, vel: 0.82 },
      { beat: 5, midi: 64, dur: 1, vel: 0.8 },
      { beat: 6, midi: 64, dur: 1, vel: 0.82 },
      { beat: 7, midi: 69, dur: 1, vel: 0.88 },
      { beat: 8, midi: 69, dur: 0.5, vel: 0.82 },
      { beat: 8.5, midi: 71, dur: 0.5, vel: 0.84 },
      { beat: 9, midi: 69, dur: 0.5, vel: 0.84 },
      { beat: 9.5, midi: 67, dur: 0.5, vel: 0.8 },
      { beat: 10, midi: 66, dur: 1, vel: 0.82 },
      { beat: 11, midi: 62, dur: 1, vel: 0.78 },
      { beat: 12, midi: 62, dur: 1, vel: 0.8 },
      { beat: 13, midi: 71, dur: 1, vel: 0.9 },
      { beat: 14, midi: 71, dur: 0.5, vel: 0.84 },
      { beat: 14.5, midi: 72, dur: 0.5, vel: 0.86 },
      { beat: 15, midi: 71, dur: 0.5, vel: 0.86 },
      { beat: 15.5, midi: 69, dur: 0.5, vel: 0.82 },
      { beat: 16, midi: 67, dur: 1, vel: 0.84 },
      { beat: 17, midi: 64, dur: 1, vel: 0.82 },
      { beat: 18, midi: 62, dur: 0.5, vel: 0.78 },
      { beat: 18.5, midi: 62, dur: 0.5, vel: 0.78 },
      { beat: 19, midi: 64, dur: 1, vel: 0.82 },
      { beat: 20, midi: 69, dur: 1, vel: 0.84 },
      { beat: 21, midi: 66, dur: 1, vel: 0.84 },
      { beat: 22, midi: 67, dur: 2, vel: 0.9 },
    ],
    chords: [
      { bar: 0, notes: [59, 62, 67], bass: 43 },
      { bar: 1, notes: [60, 64, 67], bass: 48 },
      { bar: 2, notes: [57, 61, 64], bass: 45 },
      { bar: 3, notes: [62, 66, 69], bass: 50 },
      { bar: 4, notes: [59, 62, 67], bass: 43 },
      { bar: 5, notes: [60, 64, 67], bass: 48 },
      { bar: 6, notes: [62, 66, 69], bass: 50 },
      { bar: 7, notes: [59, 62, 67], bass: 43 },
    ],
  },
  {
    info: {
      id: 'us-fireside-lodge-jazz',
      culture: 'american',
      titleTr: 'Amerikan Şömine Caz Baladı',
      titleEn: 'Fireside Holiday Lodge Jazz',
      subtitleTr: 'Steinway Caz Akorları, Kontrbas & Şömine',
      subtitleEn: 'Warm Maj7 Piano, Upright Bass & Crackling Hearth',
      bpm: 78,
      beatsPerBar: 4,
      hasSleighBells: false,
      hasFireplace: true,
    },
    totalBeats: 32,
    leadInstrument: 'piano',
    accompaniment: 'jazz',
    melody: [
      { beat: 0, midi: 72, dur: 1.5, vel: 0.74 },
      { beat: 1.5, midi: 71, dur: 0.5, vel: 0.68 },
      { beat: 2, midi: 67, dur: 2, vel: 0.72 },
      { beat: 4, midi: 69, dur: 1.5, vel: 0.76 },
      { beat: 5.5, midi: 67, dur: 0.5, vel: 0.7 },
      { beat: 6, midi: 64, dur: 2, vel: 0.72 },
      { beat: 8, midi: 65, dur: 1.5, vel: 0.78 },
      { beat: 9.5, midi: 67, dur: 0.5, vel: 0.72 },
      { beat: 10, midi: 69, dur: 1, vel: 0.8 },
      { beat: 11, midi: 72, dur: 1, vel: 0.82 },
      { beat: 12, midi: 71, dur: 3, vel: 0.8 },
      { beat: 15, midi: 67, dur: 1, vel: 0.7 },
      { beat: 16, midi: 76, dur: 1.5, vel: 0.82 },
      { beat: 17.5, midi: 74, dur: 0.5, vel: 0.74 },
      { beat: 18, midi: 72, dur: 1, vel: 0.78 },
      { beat: 19, midi: 71, dur: 1, vel: 0.74 },
      { beat: 20, midi: 69, dur: 2, vel: 0.78 },
      { beat: 22, midi: 72, dur: 2, vel: 0.78 },
      { beat: 24, midi: 74, dur: 1.5, vel: 0.82 },
      { beat: 25.5, midi: 72, dur: 0.5, vel: 0.74 },
      { beat: 26, midi: 71, dur: 1, vel: 0.76 },
      { beat: 27, midi: 67, dur: 1, vel: 0.72 },
      { beat: 28, midi: 72, dur: 4, vel: 0.84 },
    ],
    chords: [
      { bar: 0, notes: [60, 64, 67, 71], bass: 48 },
      { bar: 1, notes: [57, 60, 64, 67], bass: 45 },
      { bar: 2, notes: [60, 65, 69, 72], bass: 41 },
      { bar: 3, notes: [59, 62, 67, 71], bass: 43 },
      { bar: 4, notes: [60, 64, 67, 71], bass: 48 },
      { bar: 5, notes: [62, 65, 69, 72], bass: 50 },
      { bar: 6, notes: [59, 62, 65, 67], bass: 43 },
      { bar: 7, notes: [60, 64, 67, 71], bass: 48 },
    ],
  },

  // ================= ASIAN (3 Authentic East Asian Koto, Flute & Pentatonic Winter Pieces) =================
  {
    info: {
      id: 'as-kyoto-first-snow',
      culture: 'asian',
      titleTr: 'Kyoto’da İlk Kar (Koto & Flüt)',
      titleEn: 'First Snow in Kyoto (Koto & Flute)',
      subtitleTr: 'Japon Koto, Bambu Flüt, Arp & Yumuşak Yaylılar',
      subtitleEn: 'Japanese Koto, Bamboo Flute, Harp & Soft Strings',
      bpm: 74,
      beatsPerBar: 4,
      hasSleighBells: false,
      hasFireplace: false,
    },
    totalBeats: 32,
    leadInstrument: 'koto',
    accompaniment: 'asian',
    // Hirajoshi / Japanese Winter Pentatonic (D Eb G A Bb D)
    melody: [
      { beat: 0, midi: 69, dur: 2, vel: 0.8 },
      { beat: 2, midi: 70, dur: 1, vel: 0.76 },
      { beat: 3, midi: 69, dur: 1, vel: 0.74 },
      { beat: 4, midi: 67, dur: 2, vel: 0.78 },
      { beat: 6, midi: 63, dur: 2, vel: 0.74 },
      { beat: 8, midi: 62, dur: 1.5, vel: 0.76 },
      { beat: 9.5, midi: 63, dur: 0.5, vel: 0.72 },
      { beat: 10, midi: 67, dur: 2, vel: 0.8 },
      { beat: 12, midi: 69, dur: 4, vel: 0.82 },
      { beat: 16, midi: 74, dur: 2, vel: 0.86 },
      { beat: 18, midi: 70, dur: 1, vel: 0.8 },
      { beat: 19, midi: 69, dur: 1, vel: 0.78 },
      { beat: 20, midi: 67, dur: 2, vel: 0.8 },
      { beat: 22, midi: 69, dur: 2, vel: 0.78 },
      { beat: 24, midi: 67, dur: 1.5, vel: 0.78 },
      { beat: 25.5, midi: 63, dur: 0.5, vel: 0.72 },
      { beat: 26, midi: 62, dur: 2, vel: 0.76 },
      { beat: 28, midi: 62, dur: 4, vel: 0.8 },
    ],
    chords: [
      { bar: 0, notes: [62, 67, 69], bass: 50 },
      { bar: 1, notes: [63, 67, 70], bass: 51 },
      { bar: 2, notes: [62, 67, 69], bass: 50 },
      { bar: 3, notes: [62, 67, 69], bass: 50 },
      { bar: 4, notes: [62, 67, 70], bass: 50 },
      { bar: 5, notes: [63, 67, 70], bass: 51 },
      { bar: 6, notes: [62, 67, 69], bass: 50 },
      { bar: 7, notes: [62, 67, 69], bass: 50 },
    ],
  },
  {
    info: {
      id: 'as-oshogatsu-lanterns',
      culture: 'asian',
      titleTr: 'Fenerli Gece (Asya Yeni Yıl Şenliği)',
      titleEn: 'Oshogatsu Lantern Night',
      subtitleTr: 'Koto, Çelesta, Flüt & Pentatonik Piyano',
      subtitleEn: 'Koto, Celesta, Flute & Pentatonic Piano',
      bpm: 102,
      beatsPerBar: 4,
      hasSleighBells: true,
      hasFireplace: false,
    },
    totalBeats: 32,
    leadInstrument: 'flute',
    accompaniment: 'asian',
    // Bright East Asian Yo Pentatonic (C D F G A C)
    melody: [
      { beat: 0, midi: 72, dur: 1, vel: 0.82 },
      { beat: 1, midi: 74, dur: 1, vel: 0.84 },
      { beat: 2, midi: 72, dur: 1, vel: 0.8 },
      { beat: 3, midi: 69, dur: 1, vel: 0.78 },
      { beat: 4, midi: 67, dur: 1.5, vel: 0.82 },
      { beat: 5.5, midi: 69, dur: 0.5, vel: 0.76 },
      { beat: 6, midi: 72, dur: 2, vel: 0.86 },
      { beat: 8, midi: 74, dur: 1, vel: 0.86 },
      { beat: 9, midi: 77, dur: 1, vel: 0.88 },
      { beat: 10, midi: 74, dur: 1, vel: 0.84 },
      { beat: 11, midi: 72, dur: 1, vel: 0.82 },
      { beat: 12, midi: 69, dur: 2, vel: 0.82 },
      { beat: 14, midi: 67, dur: 2, vel: 0.8 },
      { beat: 16, midi: 65, dur: 1, vel: 0.8 },
      { beat: 17, midi: 67, dur: 1, vel: 0.82 },
      { beat: 18, midi: 69, dur: 1, vel: 0.84 },
      { beat: 19, midi: 72, dur: 1, vel: 0.86 },
      { beat: 20, midi: 74, dur: 2, vel: 0.88 },
      { beat: 22, midi: 72, dur: 2, vel: 0.84 },
      { beat: 24, midi: 69, dur: 1, vel: 0.82 },
      { beat: 25, midi: 67, dur: 1, vel: 0.8 },
      { beat: 26, midi: 65, dur: 1, vel: 0.78 },
      { beat: 27, midi: 67, dur: 1, vel: 0.8 },
      { beat: 28, midi: 72, dur: 4, vel: 0.88 },
    ],
    chords: [
      { bar: 0, notes: [60, 65, 67], bass: 48 },
      { bar: 1, notes: [60, 67, 69], bass: 48 },
      { bar: 2, notes: [62, 67, 69], bass: 50 },
      { bar: 3, notes: [60, 65, 67], bass: 48 },
      { bar: 4, notes: [60, 65, 69], bass: 41 },
      { bar: 5, notes: [62, 67, 69], bass: 43 },
      { bar: 6, notes: [60, 65, 67], bass: 48 },
      { bar: 7, notes: [60, 67, 72], bass: 48 },
    ],
  },
  {
    info: {
      id: 'as-tokyo-winter-bells',
      culture: 'asian',
      titleTr: 'Tokyo Kış Çanları (Huzurlu Piyano)',
      titleEn: 'Tokyo Winter Bells — Serene Piano',
      subtitleTr: 'Steinway Piyano, Çelesta, Koto & Yaylılar',
      subtitleEn: 'Steinway Piano, Celesta, Koto & Lush Strings',
      bpm: 78,
      beatsPerBar: 4,
      hasSleighBells: false,
      hasFireplace: false,
    },
    totalBeats: 32,
    leadInstrument: 'celesta',
    accompaniment: 'asian',
    // G Major Pentatonic serene winter melody (G A B D E G)
    melody: [
      { beat: 0, midi: 71, dur: 1.5, vel: 0.76 },
      { beat: 1.5, midi: 74, dur: 0.5, vel: 0.74 },
      { beat: 2, midi: 76, dur: 2, vel: 0.8 },
      { beat: 4, midi: 74, dur: 1.5, vel: 0.78 },
      { beat: 5.5, midi: 71, dur: 0.5, vel: 0.72 },
      { beat: 6, midi: 69, dur: 2, vel: 0.76 },
      { beat: 8, midi: 67, dur: 1.5, vel: 0.76 },
      { beat: 9.5, midi: 69, dur: 0.5, vel: 0.74 },
      { beat: 10, midi: 71, dur: 2, vel: 0.8 },
      { beat: 12, midi: 74, dur: 4, vel: 0.84 },
      { beat: 16, midi: 79, dur: 2, vel: 0.86 },
      { beat: 18, midi: 76, dur: 1, vel: 0.8 },
      { beat: 19, midi: 74, dur: 1, vel: 0.78 },
      { beat: 20, midi: 71, dur: 2, vel: 0.8 },
      { beat: 22, midi: 69, dur: 2, vel: 0.76 },
      { beat: 24, midi: 71, dur: 1.5, vel: 0.78 },
      { beat: 25.5, midi: 69, dur: 0.5, vel: 0.74 },
      { beat: 26, midi: 67, dur: 2, vel: 0.8 },
      { beat: 28, midi: 67, dur: 4, vel: 0.82 },
    ],
    chords: [
      { bar: 0, notes: [59, 62, 67], bass: 43 },
      { bar: 1, notes: [60, 64, 67], bass: 48 },
      { bar: 2, notes: [62, 67, 69], bass: 50 },
      { bar: 3, notes: [59, 62, 67], bass: 43 },
      { bar: 4, notes: [60, 64, 67], bass: 48 },
      { bar: 5, notes: [57, 62, 66], bass: 45 },
      { bar: 6, notes: [62, 67, 69], bass: 50 },
      { bar: 7, notes: [59, 62, 67], bass: 43 },
    ],
  },
];

export const HOLIDAY_TRACKS: HolidayTrackInfo[] = TRACKS.map((t) => t.info);

export function getTracksForCulture(culture: MusicCulture): Array<{ index: number; info: HolidayTrackInfo }> {
  return TRACKS.map((t, index) => ({ index, info: t.info })).filter((x) => x.info.culture === culture);
}

interface SampledOrchestra {
  piano: Smplr;
  strings: Smplr;
  harp: Smplr;
  celesta: Smplr;
  flute: Smplr;
  horn: Smplr;
  bass: Smplr;
  koto: Smplr;
  nylon: Smplr;
  violin: Smplr;
  kanun: Smplr;
  ney: Smplr;
  clarinet: Smplr;
  cello: Smplr;
}

type InstrumentKey = keyof SampledOrchestra;

const INSTRUMENT_DEFS: Record<InstrumentKey, { sf: string; volume: number; pan: number }> = {
  piano: { sf: 'acoustic_grand_piano', volume: 86, pan: -0.14 },
  strings: { sf: 'string_ensemble_1', volume: 54, pan: 0 },
  harp: { sf: 'orchestral_harp', volume: 74, pan: 0.32 },
  celesta: { sf: 'celesta', volume: 74, pan: 0.24 },
  flute: { sf: 'flute', volume: 74, pan: -0.2 },
  horn: { sf: 'french_horn', volume: 70, pan: 0.16 },
  bass: { sf: 'acoustic_bass', volume: 82, pan: 0 },
  koto: { sf: 'koto', volume: 86, pan: 0.22 },
  nylon: { sf: 'acoustic_guitar_nylon', volume: 88, pan: -0.22 },
  violin: { sf: 'violin', volume: 82, pan: 0.14 },
  kanun: { sf: 'dulcimer', volume: 54, pan: 0.28 },
  ney: { sf: 'pan_flute', volume: 72, pan: -0.18 },
  clarinet: { sf: 'clarinet', volume: 90, pan: 0.06 },
  cello: { sf: 'cello', volume: 78, pan: -0.12 },
};

function getRequiredInstruments(score: TrackScore): InstrumentKey[] {
  const keys = new Set<InstrumentKey>(['strings', score.leadInstrument]);
  if (score.accompaniment === 'turkish') {
    keys.add('nylon');
    keys.add('violin');
    keys.add('cello');
    keys.add('clarinet');
    keys.add('kanun');
  } else if (score.accompaniment === 'asian') {
    keys.add('piano');
    keys.add('koto');
    keys.add('harp');
    keys.add('flute');
  } else if (score.accompaniment === 'orchestral') {
    keys.add('piano');
    keys.add('bass');
    keys.add('harp');
  } else {
    keys.add('piano');
    keys.add('bass');
  }
  if (score.leadInstrument === 'piano') {
    keys.add('celesta');
  }
  return Array.from(keys);
}

class HolidayOrchestraEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private instrumentBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private fireplaceGain: GainNode | null = null;
  private fireplaceSource: AudioBufferSourceNode | null = null;

  private instruments: Partial<SampledOrchestra> = {};
  private loadingMap = new Map<InstrumentKey, Promise<Smplr | null>>();
  private storage = CacheStorage('benimagacim-orchestra-v4');
  private isLoadingSamples = false;
  private usingRealSamples = false;

  private isPlaying = false;
  private awaitingGesture = false;
  private autoplayArmed = false;
  private userMutedExplicitly = false;
  private activeCulture: MusicCulture = 'turkish';
  private currentTrackIdx = 0; // Starts on Turkish Track 1 (Boğaz'da Yılbaşı)!
  private volume = 0.7;
  private timerId: number | null = null;
  private nextLoopStart = 0;
  private playGeneration = 0;
  private activeAuxNodes = new Set<AudioScheduledSourceNode>();
  private listeners = new Set<() => void>();

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  public getState() {
    return {
      isPlaying: this.isPlaying,
      isLoading: this.isLoadingSamples,
      awaitingGesture: this.awaitingGesture,
      usingRealSamples: this.usingRealSamples,
      culture: this.activeCulture,
      trackIndex: this.currentTrackIdx,
      track: TRACKS[this.currentTrackIdx].info,
      cultureTracks: getTracksForCulture(this.activeCulture),
      volume: this.volume,
    };
  }

  private htmlAudioUnlocked = false;

  private unlockIOSAudio(ctx: AudioContext) {
    // 1. Unlock iOS Safari hardware audio channel (even when ringer mute switch is on!) via silent HTML5 <audio>
    if (!this.htmlAudioUnlocked && typeof Audio !== 'undefined') {
      try {
        const a = new Audio(
          'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA',
        );
        a.setAttribute('playsinline', 'true');
        a.volume = 0.01;
        const p = a.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            this.htmlAudioUnlocked = true;
          }).catch(() => {
            // retry on next gesture
          });
        }
      } catch {
        // ignore
      }
    }
    // 2. Unlock WebAudio AudioContext graph synchronously inside gesture
    try {
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // ignore
    }
  }

  private ensureAudio(): AudioContext | null {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    }
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    const ctx = new Ctor();
    this.ctx = ctx;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 22;
    compressor.ratio.value = 2.8;
    compressor.attack.value = 0.015;
    compressor.release.value = 0.25;

    const master = ctx.createGain();
    master.gain.value = this.volume;
    master.connect(compressor);
    compressor.connect(ctx.destination);
    this.masterGain = master;

    // Warm Stereo Concert-Salon Convolution Reverb (lightweight 1.6s IR for instant mobile init)
    const revLen = Math.floor(ctx.sampleRate * 1.6);
    const revBuf = ctx.createBuffer(2, revLen, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = revBuf.getChannelData(ch);
      for (let i = 0; i < revLen; i++) {
        const decay = Math.pow(1 - i / revLen, 2.7);
        data[i] = (Math.random() * 2 - 1) * decay * 0.34;
      }
    }
    const conv = ctx.createConvolver();
    conv.buffer = revBuf;
    const revWet = ctx.createGain();
    revWet.gain.value = 0.26;
    conv.connect(revWet);
    revWet.connect(master);
    this.reverbNode = conv;

    const bus = ctx.createGain();
    bus.gain.value = 0.92;
    bus.connect(master);
    bus.connect(conv);
    this.instrumentBus = bus;

    const nLen = ctx.sampleRate * 2;
    const nBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
    const nData = nBuf.getChannelData(0);
    for (let i = 0; i < nLen; i++) {
      nData[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = nBuf;
    return ctx;
  }

  private loadSingleInstrument(key: InstrumentKey): Promise<Smplr | null> {
    if (this.instruments[key]) return Promise.resolve(this.instruments[key]!);
    const existing = this.loadingMap.get(key);
    if (existing) return existing;
    if (!this.ctx || !this.instrumentBus) return Promise.resolve(null);

    const def = INSTRUMENT_DEFS[key];
    const p = (async () => {
      try {
        const inst = Soundfont(this.ctx!, {
          instrument: def.sf,
          kit: 'FluidR3_GM',
          storage: this.storage,
          destination: this.instrumentBus!,
          volume: def.volume,
          pan: def.pan,
        });
        await Promise.race([
          inst.ready,
          new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 7500)),
        ]);
        this.instruments[key] = inst;
        this.usingRealSamples = true;
        return inst;
      } catch {
        return null;
      }
    })();

    this.loadingMap.set(key, p);
    return p;
  }

  /** Fast per-track lazy loader: fetches ONLY the 4-5 instruments needed for this track (~1.2MB instead of 35MB!) */
  private async ensureTrackInstruments(score: TrackScore): Promise<void> {
    const keys = getRequiredInstruments(score);
    const missing = keys.filter((k) => !this.instruments[k]);
    if (missing.length === 0) return;

    this.isLoadingSamples = true;
    this.emit();
    try {
      await Promise.race([
        Promise.allSettled(missing.map((k) => this.loadSingleInstrument(k))),
        new Promise((resolve) => setTimeout(resolve, 4200)),
      ]);
    } finally {
      this.isLoadingSamples = false;
      this.emit();
    }
  }

  private trackAux(src: AudioScheduledSourceNode) {
    this.activeAuxNodes.add(src);
    src.onended = () => this.activeAuxNodes.delete(src);
  }

  private stopAllSound() {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    Object.values(this.instruments).forEach((inst) => inst?.stop());
    for (const src of this.activeAuxNodes) {
      try {
        src.stop();
      } catch {
        // ignore
      }
    }
    this.activeAuxNodes.clear();
    if (this.fireplaceSource) {
      try {
        this.fireplaceSource.stop();
      } catch {
        // ignore
      }
      this.fireplaceSource = null;
    }
  }

  private playFallbackNote(midi: number, time: number, dur: number, vel: number, isPad = false) {
    const ctx = this.ctx!;
    const freq = midiToFreq(midi);
    const out = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isPad ? 980 : Math.min(4800, freq * 6.5), time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.6), time + dur + 0.4);

    // Rich dual-oscillator warm plucked/bowed tone so even the very first 2 seconds sound lush!
    const osc1 = ctx.createOscillator();
    osc1.type = isPad ? 'sawtooth' : 'triangle';
    osc1.frequency.setValueAtTime(freq, time);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(isPad ? freq * 1.003 : freq * 2.0, time);
    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = isPad ? 0.45 : 0.24;

    const amp = (isPad ? 0.048 : 0.13) * vel;
    out.gain.setValueAtTime(0.0001, time);
    out.gain.linearRampToValueAtTime(amp, time + (isPad ? 0.32 : 0.012));
    out.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.42);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(out);
    out.connect(this.instrumentBus!);
    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.46);
    osc2.stop(time + dur + 0.46);
    this.trackAux(osc1);
    this.trackAux(osc2);
  }

  /** Authentic Turkish Bendir / Darbuka / Zilli Def percussion synthesis (Düm, Tek, Ka, Def)! */
  private playTurkishPercussion(time: number, stroke: 'dum' | 'tek' | 'ka' | 'def', gainScale = 1) {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    if (stroke === 'dum') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(126, time);
      osc.frequency.exponentialRampToValueAtTime(62, time + 0.14);

      const out = ctx.createGain();
      out.gain.setValueAtTime(0.001, time);
      out.gain.linearRampToValueAtTime(0.24 * gainScale, time + 0.008);
      out.gain.exponentialRampToValueAtTime(0.0008, time + 0.28);

      osc.connect(out);
      out.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + 0.3);
      this.trackAux(osc);
    } else if (stroke === 'tek' || stroke === 'ka') {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const baseHz = stroke === 'tek' ? 460 : 540;
      osc.frequency.setValueAtTime(baseHz, time);
      osc.frequency.exponentialRampToValueAtTime(baseHz * 0.62, time + 0.065);

      const g = ctx.createGain();
      const amp = (stroke === 'tek' ? 0.11 : 0.06) * gainScale;
      g.gain.setValueAtTime(0.001, time);
      g.gain.linearRampToValueAtTime(amp, time + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0008, time + 0.09);

      const snap = ctx.createBufferSource();
      snap.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = stroke === 'tek' ? 2400 : 3200;
      bp.Q.value = 2.4;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(amp * 0.9, time);
      ng.gain.exponentialRampToValueAtTime(0.0008, time + 0.045);

      osc.connect(g);
      g.connect(this.masterGain);
      snap.connect(bp);
      bp.connect(ng);
      ng.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + 0.1);
      snap.start(time, Math.random() * 1.1, 0.06);
      this.trackAux(osc);
      this.trackAux(snap);
    } else {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 8200;
      hp.Q.value = 4.2;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, time);
      ng.gain.linearRampToValueAtTime(0.035 * gainScale, time + 0.006);
      ng.gain.exponentialRampToValueAtTime(0.0008, time + 0.11);
      src.connect(hp);
      hp.connect(ng);
      ng.connect(this.masterGain);
      src.start(time, Math.random() * 1.2, 0.13);
      this.trackAux(src);
    }
  }

  private playSleighBell(time: number, accent: boolean) {
    const ctx = this.ctx!;
    if (!this.noiseBuffer || !this.masterGain || !this.reverbNode) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(accent ? 6900 : 7900, time);
    bp.Q.value = 3.5;

    const out = ctx.createGain();
    const amp = accent ? 0.036 : 0.018;
    out.gain.setValueAtTime(0.0001, time);
    out.gain.linearRampToValueAtTime(amp, time + 0.01);
    out.gain.exponentialRampToValueAtTime(0.0001, time + 0.15);

    src.connect(bp);
    bp.connect(out);
    out.connect(this.masterGain);
    out.connect(this.reverbNode);
    src.start(time, Math.random() * 1.6, 0.17);
    this.trackAux(src);
  }

  private startFireplaceCrackle(enable: boolean) {
    if (this.fireplaceSource) {
      try {
        this.fireplaceSource.stop();
      } catch {
        // ignore
      }
      this.fireplaceSource = null;
    }
    if (!enable || !this.ctx || !this.noiseBuffer || !this.masterGain) return;

    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 340;

    const gain = ctx.createGain();
    gain.gain.value = 0.024;

    src.connect(lp);
    lp.connect(gain);
    gain.connect(this.masterGain);
    src.start();
    this.fireplaceSource = src;
    this.fireplaceGain = gain;
  }

  private scheduleFullLoop(score: TrackScore, startTime: number) {
    const beatSec = 60 / score.info.bpm;
    const barBeats = score.info.beatsPerBar;
    const orch = this.instruments;
    const hasAnySample = Object.keys(orch).length > 0;

    // 1. Culturally Authentic Accompaniment Ensemble (resilient per-instrument fallback)
    for (const ch of score.chords) {
      const barTime = startTime + ch.bar * barBeats * beatSec;
      const barDur = barBeats * beatSec;

      if (hasAnySample) {
        if (orch.strings) {
          ch.notes.forEach((n) => {
            orch.strings!.start({ note: n, time: barTime, duration: barDur * 0.96, velocity: 54 });
          });
        }

        if (score.accompaniment === 'turkish') {
          ch.notes.forEach((n, idx) => {
            orch.nylon?.start({
              note: n,
              time: barTime + idx * 0.024,
              duration: beatSec * 1.6,
              velocity: 74,
            });
            if (idx < 2) {
              orch.nylon?.start({
                note: n,
                time: barTime + beatSec * 2.5 + idx * 0.02,
                duration: beatSec * 1.1,
                velocity: 62,
              });
            }
          });
          orch.cello?.start({ note: ch.bass, time: barTime, duration: barDur * 0.96, velocity: 78 });
          if (orch.kanun) {
            orch.kanun.start({ note: ch.notes[1] ?? ch.notes[0], time: barTime + beatSec * 2, duration: 1.0, velocity: 48 });
          }
        } else if (score.accompaniment === 'asian') {
          ch.notes.forEach((n, idx) => {
            const kTime = barTime + idx * 0.5 * beatSec;
            if (kTime < barTime + barDur) {
              orch.koto?.start({ note: n, time: kTime, duration: 1.6, velocity: 68 });
            }
            orch.piano?.start({
              note: n - 12,
              time: barTime + idx * 0.028,
              duration: barDur * 0.9,
              velocity: 46,
            });
          });
          orch.harp?.start({ note: ch.notes[0] + 12, time: barTime + beatSec * 2, duration: 1.8, velocity: 56 });
        } else if (score.accompaniment === 'jazz') {
          ch.notes.forEach((n, idx) => {
            orch.piano?.start({
              note: n - 12,
              time: barTime + idx * 0.02,
              duration: barDur * 0.82,
              velocity: 58 + idx * 4,
            });
          });
          orch.bass?.start({ note: ch.bass, time: barTime, duration: beatSec * 1.8, velocity: 86 });
          if (barBeats === 4) {
            orch.bass?.start({ note: ch.bass + 7, time: barTime + 2 * beatSec, duration: beatSec * 1.8, velocity: 78 });
          }
        } else {
          ch.notes.forEach((n, idx) => {
            orch.piano?.start({
              note: n - 12,
              time: barTime + idx * 0.022,
              duration: barDur * 0.88,
              velocity: 54 + idx * 3,
            });
            const offset = idx * 0.5 * beatSec;
            if (offset < barDur) {
              orch.harp?.start({ note: n + 12, time: barTime + offset, duration: 1.4, velocity: 62 });
            }
          });
          orch.bass?.start({ note: ch.bass, time: barTime, duration: barDur * 0.88, velocity: 80 });
        }
      } else {
        ch.notes.forEach((n) => this.playFallbackNote(n, barTime, barDur, 0.7, true));
        this.playFallbackNote(ch.bass, barTime, barDur * 0.9, 0.9, false);
      }

      // Always play authentic Turkish Darbuka / Bendir / Zilli Def Usul rhythm from beat 0!
      if (score.turkishUsul === 'duyek') {
        this.playTurkishPercussion(barTime, 'dum', 0.92);
        this.playTurkishPercussion(barTime + beatSec * 1.0, 'tek', 0.85);
        this.playTurkishPercussion(barTime + beatSec * 1.5, 'ka', 0.6);
        this.playTurkishPercussion(barTime + beatSec * 2.0, 'tek', 0.85);
        this.playTurkishPercussion(barTime + beatSec * 2.5, 'dum', 0.88);
        this.playTurkishPercussion(barTime + beatSec * 3.5, 'tek', 0.78);
      } else if (score.turkishUsul === 'sofyan') {
        this.playTurkishPercussion(barTime, 'dum', 0.78);
        this.playTurkishPercussion(barTime + beatSec * 2.0, 'tek', 0.72);
        this.playTurkishPercussion(barTime + beatSec * 3.0, 'ka', 0.55);
      } else if (score.turkishUsul === 'longa') {
        for (const sub of [0, 2]) {
          const tSub = barTime + sub * beatSec;
          this.playTurkishPercussion(tSub, 'dum', 1.0);
          this.playTurkishPercussion(tSub + beatSec * 0.5, 'tek', 0.88);
          this.playTurkishPercussion(tSub + beatSec * 0.75, 'ka', 0.7);
          this.playTurkishPercussion(tSub + beatSec * 1.0, 'dum', 0.9);
          this.playTurkishPercussion(tSub + beatSec * 1.5, 'tek', 0.95);
          this.playTurkishPercussion(tSub + beatSec * 1.5, 'def', 0.9);
        }
      }
    }

    // 2. Expressive Lead Melody
    for (const ev of score.melody) {
      const humanJitter = (((ev.midi * 7 + ev.beat * 13) % 10) - 5) * 0.0012;
      const t = Math.max(startTime, startTime + ev.beat * beatSec + humanJitter);
      const d = ev.dur * beatSec;
      const velMidi = Math.round(Math.min(120, Math.max(42, (ev.vel ?? 0.8) * 106)));

      if (hasAnySample) {
        if (score.accompaniment !== 'turkish') {
          orch.piano?.start({
            note: ev.midi,
            time: t,
            duration: d + 0.25,
            velocity: score.leadInstrument === 'piano' ? velMidi : Math.round(velMidi * 0.62),
          });
        }

        switch (score.leadInstrument) {
          case 'clarinet':
            orch.clarinet?.start({ note: ev.midi, time: t, duration: d * 0.96, velocity: Math.round(velMidi * 0.94) });
            orch.violin?.start({ note: ev.midi, time: t + 0.012, duration: d * 0.94, velocity: Math.round(velMidi * 0.62) });
            if (ev.dur >= 1.0) {
              orch.nylon?.start({ note: ev.midi - 12, time: t, duration: d * 0.85, velocity: Math.round(velMidi * 0.54) });
            }
            break;
          case 'celesta':
            orch.celesta?.start({ note: ev.midi + 12, time: t, duration: d + 0.3, velocity: Math.round(velMidi * 0.82) });
            break;
          case 'flute':
            orch.flute?.start({ note: ev.midi + 12, time: t, duration: d * 0.96, velocity: Math.round(velMidi * 0.84) });
            break;
          case 'horn':
            orch.horn?.start({ note: ev.midi, time: t, duration: d * 0.96, velocity: Math.round(velMidi * 0.84) });
            break;
          case 'koto':
            orch.koto?.start({ note: ev.midi, time: t, duration: d + 0.4, velocity: Math.round(velMidi * 0.92) });
            orch.flute?.start({ note: ev.midi + 12, time: t, duration: d * 0.9, velocity: Math.round(velMidi * 0.56) });
            break;
          case 'kanun':
            orch.kanun?.start({ note: ev.midi, time: t, duration: d + 0.3, velocity: Math.round(velMidi * 0.82) });
            orch.violin?.start({ note: ev.midi, time: t, duration: d * 0.95, velocity: Math.round(velMidi * 0.68) });
            break;
          case 'ney':
            orch.ney?.start({ note: ev.midi, time: t, duration: d * 0.96, velocity: Math.round(velMidi * 0.84) });
            orch.nylon?.start({ note: ev.midi - 12, time: t + 0.02, duration: d * 0.85, velocity: Math.round(velMidi * 0.62) });
            break;
          case 'nylon':
            orch.nylon?.start({ note: ev.midi, time: t, duration: d + 0.25, velocity: Math.round(velMidi * 0.88) });
            orch.violin?.start({ note: ev.midi, time: t, duration: d * 0.92, velocity: Math.round(velMidi * 0.64) });
            break;
          case 'violin':
            orch.violin?.start({ note: ev.midi, time: t, duration: d * 0.96, velocity: Math.round(velMidi * 0.92) });
            if (score.accompaniment === 'turkish') {
              orch.nylon?.start({ note: ev.midi - 12, time: t + 0.015, duration: d * 0.85, velocity: Math.round(velMidi * 0.58) });
            }
            break;
          case 'piano':
            if (ev.beat % barBeats === 0) {
              orch.celesta?.start({ note: ev.midi + 12, time: t, duration: d + 0.3, velocity: 52 });
            }
            break;
        }
      } else {
        this.playFallbackNote(ev.midi, t, d, ev.vel ?? 0.82, false);
      }
    }

    if (score.info.hasSleighBells) {
      for (let b = 0; b < score.totalBeats; b += 0.5) {
        this.playSleighBell(startTime + b * beatSec, b % 1 === 0);
      }
    }
  }

  /**
   * Syncs active playlist to the chosen cultural room (Turkish / European / American / Asian).
   */
  public setCulture(culture: MusicCulture) {
    if (this.activeCulture === culture) return;
    this.activeCulture = culture;
    const list = getTracksForCulture(culture);
    if (list.length > 0) {
      this.currentTrackIdx = list[0].index;
      if (this.isPlaying) {
        void this.play(this.currentTrackIdx);
        return;
      }
    }
    this.emit();
  }

  /**
   * Rock-solid Web + iOS Safari + Android Chrome Autoplay:
   * 1. Preloads the lightweight active Turkish track instruments immediately in background.
   * 2. Immediately attempts ctx.resume() — if browser permits autoplay, starts playing right away!
   * 3. If browser blocks sound until first user gesture, attaches capture-phase listeners on
   *    pointerdown / pointerup / touchend / click / keydown, synchronously unlocks iOS hardware audio,
   *    and starts the playlist on the very first tap anywhere on screen!
   */
  public armAutoplay() {
    if (this.autoplayArmed || this.userMutedExplicitly || this.isPlaying) return;
    this.autoplayArmed = true;

    const ctx = this.ensureAudio();
    if (!ctx) return;

    const tryDirectStart = async () => {
      try {
        await ctx.resume();
      } catch {
        // Browser policy requires a user gesture
      }
      if (ctx.state === 'running' && !this.userMutedExplicitly && !this.isPlaying) {
        this.awaitingGesture = false;
        void this.play(this.currentTrackIdx);
        return true;
      }
      return false;
    };

    void tryDirectStart().then((started) => {
      if (started || this.userMutedExplicitly || this.isPlaying) return;

      this.awaitingGesture = true;
      this.emit();

      const events: Array<keyof WindowEventMap> = [
        'touchstart',
        'touchend',
        'pointerdown',
        'pointerup',
        'click',
        'keydown',
      ];

      const cleanup = () => {
        for (const ev of events) {
          window.removeEventListener(ev, unlock, true);
        }
      };

      const unlock = () => {
        if (this.userMutedExplicitly || this.isPlaying) {
          this.awaitingGesture = false;
          cleanup();
          return;
        }
        // Synchronously unlock iOS/Android hardware audio + WebAudio inside the exact user gesture!
        this.unlockIOSAudio(ctx);
        void ctx.resume().then(() => {
          if (ctx.state === 'running' && !this.userMutedExplicitly && !this.isPlaying) {
            this.awaitingGesture = false;
            cleanup();
            void this.play(this.currentTrackIdx);
          }
        });
      };

      for (const ev of events) {
        window.addEventListener(ev, unlock, { capture: true, passive: true });
      }
    });
  }

  public async play(trackIdx?: number) {
    if (trackIdx !== undefined) {
      this.currentTrackIdx = ((trackIdx % TRACKS.length) + TRACKS.length) % TRACKS.length;
      this.activeCulture = TRACKS[this.currentTrackIdx].info.culture;
    }
    this.userMutedExplicitly = false;
    this.awaitingGesture = false;
    const ctx = this.ensureAudio();
    if (!ctx) return;

    this.unlockIOSAudio(ctx);
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // ignore
      }
    }
    // If browser STILL refused to resume (not a user gesture), keep awaitingGesture true
    if (ctx.state !== 'running') {
      this.awaitingGesture = true;
      this.emit();
      return;
    }

    const gen = ++this.playGeneration;
    this.stopAllSound();
    this.isPlaying = true;
    this.emit();

    const score = TRACKS[this.currentTrackIdx];
    const reqKeys = getRequiredInstruments(score);
    const hasCoreSamples = reqKeys.some((k) => Boolean(this.instruments[k]));

    // Start playing IMMEDIATELY (0.05s) with zero silence!
    // If real studio Soundfont samples aren't cached yet, play lush warm synth for the opening bars
    // while fetching the real FluidR3 studio instruments in parallel — then upgrade seamlessly on the next loop!
    if (!hasCoreSamples) {
      void this.ensureTrackInstruments(score).then(() => {
        // Once studio Kanun/Violin/Guitar samples finish loading (~1-2s), immediately crossfade into real studio sound!
        if (
          gen === this.playGeneration &&
          this.isPlaying &&
          this.ctx &&
          reqKeys.some((k) => Boolean(this.instruments[k]))
        ) {
          this.stopAllSound();
          this.startFireplaceCrackle(score.info.hasFireplace);
          const loopDur = score.totalBeats * (60 / score.info.bpm);
          const t0 = this.ctx.currentTime + 0.08;
          this.scheduleFullLoop(score, t0);
          this.nextLoopStart = t0 + loopDur;
          this.timerId = window.setInterval(() => {
            if (!this.ctx || !this.isPlaying) return;
            if (this.ctx.currentTime + 1.35 >= this.nextLoopStart) {
              this.scheduleFullLoop(score, this.nextLoopStart);
              this.nextLoopStart += loopDur;
            }
          }, 350);
          this.emit();
        }
      });
    } else {
      // Top up any remaining culture instruments silently in background
      void this.ensureTrackInstruments(score);
    }

    const loopDuration = score.totalBeats * (60 / score.info.bpm);
    this.startFireplaceCrackle(score.info.hasFireplace);

    const now = ctx.currentTime + 0.06;
    this.scheduleFullLoop(score, now);
    this.nextLoopStart = now + loopDuration;

    this.timerId = window.setInterval(() => {
      if (!this.ctx || !this.isPlaying) return;
      if (this.ctx.currentTime + 1.35 >= this.nextLoopStart) {
        this.scheduleFullLoop(score, this.nextLoopStart);
        this.nextLoopStart += loopDuration;
      }
    }, 350);

    this.emit();
  }

  public pause() {
    this.userMutedExplicitly = true;
    this.awaitingGesture = false;
    this.playGeneration++;
    this.isPlaying = false;
    this.stopAllSound();
    this.emit();
  }

  public toggle() {
    if (this.isPlaying) this.pause();
    else void this.play();
  }

  public nextTrack() {
    const list = getTracksForCulture(this.activeCulture);
    const pos = list.findIndex((t) => t.index === this.currentTrackIdx);
    const next = list[(pos + 1) % list.length];
    void this.play(next ? next.index : this.currentTrackIdx + 1);
  }

  public prevTrack() {
    const list = getTracksForCulture(this.activeCulture);
    const pos = list.findIndex((t) => t.index === this.currentTrackIdx);
    const prev = list[(pos - 1 + list.length) % list.length];
    void this.play(prev ? prev.index : this.currentTrackIdx - 1);
  }

  public selectTrack(idx: number) {
    void this.play(idx);
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
    if (this.fireplaceGain && this.ctx) {
      this.fireplaceGain.gain.setTargetAtTime(0.024 * this.volume, this.ctx.currentTime, 0.05);
    }
    this.emit();
  }
}

export const holidayOrchestra = new HolidayOrchestraEngine();
