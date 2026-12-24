import PageHeader from '../components/common/PageHeader';
import VideosSection from '../components/sections/VideosSection';
import usePageTitle from '../hooks/usePageTitle';

export default function Videos() {
  usePageTitle('Educational Videos', 'Talks and interviews by Prof. Dr. Pushpak Samal on bone, joint and spine health.');
  return (
    <>
      <PageHeader eyebrow="Patient education" title="Educational videos" description="Talks and interviews on bone, joint and spine health." crumbs={[{ label: 'Videos' }]} />
      <VideosSection />
    </>
  );
}
