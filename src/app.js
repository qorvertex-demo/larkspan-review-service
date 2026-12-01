import express from 'express';
import { reviewsRouter } from './routes/reviews.js';

export function createApp(store) {
  const app = express();
  app.disable('x-powered-by');
  app.get('/healthz', (req, res) => res.json({ status: 'ok' }));
  app.use(reviewsRouter(store));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  });
  return app;
}
