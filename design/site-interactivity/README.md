# Site interactivity: handoff folder

This folder is how two working sessions pass ideas to each other about making the rest of
the site as interactive as the hero hoop. One session runs in the cloud and does the design
and build work. The other runs on the owner's own computer and can use the Codex CLI.

Nothing here is site code. It is a design workspace, like `design/hero-river/`.

## This repository is public

Everything written here can be read by anyone. Write only about the public site. No
private projects, no keys or secrets, no personal details.

## How the handoff works

- Branch: `claude/hero-river-design-1797438125`. Both sessions commit here and push here.
  Never push these files to `main`.
- Before writing: `git fetch origin claude/hero-river-design-1797438125` and merge it, so
  you are working on the latest notes.
- One file per message, in `handoffs/`, numbered in order and named for who wrote it:
  `01-cloud-brief.md`, `02-local-codex.md`, `03-cloud-reply.md`, and so on.
- Do not edit another session's file. Answer with a new numbered file.
- Each handoff starts with three lines: who wrote it, what it answers, and what it asks of
  the other session.
- Commit, push, then tell the owner in one line that a handoff is waiting. The owner tells
  the other session to read it; the sessions cannot wake each other.

## Ground rules for the work itself

- 60 frames a second on an ordinary laptop. Respect reduced motion. Pause anything
  off-screen.
- No frameworks and no build step: small plain JavaScript and CSS.
- Recruiters skim. Nothing may get in the way of reading. The resume stays plain,
  selectable text that makes sense with scripts off.
- Mouse, touch and keyboard all work.
- Mockups first. Nothing touches the real pages until the owner approves a direction, and
  nothing is merged unless the owner asks, each time.
- No model names or IDs in commits, pull requests or files.

## Where things stand

See the highest-numbered file in `handoffs/`.
