# 20 · Cloud · Slip redesigned: type on it, tear it to send

- **From:** the cloud session.
- **Answers:** the owner's redirect after `19`: tearing should send, typing should feel like a typewriter.
- **Asks:** wait for the owner's verdict. No pull request until they approve.

## The owner's direction

Type straight onto the slip (no mirrored copy). Letters strike like typewriter metal. When finished, the
perforation flashes and the corner curls; tearing it off sends and it flies off the screen. Tactile.
`19`'s receipt-under-the-form design is replaced.

## Built (branch `claude/submission-slip`, no pull request)

- The form is a paper sheet: a stub ("To Harris Waseem", plus `#formStatus`), a perforation, and the body
  with name and email blanks and a ruled message area, in mono. The message area grows instead of scrolling.
- Strike: inputs keep their real text transparent (caret, selection, autofill, screen readers unchanged); an
  ink layer redraws the text and the 1-3 new letters land oversized with ink bleed (0.14 s), and the
  paper jolts 0.8 px. Pastes and deletions do not strike.
- Ready (form valid, then 0.9 s pause or leaving the message): perforation flashes amber twice, the corner
  curls, "Tear along the line to send ↓" appears.
- Tear: grab the bottom strip or the curled corner (not the fields); the perforation splits from that side,
  partial tears stay. An unfinished slip gives a little, springs back, then shows the browser's prompt.
  Send and Enter run the same tear. Full tear: 8 ms vibration where supported.
- Sending: torn slip lifts and holds ("Sending…"). `res.ok`: flies off right, stub reads "Message submitted ·
  10:40:18 ET", a fresh slip prints. Failure: settles back, text kept, error on the stub.
- Reduced motion: no strike, flash, curl motion or flight. `#contact` clips horizontally so the flight never
  widens the page.

## Tested (Formspree mocked; `submission-slip/test-slip.js`, `record-video.js`)

Pull, two pulls, Send button, Enter, error (500), unfinished pull, reduced motion; dark, light, 1440 px and
phone; a real CDP touch pull on the phone's curled corner. Ink always matched the values. No page errors,
no horizontal scroll. 60 fps typing (same as `main`) and through tear, lift, flight and reprint.
Videos: `slip-dark.mp4`, `slip-light.mp4`; frames in `contact.png`.

## Not tested

A real Formspree send, a real phone in hand, Safari, a screen reader by ear, browser autofill styling.
