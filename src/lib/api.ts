import type {
  CreateDecorationPayload,
  CreateTreePayload,
  CreateTreeResponse,
  DecorationPublic,
  OwnerReactPayload,
  TreeDetailResponse,
  TreePublic,
  UpdateTreePayload,
} from '../../shared/types';

const OWNER_TOKENS_KEY = 'noeltree_owner_tokens_v1';
const MY_TREES_KEY = 'noeltree_my_trees_v1';
const MY_SENT_KEY = 'noeltree_sent_items_v1';

export interface SavedTreeSummary {
  slug: string;
  title: string;
  ownerName: string;
  createdAt: string;
}

export function getStoredOwnerToken(slug: string): string | null {
  try {
    const raw = localStorage.getItem(OWNER_TOKENS_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, string>;
    return map[slug] ?? null;
  } catch {
    return null;
  }
}

export function saveOwnerToken(slug: string, token: string): void {
  try {
    const raw = localStorage.getItem(OWNER_TOKENS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[slug] = token;
    localStorage.setItem(OWNER_TOKENS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getMyTrees(): SavedTreeSummary[] {
  try {
    const raw = localStorage.getItem(MY_TREES_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as SavedTreeSummary[];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveToMyTrees(tree: TreePublic): void {
  try {
    const existing = getMyTrees().filter((t) => t.slug !== tree.slug);
    const next: SavedTreeSummary[] = [
      {
        slug: tree.slug,
        title: tree.title,
        ownerName: tree.ownerName,
        createdAt: tree.createdAt,
      },
      ...existing,
    ].slice(0, 12);
    localStorage.setItem(MY_TREES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function getMySentDecorationMap(): Record<string, { message: string; senderName: string }> {
  try {
    const raw = localStorage.getItem(MY_SENT_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, { message: string; senderName: string }>;
  } catch {
    return {};
  }
}

export function saveMySentDecoration(id: string, message: string, senderName: string): void {
  try {
    const map = getMySentDecorationMap();
    map[id] = { message, senderName };
    localStorage.setItem(MY_SENT_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function createTreeApi(payload: CreateTreePayload): Promise<CreateTreeResponse> {
  const res = await fetch('/api/trees', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJson<CreateTreeResponse>(res);
  saveOwnerToken(data.tree.slug, data.ownerToken);
  saveToMyTrees(data.tree);
  return data;
}

export async function fetchTreeApi(slug: string, explicitOwnerToken?: string | null): Promise<TreeDetailResponse> {
  const token = explicitOwnerToken ?? getStoredOwnerToken(slug);
  const headers: Record<string, string> = {};
  if (token) headers['x-owner-token'] = token;

  const res = await fetch(`/api/trees/${encodeURIComponent(slug)}`, { headers });
  const data = await parseJson<TreeDetailResponse>(res);

  if (data.tree.isOwner && token) {
    saveOwnerToken(slug, token);
    saveToMyTrees(data.tree);
  }
  return data;
}

export async function updateTreeApi(slug: string, payload: UpdateTreePayload): Promise<{ tree: TreePublic }> {
  const token = getStoredOwnerToken(slug);
  const res = await fetch(`/api/trees/${encodeURIComponent(slug)}`, {
    method: 'PATCH',
    headers: {
      'content-type': 'application/json',
      ...(token ? { 'x-owner-token': token } : {}),
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{ tree: TreePublic }>(res);
  saveToMyTrees(data.tree);
  return data;
}

export async function createDecorationApi(
  slug: string,
  payload: CreateDecorationPayload,
): Promise<{ decoration: DecorationPublic }> {
  const res = await fetch(`/api/trees/${encodeURIComponent(slug)}/decorations`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{ decoration: DecorationPublic }>(res);
  if (data.decoration.message) {
    saveMySentDecoration(
      data.decoration.id,
      data.decoration.message,
      payload.isAnonymous ? '' : payload.senderName,
    );
  }
  return data;
}

export async function reactDecorationApi(
  slug: string,
  id: string,
  payload: OwnerReactPayload,
): Promise<{ decoration: DecorationPublic }> {
  const token = getStoredOwnerToken(slug);
  const res = await fetch(
    `/api/trees/${encodeURIComponent(slug)}/decorations/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        ...(token ? { 'x-owner-token': token } : {}),
      },
      body: JSON.stringify(payload),
    },
  );
  return parseJson<{ decoration: DecorationPublic }>(res);
}

export async function deleteDecorationApi(slug: string, id: string): Promise<{ deleted: boolean }> {
  const token = getStoredOwnerToken(slug);
  const res = await fetch(
    `/api/trees/${encodeURIComponent(slug)}/decorations/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: token ? { 'x-owner-token': token } : {},
    },
  );
  return parseJson<{ deleted: boolean }>(res);
}
