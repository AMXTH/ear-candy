import { describe, it, expect, vi } from 'vitest';
import { sendNote, uploadImage, REPO } from '../../src/devnotes/github';
import type { Note } from '../../src/devnotes/store';

const note = (extra: Partial<Note> = {}): Note => ({ id: 'n42', text: 'Knob looks off', tag: 'bug', at: 1, context: { route: '#/', ua: '', viewport: '' }, ...extra });
const IMG = 'data:image/jpeg;base64,QUJDRA==';

describe('screenshots on notes', () => {
  it('uploads an image into dev-notes/ and returns a link that shows it', async () => {
    const f = vi.fn(async () => ({ ok: true, status: 201, json: async () => ({ content: { download_url: 'https://raw.example/dev-notes/n42-1.jpg' } }) }) as Response);
    const url = await uploadImage('n42-1', IMG, 't', f as unknown as typeof fetch);
    const [u, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(u).toBe(`https://api.github.com/repos/${REPO}/contents/dev-notes/n42-1.jpg`);
    expect(init.method).toBe('PUT');
    expect(JSON.parse(init.body as string).content).toBe('QUJDRA==');
    expect(url).toBe('https://raw.example/dev-notes/n42-1.jpg');
  });
  it('a note with screenshots uploads them first and shows them in the issue', async () => {
    const f = vi.fn(async (u: string) =>
      u.includes('/contents/')
        ? ({ ok: true, status: 201, json: async () => ({ content: { download_url: `https://raw.example/${u.split('/').pop()}` } }) } as Response)
        : ({ ok: true, status: 201, json: async () => ({ number: 30 }) } as Response),
    );
    await sendNote(note({ images: [IMG, IMG] }), 't', f as unknown as typeof fetch);
    const issueCall = f.mock.calls.find((c) => (c[0] as string).endsWith('/issues'))!;
    const body = JSON.parse((issueCall[1] as RequestInit).body as string).body as string;
    expect(body).toContain('![screenshot 1](https://raw.example/n42-1.jpg)');
    expect(body).toContain('![screenshot 2](https://raw.example/n42-2.jpg)');
  });
  it('if uploading is not allowed, the note still goes through and says why', async () => {
    const f = vi.fn(async (u: string) =>
      u.includes('/contents/') ? ({ ok: false, status: 403, json: async () => ({}) } as Response) : ({ ok: true, status: 201, json: async () => ({ number: 31 }) } as Response),
    );
    const r = await sendNote(note({ images: [IMG] }), 't', f as unknown as typeof fetch);
    expect(r.issue).toBe(31);
    const issueCall = f.mock.calls.find((c) => (c[0] as string).endsWith('/issues'))!;
    expect(JSON.parse((issueCall[1] as RequestInit).body as string).body).toMatch(/Contents permission/);
  });
});
