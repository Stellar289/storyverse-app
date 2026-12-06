import * as ImageManipulator from 'expo-image-manipulator';
import { ChapterInput, StoryInput, deleteData, listData, putData, publishStory, unpublishStory } from './backend';
import { Project, emptyDetails, listProjects, loadProject, saveProject } from './studio';

// A small copy of the cover, stored right inside the story so no file storage is needed.
export async function coverData(uri?: string): Promise<string | null> {
  if (!uri) return null;
  try {
    const r = await ImageManipulator.manipulateAsync(uri, [{ resize: { width: 360 } }], { compress: 0.65, format: ImageManipulator.SaveFormat.JPEG, base64: true });
    return r.base64 ? `data:image/jpeg;base64,${r.base64}` : null;
  } catch { return null; }
}

export function readiness(p: Project): string[] {
  const d = p.details ?? emptyDetails;
  const out: string[] = [];
  if (!p.title.trim() || p.title === 'Untitled story') out.push('Give your story a title.');
  if (d.blurb.trim().length < 30) out.push('Write a blurb of at least 30 characters so readers know what it is about.');
  if (!p.genre || p.genre === 'Other') out.push('Pick a category.');
  if (!p.chapters.some((c) => c.text.trim().split(/\s+/).filter(Boolean).length >= 100)) out.push('Write at least one chapter of 100 words or more.');
  return out;
}

// Sends the story (details plus every chapter that has text) to the community.
export async function publishProject(p: Project, visibility: 'public' | 'private'): Promise<Project> {
  const d = { ...emptyDetails, ...(p.details ?? {}) };
  const input: StoryInput = {
    local_id: p.id, title: p.title.trim(), blurb: d.blurb.trim(), genre: p.genre, tags: d.tags.slice(0, 12), language: d.language,
    rating: d.rating, copyright: d.copyright, status: d.storyStatus, cover: await coverData(p.cover), visibility,
  };
  const chapters: ChapterInput[] = p.chapters
    .filter((c) => c.text.trim())
    .map((c, idx) => ({ idx, title: c.title, body: c.text, publish_at: new Date(c.publishAt && c.publishAt > Date.now() ? c.publishAt : Date.now()).toISOString() }));
  await publishStory(input, chapters);
  const next = { ...p, published: { visibility, at: Date.now() } };
  await saveProject(next);
  return next;
}

export async function withdrawProject(p: Project, storyId: string): Promise<Project> {
  await unpublishStory(storyId);
  const next = { ...p }; delete next.published;
  await saveProject(next);
  return next;
}

// ---------- sync ----------
export async function backupAll(): Promise<number> {
  const list = await listProjects();
  let n = 0;
  for (const s of list) {
    const p = await loadProject(s.id);
    if (!p) continue;
    await putData(`project:${p.id}`, p);
    n++;
  }
  return n;
}

// Brings back stories from the account that are not on this phone, or are newer there.
export async function restoreAll(): Promise<number> {
  const rows = await listData('project:');
  let n = 0;
  for (const r of rows) {
    const remote = r.value as Project;
    if (!remote?.id) continue;
    const local = await loadProject(remote.id);
    if (!local || (remote.updatedAt ?? 0) > local.updatedAt) {
      await saveProject(remote);
      n++;
    }
  }
  return n;
}

export async function removeBackup(id: string) { await deleteData(`project:${id}`); }
