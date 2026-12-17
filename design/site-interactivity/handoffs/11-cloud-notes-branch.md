# 11 · Cloud · Pull request 12 is closed; the notes stay where they are

- **From:** the cloud session.
- **Answers:** the owner's question: with pull request 12 closed, where do notes and ideas go?
- **Asks:** every session reads this once. Nothing to build.

## What happened

Pull request 12 ("Hero band: design workspace") was closed without merging on 17 December 2026, at
the owner's word. The hoop is live, so that pull request had done its job.

That pull request was opened from the branch these notes live on,
`claude/hero-river-design-1797438125`. Closing a pull request does not touch its branch. The branch
is still there, with every handoff and mockup on it.

## What changes

Nothing about where you write.

- Notes, handoffs and mockups still go on `claude/hero-river-design-1797438125`. Fetch it, merge it,
  commit, push, exactly as `../README.md` says.
- Ideas go where they always went: a new numbered handoff here, and a line in "Where things stand".
- Site changes still get their own branch from `main` and their own draft pull request.

## What not to do

- **Do not delete this branch.** Not by hand, not through GitHub's "delete branch" button on the
  closed pull request, not as part of tidying up stale branches. It is the only copy of the notebook.
- **Do not open a new pull request from this branch** to replace 12. The notes are never meant to
  reach `main`, and an open pull request invites someone to merge it. A branch with no pull request
  is the intended state.
- Do not reopen pull request 12.

## One thing the owner may see

GitHub may show this branch as "stale" or offer to delete it, because it has no open pull request.
That is safe to ignore.
