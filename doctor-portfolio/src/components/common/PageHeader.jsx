import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

/** Compact header for inner pages: breadcrumb, eyebrow, title, short description. */
export default function PageHeader({ eyebrow, title, description, crumbs = [], children }) {
  return (
    <header className="relative overflow-hidden border-b border-slate-100 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.02]">
      <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-brand-200/30 blur-3xl" aria-hidden="true" />
      <div className="container-x relative py-8 sm:py-10">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
            <li>
              <Link to="/" className="hover:text-brand-700 dark:hover:text-brand-300">Home</Link>
            </li>
            {crumbs.map((c) => (
              <li key={c.label} className="flex items-center gap-1">
                <ChevronRight className="size-3" aria-hidden="true" />
                {c.to ? (
                  <Link to={c.to} className="hover:text-brand-700 dark:hover:text-brand-300">{c.label}</Link>
                ) : (
                  <span aria-current="page" className="line-clamp-1 text-slate-700 dark:text-slate-200">{c.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        {eyebrow && (
          <p className="eyebrow mt-4">
            <span className="h-px w-6 bg-brand-600" aria-hidden="true" />
            {eyebrow}
          </p>
        )}
        <h1 className="mt-2 max-w-3xl text-[28px] leading-tight sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">{description}</p>}
        {children}
      </div>
    </header>
  );
}
