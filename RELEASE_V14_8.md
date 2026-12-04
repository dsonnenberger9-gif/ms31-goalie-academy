# MS31 V14.8 – Release candidate

## Verified baseline
Run 47302506611: Chromium and WebKit passed at 320, 390, 768 and 1280 px, including offline use, backup v16 and adaptive learning. Subsequent changes require fresh CI.

## Device acceptance (not yet performed)
- iPhone and iPad: open Safari, add to Home Screen, launch standalone.
- Export backup before updating an existing installation. Confirm learning history remains intact after update.
- Play English flashcards and listening exercises at each speed; verify audible North American voice, replay and rapid taps.
- Complete daily mission, open recommendation, check weekly progress and reload.
- Enable airplane mode after first online launch; reopen and complete a quiz.
- Export and restore backup v16; check tactical and vocabulary history.
- Confirm no horizontal overflow in portrait and landscape.

## Release gate
Latest commit must pass both CI jobs; device checks and qualified coaching content review must be recorded before merging PR #2. Existing production remains unchanged until merge.
