<!--
  - SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Device check

**English** | [Deutsch](de/geraete-pruefung.md)

A checklist to print, for testing Cantoria on real devices: one sheet per
device, about one hour. Anyone helpful can do it, for example a choir member
with an iPhone; you do not need to know the code.

New points for devices go here, not into the roadmap; at most 25 per part,
so merge or drop one for each new one. Change the German version too.

## Before you start

You need:

- a Nextcloud with Cantoria and the demo data
  ([tools/demo](../tools/demo/README.md)), reachable over https;
- an account with the role **Choir members** and one with the role
  **Conductor**;
- the modules **Links for choir members** and **Practising without a
  network** switched on, and a whole programme shared with the choir;
- headphones, and for a tablet a page-turn pedal if you have one.

Fill in the head of each sheet. Tick a point when it works as described.
When it does not, write the number of the point and what you saw in the
notes at the end, with a screenshot if you can. Then send the sheet to the
maintainer or open an issue.

| | |
|---|---|
| Device and system version | |
| Browser and version | |
| Nextcloud version | |
| Cantoria version | |
| Date | |
| Tested by | |

## Part 1: phone or tablet (iPhone, iPad, Android)

Do this part once with each device and browser, for example iPhone with
Safari, iPad with Safari, Android with Chrome, Android with Firefox.

**Shared with me**

- [ ] 1. Sign in as a choir member: **Shared with me** opens, and the
  programme shows its pieces in order.
- [ ] 2. Choose a piece: the notes appear; **All pieces** leads back to the
  list.
- [ ] 3. **Play**: you hear sound after the first tap, also with the
  silent switch off.
- [ ] 4. **Voice, measures and practising**: choose your voice, then **Alone**
  and **Without**; you hear the difference.
- [ ] 5. Enter measures, **Show measures**, **Loop**: the passage plays again
  and again; the **Count-in** clicks one bar first.
- [ ] 6. A tap on a note starts the playback there.
- [ ] 7. **Read the lyrics along**, tap a word: the playback starts there;
  moving the text with a finger does not make it jump.
- [ ] 8. **More for practising** → **Show my pitch**: the browser asks for
  the microphone, and the line follows your singing.
- [ ] 9. **Record myself**, stop, listen: the recording plays back; with
  headphones the accompaniment is not in it.
- [ ] 10. **Save recording**: the file is then in "Files" (iPhone, iPad) or
  "Downloads" (Android).
- [ ] 11. Do not save a recording and tap **Record again**: the app asks
  first.
- [ ] 12. **Show the scan (PDF)** opens the scan inside the page and can be
  closed again.
- [ ] 13. Turn the device to landscape and back: the notes and the bar stay
  usable, nothing is cut off.

**Without a network**

- [ ] 14. iPhone and iPad only: add the page to the home screen first and
  open it from there; the page says why before the first piece.
- [ ] 15. Switch on **Available without a network** for two pieces, one of
  them with the scan; the progress and the space used are shown.
- [ ] 16. Switch on flight mode and open the page from the bookmark or the
  home screen: the two pieces open, play and loop.
- [ ] 17. Without a network, **Practice file** says that it needs a network
  instead of failing.
- [ ] 18. Switch the network on again and reload: the note about the
  pieces from the device goes away.
- [ ] 19. **Delete everything on this device**: it asks first, then the
  pieces, passages and settings are gone.
- [ ] 20. Keep a piece again, sign out of Nextcloud, open the page again
  without a network: the piece is gone (on Chrome and Android at the latest
  after opening Cantoria once more).

**Stage view and concert folder**

- [ ] 21. **Stage view** fills the screen, the notes start at the top, not
  under the bar; **Leave the stage view** ends it.
- [ ] 22. With a pedal (or Page Down and Page Up): the score turns by one
  system, also right after switching to the next piece.
- [ ] 23. As conductor, open the concert folder and add it to the home
  screen: the symbol opens the concert folder, not the archive.
- [ ] 24. The back gesture (swipe or back button) leads to the list, not out
  of the page.

**Portable catalog**

- [ ] 25. Open the portable catalog (HTML file or package) on the device:
  search and the list work; the scores of the package open without a
  network.

## Part 2: computer with keyboard and screen reader

Do this part with Firefox, and once with a screen reader (NVDA on Windows,
VoiceOver on a Mac).

- [ ] 1. As music librarian, open the catalog and a copy using only the
  keyboard: the focus is always visible and never hidden under a sticky bar.
- [ ] 2. The screen reader reads the rights badge with its text, not only
  a colour.
- [ ] 3. In the score view, the screen reader announces the measure while
  playing and reads the description of the piece.
- [ ] 4. Arrow keys left and right move by measure in the score; Space
  plays and pauses.
- [ ] 5. Escape closes the score view; in full screen, Escape ends the stage
  view.
- [ ] 6. A dialog (for example **Confirm** on the rights tab) keeps the focus
  inside and returns it to the button afterwards.
- [ ] 7. Windows high-contrast mode (or forced colours in Firefox): the
  chosen item in lists and the focus are visible.
- [ ] 8. Zoom the browser to 200 %: nothing overlaps, no text is cut off.
- [ ] 9. As choir member, **Shared with me** with the keyboard only: choose
  a piece, set the voice, play.
- [ ] 10. The screen reader reads **New** as part of the name of a new
  piece.
- [ ] 11. **Show the scan (PDF)** opens inside the page, also in Firefox.
- [ ] 12. Both address forms work: `…/index.php/apps/cantoria` and
  `…/apps/cantoria` (also for **Available without a network**).

## Part 3: server (once per instance, by the administration)

- [ ] 1. The portable catalog package is served by nginx with a large
  archive, and the pages load.
- [ ] 2. The background job for score figures runs through cron, also for a
  group folder and for external storage as archive folder.
- [ ] 3. The explanation of the roles in the settings matches what each
  role can really do in the app.
- [ ] 4. With a choir member account: a module that plays regardless of
  the rights (where switched on) behaves as its description says.
- [ ] 5. The privacy note of the instance mentions what the access log of
  the web server keeps.

## Notes

| Part and point | What you expected | What happened |
|---|---|---|
| | | |
| | | |
| | | |
| | | |
