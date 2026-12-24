import { ArrowLeft, Phone } from 'lucide-react';
import Button from '../components/ui/Button';
import { usePortfolio } from '../context/PortfolioContext';
import usePageTitle from '../hooks/usePageTitle';
import { displayPhone, telHref } from '../utils/contact';

export default function NotFound() {
  usePageTitle('Page not found');
  const { contact } = usePortfolio();
  const phone = contact.phones?.[0];
  return (
    <section className="container-x flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="text-highlight text-7xl font-bold sm:text-8xl">404</p>
      <h1 className="mt-4 text-2xl">Page not found</h1>
      <p className="mt-2 max-w-md text-slate-600 dark:text-slate-300">The page you were looking for doesn’t exist or has moved.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button to="/" iconLeft={ArrowLeft}>
          Back to home
        </Button>
        {phone && (
          <Button href={telHref(phone.tel)} variant="secondary" iconLeft={Phone}>
            {phone.display || displayPhone(phone.tel)}
          </Button>
        )}
      </div>
    </section>
  );
}
