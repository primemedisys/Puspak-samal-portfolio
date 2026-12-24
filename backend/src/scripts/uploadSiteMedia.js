// One-time upload of the public website's media to Cloudinary.
//
//   npm run upload:media                         → uploads doctor-portfolio/src/assets/images/* and writes
//                                                  doctor-portfolio/src/config/cloudinary-media.json
//   npm run upload:media -- --videos <folder>    → also uploads patient testimonial videos (.mp4/.webm/.mov)
//                                                  and prints their URLs for src/data/siteContent.js
//
// Only public website media belongs here – never patient records or call recordings.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { uploadFile, VIDEO_FOLDER } from '../services/cloudinaryService.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const frontend = path.resolve(here, '../../../doctor-portfolio');
const imagesDir = path.join(frontend, 'src/assets/images');
const mappingFile = path.join(frontend, 'src/config/cloudinary-media.json');

const IMAGE_EXT = /\.(png|jpe?g|webp|gif|svg)$/i;
const VIDEO_EXT = /\.(mp4|webm|mov)$/i;

async function main() {
  const files = (await fs.readdir(imagesDir)).filter((f) => IMAGE_EXT.test(f)).sort();
  if (!files.length) throw new Error(`No images found in ${imagesDir}`);

  const mapping = {};
  for (const file of files) {
    const { url } = await uploadFile(path.join(imagesDir, file));
    mapping[file] = url;
    console.log(`✓ ${file} → ${url}`);
  }
  await fs.writeFile(mappingFile, `${JSON.stringify(mapping, null, 2)}\n`);
  console.log(`\nWrote ${Object.keys(mapping).length} URLs to ${path.relative(process.cwd(), mappingFile)}.`);
  console.log('Rebuild / redeploy the frontend to use the Cloudinary URLs.');

  const videosFlag = process.argv.indexOf('--videos');
  if (videosFlag !== -1) {
    const dir = path.resolve(process.argv[videosFlag + 1] || '');
    const videos = (await fs.readdir(dir)).filter((f) => VIDEO_EXT.test(f)).sort();
    console.log(`\nUploading ${videos.length} testimonial video(s) from ${dir}…`);
    const entries = [];
    for (const file of videos) {
      const { url } = await uploadFile(path.join(dir, file), { folder: VIDEO_FOLDER, resourceType: 'video' });
      entries.push({ title: path.parse(file).name.replace(/[-_]+/g, ' '), videoUrl: url });
      console.log(`✓ ${file}`);
    }
    console.log('\nPaste into videoTestimonials in doctor-portfolio/src/data/siteContent.js (and edit the titles):\n');
    console.log(JSON.stringify(entries, null, 2));
  }
}

main().catch((err) => {
  console.error(`Upload failed: ${err.message}`);
  process.exitCode = 1;
});
