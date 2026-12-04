# Product: Un1que

Un1que detects costume clashes at parties. An organizer creates a party and
shares a code. Guests join with that code, describe their costume, and the
backend tells each guest whether their costume is `unique`, `similar`, or a
`clash`. It never reveals what other guests are wearing.

## Core flow

1. Create: the organizer creates a party and becomes its first attendee. The
   party gets a code in `XXXX-XXXX` form.
2. Join: a guest enters the code and their name.
3. Check: the guest submits a costume and gets a uniqueness result. Guests poll
   the party and are told when the organizer finishes it.
4. Finish: the organizer ends the party, which hard-deletes the party and all
   of its attendees.

## Product principles

- Privacy first: a guest only ever learns their own result, never another
  guest's costume.
- No accounts: a party code and a name are enough to take part.
- The landing page has a playful Halloween theme (purple and orange palette,
  blackletter headings, cursor-following eyes in the banner). Keep new UI
  consistent with it.
