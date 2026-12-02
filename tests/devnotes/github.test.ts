import { describe, it, expect, vi } from 'vitest';
import { sendNote, sendQueued, issueBody, REPO } from '../../src/devnotes/github';
import type { Note } from '../../src/devnotes/store';

const note = (id: string, text = 'The lift fader sticks on iPhone', extra: Partial<Note> = {}): Note => ({
  id, text, tag: 'bug', at: 1764670000000, context: { route: '#/play/lift', game: 'lift', level: 3, seed: 42, ua: 'test', viewport: '390x844' }, ...extra,
});
const okRes = (n: number) => ({ ok: true, status: 201, json: async () => ({ number: n }) }) as Response;

describe('sendNote', () => {
  it('posts to the repo issues endpoint with labels and auth', async () => {
    const f = vi.fn(async () => okRes(7));
    const r = await sendNote(note('a'), 'tok123', f as unknown as typeof fetch);
    expect(r).toEqual({ issue: 7 });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`https://api.github.com/repos/${REPO}/issues`);
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok123');
    const body = JSON.parse(init.body as string);
    expect(body.labels).toEqual(['dev-note', 'bug']);
    expect(body.title).toBe('The lift fader sticks on iPhone');
    expect(body.body).toContain('"game": "lift"');
  });
  it('titles are cut to 60 characters on one line', async () => {
    const f = vi.fn(async () => okRes(1));
    await sendNote(note('a', 'x'.repeat(80) + '\nsecond line'), 't', f as unknown as typeof fetch);
    const body = JSON.parse((f.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body.title.length).toBeLessThanOrEqual(60);
    expect(body.title).not.toContain('\n');
  });
  it('a 401 rejects', async () => {
    const f = vi.fn(async () => ({ ok: false, status: 401, json: async () => ({ message: 'Bad credentials' }) }) as Response);
    await expect(sendNote(note('a'), 'bad', f as unknown as typeof fetch)).rejects.toThrow(/401/);
  });
  it('no token rejects without calling the network', async () => {
    const f = vi.fn();
    await expect(sendNote(note('a'), '', f as unknown as typeof fetch)).rejects.toThrow(/token/i);
    expect(f).not.toHaveBeenCalled();
  });
  it('the body escapes nothing dangerous and includes the full text', () => {
    const b = issueBody(note('a', 'line one\nline two'));
    expect(b).toContain('line one\nline two');
    expect(b).toContain('```json');
  });
});

describe('sendQueued', () => {
  it('sends unsent notes in order, skips sent ones, and stops at the first failure', async () => {
    const notes = [note('a'), note('b', 't', { sent: { issue: 3 } }), note('c'), note('d')];
    let n = 10;
    const f = vi.fn(async (_u: string, init: RequestInit) => {
      const t = JSON.parse(init.body as string).title as string;
      if (t.startsWith('fail')) return { ok: false, status: 500, json: async () => ({}) } as Response;
      return okRes(n++);
    });
    notes[2].text = 'fail here';
    const marked: [string, number][] = [];
    const res = await sendQueued(notes, 'tok', (id, issue) => marked.push([id, issue]), f as unknown as typeof fetch);
    expect(marked).toEqual([['a', 10]]);
    expect(res).toEqual({ sent: 1, failed: 'c' });
    expect(f).toHaveBeenCalledTimes(2);
  });
});
