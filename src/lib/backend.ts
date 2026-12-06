// Accounts, sync, publishing and communities, over a free Supabase project (plain HTTPS, no extra SDK).
// Tokens live in the device's secure storage. Everything a person may do is enforced by the server's own rules.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { DEFAULT_SERVER } from './backendConfig';

export type Server = { url: string; anonKey: string };
export type Session = { access: string; refresh: string; expiresAt: number; userId: string; email: string };
export type Profile = { id: string; username: string; bio: string };

const SERVER_KEY = 'sv.server';
const SESSION_KEY = 'sv.session';
let server: Server | null = null;
let session: Session | null = null;
let loaded = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
export const onAuthChange = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };

const clean = (u: string) => u.trim().replace(/\/+$/, '');

export async function initBackend() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = await AsyncStorage.getItem(SERVER_KEY);
    server = raw ? JSON.parse(raw) : DEFAULT_SERVER.url ? DEFAULT_SERVER : null;
  } catch { server = DEFAULT_SERVER.url ? DEFAULT_SERVER : null; }
  try {
    const s = await SecureStore.getItemAsync(SESSION_KEY);
    session = s ? JSON.parse(s) : null;
  } catch { session = null; }
  notify();
}

export const getServer = () => server;
export const getSession = () => session;
export const isConfigured = () => !!server && server.url.startsWith('https://') && server.anonKey.length > 20;

export async function saveServer(s: Server) {
  const v = { url: clean(s.url), anonKey: s.anonKey.trim() };
  if (!v.url.startsWith('https://')) throw new Error('The server address must start with https://');
  server = v;
  await AsyncStorage.setItem(SERVER_KEY, JSON.stringify(v));
  notify();
}

async function setSession(s: Session | null) {
  session = s;
  try {
    if (s) await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(s));
    else await SecureStore.deleteItemAsync(SESSION_KEY);
  } catch { /* the session still works until the app closes */ }
  notify();
}

type Opts = { method?: string; body?: unknown; auth?: boolean; headers?: Record<string, string> };

async function http(path: string, o: Opts = {}): Promise<any> {
  if (!server || !isConfigured()) throw new Error('The server is not connected yet. Open Account to set it up.');
  if (o.auth !== false && session && session.expiresAt - 60 < Date.now() / 1000) await refresh();
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 30000);
  try {
    const res = await fetch(`${server.url}${path}`, {
      method: o.method ?? 'GET',
      signal: ctl.signal,
      headers: {
        apikey: server.anonKey,
        Authorization: `Bearer ${o.auth !== false && session ? session.access : server.anonKey}`,
        'Content-Type': 'application/json',
        ...(o.headers ?? {}),
      },
      body: o.body === undefined ? undefined : JSON.stringify(o.body),
    });
    const text = await res.text();
    let j: any = null;
    try { j = text ? JSON.parse(text) : null; } catch { j = text; }
    if (!res.ok) {
      const msg = (j && (j.msg || j.message || j.error_description || j.error)) || `Error ${res.status}`;
      if (res.status === 401 && session) { await setSession(null); throw new Error('Your session ended. Please sign in again.'); }
      throw new Error(friendly(String(msg)));
    }
    return j;
  } catch (e: any) {
    if (e?.name === 'AbortError') throw new Error('The server took too long. Try again.');
    if (e instanceof Error && !/Network request failed/.test(e.message)) throw e;
    throw new Error('Could not reach the server. Check your connection.');
  } finally {
    clearTimeout(timer);
  }
}

function friendly(m: string) {
  if (/Invalid login/i.test(m)) return 'That email or password is not right.';
  if (/already registered|already been registered/i.test(m)) return 'That email already has an account. Try signing in.';
  if (/Email not confirmed/i.test(m)) return 'Please confirm your email first. Check your inbox.';
  if (/duplicate key|unique/i.test(m)) return 'That name is already taken.';
  if (/rate limit|too many/i.test(m)) return 'Too many tries. Wait a minute and try again.';
  if (/row-level security/i.test(m)) return 'You are not allowed to do that.';
  return m;
}

// ---------- auth ----------
const toSession = (j: any): Session => ({
  access: j.access_token, refresh: j.refresh_token, expiresAt: j.expires_at ?? Math.floor(Date.now() / 1000) + (j.expires_in ?? 3600),
  userId: j.user?.id, email: j.user?.email ?? '',
});

export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());
export const validUsername = (u: string) => /^[A-Za-z0-9_]{3,24}$/.test(u.trim());
export function passwordProblem(p: string): string | null {
  if (p.length < 8) return 'Use at least 8 characters.';
  if (!/[A-Za-z]/.test(p) || !/[0-9]/.test(p)) return 'Mix letters and numbers.';
  return null;
}

export async function signUp(email: string, password: string, username: string): Promise<'signed-in' | 'confirm'> {
  const j = await http('/auth/v1/signup', { method: 'POST', auth: false, body: { email: email.trim(), password, data: { username: username.trim() } } });
  if (j?.access_token) { await setSession(toSession(j)); return 'signed-in'; }
  return 'confirm';
}

export async function signIn(email: string, password: string) {
  const j = await http('/auth/v1/token?grant_type=password', { method: 'POST', auth: false, body: { email: email.trim(), password } });
  await setSession(toSession(j));
}

async function refresh() {
  if (!session) return;
  try {
    const j = await fetch(`${server!.url}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST', headers: { apikey: server!.anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: session.refresh }),
    }).then((r) => (r.ok ? r.json() : null));
    if (j?.access_token) await setSession(toSession(j));
    else await setSession(null);
  } catch { /* offline: keep the old session */ }
}

export async function signOut() {
  try { if (session) await http('/auth/v1/logout', { method: 'POST' }); } catch { /* ignore */ }
  await setSession(null);
}

export async function resetPassword(email: string) {
  await http('/auth/v1/recover', { method: 'POST', auth: false, body: { email: email.trim() } });
}

export async function myProfile(): Promise<Profile | null> {
  if (!session) return null;
  const r = await http(`/rest/v1/profiles?id=eq.${session.userId}&select=id,username,bio`);
  return r?.[0] ?? null;
}

export async function updateProfile(p: { username?: string; bio?: string }) {
  if (!session) throw new Error('Sign in first.');
  if (p.username !== undefined && !validUsername(p.username)) throw new Error('Use 3 to 24 letters, numbers or underscores.');
  await http(`/rest/v1/profiles?id=eq.${session.userId}`, { method: 'PATCH', body: p });
}

// ---------- sync (private backups) ----------
export async function putData(key: string, value: unknown) {
  if (!session) throw new Error('Sign in first.');
  await http('/rest/v1/user_data?on_conflict=user_id,key', {
    method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: { user_id: session.userId, key, value, updated_at: new Date().toISOString() },
  });
}
export async function listData(prefix: string): Promise<{ key: string; value: any; updated_at: string }[]> {
  if (!session) throw new Error('Sign in first.');
  return http(`/rest/v1/user_data?key=like.${encodeURIComponent(prefix)}*&select=key,value,updated_at`);
}
export async function deleteData(key: string) {
  if (!session) return;
  await http(`/rest/v1/user_data?key=eq.${encodeURIComponent(key)}`, { method: 'DELETE' });
}

// ---------- published stories ----------
export type PubStory = {
  id: string; author_id: string; local_id: string; title: string; blurb: string; genre: string; tags: string[]; language: string;
  rating: string; copyright: string; status: string; cover: string | null; visibility: string; created_at: string; updated_at: string;
  profiles?: { username: string }; story_likes?: { count: number }[];
};
export type PubChapter = { id: string; story_id: string; idx: number; title: string; body: string; publish_at: string };

const SEL = 'id,author_id,local_id,title,blurb,genre,tags,language,rating,copyright,status,cover,visibility,created_at,updated_at,profiles(username),story_likes(count)';

export async function feed(opts: { genre?: string; q?: string; mine?: boolean } = {}): Promise<PubStory[]> {
  let p = `/rest/v1/stories?select=${SEL}&order=updated_at.desc&limit=40`;
  if (opts.mine && session) p += `&author_id=eq.${session.userId}`;
  else p += '&visibility=eq.public';
  if (opts.genre && opts.genre !== 'All') p += `&genre=eq.${encodeURIComponent(opts.genre)}`;
  if (opts.q?.trim()) p += `&title=ilike.${encodeURIComponent(`*${opts.q.trim().replace(/[*,()]/g, '')}*`)}`;
  return http(p, { auth: !!session });
}
export async function getStory(id: string): Promise<PubStory | null> {
  const r = await http(`/rest/v1/stories?id=eq.${id}&select=${SEL}`, { auth: !!session });
  return r?.[0] ?? null;
}
export async function storyChapters(id: string, withBody = false): Promise<PubChapter[]> {
  return http(`/rest/v1/chapters?story_id=eq.${id}&select=id,story_id,idx,title,publish_at${withBody ? ',body' : ''}&order=idx.asc`, { auth: !!session });
}

export type StoryInput = Omit<PubStory, 'id' | 'author_id' | 'created_at' | 'updated_at' | 'profiles' | 'story_likes'>;
export type ChapterInput = { idx: number; title: string; body: string; publish_at?: string };

// Creates or updates the story and replaces its chapters with the given list.
export async function publishStory(input: StoryInput, chapters: ChapterInput[]): Promise<string> {
  if (!session) throw new Error('Sign in to publish.');
  const row = { ...input, author_id: session.userId, updated_at: new Date().toISOString() };
  const r = await http('/rest/v1/stories?on_conflict=author_id,local_id&select=id', {
    method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' }, body: row,
  });
  const id: string = r?.[0]?.id;
  if (!id) throw new Error('The server did not accept the story.');
  if (chapters.length) {
    await http('/rest/v1/chapters?on_conflict=story_id,idx', {
      method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: chapters.map((c) => ({ story_id: id, idx: c.idx, title: c.title.slice(0, 160), body: c.body, publish_at: c.publish_at ?? new Date().toISOString() })),
    });
    // drop chapters the author removed
    await http(`/rest/v1/chapters?story_id=eq.${id}&idx=gt.${chapters.length - 1}`, { method: 'DELETE' });
  }
  return id;
}
export async function unpublishStory(id: string) {
  await http(`/rest/v1/stories?id=eq.${id}`, { method: 'DELETE' });
}

export async function likeCount(id: string) {
  const r = await http(`/rest/v1/story_likes?story_id=eq.${id}&select=user_id`, { auth: !!session });
  return { count: r.length as number, mine: !!session && r.some((x: any) => x.user_id === session!.userId) };
}
export async function setLike(id: string, on: boolean) {
  if (!session) throw new Error('Sign in to like stories.');
  if (on) await http('/rest/v1/story_likes?on_conflict=story_id,user_id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: { story_id: id, user_id: session.userId } });
  else await http(`/rest/v1/story_likes?story_id=eq.${id}&user_id=eq.${session.userId}`, { method: 'DELETE' });
}

export type Comment = { id: string; user_id: string; body: string; created_at: string; profiles?: { username: string } };
export const comments = (id: string): Promise<Comment[]> => http(`/rest/v1/story_comments?story_id=eq.${id}&select=id,user_id,body,created_at,profiles(username)&order=created_at.desc&limit=60`, { auth: !!session });
export async function addComment(id: string, body: string) {
  if (!session) throw new Error('Sign in to comment.');
  await http('/rest/v1/story_comments', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: { story_id: id, user_id: session.userId, body: body.trim().slice(0, 1000) } });
}
export const deleteComment = (id: string) => http(`/rest/v1/story_comments?id=eq.${id}`, { method: 'DELETE' });

// ---------- communities ----------
export type Community = { id: string; name: string; about: string; topic: string; created_by: string; created_at: string; community_members?: { count: number }[] };
export type Post = { id: string; community_id: string; author_id: string; body: string; created_at: string; profiles?: { username: string } };

export const communities = (q?: string): Promise<Community[]> =>
  http(`/rest/v1/communities?select=id,name,about,topic,created_by,created_at,community_members(count)&order=created_at.desc&limit=50${q?.trim() ? `&name=ilike.${encodeURIComponent(`*${q.trim().replace(/[*,()]/g, '')}*`)}` : ''}`, { auth: !!session });
export async function myCommunityIds(): Promise<string[]> {
  if (!session) return [];
  const r = await http(`/rest/v1/community_members?user_id=eq.${session.userId}&select=community_id`);
  return r.map((x: any) => x.community_id);
}
export async function createCommunity(name: string, about: string, topic: string): Promise<string> {
  if (!session) throw new Error('Sign in to start a community.');
  const r = await http('/rest/v1/communities?select=id', { method: 'POST', headers: { Prefer: 'return=representation' }, body: { name: name.trim(), about: about.trim(), topic, created_by: session.userId } });
  const id = r?.[0]?.id;
  await joinCommunity(id, true);
  return id;
}
export async function joinCommunity(id: string, on: boolean) {
  if (!session) throw new Error('Sign in to join.');
  if (on) await http('/rest/v1/community_members?on_conflict=community_id,user_id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: { community_id: id, user_id: session.userId } });
  else await http(`/rest/v1/community_members?community_id=eq.${id}&user_id=eq.${session.userId}`, { method: 'DELETE' });
}
export const posts = (id: string): Promise<Post[]> => http(`/rest/v1/posts?community_id=eq.${id}&select=id,community_id,author_id,body,created_at,profiles(username)&order=created_at.desc&limit=60`, { auth: !!session });
export async function addPost(id: string, body: string) {
  if (!session) throw new Error('Sign in to post.');
  await http('/rest/v1/posts', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: { community_id: id, author_id: session.userId, body: body.trim().slice(0, 2000) } });
}
export const deletePost = (id: string) => http(`/rest/v1/posts?id=eq.${id}`, { method: 'DELETE' });

export async function report(type: 'story' | 'comment' | 'post' | 'user', targetId: string, reason: string) {
  if (!session) throw new Error('Sign in to send a report.');
  await http('/rest/v1/reports', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: { reporter_id: session.userId, target_type: type, target_id: targetId, reason: reason.trim().slice(0, 500) } });
}

export async function findMine(localId: string): Promise<PubStory | null> {
  if (!session) return null;
  const r = await http(`/rest/v1/stories?author_id=eq.${session.userId}&local_id=eq.${encodeURIComponent(localId)}&select=${SEL}`);
  return r?.[0] ?? null;
}
