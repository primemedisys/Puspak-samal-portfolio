/**
 * Homepage image gallery. To add a photo:
 *   1. copy it into  public/gallery/        (WebP, about 1200 px wide is ideal)
 *   2. add a line below, e.g.
 *      { src: '/gallery/clinic-01.webp', title: 'Our clinic', description: 'Optional', order: 6 },
 *
 * `order` decides the position (smallest first). Optional: `thumb` (smaller file for the card) and
 * `position` (CSS object-position for the square crop, e.g. 'center top').
 * "site:<file>" refers to a photo already bundled in src/assets/images.
 */
const imageGallery = [
  {
    src: "site:images (5).jpeg",
    title: "Orthopedic Doctor ",
    description: "Endoscopic spine surgery.",
    order: 1,
    position: "center 50%",
  },
  {
    src: "site:unnamed (3).webp",
    title: "Patient Successfully Recover",
    order: 2,
  },
  {
    src: "site:unnamed (2).webp",
    title: "Patient consult With Ward",
    order: 3,
  },
  {
    src: "site:unnamed (1).webp",
    title: "Patient consult With Clinic",
    order: 4,
  },
  {
    src: "site:images (4).jpeg",
    title: "Dr. Pushpak Samal",
    order: 5,
    position: "center top",
  },
];

export default imageGallery;
