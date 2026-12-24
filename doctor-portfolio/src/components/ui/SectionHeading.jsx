import { cn } from '../../utils/cn';

/**
 * Compact section heading: "— EYEBROW", title, one-line description and an optional action on the right.
 * `highlight` renders part of the title in the accent colour.
 */
export default function SectionHeading({ eyebrow, title, highlight, description, action, align = 'left', className, as: Tag = 'h2', id }) {
  const centered = align === 'center';
  return (
    <div className={cn('flex flex-col gap-4', !centered && action && 'sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className={cn('max-w-2xl', centered && 'mx-auto text-center')}>
        {eyebrow && (
          <p className={cn('eyebrow mb-2', centered && 'justify-center')}>
            <span className="h-px w-6 bg-brand-600" aria-hidden="true" />
            {eyebrow}
          </p>
        )}
        <Tag id={id} className="text-2xl leading-tight sm:text-[28px] lg:text-[32px]">
          {title}
          {highlight && (
            <>
              {' '}
              <span className="text-highlight">{highlight}</span>
            </>
          )}
        </Tag>
        {description && <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400 sm:text-[15px]">{description}</p>}
      </div>
      {action && <div className={cn('shrink-0', centered && 'mx-auto')}>{action}</div>}
    </div>
  );
}
