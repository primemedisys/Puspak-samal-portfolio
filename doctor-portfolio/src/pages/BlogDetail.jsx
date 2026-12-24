import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Tag } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import RichText from '../components/common/RichText';
import { BlogCard, CardImage } from '../components/common/Cards';
import { PageError, PageLoading } from '../components/common/LoadState';
import { getBlog } from '../services/portfolioService';
import useApi from '../hooks/useApi';
import usePageTitle from '../hooks/usePageTitle';
import { formatDate } from '../utils/cn';
import NotFound from './NotFound';

export default function BlogDetail() {
  const { slug } = useParams();
  const { data, loading, error, reload } = useApi(() => getBlog(slug), [slug]);
  const post = data?.item;
  usePageTitle(post?.title, post?.excerpt);

  if (loading && !post) return <PageLoading />;
  if (error) return /not found/i.test(error) ? <NotFound /> : <PageError message={error} onRetry={reload} />;
  if (!post) return null;

  return (
    <>
      <PageHeader eyebrow="Blog" title={post.title} description={post.excerpt} crumbs={[{ label: 'Blogs', to: '/blogs' }, { label: post.title }]} />
      <article className="container-x section-y max-w-3xl">
        <p className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          {post.publishedAt && (
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-3.5" aria-hidden="true" /> <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
            </span>
          )}
          {post.category && (
            <Link to={`/patient-education/${post.category.slug}`} className="inline-flex items-center gap-1.5 rounded-full bg-accent-50 dark:bg-accent-500/15 px-2 py-0.5 font-medium text-accent-700 dark:text-accent-300 hover:underline">
              <Tag className="size-3" aria-hidden="true" /> {post.category.name}
            </Link>
          )}
          {post.author && <span>By {post.author}</span>}
        </p>
        {post.image && <CardImage src={post.image} width={1100} ratio="aspect-[16/8]" className="mt-4 rounded-2xl shadow-soft" />}
        <RichText source={post.content} className="mt-6" />
        <p className="mt-8 rounded-xl bg-slate-50 dark:bg-white/5 p-3 text-xs text-slate-500 dark:text-slate-400">This article is general information and does not replace a consultation with a doctor.</p>
        <Link to="/blogs" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 dark:text-brand-300 hover:underline">
          <ArrowLeft className="size-4" aria-hidden="true" /> All blogs
        </Link>
      </article>
      {data.related?.length > 0 && (
        <section className="section-y border-t border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02]">
          <div className="container-x">
            <h2 className="text-xl">More articles</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data.related.map((b) => (
                <BlogCard key={b._id} post={b} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
