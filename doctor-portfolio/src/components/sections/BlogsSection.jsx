import { ArrowRight } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { BlogCard, CardSkeletons } from '../common/Cards';
import Rail from '../common/Rail';
import Reveal from '../common/Reveal';
import SectionHeading from '../ui/SectionHeading';
import Button from '../ui/Button';

/** Latest published blog posts (from the dashboard). Five compact cards fit one desktop row. */
export default function BlogsSection() {
  const { blogs, loading } = usePortfolio();
  if (!loading && !blogs.length) return null;

  return (
    <section id="blogs" className="section-y" aria-labelledby="blogs-title">
      <div className="container-x">
        <SectionHeading
          id="blogs-title"
          eyebrow="Latest blogs"
          title="Articles for"
          highlight="patients"
          description="Plain-language health articles. General information only – not medical advice."
          action={
            <Button to="/blogs" variant="secondary" size="sm" icon={ArrowRight}>
              View all blogs
            </Button>
          }
        />
        <Reveal className="mt-6">
          <Rail label="Latest blogs">
            {loading ? <CardSkeletons count={5} className="h-72 w-[min(82vw,17.5rem)]" /> : blogs.map((b) => <BlogCard key={b._id} post={b} className="w-[min(82vw,17.5rem)] rounded-lg [&_h3]:text-[15.5px] [&>div:last-child]:p-4" />)}
          </Rail>
        </Reveal>
      </div>
    </section>
  );
}
