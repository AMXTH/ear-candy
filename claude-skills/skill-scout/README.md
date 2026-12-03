# Skill Scout

Skill Scout watches a Claude Code conversation for work worth keeping. When the same multi-step work happens more than once, when a non-obvious fix or technique is discovered, or when a correction should apply to future work, Claude flags it with the `flag_candidate` tool. Each flag appears in the Skill Scout pane beside the chat.

Open an item to read the proposal (what it would do, why, where it came up), then choose:

- **Build it** (or **Add to skill**): Claude drafts the skill or mod and shows it before installing.
- **Discuss**: puts a starter line in the prompt box so you can shape the idea first.
- **Later**: moves it to the Later list.
- **Delete**: removes it.

The list is kept across sessions. Run `/skill-scout` to reopen the pane.
