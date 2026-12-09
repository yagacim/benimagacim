import { Hono } from 'hono';
import {
  VALID_BACKDROPS,
  VALID_CATEGORIES,
  VALID_COLORS,
  VALID_KINDS_BY_CATEGORY,
  VALID_LIGHTS,
  VALID_REVEALS,
  VALID_THEMES,
  VALID_TOPPERS,
} from '../shared/catalog';
import type {
  CreateDecorationPayload,
  CreateTreePayload,
  DecorationCategory,
  OwnerReactPayload,
  RevealMode,
  UpdateTreePayload,
} from '../shared/types';
import {
  computeAutoPlacement,
  computeUnlockState,
  escapeHtml,
  generateOwnerToken,
  generateSlug,
  hashToken,
  serializeDecoration,
  serializeTree,
  timingSafeEqualHex,
  type DecorationRow,
  type TreeRow,
} from './helpers';

const app = new Hono<{ Bindings: Env }>();

// Isolate-level flags to avoid redundant D1 operations on hot requests (maximizes Free Tier headroom)
let schemaInitialized = false;
const writeBuckets = new Map<string, { count: number; resetAt: number }>();

function checkWriteRateLimit(ip: string, limitPerMinute = 30): boolean {
  const now = Date.now();
  const entry = writeBuckets.get(ip);
  if (!entry || now > entry.resetAt) {
    if (writeBuckets.size > 2000) writeBuckets.clear();
    writeBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= limitPerMinute) return false;
  entry.count++;
  return true;
}

function getTreeCacheRequest(reqUrl: string, slug: string): Request {
  const u = new URL(reqUrl);
  u.pathname = `/api/trees/${slug}`;
  u.search = '';
  return new Request(u.toString(), { method: 'GET' });
}

async function purgeTreeEdgeCache(reqUrl: string, slug: string): Promise<void> {
  try {
    const cache = (caches as unknown as { default?: Cache }).default;
    if (cache) {
      await cache.delete(getTreeCacheRequest(reqUrl, slug));
    }
  } catch {
    // ignore in local dev if Cache API is unavailable
  }
}

async function ensureSchema(db: D1Database): Promise<void> {
  if (schemaInitialized) return;
  await db.batch([
    db.prepare(`
      CREATE TABLE IF NOT EXISTS trees (
        id TEXT PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        owner_name TEXT NOT NULL,
        title TEXT NOT NULL,
        greeting TEXT NOT NULL DEFAULT '',
        theme TEXT NOT NULL DEFAULT 'emerald',
        topper TEXT NOT NULL DEFAULT 'star',
        lights TEXT NOT NULL DEFAULT 'warm',
        backdrop TEXT NOT NULL DEFAULT 'midnight',
        reveal_mode TEXT NOT NULL DEFAULT 'instant',
        owner_token_hash TEXT NOT NULL,
        language TEXT NOT NULL DEFAULT 'tr',
        visit_count INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      )
    `),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_trees_slug ON trees(slug)`),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS decorations (
        id TEXT PRIMARY KEY,
        tree_id TEXT NOT NULL REFERENCES trees(id) ON DELETE CASCADE,
        category TEXT NOT NULL,
        kind TEXT NOT NULL,
        color TEXT NOT NULL,
        accent_color TEXT NOT NULL DEFAULT 'gold',
        sender_name TEXT NOT NULL,
        is_anonymous INTEGER NOT NULL DEFAULT 0,
        message TEXT NOT NULL,
        mood_emoji TEXT NOT NULL DEFAULT '✨',
        pos_x REAL NOT NULL,
        pos_y REAL NOT NULL,
        pos_z REAL NOT NULL,
        rotation_y REAL NOT NULL DEFAULT 0,
        is_opened INTEGER NOT NULL DEFAULT 0,
        owner_liked INTEGER NOT NULL DEFAULT 0,
        owner_reply TEXT,
        created_at TEXT NOT NULL
      )
    `),
    db.prepare(
      `CREATE INDEX IF NOT EXISTS idx_decorations_tree_created ON decorations(tree_id, created_at DESC)`,
    ),
  ]);
  schemaInitialized = true;
}

async function ensureDemoTree(db: D1Database): Promise<void> {
  const existing = await db
    .prepare('SELECT id FROM trees WHERE slug = ?')
    .bind('demo')
    .first<{ id: string }>();
  if (existing) return;

  const treeId = crypto.randomUUID();
  const tokenHash = await hashToken('demo-public-preview-token');
  const now = new Date().toISOString();

  await db
    .prepare(
      `INSERT OR IGNORE INTO trees (id, slug, owner_name, title, greeting, theme, topper, lights, backdrop, reveal_mode, owner_token_hash, language, visit_count, created_at)
       VALUES (?, 'demo', ?, ?, ?, 'emerald', 'star', 'warm', 'midnight', 'instant', ?, 'tr', 42, ?)`,
    )
    .bind(
      treeId,
      'Defne',
      "Defne's 2027 Tree ✨",
      'Yeni yıl dileğini, süsünü veya hediyeni ağacıma bırak! / Hang an ornament or leave a holiday wish on my tree!',
      tokenHash,
      now,
    )
    .run();

  const seededRow = await db
    .prepare('SELECT id FROM trees WHERE slug = ?')
    .bind('demo')
    .first<{ id: string }>();
  if (!seededRow || seededRow.id !== treeId) return;

  const sampleItems: Array<{
    category: DecorationCategory;
    kind: string;
    color: string;
    accent: string;
    sender: string;
    anon: boolean;
    message: string;
    emoji: string;
    liked: boolean;
    reply: string | null;
  }> = [
    {
      category: 'ornament',
      kind: 'finial',
      color: 'gold',
      accent: 'burgundy',
      sender: 'Mert',
      anon: false,
      message: 'Yeni yılda tüm hayallerin gerçek olsun Defne! Birlikte harika kahveler içeceğimiz bir yıl olsun ☕🎄',
      emoji: '🎄',
      liked: true,
      reply: 'Çok teşekkürler Mert! 🫶',
    },
    {
      category: 'gift',
      kind: 'stacked_duo',
      color: 'burgundy',
      accent: 'gold',
      sender: 'Selin',
      anon: false,
      message: 'Sana kocaman bir şans ve huzur kutusu bıraktım. İyi ki varsın canım arkadaşım!',
      emoji: '🎁',
      liked: true,
      reply: null,
    },
    {
      category: 'letter',
      kind: 'wax_envelope',
      color: 'pearl',
      accent: 'burgundy',
      sender: 'Emma',
      anon: false,
      message: 'Wishing you a sparkling New Year filled with warmth, laughter, and unforgettable adventures! ✨',
      emoji: '💌',
      liked: true,
      reply: 'Thank you so much Emma! ❤️',
    },
    {
      category: 'ornament',
      kind: 'nutcracker',
      color: 'ruby',
      accent: 'gold',
      sender: 'Kaan',
      anon: false,
      message: 'Yeni yılın en güzel masalları seninle olsun! Mutlu yıllar! 💂',
      emoji: '❄️',
      liked: false,
      reply: null,
    },
    {
      category: 'ornament',
      kind: 'angel',
      color: 'pearl',
      accent: 'gold',
      sender: 'Lucas',
      anon: false,
      message: 'May every evening feel as warm and peaceful as candlelight by the fireplace! 🕯️🌟',
      emoji: '🌟',
      liked: false,
      reply: null,
    },
    {
      category: 'gift',
      kind: 'plush_bear',
      color: 'copper',
      accent: 'burgundy',
      sender: 'Zeynep',
      anon: false,
      message: 'Ağacın harika görünüyor! 2027 senin yılın olacak, şimdiden kutlu olsun 🥂',
      emoji: '🥂',
      liked: true,
      reply: null,
    },
    {
      category: 'ornament',
      kind: 'pinecone',
      color: 'copper',
      accent: 'gold',
      sender: 'Gizli Hayran',
      anon: true,
      message: 'Tatlı bir yılbaşı sürprizi! Enerjin etrafındaki herkese ışık saçıyor ✨',
      emoji: '🫶',
      liked: false,
      reply: null,
    },
    {
      category: 'gift',
      kind: 'round_hatbox',
      color: 'pearl',
      accent: 'burgundy',
      sender: 'Sofia',
      anon: false,
      message: 'Sending hugs across the miles! Open this box whenever you need a smile 💖',
      emoji: '❤️',
      liked: false,
      reply: null,
    },
    {
      category: 'letter',
      kind: 'post_card',
      color: 'pearl',
      accent: 'ruby',
      sender: 'Emre',
      anon: false,
      message: 'Sağlık, neşe ve bol bol gezeceğimiz bir yıl dilerim! Mutlu seneler!',
      emoji: '🕯️',
      liked: false,
      reply: null,
    },
  ];

  const placed: Array<{ pos_x: number; pos_y: number; pos_z: number; category: string }> = [];
  const statements: D1PreparedStatement[] = [];

  for (const item of sampleItems) {
    const pos = computeAutoPlacement(item.category, placed);
    placed.push({ pos_x: pos.posX, pos_y: pos.posY, pos_z: pos.posZ, category: item.category });
    statements.push(
      db
        .prepare(
          `INSERT INTO decorations (id, tree_id, category, kind, color, accent_color, sender_name, is_anonymous, message, mood_emoji, pos_x, pos_y, pos_z, rotation_y, is_opened, owner_liked, owner_reply, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
        )
        .bind(
          crypto.randomUUID(),
          treeId,
          item.category,
          item.kind,
          item.color,
          item.accent,
          item.sender,
          item.anon ? 1 : 0,
          item.message,
          item.emoji,
          pos.posX,
          pos.posY,
          pos.posZ,
          pos.rotationY,
          item.liked ? 1 : 0,
          item.reply,
          now,
        ),
    );
  }

  await db.batch(statements);
}

async function verifyOwnerToken(row: TreeRow, providedToken: string | undefined): Promise<boolean> {
  if (!providedToken || providedToken.length < 8) return false;
  const hashed = await hashToken(providedToken);
  return timingSafeEqualHex(hashed, row.owner_token_hash);
}

// Health check
app.get('/api/health', async (c) => {
  await ensureSchema(c.env.DB);
  return c.json({ ok: true, service: 'noeltree-3d' });
});

// Create a new tree
app.post('/api/trees', async (c) => {
  const clientIp = c.req.header('cf-connecting-ip') ?? 'local';
  if (!checkWriteRateLimit(`tree:${clientIp}`, 15)) {
    return c.json({ error: 'Too many requests, please wait a moment' }, 429);
  }
  await ensureSchema(c.env.DB);
  let body: Partial<CreateTreePayload>;
  try {
    body = await c.req.json<Partial<CreateTreePayload>>();
  } catch {
    return c.json({ error: 'Invalid JSON payload' }, 400);
  }

  const ownerName = (body.ownerName ?? '').trim().slice(0, 40);
  if (ownerName.length < 1) {
    return c.json({ error: 'Owner name is required' }, 400);
  }

  const language = body.language === 'en' ? 'en' : 'tr';
  const defaultTitle =
    language === 'tr' ? `${ownerName} Yılbaşı Ağacı` : `${ownerName}'s Christmas Tree`;
  const title = (body.title ?? '').trim().slice(0, 64) || defaultTitle;
  const greeting = (body.greeting ?? '').trim().slice(0, 220);

  const theme = body.theme && VALID_THEMES.has(body.theme) ? body.theme : 'emerald';
  const topper = body.topper && VALID_TOPPERS.has(body.topper) ? body.topper : 'star';
  const lights = body.lights && VALID_LIGHTS.has(body.lights) ? body.lights : 'warm';
  const backdrop = body.backdrop && VALID_BACKDROPS.has(body.backdrop) ? body.backdrop : 'midnight';
  const revealMode = body.revealMode && VALID_REVEALS.has(body.revealMode) ? body.revealMode : 'instant';

  const id = crypto.randomUUID();
  const ownerToken = generateOwnerToken();
  const ownerTokenHash = await hashToken(ownerToken);
  const now = new Date().toISOString();

  let slug = generateSlug(ownerName);
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      await c.env.DB.prepare(
        `INSERT INTO trees (id, slug, owner_name, title, greeting, theme, topper, lights, backdrop, reveal_mode, owner_token_hash, language, visit_count, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      )
        .bind(
          id,
          slug,
          ownerName,
          title,
          greeting,
          theme,
          topper,
          lights,
          backdrop,
          revealMode,
          ownerTokenHash,
          language,
          now,
        )
        .run();
      break;
    } catch {
      slug = generateSlug(ownerName);
      if (attempt === 4) {
        return c.json({ error: 'Could not allocate unique slug' }, 500);
      }
    }
  }

  const row: TreeRow = {
    id,
    slug,
    owner_name: ownerName,
    title,
    greeting,
    theme,
    topper,
    lights,
    backdrop,
    reveal_mode: revealMode,
    owner_token_hash: ownerTokenHash,
    language,
    visit_count: 1,
    created_at: now,
  };

  console.log(JSON.stringify({ event: 'tree_created', slug, theme, revealMode }));

  return c.json(
    {
      tree: serializeTree(row, 0, true),
      ownerToken,
    },
    201,
  );
});

// Get tree and its decorations (Edge-cached for public viral visitors!)
app.get('/api/trees/:slug', async (c) => {
  const slug = c.req.param('slug').trim().toLowerCase();
  if (!/^[a-z0-9-]{2,40}$/.test(slug)) {
    return c.json({ error: 'Invalid tree slug' }, 400);
  }

  const providedToken = c.req.header('x-owner-token') ?? undefined;
  const edgeCache = (caches as unknown as { default?: Cache }).default;
  const cacheReq = getTreeCacheRequest(c.req.url, slug);

  // Serve public visitor reads straight from Cloudflare Edge Cache (0 D1 reads/writes!)
  if (!providedToken && edgeCache) {
    try {
      const cached = await edgeCache.match(cacheReq);
      if (cached) return cached;
    } catch {
      // fall through to D1
    }
  }

  await ensureSchema(c.env.DB);
  if (slug === 'demo') {
    await ensureDemoTree(c.env.DB);
  }

  const treeRow = await c.env.DB.prepare('SELECT * FROM trees WHERE slug = ?')
    .bind(slug)
    .first<TreeRow>();

  if (!treeRow) {
    return c.json({ error: 'Tree not found' }, 404);
  }

  const isOwner = await verifyOwnerToken(treeRow, providedToken);

  // Sampled visit counter (saves 80%+ D1 daily writes under viral traffic spikes!)
  const sampleByte = new Uint8Array(1);
  crypto.getRandomValues(sampleByte);
  if (sampleByte[0] % 5 === 0) {
    c.executionCtx.waitUntil(
      c.env.DB.prepare('UPDATE trees SET visit_count = visit_count + 5 WHERE id = ?')
        .bind(treeRow.id)
        .run(),
    );
  }

  const { results } = await c.env.DB.prepare(
    'SELECT * FROM decorations WHERE tree_id = ? ORDER BY created_at DESC LIMIT 200',
  )
    .bind(treeRow.id)
    .all<DecorationRow>();

  const rows = results ?? [];
  const { isUnlocked } = computeUnlockState(
    treeRow.reveal_mode as RevealMode,
    treeRow.created_at,
  );

  // On demo tree, everyone can inspect sample letters so new users feel the joy immediately
  const canRead = slug === 'demo' || (isOwner && isUnlocked);

  const payload = {
    tree: serializeTree(treeRow, rows.length, isOwner),
    decorations: rows.map((r) => serializeDecoration(r, canRead)),
  };

  if (!providedToken) {
    const response = new Response(JSON.stringify(payload), {
      status: 200,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'public, max-age=15, s-maxage=30',
      },
    });
    if (edgeCache) {
      c.executionCtx.waitUntil(edgeCache.put(cacheReq, response.clone()));
    }
    return response;
  }

  return c.json(payload, 200, { 'cache-control': 'private, no-store' });
});

// Update tree customization (owner only)
app.patch('/api/trees/:slug', async (c) => {
  await ensureSchema(c.env.DB);
  const slug = c.req.param('slug').trim().toLowerCase();
  const treeRow = await c.env.DB.prepare('SELECT * FROM trees WHERE slug = ?')
    .bind(slug)
    .first<TreeRow>();

  if (!treeRow) {
    return c.json({ error: 'Tree not found' }, 404);
  }

  const isOwner = await verifyOwnerToken(treeRow, c.req.header('x-owner-token') ?? undefined);
  if (!isOwner) {
    return c.json({ error: 'Owner authentication required' }, 403);
  }

  let body: Partial<UpdateTreePayload>;
  try {
    body = await c.req.json<Partial<UpdateTreePayload>>();
  } catch {
    return c.json({ error: 'Invalid JSON payload' }, 400);
  }

  const nextTitle =
    body.title !== undefined && body.title.trim().length > 0
      ? body.title.trim().slice(0, 64)
      : treeRow.title;
  const nextGreeting =
    body.greeting !== undefined ? body.greeting.trim().slice(0, 220) : treeRow.greeting;
  const nextTheme =
    body.theme && VALID_THEMES.has(body.theme) ? body.theme : treeRow.theme;
  const nextTopper =
    body.topper && VALID_TOPPERS.has(body.topper) ? body.topper : treeRow.topper;
  const nextLights =
    body.lights && VALID_LIGHTS.has(body.lights) ? body.lights : treeRow.lights;
  const nextBackdrop =
    body.backdrop && VALID_BACKDROPS.has(body.backdrop) ? body.backdrop : treeRow.backdrop;
  const nextReveal =
    body.revealMode && VALID_REVEALS.has(body.revealMode)
      ? body.revealMode
      : treeRow.reveal_mode;

  await c.env.DB.prepare(
    `UPDATE trees SET title = ?, greeting = ?, theme = ?, topper = ?, lights = ?, backdrop = ?, reveal_mode = ? WHERE id = ?`,
  )
    .bind(
      nextTitle,
      nextGreeting,
      nextTheme,
      nextTopper,
      nextLights,
      nextBackdrop,
      nextReveal,
      treeRow.id,
    )
    .run();

  const countRow = await c.env.DB.prepare(
    'SELECT COUNT(*) as cnt FROM decorations WHERE tree_id = ?',
  )
    .bind(treeRow.id)
    .first<{ cnt: number }>();

  const updated: TreeRow = {
    ...treeRow,
    title: nextTitle,
    greeting: nextGreeting,
    theme: nextTheme,
    topper: nextTopper,
    lights: nextLights,
    backdrop: nextBackdrop,
    reveal_mode: nextReveal,
  };

  c.executionCtx.waitUntil(purgeTreeEdgeCache(c.req.url, slug));
  return c.json({ tree: serializeTree(updated, countRow?.cnt ?? 0, true) });
});

// Add an ornament, gift, or letter to a tree
app.post('/api/trees/:slug/decorations', async (c) => {
  const clientIp = c.req.header('cf-connecting-ip') ?? 'local';
  if (!checkWriteRateLimit(`deco:${clientIp}`, 25)) {
    return c.json({ error: 'Too many requests, please wait a moment' }, 429);
  }
  await ensureSchema(c.env.DB);
  const slug = c.req.param('slug').trim().toLowerCase();
  const treeRow = await c.env.DB.prepare('SELECT * FROM trees WHERE slug = ?')
    .bind(slug)
    .first<TreeRow>();

  if (!treeRow) {
    return c.json({ error: 'Tree not found' }, 404);
  }

  let body: Partial<CreateDecorationPayload>;
  try {
    body = await c.req.json<Partial<CreateDecorationPayload>>();
  } catch {
    return c.json({ error: 'Invalid JSON payload' }, 400);
  }

  if (!body.category || !VALID_CATEGORIES.has(body.category)) {
    return c.json({ error: 'Invalid decoration category' }, 400);
  }
  const category = body.category as DecorationCategory;

  if (!body.kind || !VALID_KINDS_BY_CATEGORY[category].has(body.kind)) {
    return c.json({ error: 'Invalid decoration kind for category' }, 400);
  }

  const color = body.color && VALID_COLORS.has(body.color) ? body.color : 'ruby';
  const accentColor =
    body.accentColor && VALID_COLORS.has(body.accentColor) ? body.accentColor : 'gold';

  const isAnonymous = Boolean(body.isAnonymous);
  const rawSender = (body.senderName ?? '').trim().slice(0, 32);
  const senderName = isAnonymous ? 'Secret Friend' : rawSender;
  if (!isAnonymous && senderName.length < 1) {
    return c.json({ error: 'Sender name is required unless anonymous' }, 400);
  }

  const message = (body.message ?? '').trim().slice(0, 500);
  if (message.length < 1) {
    return c.json({ error: 'Please write a note or wish' }, 400);
  }

  const moodEmoji = (body.moodEmoji ?? '✨').trim().slice(0, 8) || '✨';

  const existing = await c.env.DB.prepare(
    'SELECT pos_x, pos_y, pos_z, category FROM decorations WHERE tree_id = ?',
  )
    .bind(treeRow.id)
    .all<{ pos_x: number; pos_y: number; pos_z: number; category: string }>();

  const existingRows = existing.results ?? [];
  if (existingRows.length >= 200) {
    return c.json({ error: 'This tree is full of love (200 items max)!' }, 400);
  }

  let placement = computeAutoPlacement(category, existingRows);
  if (
    typeof body.posX === 'number' &&
    typeof body.posY === 'number' &&
    typeof body.posZ === 'number' &&
    Number.isFinite(body.posX) &&
    Number.isFinite(body.posY) &&
    Number.isFinite(body.posZ) &&
    Math.abs(body.posX) <= 3.6 &&
    body.posY >= 0 &&
    body.posY <= 5.6 &&
    Math.abs(body.posZ) <= 3.6
  ) {
    placement = {
      posX: Number(body.posX.toFixed(3)),
      posY: Number(category === 'gift' ? 0 : body.posY.toFixed(3)),
      posZ: Number(body.posZ.toFixed(3)),
      rotationY:
        typeof body.rotationY === 'number' && Number.isFinite(body.rotationY)
          ? Number(body.rotationY.toFixed(3))
          : Number(Math.atan2(body.posX, body.posZ).toFixed(3)),
    };
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await c.env.DB.prepare(
    `INSERT INTO decorations (id, tree_id, category, kind, color, accent_color, sender_name, is_anonymous, message, mood_emoji, pos_x, pos_y, pos_z, rotation_y, is_opened, owner_liked, owner_reply, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, NULL, ?)`,
  )
    .bind(
      id,
      treeRow.id,
      category,
      body.kind,
      color,
      accentColor,
      senderName,
      isAnonymous ? 1 : 0,
      message,
      moodEmoji,
      placement.posX,
      placement.posY,
      placement.posZ,
      placement.rotationY,
      now,
    )
    .run();

  const createdRow: DecorationRow = {
    id,
    tree_id: treeRow.id,
    category,
    kind: body.kind,
    color,
    accent_color: accentColor,
    sender_name: senderName,
    is_anonymous: isAnonymous ? 1 : 0,
    message,
    mood_emoji: moodEmoji,
    pos_x: placement.posX,
    pos_y: placement.posY,
    pos_z: placement.posZ,
    rotation_y: placement.rotationY,
    is_opened: 0,
    owner_liked: 0,
    owner_reply: null,
    created_at: now,
  };

  console.log(JSON.stringify({ event: 'decoration_added', slug, category, kind: body.kind }));
  c.executionCtx.waitUntil(purgeTreeEdgeCache(c.req.url, slug));

  return c.json({ decoration: serializeDecoration(createdRow, true) }, 201);
});

// Owner marks opened / likes / replies to a decoration
app.patch('/api/trees/:slug/decorations/:id', async (c) => {
  await ensureSchema(c.env.DB);
  const slug = c.req.param('slug').trim().toLowerCase();
  const decorationId = c.req.param('id').trim();

  const treeRow = await c.env.DB.prepare('SELECT * FROM trees WHERE slug = ?')
    .bind(slug)
    .first<TreeRow>();
  if (!treeRow) return c.json({ error: 'Tree not found' }, 404);

  const isOwner = await verifyOwnerToken(treeRow, c.req.header('x-owner-token') ?? undefined);
  if (!isOwner) return c.json({ error: 'Owner authentication required' }, 403);

  const decRow = await c.env.DB.prepare(
    'SELECT * FROM decorations WHERE id = ? AND tree_id = ?',
  )
    .bind(decorationId, treeRow.id)
    .first<DecorationRow>();
  if (!decRow) return c.json({ error: 'Decoration not found' }, 404);

  let body: Partial<OwnerReactPayload>;
  try {
    body = await c.req.json<Partial<OwnerReactPayload>>();
  } catch {
    return c.json({ error: 'Invalid JSON payload' }, 400);
  }

  const nextOpened = body.isOpened !== undefined ? (body.isOpened ? 1 : 0) : decRow.is_opened;
  const nextLiked = body.ownerLiked !== undefined ? (body.ownerLiked ? 1 : 0) : decRow.owner_liked;
  const nextReply =
    body.ownerReply !== undefined
      ? body.ownerReply.trim().slice(0, 180) || null
      : decRow.owner_reply;

  await c.env.DB.prepare(
    'UPDATE decorations SET is_opened = ?, owner_liked = ?, owner_reply = ? WHERE id = ?',
  )
    .bind(nextOpened, nextLiked, nextReply, decRow.id)
    .run();

  const updated: DecorationRow = {
    ...decRow,
    is_opened: nextOpened,
    owner_liked: nextLiked,
    owner_reply: nextReply,
  };

  c.executionCtx.waitUntil(purgeTreeEdgeCache(c.req.url, slug));
  return c.json({ decoration: serializeDecoration(updated, true) });
});

// Owner removes unwanted decoration
app.delete('/api/trees/:slug/decorations/:id', async (c) => {
  await ensureSchema(c.env.DB);
  const slug = c.req.param('slug').trim().toLowerCase();
  const decorationId = c.req.param('id').trim();

  const treeRow = await c.env.DB.prepare('SELECT * FROM trees WHERE slug = ?')
    .bind(slug)
    .first<TreeRow>();
  if (!treeRow) return c.json({ error: 'Tree not found' }, 404);

  const isOwner = await verifyOwnerToken(treeRow, c.req.header('x-owner-token') ?? undefined);
  if (!isOwner) return c.json({ error: 'Owner authentication required' }, 403);

  await c.env.DB.prepare('DELETE FROM decorations WHERE id = ? AND tree_id = ?')
    .bind(decorationId, treeRow.id)
    .run();

  c.executionCtx.waitUntil(purgeTreeEdgeCache(c.req.url, slug));
  return c.json({ deleted: true });
});

// Dynamic OpenGraph injection for shared tree URLs (/t/:slug) so X, WhatsApp, and Instagram previews look awesome
app.get('/t/:slug', async (c) => {
  const slug = c.req.param('slug').trim().toLowerCase();
  const assetUrl = new URL('/', c.req.url);
  const assetResponse = await c.env.ASSETS.fetch(new Request(assetUrl.toString()));
  const contentType = assetResponse.headers.get('content-type') ?? '';
  if (!contentType.includes('text/html')) {
    return assetResponse;
  }

  let ogTitle = 'benimagacim — 3D Yılbaşı Ağacımı Süsle';
  let ogDesc =
    '3D yılbaşı ağacıma bir süs, hediye kutusu veya yeni yıl mektubu bırak! / Leave a 3D ornament, gift, or letter on my tree!';

  try {
    await ensureSchema(c.env.DB);
    if (slug === 'demo') {
      await ensureDemoTree(c.env.DB);
    }
    const row = await c.env.DB.prepare(
      'SELECT owner_name, title, greeting, language FROM trees WHERE slug = ?',
    )
      .bind(slug)
      .first<{ owner_name: string; title: string; greeting: string; language: string }>();

    if (row) {
      ogTitle = `${row.title} | benimagacim`;
      ogDesc =
        row.greeting ||
        (row.language === 'tr'
          ? `${row.owner_name} için 3D yılbaşı süsü, hediye veya yeni yıl mektubu bırak!`
          : `Leave a 3D ornament, wrapped gift, or New Year letter on ${row.owner_name}'s tree!`);
    }
  } catch {
    // Fallback to default meta tags
  }

  const html = await assetResponse.text();
  const safeTitle = escapeHtml(ogTitle);
  const safeDesc = escapeHtml(ogDesc);

  const patched = html
    .replace(/<title>.*?<\/title>/s, `<title>${safeTitle}</title>`)
    .replace(
      /<meta property="og:title" content="[^"]*"\s*\/>/,
      `<meta property="og:title" content="${safeTitle}" />`,
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/s,
      `<meta property="og:description" content="${safeDesc}" />`,
    );

  return new Response(patched, {
    status: assetResponse.status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-cache',
    },
  });
});

// Fallback to SPA assets for all other routes
app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;
