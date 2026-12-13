import { useState } from "react";
import { Play, X } from "lucide-react";
import type { Concert, Track } from "../content/schema";
import { mediaUrl, useContent } from "../content/useContent";
import { coverPath, embedRef, spotifyRef } from "../lib/links";
import { Formula, formatDate } from "../lib/text";
import EmptySection from "./EmptySection";

type PlayerProps<T> = { item: T; playing: boolean; onPlay: () => void };

/** The video itself is only requested from YouTube or Drive after pressing play. */
function ConcertVideo({ item, playing, onPlay, featured }: PlayerProps<Concert> & { featured: boolean }) {
  const [coverFailed, setCoverFailed] = useState(false);
  const video = embedRef(item.url, true);
  if (!video) return null;
  const cover = item.images[0];
  const details = [item.venue, formatDate(item.date)].filter(Boolean).join(", ");

  return (
    <article className={featured ? "grid gap-x-12 gap-y-5 lg:grid-cols-12" : "space-y-5"}>
      <div className="relative aspect-video overflow-hidden bg-black lg:col-span-8">
        {playing ? (
          <iframe
            src={video.src}
            title={item.title}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 h-full w-full"
          />
        ) : (
          <button type="button" onClick={onPlay} aria-label={`Play ${item.title}`} className="group absolute inset-0 text-white">
            {!coverFailed && (
              <img
                src={mediaUrl(cover?.small ?? cover?.src ?? coverPath(video.id, "large"))}
                alt=""
                loading="lazy"
                decoding="async"
                onError={() => setCoverFailed(true)}
                className="h-full w-full object-cover"
                style={{ objectPosition: cover?.focus }}
              />
            )}
            <span className="absolute bottom-4 left-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-black px-5 text-[0.9375rem] font-medium transition-colors group-hover:bg-white group-hover:text-black max-sm:bottom-3 max-sm:left-3 max-sm:px-3.5">
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              {/* On a phone the word would hide part of the cover. */}
              <span className="max-sm:hidden">Play</span>
            </span>
          </button>
        )}
      </div>
      <div className="lg:col-span-4">
        <h3 className="text-2xl leading-tight tracking-[-0.02em]">{item.title}</h3>
        {details && <p className="mt-1.5 text-[0.9375rem] text-ink-soft">{details}</p>}
        {item.programme && (
          <p className="prose-copy mt-3 whitespace-pre-line">
            <Formula>{item.programme}</Formula>
          </p>
        )}
      </div>
    </article>
  );
}

function TrackRow({ item, playing, onPlay }: PlayerProps<Track>) {
  const ref = spotifyRef(item.url);
  if (!ref) return null;
  const compact = ref.type === "track" || ref.type === "episode";

  return (
    <li className="border-b border-line py-5">
      <div className="flex items-center justify-between gap-6">
        <div className="min-w-0">
          <h4 className="text-lg font-semibold leading-snug tracking-[-0.01em]">{item.title}</h4>
          {item.artist && <p className="text-[0.9375rem] text-ink-soft">{item.artist}</p>}
        </div>
        <button
          type="button"
          onClick={onPlay}
          aria-label={playing ? `Close player for ${item.title}` : `Play ${item.title}`}
          className="icon-button border border-line"
        >
          {playing ? <X className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
        </button>
      </div>
      {item.note && (
        <p className="prose-copy mt-2 whitespace-pre-line">
          <Formula>{item.note}</Formula>
        </p>
      )}
      {playing && (
        <iframe
          src={`https://open.spotify.com/embed/${ref.type}/${ref.id}`}
          title={`${item.title} on Spotify`}
          allow="autoplay; encrypted-media; fullscreen; clipboard-write"
          height={compact ? 152 : 352}
          className="mt-4 w-full rounded-xl"
        />
      )}
    </li>
  );
}

export default function Music() {
  const { music } = useContent();
  // One player at a time, so starting a piece stops the previous one.
  const [playing, setPlaying] = useState<string | null>(null);
  const [featured, ...others] = music.concerts;
  if (!featured && music.tracks.length === 0) return <EmptySection id="music" title="Music" />;

  const concert = (item: Concert) => (
    <ConcertVideo
      key={item.id}
      item={item}
      featured={item === featured}
      playing={playing === item.id}
      onPlay={() => setPlaying(item.id)}
    />
  );

  return (
    <section id="music" className="wrap section">
      <h2 className="heading">Music</h2>
      {music.intro && (
        <p className="prose-copy mt-6 whitespace-pre-line">
          <Formula>{music.intro}</Formula>
        </p>
      )}

      {featured && (
        <div className="mt-14">
          {concert(featured)}
          {others.length > 0 && <div className="mt-14 grid gap-x-12 gap-y-14 md:grid-cols-2">{others.map(concert)}</div>}
        </div>
      )}

      {music.tracks.length > 0 && (
        <div className="mt-20 grid gap-x-12 gap-y-6 lg:grid-cols-12">
          <h3 className="text-2xl leading-tight tracking-[-0.02em] lg:col-span-4">On Spotify</h3>
          <ol className="border-t border-line lg:col-span-8">
            {music.tracks.map((item) => (
              <TrackRow
                key={item.id}
                item={item}
                playing={playing === item.id}
                onPlay={() => setPlaying(playing === item.id ? null : item.id)}
              />
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
