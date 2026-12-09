import { ChevronDown, Loader2, Music, Pause, Play, SkipBack, SkipForward, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Lang } from '../../shared/types';
import { HOLIDAY_TRACKS, holidayOrchestra, type MusicCulture } from '../lib/holidayMusic';

interface MusicPlayerProps {
  lang: Lang;
}

const CULTURE_LABELS: Record<MusicCulture, { tr: string; en: string }> = {
  turkish: { tr: 'Türk Yılbaşı Listesi', en: 'Turkish Holiday Playlist' },
  european: { tr: 'Avrupa Yılbaşı Listesi', en: 'European Christmas Playlist' },
  american: { tr: 'Amerikan Yılbaşı Listesi', en: 'American Holiday Playlist' },
  asian: { tr: 'Asya Kış Listesi', en: 'Asian Winter Playlist' },
};

export function MusicPlayer({ lang }: MusicPlayerProps) {
  const [state, setState] = useState(() => holidayOrchestra.getState());
  const [expanded, setExpanded] = useState(false);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    return holidayOrchestra.subscribe(() => {
      setState(holidayOrchestra.getState());
    });
  }, []);

  const title = lang === 'tr' ? state.track.titleTr : state.track.titleEn;
  const subtitle = lang === 'tr' ? state.track.subtitleTr : state.track.subtitleEn;
  const cultureTitle = lang === 'tr' ? CULTURE_LABELS[state.culture].tr : CULTURE_LABELS[state.culture].en;

  const displayedTracks = showAll
    ? HOLIDAY_TRACKS.map((info, index) => ({ index, info }))
    : state.cultureTracks;

  return (
    <div className="relative">
      <div className="pine-pill flex items-center gap-1 rounded-full py-1 pl-1 pr-1.5 text-xs sm:gap-1.5 sm:py-1.5 sm:pl-2 sm:pr-2.5">
        <button
          type="button"
          onClick={() => holidayOrchestra.toggle()}
          className={`flex h-7 w-7 items-center justify-center rounded-full bg-[#e4c170] text-[#1c130b] transition hover:brightness-105 ${
            state.awaitingGesture && !state.isPlaying ? 'animate-pulse ring-2 ring-[#f3d485]/70' : ''
          }`}
          title={
            state.isPlaying
              ? lang === 'tr'
                ? 'Duraklat'
                : 'Pause'
              : lang === 'tr'
                ? 'Müziği Başlat'
                : 'Play Music'
          }
        >
          {state.isLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : state.isPlaying ? (
            <Pause className="h-3.5 w-3.5 fill-current" />
          ) : (
            <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1 px-0.5 text-left sm:max-w-[180px] sm:gap-1.5 sm:px-1"
          title={title}
        >
          {state.isPlaying && !state.isLoading ? (
            <span className="flex h-3 items-end gap-[2px]">
              <span className="h-full w-[2px] animate-pulse rounded-full bg-[#e4c170]" />
              <span className="h-2/3 w-[2px] animate-bounce rounded-full bg-[#e4c170]" />
              <span className="h-4/5 w-[2px] animate-pulse rounded-full bg-[#e4c170]" />
            </span>
          ) : (
            <Music className="h-3.5 w-3.5 shrink-0 text-[#e4c170]" />
          )}
          <span className="hidden truncate font-medium text-[#faf4e8] sm:inline">
            {state.isLoading
              ? lang === 'tr'
                ? 'Yükleniyor'
                : 'Loading'
              : state.awaitingGesture && !state.isPlaying
                ? lang === 'tr'
                  ? 'Ses Aç'
                  : 'Tap Music'
                : title}
          </span>
          <ChevronDown
            className={`h-3 w-3 shrink-0 text-[#e4c170]/80 transition sm:h-3.5 sm:w-3.5 ${expanded ? 'rotate-180' : ''}`}
          />
        </button>

        <button
          type="button"
          onClick={() => holidayOrchestra.nextTrack()}
          className="hidden h-6 w-6 items-center justify-center rounded-full text-[#faf4e8]/80 transition hover:bg-white/10 hover:text-[#faf4e8] sm:flex"
          title={lang === 'tr' ? 'Sonraki Parça' : 'Next Track'}
        >
          <SkipForward className="h-3 w-3" />
        </button>
      </div>

      {expanded && (
        <div className="atelier-card absolute right-0 top-12 z-50 w-76 overflow-hidden rounded-2xl shadow-2xl sm:w-84">
          <div className="border-b border-[#c8a252]/30 px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#8f2030]">
                {cultureTitle}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => holidayOrchestra.prevTrack()}
                  className="rounded-full p-1 text-[#5c4a3a] hover:bg-[#2b211a]/10"
                >
                  <SkipBack className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => holidayOrchestra.toggle()}
                  className="rounded-full bg-[#1d4e38] p-1.5 text-[#faf4e8] hover:brightness-110"
                >
                  {state.isLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : state.isPlaying ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => holidayOrchestra.nextTrack()}
                  className="rounded-full p-1 text-[#5c4a3a] hover:bg-[#2b211a]/10"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="font-display mt-1 text-base font-semibold text-[#2b211a]">{title}</div>
            <div className="text-[11px] text-[#6d5a47]">{subtitle}</div>

            <div className="mt-2.5 flex items-center gap-2">
              <Volume2 className="h-3.5 w-3.5 text-[#6d5a47]" />
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={state.volume}
                onChange={(e) => holidayOrchestra.setVolume(Number(e.target.value))}
                className="h-1.5 flex-1 cursor-pointer accent-[#8f2030]"
              />
            </div>

            {/* Toggle between active culture's 3 tracks or all 12 cultural tracks */}
            <div className="mt-2.5 flex gap-1.5">
              <button
                type="button"
                onClick={() => setShowAll(false)}
                className={`flex-1 rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                  !showAll ? 'bg-[#1d4e38] text-[#faf4e8]' : 'bg-[#e9dfd0] text-[#5c4a3a]'
                }`}
              >
                {lang === 'tr' ? 'Bu Ev (3 Parça)' : 'This Home (3)'}
              </button>
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className={`flex-1 rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                  showAll ? 'bg-[#1d4e38] text-[#faf4e8]' : 'bg-[#e9dfd0] text-[#5c4a3a]'
                }`}
              >
                {lang === 'tr' ? 'Tüm Kültürler (12)' : 'All Cultures (12)'}
              </button>
            </div>
          </div>

          <div className="max-h-60 divide-y divide-[#c8a252]/18 overflow-y-auto">
            {displayedTracks.map(({ index, info }, i) => {
              const active = index === state.trackIndex;
              return (
                <button
                  key={info.id}
                  type="button"
                  onClick={() => holidayOrchestra.selectTrack(index)}
                  className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition ${
                    active ? 'bg-[#1d4e38]/12 text-[#143626]' : 'text-[#3c2f24] hover:bg-white/60'
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      active ? 'bg-[#8f2030] text-[#faf4e8]' : 'bg-[#e6dac6] text-[#5c4a3a]'
                    }`}
                  >
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold">
                      {lang === 'tr' ? info.titleTr : info.titleEn}
                    </div>
                    <div className="truncate text-[10px] text-[#7c6956]">
                      {lang === 'tr' ? info.subtitleTr : info.subtitleEn}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
