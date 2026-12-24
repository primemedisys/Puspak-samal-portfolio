import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';

// Cloudinary hosts the website's images and videos. Credentials stay in backend/.env only.
export const isCloudinaryConfigured = () => Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

export default cloudinary;
