import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import enquiryRoutes from './routes/enquiryRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import patientRoutes from './routes/patientRoutes.js';
import followUpRoutes from './routes/followUpRoutes.js';
import callRoutes from './routes/callRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import integrationRoutes from './routes/integrationRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import portfolioRoutes from './routes/portfolioRoutes.js';
import contentRoutes from './routes/contentRoutes.js';
import mediaRoutes from './routes/mediaRoutes.js';
import publicChatRoutes from './routes/publicChatRoutes.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { sendSuccess } from './utils/apiResponse.js';

const app = express();

// Behind Render / an ALB / nginx, trust that many proxies so rate limits see the real client IP (TRUST_PROXY).
if (env.trustProxy > 0) app.set('trust proxy', env.trustProxy);

app.disable('x-powered-by');
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser clients (no Origin header) and the configured frontend origins only.
      if (!origin || env.frontendUrls.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
  })
);
// Python webhooks can carry a full transcript (1 MB) and need the exact raw bytes for the
// signature check. Everything else uses the normal 100 KB parser (it skips already-parsed bodies).
app.use(
  '/api/v1/integrations/python',
  express.json({
    limit: '1mb',
    verify(req, _res, buf) {
      req.rawBody = buf;
    },
  })
);
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

const api = express.Router();

api.get('/health', (_req, res) =>
  sendSuccess(res, {
    message: 'API is running',
    data: { database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' },
  })
);
api.use('/auth', authRoutes);
api.use('/users', userRoutes);
api.use('/enquiries', enquiryRoutes);
api.use('/categories', categoryRoutes);
api.use('/patients', patientRoutes);
api.use('/follow-ups', followUpRoutes);
api.use('/calls', callRoutes);
api.use('/ai', aiRoutes);
api.use('/dashboard', dashboardRoutes);
api.use('/integrations', integrationRoutes);
api.use('/chat', chatRoutes);
// Portfolio (public website content + doctor CMS)
api.use('/portfolio', portfolioRoutes);
api.use('/media', mediaRoutes);
api.use('/public-chat', publicChatRoutes);
api.use(contentRoutes); // /blogs, /education/*, /testimonials, /testimonial-videos, /awards, /publications, /clinical-services, /clinics

app.use('/api/v1', api);
app.use(notFound);
app.use(errorHandler);

export default app;
