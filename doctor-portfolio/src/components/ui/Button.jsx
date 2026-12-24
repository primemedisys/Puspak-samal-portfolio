import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

const variants = {
  primary:
    'bg-brand-600 text-white shadow-md shadow-brand-700/20 hover:bg-brand-700 hover:shadow-lg hover:shadow-brand-700/30',
  accent:
    'bg-accent-600 text-white shadow-md shadow-accent-600/20 hover:bg-accent-700 hover:shadow-lg hover:shadow-accent-600/30',
  secondary:
    'border border-slate-200 bg-white text-ink hover:border-brand-300 hover:text-brand-700 hover:shadow-glow dark:border-white/15 dark:bg-slate-900 dark:text-white dark:hover:border-brand-400 dark:hover:text-brand-300',
  ghost: 'text-brand-700 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-white/5',
  light: 'border border-white/40 bg-white/15 text-white backdrop-blur-md hover:bg-white/25',
};

const sizes = {
  sm: 'h-8 px-3.5 text-[13px] gap-1.5',
  md: 'h-10 px-5 text-sm gap-2',
  lg: 'h-11 px-6 text-[15px] gap-2',
};

/**
 * One button for every call to action.
 * Pass `to` for an internal link, `href` for an external link, otherwise it renders a <button>.
 */
export default function Button({
  to,
  href,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconLeft: IconLeft,
  className,
  children,
  ...props
}) {
  const classes = cn(
    'group relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold whitespace-nowrap',
    'transition-all duration-300 ease-out hover:-translate-y-px active:translate-y-0 motion-reduce:hover:translate-y-0',
    'disabled:pointer-events-none disabled:opacity-60',
    variants[variant],
    sizes[size],
    className
  );

  const content = (
    <>
      {IconLeft && <IconLeft className="size-4" aria-hidden="true" />}
      <span className="inline-flex items-center gap-1.5">{children}</span>
      {Icon && (
        <Icon className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
      )}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {content}
      </Link>
    );
  }
  if (href) {
    const external = /^https?:/.test(href);
    return (
      <a href={href} className={classes} {...(external && { target: '_blank', rel: 'noopener noreferrer' })} {...props}>
        {content}
      </a>
    );
  }
  return (
    <button type="button" className={classes} {...props}>
      {content}
    </button>
  );
}
