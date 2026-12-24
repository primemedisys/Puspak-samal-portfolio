// Single source for every bundled website image.
//
// Images live in src/assets/images (taken from the existing drpuspaksamal.com website and resized for the web).
// Content from the backend refers to them as "site:<file name>" (see resolveMedia). After running the backend
// upload script (`npm run upload:media` in backend/), src/config/cloudinary-media.json maps each file name to
// its Cloudinary URL (automatic format and quality), and those URLs are used instead.

// Present only after the Cloudinary upload script has run (an empty object otherwise).
const cloudinary =
  Object.values(
    import.meta.glob("./cloudinary-media.json", {
      eager: true,
      import: "default",
    }),
  )[0] || {};

const bundled = import.meta.glob("../assets/images/*.{png,jpg,jpeg,webp}", {
  eager: true,
  import: "default",
});

/** File name → URL for every bundled image (Cloudinary URL when mapped). */
export const siteImages = Object.fromEntries(
  Object.entries(bundled).map(([path, url]) => {
    const file = path.split("/").pop();
    return [file, cloudinary[file] || url];
  }),
);

export const media = {
  logo: siteImages["image.png"],
  doctorPortrait: siteImages["images.jpeg"],
  aboutPortrait: siteImages["Dr.-Puspak-Samal.webp"],
  doctorAvatar: siteImages["images.jpeg"],
  doctorSurgery: siteImages["images.jpeg"],
};

/**
 * Turns a content media reference into a URL:
 *   "site:award-1.jpg"                  → bundled (or Cloudinary-mapped) image
 *   "https://res.cloudinary.com/..."    → used as is
 *   "" / unknown                        → null (callers render a neutral placeholder)
 */
export function resolveMedia(ref) {
  if (!ref || typeof ref !== "string") return null;
  if (ref.startsWith("site:")) return siteImages[ref.slice(5)] || null;
  if (/^https:\/\//i.test(ref)) return ref;
  return null;
}

/** Photo for the About sections: one uploaded in the dashboard (https) wins, otherwise the bundled portrait. */
export const aboutPhoto = (ref) =>
  (/^https:/i.test(ref || "") && ref) || media.aboutPortrait;

/**
 * Smaller Cloudinary rendition for cards (adds a width transformation); other URLs are returned unchanged.
 */
export function sizedMedia(ref, width) {
  const url = resolveMedia(ref);
  if (!url || !url.includes("res.cloudinary.com") || !url.includes("/upload/"))
    return url;
  return url.replace("/upload/", `/upload/c_limit,w_${width}/`);
}

// YouTube serves its own thumbnails; no need to store them.
export const youtubeThumb = (id) =>
  `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

export const youtubeIdFrom = (url) => {
  const m = String(url || "").match(
    /(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/,
  );
  return m ? m[1] : null;
};
