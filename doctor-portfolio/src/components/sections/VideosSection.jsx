import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { YouTubeCard } from '../common/Cards';
import Rail from '../common/Rail';
import Reveal from '../common/Reveal';
import VideoModal from '../common/VideoModal';
import SectionHeading from '../ui/SectionHeading';
import Button from '../ui/Button';
import SocialIcon from '../ui/SocialIcon';

/** Educational YouTube videos. Views / upload dates appear only when the doctor has entered them. */
export default function VideosSection({ limit }) {
  const { settings } = usePortfolio();
  const [playing, setPlaying] = useState(null);
  const channel = settings?.youtube?.channelUrl || settings?.social?.youtube;
  const videos = (settings?.youtube?.videos || []).slice(0, limit);
  if (!videos.length) return null;

  return (
    <section id="videos" className="section-y" aria-labelledby="videos-title">
      <div className="container-x">
        <SectionHeading
          id="videos-title"
          eyebrow="Educational videos"
          title="Learn from"
          highlight="the doctor"
          description="Talks and interviews on bone, joint and spine health."
          action={
            <div className="flex flex-wrap gap-2">
              {channel && (
                <a
                  href={`${channel.replace(/\/$/, '')}?sub_confirmation=1`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1.5 rounded-full bg-red-600 px-3.5 text-[13px] font-semibold text-white shadow-md shadow-red-600/20 transition hover:-translate-y-px hover:bg-red-700"
                >
                  <SocialIcon id="youtube" className="size-4" /> Subscribe
                </a>
              )}
              {limit && (
                <Button to="/videos" variant="secondary" size="sm" icon={ArrowRight}>
                  View all videos
                </Button>
              )}
            </div>
          }
        />
        <Reveal className="mt-6">
          <Rail label="Educational videos" autoScroll reverse speed={22}>
            {videos.map((v) => (
              <YouTubeCard key={v.videoId} video={v} onPlay={setPlaying} className="w-[min(82vw,19rem)] rounded-xl" />
            ))}
          </Rail>
        </Reveal>
      </div>
      <VideoModal video={playing} onClose={() => setPlaying(null)} />
    </section>
  );
}
