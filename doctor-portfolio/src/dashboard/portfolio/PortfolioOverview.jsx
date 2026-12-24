import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink } from 'lucide-react';
import Button from '../../components/ui/Button';
import { ErrorState, PageTitle, Skeleton } from '../components/ui';
import EnquiriesPanel from '../components/EnquiriesPanel';
import { getPortfolioSummary } from '../../services/portfolioService';
import useApi from '../../hooks/useApi';
import { portfolioNav } from '../../config/dashboardNav';
import { formatDateTime } from '../../utils/cn';

const COUNT_KEY = {
  '/admin/portfolio/blogs': 'blogs',
  '/admin/portfolio/education': 'education',
  '/admin/portfolio/articles': 'articles',
  '/admin/portfolio/testimonials': 'testimonials',
  '/admin/portfolio/videos': 'videos',
  '/admin/portfolio/awards': 'awards',
  '/admin/portfolio/publications': 'publications',
  '/admin/portfolio/services': 'services',
  '/admin/portfolio/clinics': 'clinics',
};

/** Portfolio module home: what is live on the website, and new website enquiries. */
export default function PortfolioOverview() {
  const { data, loading, error, reload } = useApi(getPortfolioSummary, []);

  return (
    <>
      <PageTitle
        title="Website content"
        description="Everything on the public website is managed here. Drafts stay hidden until you publish them."
        actions={
          <Button href="/" variant="secondary" iconLeft={ExternalLink} target="_blank">
            View website
          </Button>
        }
      >
        {data?.settingsUpdatedAt && <p className="mt-1 text-xs text-slate-500">Profile last updated {formatDateTime(data.settingsUpdatedAt)}</p>}
      </PageTitle>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {portfolioNav
            .filter((n) => COUNT_KEY[n.to] || n.to.endsWith('/settings'))
            .map((n) => {
              const c = data?.counts?.[COUNT_KEY[n.to]];
              return (
                <Link key={n.to} to={n.to} className="group card card-hover flex items-center gap-4 p-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-200">
                    <n.icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink dark:text-white">{n.label}</span>
                    <span className="text-xs text-slate-500">
                      {loading && !data ? <Skeleton className="mt-1 h-3 w-24" /> : c ? `${c.published} published · ${c.draft} draft` : 'Profile, hero, contact & social'}
                    </span>
                  </span>
                  <ArrowRight className="size-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" aria-hidden="true" />
                </Link>
              );
            })}
        </div>
      )}

      <div className="mt-6">
        <EnquiriesPanel limit={10} />
      </div>
    </>
  );
}
