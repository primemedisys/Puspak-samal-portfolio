import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, Pause, Play, VideoOff, Volume2, VolumeX } from 'lucide-react';
import videoGallery from '../../data/videoGallery';
import { usePortfolio } from '../../context/PortfolioContext';
import { resolveMedia, youtubeIdFrom, youtubeThumb } from '../../config/media';
import Modal from '../common/Modal';
import SectionHeading from '../ui/SectionHeading';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';
import { cn } from '../../utils/cn';

const SKIP_AFTER = 8000; // wait before moving past a video that cannot be loaded

const toItem = ({ url, thumbnail, title, description, displaySeconds }) => {
  const youtubeId = youtubeIdFrom(url);
  const poster = thumbnail?.startsWith('/') ? thumbnail : resolveMedia(thumbnail);
  return { url, youtubeId, title, description, displaySeconds, poster: poster || (youtubeId ? youtubeThumb(youtubeId) : undefined) };
};

/**
 * What the carousel shows: the files listed in src/data/videoGallery.js (the hero videos), then patient videos
 * published in the dashboard, then the doctor's YouTube videos from the dashboard.
 */
function useGalleryItems() {
  const { videos, settings } = usePortfolio();
  return [
    ...[...videoGallery].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map((v) => toItem({ ...v, url: v.video })),
    ...videos.map((v) => toItem({ ...v, url: v.videoUrl })),
    ...(settings?.youtube?.videos || []).map((v) => toItem({ url: `https://youtu.be/${v.videoId}`, title: v.title, description: v.source })),
  ];
}

/** -1 = left, 0 = centre, 1 = right, anything else is hidden. */
function offsetOf(i, active, n) {
  let d = (i - active + n) % n;
  if (d > n / 2) d -= n;
  return d;
}

/** MP4 player for the centre card. `api` receives { play, pause, paused }. */
function FilePlayer({ item, api, muted, setMuted, loop, onReady, onPlaying, onEnded, onError }) {
  const ref = useRef(null);
  useEffect(() => {
    const v = ref.current;
    api.current = {
      play: () =>
        v.play().catch((err) => {
          // Sound can be refused without a click – try again muted.
          if (err.name === 'NotAllowedError' && !v.muted) {
            v.muted = true;
            setMuted(true);
            v.play().catch(() => {});
          }
        }),
      pause: () => v.pause(),
      paused: () => v.paused,
    };
    onReady();
    return () => (api.current = null);
  }, []);
  return (
    <video
      ref={ref}
      src={item.url}
      poster={item.poster}
      muted={muted}
      playsInline
      loop={loop}
      preload="metadata"
      onPlay={() => onPlaying(true)}
      onPause={() => onPlaying(false)}
      onEnded={onEnded}
      onTimeUpdate={(e) => item.displaySeconds && e.currentTarget.currentTime >= item.displaySeconds && onEnded()}
      onError={onError}
      onClick={() => (ref.current.paused ? api.current?.play() : ref.current.pause())}
      className="size-full cursor-pointer bg-black object-contain"
    />
  );
}

const YT_ORIGIN = 'https://www.youtube-nocookie.com';

/**
 * YouTube player for the centre card. It is controlled with the embed's postMessage commands, so no script
 * from youtube.com is loaded (the site's Content-Security-Policy does not allow one).
 */
function YouTubePlayer({ item, api, muted, onReady, onPlaying, onEnded, onError }) {
  const frame = useRef(null);
  const state = useRef(-1);
  const ready = useRef(false);
  const latest = useRef({});
  latest.current = { muted, onReady, onPlaying, onEnded, onError };

  const send = useCallback((message) => frame.current?.contentWindow?.postMessage(JSON.stringify(message), YT_ORIGIN), []);
  const command = useCallback((func) => send({ event: 'command', func, args: [] }), [send]);

  useEffect(() => {
    const onMessage = (e) => {
      if (e.origin !== YT_ORIGIN || e.source !== frame.current?.contentWindow) return;
      let data;
      try {
        data = JSON.parse(e.data);
      } catch {
        return;
      }
      // Commands sent before the player's own "onReady" can be dropped, so they are repeated when it arrives.
      if (!ready.current || data.event === 'onReady') {
        ready.current = true;
        command(latest.current.muted ? 'mute' : 'unMute');
        api.current = { play: () => command('playVideo'), pause: () => command('pauseVideo'), paused: () => state.current !== 1 };
        latest.current.onReady();
      }
      if (data.event === 'onError') latest.current.onError();
      const next = data.event === 'onStateChange' ? data.info : data.info?.playerState;
      if (typeof next !== 'number' || next === state.current) return;
      state.current = next;
      latest.current.onPlaying(next === 1);
      if (next === 0) latest.current.onEnded();
    };
    window.addEventListener('message', onMessage);
    // The player answers once it has loaded; ask until it does.
    const hello = setInterval(() => (ready.current ? clearInterval(hello) : send({ event: 'listening', id: item.youtubeId, channel: 'widget' })), 250);
    return () => {
      clearInterval(hello);
      window.removeEventListener('message', onMessage);
      api.current = null;
    };
  }, []);

  useEffect(() => {
    if (ready.current) command(muted ? 'mute' : 'unMute');
  }, [muted, command]);

  return (
    <iframe
      ref={frame}
      className="size-full"
      src={`${YT_ORIGIN}/embed/${item.youtubeId}?enablejsapi=1&mute=1&playsinline=1&rel=0&origin=${encodeURIComponent(window.location.origin)}`}
      title={item.title}
      allow="autoplay; encrypted-media; picture-in-picture"
      allowFullScreen
    />
  );
}

/**
 * Three-position video carousel. Only the centre card has a player, so only one video can play; the sides
 * show thumbnails. Starts muted when on screen, moves on when the video ends, pauses when out of view.
 */
export default function VideoGallerySection() {
  const items = useGalleryItems();
  const reduced = usePrefersReducedMotion();
  const stage = useRef(null);
  const api = useRef(null);
  const wanted = useRef(null); // the visitor's own choice: true = play, false = pause, null = autoplay
  const [index, setIndex] = useState(0);
  const [inView, setInView] = useState(false);
  const [seen, setSeen] = useState(false); // players are only created once the section has been on screen
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState({});
  const [watching, setWatching] = useState(null);
  const count = items.length;
  const active = count ? index % count : 0;
  const current = items[active];

  const go = useCallback(
    (i) => {
      wanted.current = null;
      setPlaying(false);
      setIndex((i + count) % count);
    },
    [count]
  );

  useEffect(() => {
    if (!stage.current) return undefined;
    let onScreen = false;
    const update = () => {
      const visible = onScreen && !document.hidden;
      setInView(visible);
      if (visible) setSeen(true);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        onScreen = e.intersectionRatio >= 0.5;
        update();
      },
      { threshold: [0, 0.5] }
    );
    io.observe(stage.current);
    document.addEventListener('visibilitychange', update);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, [count > 0]);

  // Read through a ref: players call this once they are ready, possibly after the visitor scrolled away.
  const shouldPlay = useRef(false);
  shouldPlay.current = inView && !watching && (wanted.current ?? !reduced);
  const sync = useCallback(() => {
    if (shouldPlay.current) api.current?.play();
    else api.current?.pause();
  }, []);
  useEffect(sync, [inView, watching, reduced, sync]);

  // A missing or blocked video must not stop the carousel.
  useEffect(() => {
    if (!failed[active] || !inView || reduced || count < 2) return undefined;
    const t = setTimeout(() => go(active + 1), SKIP_AFTER);
    return () => clearTimeout(t);
  }, [failed, active, inView, reduced, count, go]);

  if (!count) return null;

  const toggle = () => {
    if (!api.current) return;
    wanted.current = api.current.paused();
    if (wanted.current) api.current.play();
    else api.current.pause();
  };

  const playerProps = current && {
    item: current,
    api,
    muted,
    setMuted,
    loop: count === 1,
    onReady: sync,
    onPlaying: (on) => {
      setPlaying(on);
      if (on) document.querySelectorAll('video').forEach((v) => !stage.current?.contains(v) && !v.muted && v.pause());
    },
    onEnded: () => count > 1 && go(active + 1),
    onError: () => {
      setPlaying(false);
      setFailed((f) => ({ ...f, [active]: true }));
    },
  };

  return (
    <section id="video-gallery" className="section-y overflow-hidden bg-slate-50/70 dark:bg-white/[0.02]" aria-labelledby="video-gallery-title">
      <div className="container-x">
        <SectionHeading id="video-gallery-title" align="center" eyebrow="Video gallery" title="Watch &" highlight="learn" />

        <div
          ref={stage}
          className="relative mx-auto mt-8 aspect-video w-[min(80vw,520px)] sm:w-[min(48vw,520px)]"
          role="region"
          aria-roledescription="carousel"
          aria-label="Videos"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') go(active + 1);
            if (e.key === 'ArrowLeft') go(active - 1);
          }}
        >
          {items.map((item, i) => {
            const d = offsetOf(i, active, count);
            if (Math.abs(d) > 2) return null;
            const front = d === 0;
            const side = Math.abs(d) === 1;
            const Player = item.youtubeId ? YouTubePlayer : FilePlayer;
            return (
              <div
                key={`${item.url}-${i}`}
                className={cn('absolute inset-0 overflow-hidden rounded-xl border bg-slate-900 shadow-lift transition-[transform,opacity,filter] duration-700 ease-out motion-reduce:transition-none', front ? 'border-brand-400 shadow-glow' : 'cursor-pointer border-white/30')}
                style={{
                  transform: `translateX(${Math.sign(d) * (side ? 62 : 90)}%) scale(${front ? 1 : side ? 0.76 : 0.55})`,
                  opacity: front ? 1 : side ? 0.75 : 0,
                  filter: front ? 'none' : 'blur(1.5px)',
                  zIndex: front ? 20 : side ? 10 : 0,
                  pointerEvents: front || side ? undefined : 'none',
                }}
                onClick={front ? undefined : () => go(i)}
                aria-hidden={!front}
              >
                {front && failed[i] ? (
                  <span className="grid size-full place-content-center justify-items-center gap-2 text-sm text-white">
                    <VideoOff className="size-7" aria-hidden="true" />
                    This video is not available
                  </span>
                ) : front && seen ? (
                  <Player key={item.url} {...playerProps} />
                ) : item.poster ? (
                  <img src={item.poster} alt="" loading="lazy" className="size-full object-cover" />
                ) : (
                  <span className="grid size-full place-items-center p-4 text-center text-sm font-semibold text-white">{item.title}</span>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex items-center justify-center gap-3">
          {count > 1 && <Control label="Previous video" icon={ChevronLeft} onClick={() => go(active - 1)} />}
          <Control label={playing ? 'Pause video' : 'Play video'} icon={playing ? Pause : Play} onClick={toggle} />
          <Control label={muted ? 'Unmute' : 'Mute'} icon={muted ? VolumeX : Volume2} onClick={() => setMuted((m) => !m)} />
          <Control label="Watch this video" icon={Maximize2} onClick={() => setWatching(current)} />
          {count > 1 && <Control label="Next video" icon={ChevronRight} onClick={() => go(active + 1)} />}
        </div>

        <div className="mx-auto mt-3 max-w-xl text-center">
          <p className="font-semibold text-ink dark:text-white">{current.title}</p>
          {current.description && <p className="mt-1 text-[13.5px] text-slate-500 dark:text-slate-400">{current.description}</p>}
        </div>
      </div>

      <Modal open={Boolean(watching)} onClose={() => setWatching(null)} title={watching?.title || 'Video'} size="lg">
        {watching && (
          <div className="aspect-video overflow-hidden rounded-xl bg-black">
            {watching.youtubeId ? (
              <iframe className="size-full" src={`https://www.youtube-nocookie.com/embed/${watching.youtubeId}?autoplay=1&rel=0`} title={watching.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
            ) : (
              <video src={watching.url} poster={watching.poster} controls autoPlay playsInline className="size-full object-contain">
                <track kind="captions" />
              </video>
            )}
          </div>
        )}
      </Modal>
    </section>
  );
}

function Control({ label, icon: Icon, onClick }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="glass grid size-10 place-items-center rounded-full text-ink shadow-soft transition hover:scale-105 hover:text-brand-700 hover:shadow-glow dark:text-white dark:hover:text-brand-300">
      <Icon className="size-[18px]" aria-hidden="true" />
    </button>
  );
}
