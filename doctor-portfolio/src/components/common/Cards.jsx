import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, ImageOff, Play, Quote, Star } from 'lucide-react';
import { iconFor } from '../../config/icons';
import { sizedMedia, youtubeThumb } from '../../config/media';
import { cn, formatDate } from '../../utils/cn';
import { toneAt } from '../../config/tones';

/** Icon in a soft tile of the card's accent; animates slightly when its card is hovered. */
export function IconBadge({ name, icon: Icon, className }) {
  const Glyph = Icon || iconFor(name);
  return (
    <span className={cn('tone-chip grid size-10 shrink-0 place-items-center rounded-xl transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105', className)}>
      <Glyph className="size-5" aria-hidden="true" />
    </span>
  );
}

/** Image with lazy loading and a neutral placeholder when there is no image. */
export function CardImage({ src, alt = '', className, width = 640, ratio = 'aspect-[16/10]' }) {
  const url = sizedMedia(src, width);
  return (
    <div className={cn('relative overflow-hidden bg-brand-50 dark:bg-white/5', ratio, className)}>
      {url ? (
        <img src={url} alt={alt} loading="lazy" decoding="async" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
      ) : (
        <span className="absolute inset-0 grid place-items-center text-brand-300">
          <ImageOff className="size-6" aria-hidden="true" />
        </span>
      )}
    </div>
  );
}

/** Clinical service / care service card. */
export function ServiceCard({ service, tone = 0, className }) {
  return (
    <Link to={`/services/${service.slug}`} className={cn('group card card-hover flex flex-col p-4', toneAt(tone), className)}>
      <IconBadge name={service.icon} />
      <h3 className="mt-3 text-[15px] leading-snug">{service.title}</h3>
      {service.summary && <p className="mt-1.5 line-clamp-3 text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">{service.summary}</p>}
      <span className="mt-auto inline-flex items-center gap-1 pt-3 text-[13px] font-semibold tone-text">
        View details <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </Link>
  );
}

export function BlogCard({ post, className }) {
  return (
    <Link to={`/blogs/${post.slug}`} className={cn('group card card-hover flex flex-col overflow-hidden rounded-xl', className)}>
      <CardImage src={post.image} width={480} />
      <div className="flex flex-1 flex-col p-3.5">
        <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-slate-500 dark:text-slate-400">
          {post.category?.name && <span className="rounded-full bg-accent-50 dark:bg-accent-500/15 px-2 py-0.5 font-medium text-accent-700 dark:text-accent-300">{post.category.name}</span>}
          {post.publishedAt && (
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3" aria-hidden="true" />
              <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
            </span>
          )}
        </div>
        <h3 className="mt-2 line-clamp-2 text-[14.5px] leading-snug">{post.title}</h3>
        {post.excerpt && <p className="mt-1 line-clamp-2 text-[13px] text-slate-500 dark:text-slate-400">{post.excerpt}</p>}
        <span className="mt-auto inline-flex items-center gap-1 pt-2.5 text-[12.5px] font-semibold text-brand-700 dark:text-brand-300">
          Read more <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

export function YouTubeCard({ video, onPlay, className }) {
  const meta = [video.views && `${video.views} views`, video.uploadedAt].filter(Boolean).join(' · ');
  return (
    <button type="button" onClick={() => onPlay(video)} className={cn('group card card-hover flex flex-col overflow-hidden text-left', className)}>
      <span className="relative block aspect-video overflow-hidden bg-slate-100 dark:bg-white/5">
        <img src={youtubeThumb(video.videoId)} alt="" loading="lazy" decoding="async" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
        <span className="absolute inset-0 bg-gradient-to-t from-ink/40 to-transparent" aria-hidden="true" />
        <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
          <span className="grid size-11 place-items-center rounded-full bg-red-600 text-white shadow-lg transition-transform group-hover:scale-110">
            <Play className="ml-0.5 size-5 fill-current" />
          </span>
        </span>
      </span>
      <span className="flex flex-1 flex-col p-3.5">
        <span lang={video.lang || undefined} className="line-clamp-2 text-[14px] leading-snug font-semibold text-ink dark:text-white">
          {video.title}
        </span>
        <span className="mt-1 text-[12px] text-slate-500 dark:text-slate-400">{video.source}</span>
        {meta && <span className="mt-0.5 text-[11.5px] text-slate-400">{meta}</span>}
      </span>
    </button>
  );
}

export function Stars({ rating }) {
  if (!rating) return null;
  return (
    <span className="flex items-center gap-0.5" role="img" aria-label={`Rated ${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className="relative block size-4" aria-hidden="true">
          <Star className="absolute inset-0 size-4 text-slate-300 dark:text-slate-600" />
          <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${Math.max(0, Math.min(1, rating - n + 1)) * 100}%` }}>
            <Star className="size-4 fill-amber-400 text-amber-400" />
          </span>
        </span>
      ))}
      <span className="ml-1.5 text-xs font-semibold text-ink dark:text-white" aria-hidden="true">
        {Number(rating).toFixed(1)}
      </span>
    </span>
  );
}

export function TestimonialCard({ item, tone = 0, className }) {
  const photo = sizedMedia(item.photo, 96);
  return (
    <figure className={cn('card card-hover relative flex flex-col p-4', toneAt(tone), className)}>
      <div className="flex items-center justify-between">
        <Stars rating={item.rating} />
        <Quote className="tone-text ml-auto size-6 opacity-40" aria-hidden="true" />
      </div>
      <blockquote className="mt-2 line-clamp-6 text-[13.5px] leading-relaxed text-slate-600 dark:text-slate-300">“{item.review}”</blockquote>
      <figcaption className="mt-auto flex items-center gap-2.5 border-t border-slate-100 dark:border-white/10 pt-3">
        {photo ? (
          <img src={photo} alt="" loading="lazy" className="size-9 rounded-full object-cover" />
        ) : (
          <span className="tone-chip grid size-9 place-items-center rounded-full text-sm font-semibold" aria-hidden="true">
            {item.name?.[0]?.toUpperCase()}
          </span>
        )}
        <span className="leading-tight">
          <span className="block text-[13.5px] font-semibold text-ink dark:text-white">{item.name}</span>
          {item.date && <span className="text-[11.5px] text-slate-400">{formatDate(item.date)}</span>}
        </span>
      </figcaption>
    </figure>
  );
}

/** Loading placeholder for card rows. */
export function CardSkeletons({ count = 4, className = 'h-44 w-64' }) {
  return Array.from({ length: count }, (_, i) => <span key={i} className={cn('block shrink-0 animate-pulse rounded-2xl bg-slate-100 dark:bg-white/5', className)} aria-hidden="true" />);
}
