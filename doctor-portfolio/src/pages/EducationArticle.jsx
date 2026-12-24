import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, FileText } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import RichText from '../components/common/RichText';
import { CardImage } from '../components/common/Cards';
import { PageError, PageLoading } from '../components/common/LoadState';
import { getEducationArticle } from '../services/portfolioService';
import useApi from '../hooks/useApi';
import usePageTitle from '../hooks/usePageTitle';
import { formatDate } from '../utils/cn';
import NotFound from './NotFound';

export default function EducationArticle() {
  const { slug } = useParams();
  const { data, loading, error, reload } = useApi(() => getEducationArticle(slug), [slug]);
  const a = data?.item;
  usePageTitle(a?.title, a?.summary);

  if (loading && !a) return <PageLoading />;
  if (error) return /not found/i.test(error) ? <NotFound /> : <PageError message={error} onRetry={reload} />;
  if (!a) return null;
  const cat = a.category;

  return (
    <>
      <PageHeader
        eyebrow={cat?.name || 'Patient education'}
        title={a.title}
        description={a.summary}
        crumbs={[{ label: 'Patient Education', to: '/patient-education' }, ...(cat ? [{ label: cat.name, to: `/patient-education/${cat.slug}` }] : []), { label: a.title }]}
      />
      <article className="container-x section-y max-w-3xl">
        {a.publishedAt && (
          <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <CalendarDays className="size-3.5" aria-hidden="true" /> <time dateTime={a.publishedAt}>{formatDate(a.publishedAt)}</time>
          </p>
        )}
        {a.image && <CardImage src={a.image} width={1100} ratio="aspect-[16/8]" className="mt-4 rounded-2xl" />}
        <RichText source={a.content} className="mt-6" />
        {data.related?.length > 0 && (
          <aside className="mt-10 border-t border-slate-100 dark:border-white/10 pt-6">
            <h2 className="text-lg">More on {cat?.name}</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {data.related.map((r) => (
                <li key={r.slug}>
                  <Link to={`/patient-education/article/${r.slug}`} className="group card card-hover flex gap-2.5 p-3 text-[14px] font-semibold text-ink dark:text-white">
                    <FileText className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden="true" /> {r.title}
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        )}
        {cat && (
          <Link to={`/patient-education/${cat.slug}`} className="mt-8 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 dark:text-brand-300 hover:underline">
            <ArrowLeft className="size-4" aria-hidden="true" /> Back to {cat.name}
          </Link>
        )}
      </article>
    </>
  );
}
