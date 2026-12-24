import { HERO } from './heroContent';

/**
 * Homepage patient / surgical video gallery. To add a video:
 *   1. copy the MP4 into      public/videos/gallery/
 *   2. copy a thumbnail into  public/gallery/     (WebP or JPG, 16:9)
 *   3. add an entry to the list below:
 *
 *   {
 *     video: '/videos/gallery/patient-story-01.mp4',
 *     thumbnail: '/gallery/patient-story-01.webp',
 *     title: 'Patient story',
 *     description: 'Optional short description.',
 *     order: 1,
 *     // displaySeconds: 20,   // optional: move on after 20 s instead of at the end of the video
 *   },
 *
 * A full https://….mp4 address also works as `video`. Publish patient videos only with written consent.
 * The hero background videos are listed automatically. The gallery then shows patient videos published in
 * the dashboard, followed by the YouTube videos entered in the dashboard.
 */
const videoGallery = HERO.hero.slides.map((slide, i) => ({
  video: slide.video,
  thumbnail: `/gallery/hero-slide-${i + 1}.jpg`,
  title: slide.topic,
  order: i + 1,
}));

export default videoGallery;
