import cors from 'cors';
import express from 'express';
import { ensureSeeded } from './seed';
import authRoutes from './routes/auth';
import pubRoutes from './routes/publications';
import communityRoutes from './routes/community';
import authorRoutes from './routes/authors';
import { db } from './db';

ensureSeeded();

const app = express();
const PORT = Number(process.env.PORT || 4002);

app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  const counts = {
    publications: (db.prepare('SELECT COUNT(*) as c FROM publications').get() as { c: number }).c,
    papers: (db.prepare("SELECT COUNT(*) as c FROM publications WHERE kind = 'paper'").get() as { c: number }).c,
    articles: (db.prepare("SELECT COUNT(*) as c FROM publications WHERE kind = 'article'").get() as { c: number }).c,
    discussions: (db.prepare("SELECT COUNT(*) as c FROM publications WHERE kind = 'discussion'").get() as { c: number }).c,
    comments: (db.prepare('SELECT COUNT(*) as c FROM comments').get() as { c: number }).c,
  };
  res.json({ status: 'ok', service: 'scholarforge-backend', counts });
});

app.use('/api/auth', authRoutes);
app.use('/api/publications', pubRoutes);
app.use('/api/community', communityRoutes);
app.use('/api/authors', authorRoutes);

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`ScholarForge CMS API running on http://localhost:${PORT}`);
});
