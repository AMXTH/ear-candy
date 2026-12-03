import { describe, it, expect, vi } from 'vitest';
import { sendNote, updateNoteIssue, nailIssue, reviseIssue, sendRating, needsUpdate, REPO } from '../../src/devnotes/github';
import { averages, METRICS, type Rating } from '../../src/devnotes/ratings';
import type { Note } from '../../src/devnotes/store';

const okRes = (body: unknown = { number: 9 }) => ({ ok: true, status: 200, json: async () => body }) as Response;
const call = (f: ReturnType<typeof vi.fn>, i = 0) => {
  const [url, init] = f.mock.calls[i] as unknown as [string, RequestInit];
  return { url, method: init.method, body: init.body ? JSON.parse(init.body as string) : undefined };
};
const note = (extra: Partial<Note> = {}): Note => ({ id: 'a', text: 'Thing', tag: 'bug', at: 1000, context: { route: '#/', ua: 'x', viewport: '1x1' }, ...extra });

describe('notes: priority and edits', () => {
  it('high-priority notes carry a label', async () => {
    const f = vi.fn(async () => okRes());
    await sendNote(note({ priority: true }), 't', f as unknown as typeof fetch);
    expect(call(f).body.labels).toEqual(['dev-note', 'bug', 'high-priority']);
  });
  it('a sent note edited later needs an update', () => {
    expect(needsUpdate(note({ sent: { issue: 3, at: 2000 }, updatedAt: 3000 }))).toBe(true);
    expect(needsUpdate(note({ sent: { issue: 3, at: 2000 }, updatedAt: 1500 }))).toBe(false);
    expect(needsUpdate(note())).toBe(false);
  });
  it('updating patches the issue title and body', async () => {
    const f = vi.fn(async () => okRes());
    await updateNoteIssue(note({ text: 'New text', sent: { issue: 3, at: 1 } }), 't', f as unknown as typeof fetch);
    const c = call(f);
    expect(c.url).toBe(`https://api.github.com/repos/${REPO}/issues/3`);
    expect(c.method).toBe('PATCH');
    expect(c.body.title).toBe('New text');
  });
});

describe('review actions', () => {
  it('nailing closes the issue as completed and labels it', async () => {
    const f = vi.fn(async () => okRes());
    await nailIssue(12, 't', f as unknown as typeof fetch);
    expect(call(f, 0)).toMatchObject({ url: `https://api.github.com/repos/${REPO}/issues/12/labels`, method: 'POST', body: { labels: ['nailed'] } });
    expect(call(f, 1)).toMatchObject({ url: `https://api.github.com/repos/${REPO}/issues/12`, method: 'PATCH', body: { state: 'closed', state_reason: 'completed' } });
  });
  it('asking for more edits comments and labels the issue, leaving it open', async () => {
    const f = vi.fn(async () => okRes());
    await reviseIssue(12, 'Make it bigger', 't', f as unknown as typeof fetch);
    expect(call(f, 0)).toMatchObject({ url: `https://api.github.com/repos/${REPO}/issues/12/comments`, method: 'POST' });
    expect(call(f, 0).body.body).toContain('Make it bigger');
    expect(call(f, 1).body).toEqual({ labels: ['revise'] });
    expect(f).toHaveBeenCalledTimes(2);
  });
  it('fails loudly without a token', async () => {
    await expect(nailIssue(1, '', vi.fn() as unknown as typeof fetch)).rejects.toThrow(/token/i);
  });
});

describe('ratings', () => {
  const r = (gadget: string, scores: Partial<Record<string, number>>, by = 'me'): Rating => ({ id: Math.random().toString(), gadget, by, at: 1, scores: scores as Rating['scores'], comment: '' });
  it('has the six metrics', () => {
    expect(METRICS.map((m) => m.key)).toEqual(['creativity', 'fun', 'difficulty', 'effectiveness', 'clarity', 'looks']);
  });
  it('averages each metric over the ratings that scored it', () => {
    const a = averages([r('lift', { fun: 4, looks: 5 }), r('lift', { fun: 2 }), r('ladder', { fun: 1 })], 'lift');
    expect(a.count).toBe(2);
    expect(a.scores.fun).toBe(3);
    expect(a.scores.looks).toBe(5);
    expect(a.scores.clarity).toBeUndefined();
  });
  it('sends a rating as a labelled issue with a table', async () => {
    const f = vi.fn(async () => okRes({ number: 30 }));
    const res = await sendRating(r('lift', { creativity: 5, difficulty: 3 }, 'Sam'), 'Lift', 't', f as unknown as typeof fetch);
    expect(res.issue).toBe(30);
    const c = call(f);
    expect(c.body.labels).toEqual(['rating']);
    expect(c.body.title).toContain('Lift');
    expect(c.body.body).toContain('| Creativity | 5 |');
    expect(c.body.body).toContain('Sam');
  });
});
