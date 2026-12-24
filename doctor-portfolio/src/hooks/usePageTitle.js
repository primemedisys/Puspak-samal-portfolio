import { useEffect } from 'react';

const SUFFIX = 'Prof. Dr. Pushpak Samal – Orthopaedic & Spine Surgeon';
const DEFAULT_DESCRIPTION =
  'Prof. Dr. Pushpak Samal – Orthopaedic & Spine Surgeon in Bhubaneswar. Endoscopic spine surgery, joint replacement, complex trauma, arthroscopy and sports medicine.';

const setMeta = (selector, attr, value) => {
  const el = document.head.querySelector(selector);
  if (el) el.setAttribute(attr, value);
};

/** Sets the document title, meta description and the matching Open Graph tags for the current page. */
export default function usePageTitle(title, description) {
  useEffect(() => {
    const full = title ? `${title} | ${SUFFIX}` : `${SUFFIX}, Bhubaneswar`;
    const desc = (description || DEFAULT_DESCRIPTION).slice(0, 300);
    document.title = full;
    setMeta('meta[name="description"]', 'content', desc);
    setMeta('meta[property="og:title"]', 'content', full);
    setMeta('meta[property="og:description"]', 'content', desc);
    setMeta('meta[property="og:url"]', 'content', `https://drpuspaksamal.com${window.location.pathname}`);
    setMeta('link[rel="canonical"]', 'href', `https://drpuspaksamal.com${window.location.pathname}`);
  }, [title, description]);
}
