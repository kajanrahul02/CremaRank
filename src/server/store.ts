import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  ActivityPoint,
  AnalyticsSummary,
  AuthUser,
  CoffeeItem,
  RoastBreakdownItem,
  RoastCategory,
  SortOption,
  VoteRecord,
} from '../types/coffee.ts';

interface StoredCoffee {
  id: number;
  name: string;
  origin: string;
  roast: RoastCategory;
  roastLabel: string;
  process: string;
  notes: string;
  elevation: string;
  votes: number;
  imageUrl: string;
}

interface StoredUser {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

interface DatabaseSchema {
  items: StoredCoffee[];
  users: StoredUser[];
  votes: VoteRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.resolve(DATA_DIR, 'cremarank-db.json');

const SEED_ITEMS: StoredCoffee[] = [
  {
    id: 1,
    name: 'Ethiopian Yirgacheffe',
    origin: 'Gedeb, Ethiopia',
    roast: 'Light',
    roastLabel: 'Light Roast',
    process: 'Washed',
    notes: 'Bergamot, jasmine blossom, white peach',
    elevation: '2,100m',
    votes: 42,
    imageUrl: '/src/assets/images/coffee_ethiopian_pourover_1796794175856.jpg',
  },
  {
    id: 2,
    name: 'Colombian Huila Espresso',
    origin: 'Pitalito, Colombia',
    roast: 'Medium',
    roastLabel: 'Medium Roast',
    process: 'Honey Process',
    notes: 'Dark cacao, burnt caramel, blood orange',
    elevation: '1,850m',
    votes: 38,
    imageUrl: '/src/assets/images/coffee_colombia_espresso_1796794176898.jpg',
  },
  {
    id: 3,
    name: 'Guatemala Antigua',
    origin: 'Sacatepéquez, Guatemala',
    roast: 'Medium',
    roastLabel: 'Medium-Light',
    process: 'Washed',
    notes: 'Toasted hazelnut, milk chocolate, plum',
    elevation: '1,650m',
    votes: 34,
    imageUrl: '/src/assets/images/coffee_guatemala_flatwhite_1796794177062.jpg',
  },
  {
    id: 4,
    name: 'Kenya AA Nyeri',
    origin: 'Nyeri, Kenya',
    roast: 'Light',
    roastLabel: 'Light-Medium',
    process: 'Washed',
    notes: 'Blackcurrant, ruby grapefruit, cane sugar',
    elevation: '1,950m',
    votes: 31,
    imageUrl: '/src/assets/images/coffee_kenya_coldbrew_1796794177589.jpg',
  },
  {
    id: 5,
    name: 'Sumatra Mandheling',
    origin: 'Aceh, Indonesia',
    roast: 'Dark',
    roastLabel: 'Dark Roast',
    process: 'Wet-Hulled',
    notes: 'Warm cedar, bittersweet chocolate, clove',
    elevation: '1,500m',
    votes: 29,
    imageUrl: '/src/assets/images/coffee_sumatra_darkroast_1796794177311.jpg',
  },
];

let dbCache: DatabaseSchema | null = null;
let writeQueue: Promise<void> = Promise.resolve();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
}

function loadDatabase(): DatabaseSchema {
  if (dbCache) {
    return dbCache;
  }
  ensureDataDir();
  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
      if (Array.isArray(parsed.items) && Array.isArray(parsed.users) && Array.isArray(parsed.votes)) {
        dbCache = {
          items: parsed.items,
          users: parsed.users,
          votes: parsed.votes,
        };
        return dbCache;
      }
    } catch {
      // Fall back to fresh seed if store file is malformed
    }
  }
  dbCache = {
    items: SEED_ITEMS.map((item) => ({...item})),
    users: [],
    votes: [],
  };
  persistSync(dbCache);
  return dbCache;
}

function persistSync(data: DatabaseSchema): void {
  ensureDataDir();
  const tempPath = path.resolve(DATA_DIR, `cremarank-db.${process.pid}.${Date.now()}.tmp`);
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempPath, DB_PATH);
}

function enqueuePersist(data: DatabaseSchema): Promise<void> {
  writeQueue = writeQueue.then(() => {
    persistSync(data);
  });
  return writeQueue;
}

export function hashPassword(password: string, existingSalt?: string): {hash: string; salt: string} {
  const salt = existingSalt ?? crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return {hash, salt};
}

export function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (candidate.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(candidate, expected);
}

function toPublicUser(user: StoredUser): AuthUser {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    createdAt: user.createdAt,
  };
}

export function findUserById(userId: string): AuthUser | null {
  const db = loadDatabase();
  const user = db.users.find((u) => u.id === userId);
  return user ? toPublicUser(user) : null;
}

export async function registerUser(
  username: string,
  email: string,
  password: string,
): Promise<{ok: true; user: AuthUser} | {ok: false; status: number; error: string}> {
  const db = loadDatabase();
  const normalizedEmail = email.trim().toLowerCase();
  const cleanUsername = username.trim();

  if (db.users.some((u) => u.email === normalizedEmail)) {
    return {ok: false, status: 409, error: 'An account with this email already exists.'};
  }
  if (db.users.some((u) => u.username.toLowerCase() === cleanUsername.toLowerCase())) {
    return {ok: false, status: 409, error: 'This username is already taken.'};
  }

  const {hash, salt} = hashPassword(password);
  const newUser: StoredUser = {
    id: crypto.randomUUID(),
    username: cleanUsername,
    email: normalizedEmail,
    passwordHash: hash,
    salt,
    createdAt: new Date().toISOString(),
  };

  db.users.push(newUser);
  await enqueuePersist(db);
  return {ok: true, user: toPublicUser(newUser)};
}

export function authenticateUser(
  email: string,
  password: string,
): {ok: true; user: AuthUser} | {ok: false; error: string} {
  const db = loadDatabase();
  const normalizedEmail = email.trim().toLowerCase();
  const user = db.users.find((u) => u.email === normalizedEmail);
  if (!user || !verifyPassword(password, user.passwordHash, user.salt)) {
    return {ok: false, error: 'Invalid email or password.'};
  }
  return {ok: true, user: toPublicUser(user)};
}

function enrichItems(db: DatabaseSchema, userId?: string): CoffeeItem[] {
  const totalVotes = db.items.reduce((acc, item) => acc + item.votes, 0);
  const rankedOrder = [...db.items].sort((a, b) => b.votes - a.votes || a.id - b.id);
  const rankMap = new Map<number, number>();
  rankedOrder.forEach((item, idx) => {
    rankMap.set(item.id, idx + 1);
  });

  const userVotedSet = new Set<number>(
    userId ? db.votes.filter((v) => v.userId === userId).map((v) => v.itemId) : [],
  );

  return db.items.map((item) => {
    const rank = rankMap.get(item.id) ?? 1;
    const sharePercent = totalVotes > 0 ? Math.round((item.votes / totalVotes) * 1000) / 10 : 0;
    return {
      ...item,
      rank,
      sharePercent,
      isLeader: rank === 1,
      userVoted: userId ? userVotedSet.has(item.id) : false,
    };
  });
}

export function itemExists(itemId: number): boolean {
  const db = loadDatabase();
  return db.items.some((item) => item.id === itemId);
}

export function getItems(options?: {
  sort?: SortOption;
  roast?: RoastCategory | 'All';
  userId?: string;
}): CoffeeItem[] {
  const db = loadDatabase();
  let enriched = enrichItems(db, options?.userId);

  if (options?.roast && options.roast !== 'All') {
    enriched = enriched.filter((item) => item.roast === options.roast);
  }

  const sortMode = options?.sort ?? 'votes_desc';
  enriched.sort((a, b) => {
    if (sortMode === 'votes_asc') {
      return a.votes - b.votes || a.id - b.id;
    }
    if (sortMode === 'name_asc') {
      return a.name.localeCompare(b.name);
    }
    return b.votes - a.votes || a.id - b.id;
  });

  return enriched;
}

export async function castVote(
  itemId: number,
  userId: string,
): Promise<
  | {ok: true; item: CoffeeItem; items: CoffeeItem[]; vote: VoteRecord}
  | {ok: false; status: number; error: string}
> {
  const db = loadDatabase();
  const target = db.items.find((item) => item.id === itemId);
  if (!target) {
    return {ok: false, status: 404, error: `Coffee item #${itemId} was not found.`};
  }

  const alreadyVoted = db.votes.some((v) => v.userId === userId && v.itemId === itemId);
  if (alreadyVoted) {
    return {
      ok: false,
      status: 409,
      error: `You have already voted for ${target.name}. Only one vote per coffee per account is allowed.`,
    };
  }

  target.votes += 1;

  const voteRecord: VoteRecord = {
    id: crypto.randomUUID(),
    userId,
    itemId: target.id,
    itemName: target.name,
    itemOrigin: target.origin,
    itemImageUrl: target.imageUrl,
    roast: target.roast,
    createdAt: new Date().toISOString(),
  };

  db.votes.unshift(voteRecord);
  await enqueuePersist(db);

  const items = getItems({sort: 'votes_desc', userId});
  const updatedItem = items.find((i) => i.id === itemId)!;

  return {
    ok: true,
    item: updatedItem,
    items,
    vote: voteRecord,
  };
}

export function getUserVotingHistory(userId: string): VoteRecord[] {
  const db = loadDatabase();
  return db.votes
    .filter((v) => v.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getAnalyticsSummary(userId?: string): AnalyticsSummary {
  const db = loadDatabase();
  const distribution = getItems({sort: 'votes_desc', userId});
  const totalVotes = distribution.reduce((sum, item) => sum + item.votes, 0);
  const averageVotes = distribution.length > 0 ? Math.round((totalVotes / distribution.length) * 10) / 10 : 0;

  const roastGroups: Record<RoastCategory, {votes: number; coffeeCount: number}> = {
    Light: {votes: 0, coffeeCount: 0},
    Medium: {votes: 0, coffeeCount: 0},
    Dark: {votes: 0, coffeeCount: 0},
  };

  for (const item of distribution) {
    roastGroups[item.roast].votes += item.votes;
    roastGroups[item.roast].coffeeCount += 1;
  }

  const roastBreakdown: RoastBreakdownItem[] = (['Light', 'Medium', 'Dark'] as RoastCategory[]).map((roast) => {
    const entry = roastGroups[roast];
    return {
      roast,
      votes: entry.votes,
      coffeeCount: entry.coffeeCount,
      sharePercent: totalVotes > 0 ? Math.round((entry.votes / totalVotes) * 1000) / 10 : 0,
    };
  });

  // Build 7-day momentum series anchored to baseline + live account votes
  const dayLabels = ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Today'];
  const baselineDaily = [18, 24, 29, 22, 31, 27, 23];
  const baseSum = baselineDaily.reduce((a, b) => a + b, 0);
  const liveDelta = Math.max(0, totalVotes - baseSum);

  let runningTotal = 0;
  const activitySeries: ActivityPoint[] = dayLabels.map((label, index) => {
    const dailyVotes = index === dayLabels.length - 1 ? baselineDaily[index] + liveDelta : baselineDaily[index];
    runningTotal += dailyVotes;
    return {
      label,
      votes: dailyVotes,
      cumulative: runningTotal,
    };
  });

  return {
    totalVotes,
    totalCoffees: distribution.length,
    registeredVoters: db.users.length,
    totalAccountVotes: db.votes.length,
    averageVotes,
    leader: distribution[0] ?? null,
    distribution,
    roastBreakdown,
    activitySeries,
  };
}
