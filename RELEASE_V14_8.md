# MS31 V14.8 – Release candidate

## Verified baseline
Run 47302506611: Chromium and WebKit passed at 320, 390, 768 and 1280 px, including offline use, backup v16 and adaptive learning. Subsequent changes require fresh CI.

On branch head `79da6b7`, GitHub run 47304747670 passed Chromium; its WebKit smoke step failed after the performance step passed. The previous unregister/reload test reproduced a WebKit offline navigation error locally. The regression now installs a legacy worker, updates its script at the same URL, waits for takeover, checks cache cleanup and compares stored data before and after the update and offline reload. Manual refresh no longer unregisters the worker or deletes its cache.

The versioned offline shell is populated during worker installation. Bump `CACHE` in `sw.js` whenever changing shipped offline assets so already installed apps receive the new shell. Older backups restore included data but retain newer learning areas absent from their format; current v16 backups still explicitly replace the stored data after confirmation.

An installed version with a cached shell falls back after 2.5 seconds if the network does not respond. First-time launches without a cached shell still wait for the network. The browser test stalls the server for nine seconds and requires the cached app to display in less than 6.5 seconds with its learning history intact.

Local startup benchmark (seven samples each, 390/768 px, local server, no service worker): Chromium load medians 14.8/14.1 ms versus 15.0/13.8 ms on the historical baseline; WebKit 46/44 ms versus 88/84 ms. These are local comparisons, not physical-device timings. The browser matrix also exercises Hockey English, U13 situations, adaptive review, the calendar-week comparison and recommendation navigation.

## Device acceptance (not yet performed)
- iPhone and iPad: open Safari, add to Home Screen, launch standalone.
- Export backup before updating an existing installation. Confirm learning history remains intact after update.
- Use a separate test installation with an existing learning history. Keep the published old page open through worker takeover, then compare an immediate switch to airplane mode after tapping its update button with a second run after reopening once online. Start from the Home Screen, verify the existing history and open the daily mission. Restore the exported v16 file in a separate clean installation.
- Known legacy interruption window: the button on the previously published page unregisters the worker and deletes its offline cache. Cutting the connection before reinstallation completes failed a fresh offline launch in both browser engines locally. Stay online for the first reopen after upgrading from that page. CI checks the actual published page with and without an online reopen, but waits for a complete offline cache after using the legacy button. Set `MS31_INTERRUPT_LEGACY_UPDATE=1` to probe the early disconnect separately.
- Play English flashcards and listening exercises at each speed; verify audible North American voice, replay and rapid taps.
- Complete daily mission, open recommendation, check weekly progress and reload.
- Enable airplane mode after first online launch; reopen and complete a quiz.
- Export and restore backup v16; check tactical and vocabulary history.
- Confirm no horizontal overflow in portrait and landscape.

## Release gate
Latest commit must pass both CI jobs; device checks and qualified coaching content review must be recorded before merging PR #2. Existing production remains unchanged until merge.
