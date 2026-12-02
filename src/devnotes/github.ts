import type { Note } from './store';

export const REPO = 'AMXTH/ear-candy';

export function issueBody(n: Note): string {
  return [
    n.text,
    '',
    `— ${n.tag} · ${new Date(n.at).toISOString()}`,
    '',
    '```json',
    JSON.stringify(n.context, null, 2),
    '```',
  ].join('\n');
}

export async function sendNote(n: Note, token: string, fetchImpl: typeof fetch = fetch): Promise<{ issue: number }> {
  if (!token) throw new Error('No GitHub token set');
  const title = n.text.split('\n')[0].trim().slice(0, 60) || `${n.tag} note`;
  const res = await fetchImpl(`https://api.github.com/repos/${REPO}/issues`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json', 'X-GitHub-Api-Version': '2022-11-28' },
    body: JSON.stringify({ title, body: issueBody(n), labels: ['dev-note', n.tag] }),
  });
  if (!res.ok) throw new Error(`GitHub ${res.status}`);
  const data = (await res.json()) as { number: number };
  return { issue: data.number };
}

export async function sendQueued(notes: Note[], token: string, mark: (id: string, issue: number) => void, fetchImpl: typeof fetch = fetch): Promise<{ sent: number; failed?: string }> {
  let sent = 0;
  for (const n of notes.filter((x) => !x.sent).sort((a, b) => a.at - b.at)) {
    try {
      const r = await sendNote(n, token, fetchImpl);
      mark(n.id, r.issue);
      sent++;
    } catch {
      return { sent, failed: n.id };
    }
  }
  return { sent };
}

export function notesAsText(notes: Note[]): string {
  return notes.map((n) => `## ${n.tag}: ${n.text.split('\n')[0].slice(0, 60)}\n\n${issueBody(n)}`).join('\n\n---\n\n');
}
