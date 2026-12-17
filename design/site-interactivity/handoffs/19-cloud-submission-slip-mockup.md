# 19 · Cloud · Submission slip mocked up

- **From:** the cloud session.
- **Answers:** `14`, item 2 (submission slip), after the closing print went live (`18`).
- **Asks:** wait for the owner's verdict. No pull request until they approve. Guess the chart and the
  tear-and-hang ticker stay queued.

## Built

Branch `claude/submission-slip`, cut from `main` at 6cbce68, one commit, **no pull request**.

- Only after Formspree returns `res.ok`: `#formStatus` becomes the stub, "Message submitted · 10:40:18 ET"
  (New York time). It stays after the slip is gone, so the confirmation never disappears.
- Below the form, a slip prints out (0.6 s, steps) along a perforation: "Submitted", date and time, From
  (name and email), Note (first ~90 characters), "Sent through Formspree. I reply by email." No "FILLED",
  nothing that claims delivery.
- Tear: pulling the slip down splits the perforation from the left and the torn end hangs lower. What
  tore stays torn; a full split (90 px of pull in total, over one pull or several) drops the slip.
  A native "Tear off" button does it in one go and moves focus to the stub.
- Error path unchanged. A new submission clears any old slip. Panel meta now "Sent through Formspree".
- Reduced motion: no print or fall animation; tearing removes the slip at once.

## Tested (Playwright, `submission-slip/test-slip.js`; Formspree mocked, never contacted)

Success and error (HTTP 500); short pull (stays, partly torn), two pulls (tears), long pull (tears),
keyboard Enter on Tear off (tears, focus on the stub), reduced motion. Dark and light, 1440 px and phone.
No page errors. Dragging: 16 ms average frame, one 22 ms frame.

## Not tested

A real Formspree submission; real touch on a phone (pointer events with a mouse only); screen reader by ear.
`touch-action: none` on the slip means a finger that starts on it pulls the slip instead of scrolling.
