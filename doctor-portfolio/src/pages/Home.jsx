import HeroSection from '../components/sections/HeroSection';
import AboutPreview from '../components/sections/AboutPreview';
import ExpertiseSection from '../components/sections/ExpertiseSection';
import AppointmentSection from '../components/sections/AppointmentSection';
import VideosSection from '../components/sections/VideosSection';
import CareSection from '../components/sections/CareSection';
import FeedbackSection from '../components/sections/FeedbackSection';
import ImageGallerySection from '../components/sections/ImageGallerySection';
import VideoGallerySection from '../components/sections/VideoGallerySection';
import BlogsSection from '../components/sections/BlogsSection';
import ContactSection from '../components/sections/ContactSection';
import { usePortfolio } from '../context/PortfolioContext';
import usePageTitle from '../hooks/usePageTitle';

export default function Home() {
  usePageTitle();
  const { error, reload } = usePortfolio();
  return (
    <>
      <HeroSection />
      {error && (
        <p className="container-x mt-6 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-100" role="alert">
          Some content could not be loaded ({error}){' '}
          <button type="button" onClick={reload} className="font-semibold underline">
            Try again
          </button>
        </p>
      )}
      <AboutPreview />
      <ExpertiseSection />
      <AppointmentSection />
      <VideosSection limit={8} />
      <CareSection />
      <ImageGallerySection />
      <VideoGallerySection />
      <FeedbackSection />
      <BlogsSection />
      <ContactSection />
    </>
  );
}
