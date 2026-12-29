# Quick start

**English** | [Deutsch](de/schnellstart.md)

This short guide shows music librarians and conductors their first steps in
Cantoria. The [user guide](user-guide.md) describes everything in detail, the
[administration guide](admin-guide.md) the setup.

> [!NOTE]
> You see Cantoria only if your account is in a group with a role. The
> administration assigns the roles to groups. The German interface comes in
> the informal and the formal form of address; you choose it with the
> language in your personal Nextcloud settings.

The words the app uses in a fixed sense (work, version, copy, shelf mark,
rights status, release, valid version, internal preservation copy) are
explained in the user guide under [Terms](user-guide.md#terms). In the app,
a small **?** next to the word opens a short explanation.

> [!TIP]
> The app opens files only with the rights of your own account. If it says
> *"The file lies in a folder that is not shared with your account"*, ask
> the music librarians to share the archive folder with you or your group;
> read access is enough.

**Contents**

- [Finding your way](#finding-your-way)
- [For music librarians](#for-music-librarians)
- [For conductors](#for-conductors)
- [Common problems](#common-problems)
- [More](#more)

## Finding your way

### Start page "Due"

![The start page "Due" of the Demo Librarian: cards with numbers of things to do, for example open tasks and proposals in the inbox, and below them the tasks for the librarian's roles, sorted by archive binder.](screenshots/start-page-due.png)

Cantoria opens with **Due**: cards show what is due for your roles, for
example open tasks, proposals in the inbox or versions whose public domain
status needs confirming. A click on a card opens the matching list. Below
them are the concert deadlines and the tasks for your roles, sorted by
archive binder.

### Catalog

![The catalog of the demo archive with the status filter "Active" (20 of 23 copies): shelf mark, title, composer, rights status with a symbol, repertoire and number of files per row; on the left the search field and the filters for binder, rights status, repertoire and status.](screenshots/catalog.png)

1. Open **Catalog**.
2. Type a shelf mark such as `2-1` or a word from the title or the composer
   into **Shelf mark, title or composer**.
3. Narrow the list with **Rights status** or **Repertoire**. The other
   filters, for example **Archive binder**, **With MusicXML** or **No version
   valid for the choir**, open with **More filters**. The app remembers
   whether they are open; when filters are active there, the button shows
   how many.
4. Click a row. The sidebar shows the tabs **Details**, **Rights**,
   **Tasks**, **Files** (each file with its folder and a symbol for its
   kind) and **History** (the log of all changes).

The rights badge always shows text and a symbol: "public domain", "public
domain (recommendation, unconfirmed)", "protected", "open" or "Internal
preservation copy – do not share". A **?** next to a term explains it
briefly (see [Terms](user-guide.md#terms)).

## For music librarians

### Your first week

This is how your existing catalog gets into the app. Plan a few evenings;
none of it changes or deletes a file.

1. **Import the list:** at the bottom of the navigation, **Archive
   management** → **Import catalog**. Download the **Template (CSV)** or
   **Template (ODS)** there, copy your list into it and choose it with
   **Choose file …**. The app does a dry run first and stores nothing yet.
   Only when the report is right, choose **Import now**. Without a list,
   start with [Recording an accession](#recording-an-accession).
2. **Check the file names:** every file in the archive folder must start
   with the shelf mark of its copy, for example `5-12 Evening song.pdf` for
   copy 12 in binder 5. Rename a file without a shelf mark at the start, or
   link it on its own: open the copy, tab **Files**, **Link a file …**.
3. **File sync:** **Archive management** → **Run file sync**. The report
   counts the files it could not link to a copy and the copies without a
   file. Many files that could not be assigned almost always mean: the
   names do not start with the shelf mark. That is no fault of the app;
   rename them and run the sync again.
4. **Confirm the first ten pieces:** take the pieces the choir is singing
   now and confirm their rights (see [Confirming rights](#confirming-rights)).
   The rest can wait.
5. **What comes next:** for confirmed pieces the conductor can play the
   score, make practice files and, where switched on, share with the choir.
   From now on the start page **Due** shows you what is next.

More on the import is in the
[administration guide](admin-guide.md#4-first-import).

### Confirming rights

![The rights tab of a version: the confirmation with status, date, name, reason and evidence, the releases for the singers' portal and the print station, the version valid for the choir and the licenses.](screenshots/rights-panel.png)

An imported rights status stays a recommendation until you confirm it.

1. Open the copy, tab **Rights**, and choose **Confirm**.
2. Choose the confirmed status: public domain or protected.
3. Enter the **Reason** and the **Evidence**, for example "Everyone involved
   died more than 70 years ago" and "Life dates from the person register".
   Both are required.
4. Before you save, the dialog says what becomes possible; for
   "protected", that releases then need a valid license.
5. Choose **Confirm**. Your name and the date are recorded.

If you are unsure: **When in doubt: set to open**.

> [!NOTE]
> The rights aids follow German copyright law. They support your decision
> but are no legal advice.

### Applying answers

1. The card **Answered tasks to apply** leads to the answers.
2. Correct the catalog or the file if needed.
3. At the task choose **Close**, then **Applied** or **Discarded**, and then
   **Close the task**.

### Recording an accession

1. Open **New accession** and there **Record a new piece**.
2. Choose the **Archive binder**. The app suggests the next free number;
   numbers are never given again.
3. Enter title, composer, title source, date of accession and provenance.
   If the catalog already has a piece with the same or a similar title by
   the same composer, the form names it, so that you can check for a
   duplicate before you record.
4. Choose **Record accession**. The label goes onto the label sheet below.

### Backup

Every week the app stores a complete backup in the backup folder, outside
the archive folder. Before larger changes, choose **Archive management** at
the bottom of the navigation and there **Store a complete backup now**.

## For conductors

### Choosing the valid version

Only the conductor chooses which version the choir sings. At most one
version per work is valid. The rights do not change.

**Several works at once:** open **Choose valid versions** in the navigation
(for conductors only, and only while the module "Valid version" is switched
on). It lists the works with several versions of which none is valid for
the choir yet, each version with its copies (shelf marks), their kind and
the rights status. The switch for the current repertoire shows only the
pieces you sing at the moment. Enter a reason if you like and choose **Set
as valid** at the right version, directly in the list.

**A single work:**

1. Open a copy of that version, tab **Rights**, section **Valid for the
   choir**.
2. Choose **Set as valid for the choir**, optionally with a reason, and then
   **Set as valid**.

The card **Current repertoire: no valid version chosen** on the start page
opens the catalog with the matching filter.

### Viewing and hearing the score

![The score viewer with measures 1 to 8 of the TTBB setting of copy 2-1: the fields "From measure" and "To measure", the switch "Loop", the focus voice Tenor II, the opened section "This passage" and the notation, in which the notes of Tenor II are drawn in colour.](screenshots/score-excerpt.png)

1. Choose **Score** in the sidebar.
2. Open **Voice, measures and practising**. Under **Measures and tempo**,
   enter **From measure** and **To measure** and choose **Show measures**.
   The printed measure numbers apply; the pickup is measure 0.
3. Under **My voice**, choose the **Focus voice**. It appears in colour with
   bolder note heads, the other voices lighter.
4. Under **Voices during playback** choose **All equal**, **Focus voice
   louder**, **Focus voice only** or **Without focus voice**, and then
   **Play**. The space bar plays and pauses. **Measures and tempo** also
   holds the tempo, the count-in and the switches for repeats and scrolling
   along; **More for practising** opens the tools for practising (starting
   tones, metronome, transposing, mixer, lyrics, pitch, recording yourself).
5. Under **This passage** you copy a text reference, create an internal
   link or add a query about the measures shown.

Playback is offered for public domain versions and for versions with a
license for practice audio, never for internal preservation copies.

#### Practising a passage in a loop

1. Under **Voice, measures and practising**, enter the passage in **From
   measure** and **To measure**.
2. Switch on **Loop** below them. The passage is shown and played again
   and again until you choose **Pause** or **Stop**.
3. The **Count-in** is 1 bar at first; you can choose **Off** or **2 bars**.
   Your browser remembers the choice.

A click on a note starts the playback there. With the keyboard, the left
and right arrow keys move to the previous or next measure in the score, and
the space bar plays.

### Making practice files

![The dialog "Practice files": measures, tempo, repeats and length taken from the score view, the choice between one file and a ZIP archive with every voice and a tutti, the voice, the format WAV or MIDI, the file name and the estimated size.](screenshots/practice-audio-dialog.png)

1. Set measures, tempo and repeats in the score view under **Voice,
   measures and practising**.
2. Choose **Practice files …**.
3. Choose **One file** or **Every voice and a tutti (ZIP)** and the format
   **WAV (audio)** or **MIDI (one track per voice)**.
4. Choose **Make file** or **Make ZIP archive**. The browser puts the result
   into your downloads.

> [!IMPORTANT]
> Practice files are offered only for confirmed public domain versions and
> for versions with a valid license for practice audio, never for internal
> preservation copies. Each output is in the log of the version (tab
> **History**). You upload the files to the choir system yourself; the app
> passes nothing on to choir members.

### Answering a query

![The tab "Queries" of copy 2-1 with an open question to the conductor about measures 5 to 8 of Tenor II, and below it an internal link to the same place.](screenshots/task-question.png)

1. Open the query from the start page, from **Tasks** or from the
   notification.
2. **Show in the score** shows you the passage.
3. Choose **Answer**, write your answer and choose **Save answer**.

The music librarian then applies the answer to the catalog.

### Planning a concert

![The programme of the concert "Adventskonzert 2026": the pieces in order with their durations and warnings, for example "Internal preservation copy: not a singing copy" and "No valid version chosen for this work", with buttons to move, edit and remove each piece.](screenshots/concert-warnings.png)

1. **Concerts** → **New concert**: title, date, optionally start and end,
   location. **Save**.
2. **Add a piece (search by shelf mark or title)** → **Add**. Put the
   pieces in order and enter the durations.
3. Check the warnings: preservation copy, rights not clarified, no valid
   version or another one, protected without a license.
4. **Fix programme** when it is settled.
5. After the concert: **Confirm what was sung** and tick the pieces that
   were not sung. **Song order (CSV)** gives the list for the collecting
   society and the programme booklet.

The app reminds you of the deadlines 10, 8 and 6 weeks before the concert.
**New programme with these pieces …** starts the next concert from this
one, and **Songbook (PDF) …** puts the scans of the pieces whose rights allow
it into one PDF to print, with cover, contents and page numbers.

### Calendar, dashboard and files

- **Add to my calendar** puts a concert into one of your Nextcloud
  calendars, **Calendar file (.ics)** downloads it for any calendar program.
  With **With the preparation deadlines (10, 8 and 6 weeks before)** the
  deadlines come along as all-day entries.
- The widget **Cantoria – due** shows the same as the start page "Due" in
  the Nextcloud dashboard, with links into Cantoria: each entry with a short
  title, details in the second line and a symbol for concert, card or task.
- In the **Files** app, a click on a MusicXML file in the archive folder
  opens the score view of its copy. For scans and other files, **Open in
  Cantoria** is in the actions menu.

## Common problems

### No access to the music archive

*"You have no access to the music archive."* Your account has no role in
the music archive; the app or the page "No access yet" tells you so. Roles
belong to Nextcloud groups. Ask the administration to add your account to
the group of your role (see the
[administration guide](admin-guide.md#2-roles-and-groups)). Choir members
see only **Shared with me**, and only when it is switched on.

### A file does not open

The archive folder is not shared with your account; the file and your role
are fine. Ask the music librarians to share the archive folder with you or
your group; read access is enough. Then reload the page.

### A copy is missing from the catalog

Check the spelling; a shelf mark must be complete (`2-1`, not `2-`). Look
whether a filter is still active under **More filters**, for example the
status: retired, missing and lent copies appear only with their status or
with **All statuses**. **Reset search and filters** removes all filters.

### Playback or practice files are not offered

The public domain status is not confirmed yet, a license for practice audio
is missing, or it is an internal preservation copy. The music librarian
confirms the rights in the tab **Rights** or records the license.

### *"No write permission for exports in the archive folder."*

The account that chose the archive folder needs write access to it. Ask the
administration for it.

## More

- **Statistics** shows holdings, rights, repertoire and upkeep in figures;
  the **Annual report** sums up a year for the board and the general
  meeting.
- [User guide](user-guide.md): all functions, ordered by roles and tasks,
  with the section [Common problems](user-guide.md#common-problems)
- [Administration guide](admin-guide.md): installation, roles, archive
  folder, import, backup
- [Demo data](../tools/demo/README.md): an invented music archive to try
  things out
