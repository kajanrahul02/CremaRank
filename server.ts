import crypto from 'node:crypto';
import path from 'node:path';
import dotenv from 'dotenv';
import express, {type NextFunction, type Request, type Response} from 'express';
import {
  authenticateUser,
  castVote,
  findUserById,
  getAnalyticsSummary,
  getItems,
  getUserVotingHistory,
  itemExists,
  registerUser,
} from './src/server/store.ts';
import type {RoastCategory, SortOption} from './src/types/coffee.ts';

dotenv.config();

const PORT = 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const revokedTokens = new Set<string>();

interface TokenPayload {
  sub: string;
  jti: string;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  authUser?: {
    id: string;
    username: string;
    email: string;
    createdAt: string;
  };
  authTokenJti?: string;
}

function signToken(userId: string): string {
  const payload: TokenPayload = {
    sub: userId,
    jti: crypto.randomUUID(),
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }
  const [encodedPayload, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig);
  const expectedBuf = Buffer.from(expectedSig);
  if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as TokenPayload;
    if (!payload.sub || !payload.jti || typeof payload.exp !== 'number') {
      return null;
    }
    if (Date.now() > payload.exp || revokedTokens.has(payload.jti)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') {
    return null;
  }
  if (!authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7).trim() || null;
}

function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (token) {
    const payload = verifyToken(token);
    if (payload) {
      const user = findUserById(payload.sub);
      if (user) {
        req.authUser = user;
        req.authTokenJti = payload.jti;
      }
    }
  }
  next();
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({error: 'Authentication required. Please sign in to continue.'});
    return;
  }
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({error: 'Your session has expired or is invalid. Please sign in again.'});
    return;
  }
  const user = findUserById(payload.sub);
  if (!user) {
    res.status(401).json({error: 'Account not found. Please sign in again.'});
    return;
  }
  req.authUser = user;
  req.authTokenJti = payload.jti;
  next();
}

function parseSortOption(raw: unknown): SortOption {
  if (raw === 'votes_asc' || raw === 'name_asc' || raw === 'votes_desc') {
    return raw;
  }
  return 'votes_desc';
}

function parseRoastFilter(raw: unknown): RoastCategory | 'All' {
  if (raw === 'Light' || raw === 'Medium' || raw === 'Dark') {
    return raw;
  }
  return 'All';
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({limit: '100kb'}));

  // Authentication endpoints
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    const {username, email, password} = req.body ?? {};
    if (typeof username !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({error: 'Username, email, and password are required.'});
      return;
    }

    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanUsername.length < 2 || cleanUsername.length > 32) {
      res.status(400).json({error: 'Username must be between 2 and 32 characters.'});
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({error: 'Please enter a valid email address.'});
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({error: 'Password must be at least 8 characters long.'});
      return;
    }

    const result = await registerUser(cleanUsername, cleanEmail, password);
    if (!result.ok) {
      res.status(result.status).json({error: result.error});
      return;
    }

    const token = signToken(result.user.id);
    res.status(201).json({token, user: result.user});
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const {email, password} = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      res.status(400).json({error: 'Email and password are required.'});
      return;
    }

    const result = authenticateUser(email, password);
    if (!result.ok) {
      res.status(401).json({error: result.error});
      return;
    }

    const token = signToken(result.user.id);
    res.json({token, user: result.user});
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    if (req.authTokenJti) {
      revokedTokens.add(req.authTokenJti);
    }
    res.json({ok: true});
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const history = getUserVotingHistory(user.id);
    res.json({
      user,
      votedItemIds: history.map((v) => v.itemId),
    });
  });

  // Coffee items listing
  const handleGetItems = (req: AuthenticatedRequest, res: Response) => {
    const sort = parseSortOption(req.query.sort);
    const roast = parseRoastFilter(req.query.roast);
    const items = getItems({
      sort,
      roast,
      userId: req.authUser?.id,
    });
    res.json({items});
  };

  app.get('/api/items', optionalAuth, handleGetItems);
  app.get('/items', optionalAuth, (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const accept = req.headers.accept ?? '';
    if (accept.includes('application/json') || req.headers['x-requested-with'] === 'fetch') {
      handleGetItems(req, res);
      return;
    }
    next();
  });

  // Vote endpoint (404 on nonexistent ID, requires auth for valid items, one vote per coffee per account)
  const validateItemExists = (req: Request, res: Response, next: NextFunction) => {
    const rawId = req.params.id;
    const itemId = Number(rawId);
    if (!Number.isInteger(itemId) || itemId <= 0 || !itemExists(itemId)) {
      res.status(404).json({error: `Coffee item "${rawId}" does not exist.`});
      return;
    }
    next();
  };

  const handleVote = async (req: AuthenticatedRequest, res: Response) => {
    const itemId = Number(req.params.id);
    const result = await castVote(itemId, req.authUser!.id);
    if (!result.ok) {
      res.status(result.status).json({error: result.error});
      return;
    }

    res.json({
      item: result.item,
      items: result.items,
      vote: result.vote,
    });
  };

  app.post('/api/items/:id/vote', validateItemExists, requireAuth, handleVote);
  app.post('/items/:id/vote', validateItemExists, requireAuth, handleVote);

  // User's personal voting history
  app.get('/api/votes/history', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const history = getUserVotingHistory(req.authUser!.id);
    res.json({history});
  });

  // Analytics & Leaderboard metrics
  app.get('/api/analytics', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
    const summary = getAnalyticsSummary(req.authUser?.id);
    res.json(summary);
  });

  // Vite dev middleware or static production build
  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CremaRank server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
