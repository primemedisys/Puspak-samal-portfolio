import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import { BlogCard, CardSkeletons } from '../components/common/Cards';
import { PageError } from '../components/common/LoadState';
import Button from '../components/ui/Button';
import { usePortfolio } from '../context/PortfolioContext';
import { listBlogs } from '../services/portfolioService';
import { getErrorMessage } from '../services/api';
import usePageTitle from '../hooks/usePageTitle';
import { cn } from '../utils/cn';

export default function Blogs() {
  const { education } = usePortfolio();
  const [params, setParams] = useSearchParams();
  const category = params.get('category') || '';
  const [state, setState] = useState({ items: [], page: 1, pages: 1, loading: true, error: '' });
  usePageTitle('Blogs', 'Plain-language articles on bone, joint and spine health from Prof. Dr. Pushpak Samal.');

  const load = async (page, append) => {
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const data = await listBlogs({ page, limit: 12, ...(category && { category }) });
      setState((s) => ({ items: append ? [...s.items, ...data.items] : data.items, page, pages: data.pagination.pages, loading: false, error: '' }));
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: getErrorMessage(err) }));
    }
  };

  useEffect(() => {
    load(1, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  const chip = (active) =>
    cn('rounded-full border px-3 py-1 text-[13px] font-medium transition', active ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 dark:border-white/10 bg-white dark:bg-surface text-slate-600 dark:text-slate-300 hover:border-brand-300 hover:text-brand-700 dark:hover:text-brand-300');

  return (
    <>
      <PageHeader eyebrow="Blogs" title="Articles for patients" description="General information to help you understand bone, joint and spine health. It is not a substitute for medical advice." crumbs={[{ label: 'Blogs' }]} />
      <section className="container-x section-y">
        {education.length > 0 && (
          <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
            <button type="button" className={chip(!category)} aria-pressed={!category} onClick={() => setParams({})}>
              All
            </button>
            {education.map((c) => (
              <button key={c.slug} type="button" className={chip(category === c.slug)} aria-pressed={category === c.slug} onClick={() => setParams({ category: c.slug })}>
                {c.name}
              </button>
            ))}
          </div>
        )}
        {state.error ? (
          <PageError message={state.error} onRetry={() => load(1, false)} />
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
              {state.items.map((b) => (
                <BlogCard key={b._id} post={b} />
              ))}
              {state.loading && <CardSkeletons count={5} className="h-64 w-full" />}
            </div>
            {!state.loading && !state.items.length && <p className="text-sm text-slate-500 dark:text-slate-400">No articles in this category yet.</p>}
            {state.page < state.pages && !state.loading && (
              <div className="mt-6 text-center">
                <Button variant="secondary" onClick={() => load(state.page + 1, true)}>
                  Load more
                </Button>
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
}
