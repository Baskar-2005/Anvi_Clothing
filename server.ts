import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { desc, eq } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';
import storefrontRouter, { ensureSeeded } from './src/routes/storefront.ts';
import adminRouter from './src/routes/admin.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import { db } from './src/db/index.ts';
import { customers, orderItems, orders, products } from './src/db/schema.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Baseline security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Authenticated profile + customer order history
  app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
    res.json({ user: req.appUser });
  });

  app.get('/api/account/orders', requireAuth, async (req: AuthRequest, res) => {
    try {
      const email = (req.appUser?.email ?? '').toLowerCase();
      const [customer] = await db.select().from(customers).where(eq(customers.email, email)).limit(1);
      if (!customer) {
        res.json({ orders: [] });
        return;
      }
      const ordRows = await db
        .select()
        .from(orders)
        .where(eq(orders.customerId, customer.id))
        .orderBy(desc(orders.createdAt));
      const enriched = await Promise.all(
        ordRows.map(async (o) => ({
          ...o,
          items: await db.select().from(orderItems).where(eq(orderItems.orderId, o.id)),
        })),
      );
      res.json({ orders: enriched });
    } catch (error) {
      console.error('Customer orders failed:', error);
      res.status(500).json({ error: 'Unable to load your orders.' });
    }
  });

  // SEO discovery endpoints
  app.get('/sitemap.xml', async (_req, res) => {
    try {
      await ensureSeeded();
      const prodRows = await db.select({ slug: products.slug }).from(products).where(eq(products.status, 'PUBLISHED'));
      const base = process.env['APP_URL'] || 'https://anviclothing.in';
      const urls = ['/', '/shop', '/about', '/fabric-sourcing', '/contact', '/orders', ...prodRows.map((p) => `/product/${p.slug}`)];
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
        .map((u) => `  <url><loc>${base}${u}</loc></url>`)
        .join('\n')}\n</urlset>`;
      res.setHeader('Content-Type', 'application/xml');
      res.send(xml);
    } catch {
      res.status(500).send('');
    }
  });

  app.get('/robots.txt', (_req, res) => {
    res.setHeader('Content-Type', 'text/plain');
    res.send('User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/admin\n');
  });

  // API routers
  app.use('/api', storefrontRouter);
  app.use('/api/admin', adminRouter);

  const isProd = process.env['NODE_ENV'] === 'production';
  if (isProd) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env['PORT'] || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`ANVI Clothing server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
