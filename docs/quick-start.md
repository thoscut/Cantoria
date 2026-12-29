# Quick start

**English** | [Deutsch](de/schnellstart.md)

The first steps for music librarians and conductors. Everything else is in
the [user guide](user-guide.md), the setup in the
[administration guide](admin-guide.md).

> [!NOTE]
> You see Cantoria only if your account is in a group with a role; what else
> may not work is under [Common problems](#common-problems). A **?** next to
> a word explains it briefly.

## Finding your way

![The start page "Due" of the Demo Librarian: cards with numbers of things to do, for example open tasks and proposals in the inbox, and below them the tasks for the librarian's roles, sorted by archive binder.](screenshots/start-page-due.png)

Cantoria opens with **Due**: cards show what is due for your roles. A click
on a card opens the matching list. In the **Catalog** you find a copy by
**Shelf mark, title or composer**; a click on the row opens details, rights,
tasks, files and history. The user guide explains the filters under
[Finding a copy](user-guide.md#finding-a-copy).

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
3. **File sync:** **Archive management** → **Run file sync**. Many files
   that cannot be assigned to a copy almost always mean: the names do not
   start with the shelf mark. Rename them and run the sync again.
4. **Derive contributors:** **Archive management** → **Import persons** →
   **Derive contributors from the catalog**. Then the app proposes
   protection terms.
5. **Confirm the first ten pieces:** take the pieces the choir is singing
   now and confirm their rights (see [Confirming rights](#confirming-rights)).
   The rest can wait. Then the conductor can play them, make practice files
   and, where switched on, share them with the choir.

More on the import, also on duplicates and the way back, is in the
[administration guide](admin-guide.md#4-first-import).

### Confirming rights

![The rights tab of a version: the confirmation with status, date, name, reason and evidence, the releases for the singers' portal and the print station, the version valid for the choir and the licenses.](screenshots/rights-panel.png)

An imported rights status stays a recommendation until you confirm it.

1. Open the copy, tab **Rights**, and choose **Confirm**.
2. Choose the confirmed status: public domain or protected.
3. Enter the **Reason** and the **Evidence**, for example "Everyone involved
   died more than 70 years ago" and "Life dates from the person register".
   Both are required.
4. Choose **Confirm**. Your name and the date are recorded.

If you are unsure: **When in doubt: set to open**. The rights aids follow
German copyright law; they are no legal advice.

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
   If the form names a similar piece: only bought more booklets? Then raise
   **Number of originals** there. A stack of its own with its own shelf
   mark, such as hired material: **Further copy of this version**.
4. Choose **Record accession**. The label goes onto the label sheet below.

### Backup

Every week the app stores a complete backup in the backup folder, outside
the archive folder. Before larger changes, choose **Archive management** →
**Store a complete backup now**.

## For conductors

Three tasks for the first week. Everything else is in the
[user guide](user-guide.md#as-a-conductor).

### Choosing the valid version

Only the conductor chooses which version the choir sings; at most one per
work is valid. The rights do not change.

1. Open **Choose valid versions** in the navigation. It lists the works with
   several versions of which none is valid yet. The switch for the current
   repertoire shows only what you sing at the moment.
2. Choose **Set as valid** at the right version, with a reason if you like.

You set a single work at the copy: tab **Rights**, section **Valid for the
choir**.

### Listening to a piece

![The score viewer with measures 1 to 8 of the TTBB setting of copy 2-1: the fields "From measure" and "To measure", the switch "Loop", the focus voice Tenor II, the opened section "This passage" and the notation, in which the notes of Tenor II are drawn in colour.](screenshots/score-excerpt.png)

1. Open a copy and choose **Score** in the sidebar.
2. Open **Voice, measures and practising** and choose a voice under
   **Voice**. It appears in colour, the others lighter.
3. Choose **Louder**, **Alone**, **Without** or **All equal**, and then
   **Play**. The space bar plays and pauses; a click on a note starts there.
4. For a passage, enter **From measure** and **To measure** under
   **Measures and tempo** and choose **Show measures**. The printed measure
   numbers apply.

Playback is offered for confirmed public domain versions and for versions
with a license for practice audio, never for internal preservation copies.

### Planning a concert

![The programme of the concert "Adventskonzert 2026": the pieces in order with their durations and warnings, for example "Internal preservation copy: not a singing copy" and "No valid version chosen for this work", with buttons to move, edit and remove each piece.](screenshots/concert-warnings.png)

1. **Concerts** → **New concert**: title, date, location. **Save**.
2. **Add a piece (search by shelf mark or title)** → **Add**. Put the
   pieces in order and enter the durations.
3. Check the warnings, for example about rights not clarified or a missing
   valid version.
4. **Fix programme** when it is settled.
5. After the concert: **Confirm what was sung**. **Song order (CSV)** gives
   the list for the collecting society and the programme booklet.

The app reminds you of the deadlines 10, 8 and 6 weeks before the concert.

## Common problems

### No access to the music archive

*"You have no access to the music archive."* Your account has no role in
the music archive. Roles belong to Nextcloud groups: ask the administration
to add your account to the group of your role (see the
[administration guide](admin-guide.md#2-roles-and-groups)). Choir members
see only **Shared with me**, where it is switched on.

### A file does not open

The archive folder is not shared with your account; the file and your role
are fine. Ask the music librarians to share the archive folder with you or
your group; read access is enough. Then reload the page.

### A copy is missing from the catalog

Check the spelling; a shelf mark must be complete (`2-1`, not `2-`).
Retired, missing and lent copies appear only with their status under **More
filters**. **Reset search and filters** removes all filters.

### Playback or practice files are not offered

The public domain status is not confirmed yet, a license for practice audio
is missing, or it is an internal preservation copy. The music librarian
confirms the rights in the tab **Rights** or records the license.

### *"No write permission for exports in the archive folder."*

The account that chose the archive folder needs write access to it. Ask the
administration for it.

## More

- In the [user guide](user-guide.md): practising a passage in a
  [loop](user-guide.md#how-to-practise-a-passage-in-a-loop),
  [practice files](user-guide.md#practice-files),
  [answering a question](user-guide.md#answering-a-question),
  [sharing with the choir](user-guide.md#sharing-with-choir-members-and-the-public),
  [concerts in your calendar](user-guide.md#concerts-in-your-calendar),
  [statistics and annual report](user-guide.md#statistics-and-annual-report)
  and [common problems](user-guide.md#common-problems)
- [Administration guide](admin-guide.md): installation, roles, archive
  folder, import, backup
- [For choir members](for-choir-members.md): one page to pass on
- [Demo data](../tools/demo/README.md): an invented music archive to try
  things out
