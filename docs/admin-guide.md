# Administration guide

**English** | [Deutsch](de/administrationshandbuch.md)

This guide is for Nextcloud administrators who install and set up the
Cantoria app, and for the music librarians who take it over afterwards.
Daily work with the app is described in the [user guide](user-guide.md).

**Contents**

- [Setting up in six steps](#setting-up-in-six-steps) – the short way
1. [Installation](#1-installation)
2. [Roles and groups](#2-roles-and-groups) – the settings page, giving it to a group
3. [Archive folder](#3-archive-folder) – sharing it, the access check
4. [First import](#4-first-import)
5. [Backups and restore](#5-backups-and-restore)
6. [Notifications](#6-notifications)
7. [Dashboard widget, calendar and Files app](#7-dashboard-widget-calendar-and-files-app)
8. [Security settings of the instance](#8-security-settings-of-the-instance)
9. [Managed hosting](#9-managed-hosting)
10. [Data protection](#10-data-protection)
11. [Accessibility](#11-accessibility)
12. [Modules and presets](#12-modules-and-presets)
13. [Agents and the API](#13-agents-and-the-api)
14. [Sharing with choir members and the public](#14-sharing-with-choir-members-and-the-public)
15. [Folder book: retention period](#15-folder-book-retention-period)
16. [Mirror folder for the print station](#16-mirror-folder-for-the-print-station)
- [Common problems](#common-problems) – a message, its cause and what to do

## Setting up in six steps

After the [installation](#1-installation), open **Administration →
Cantoria**. The list **Setting up** at the top of the page shows these six
steps, each as *done*, *missing* or *problem*, with a link to the place where
it is done.

On a new instance (no archive folder, no functions chosen, no copies) the
page opens the **guided setup** by itself: a dialog that goes through the
setup one page at a time. After a welcome come five steps: archive folder,
functions, roles and groups, the access check (it runs by itself), and one
page for import and file sync, which happen in the app. An overview closes
it. The steps use the same forms as the page; while the dialog is open, the
page shows only the list **Setting up**.

- **Continue** saves what you entered on a page (**Save and continue**) and
  stays there when saving fails. On the page of the functions it keeps them
  as they are shown, which makes that step done.
- Going back, jumping to another page or closing asks first when something
  is not saved.
- Every step can be skipped. **Later** closes the dialog, and the browser
  remembers it.
- **Set up step by step** at the top of the page opens it again at any time,
  on the first step that is not done; for administrators the empty app links
  to it, too.

1. **Archive folder** – choose the folder with the score files
   ([section 3](#3-archive-folder)). Right after choosing, before you save,
   the page shows which accounts of the role groups cannot open it.
2. **Functions for your choir** – under **What should Cantoria do for your
   choir?** in the section **Functions and modules**, choose what you use the
   app for: keeping the archive in order, planning concerts, practising for
   the singers or public pages
   ([What should Cantoria do for your choir?](#what-should-cantoria-do-for-your-choir)).
   The step is done once the administration has chosen something here or
   changed a switch. It comes before the roles, because it decides which
   roles need a group.
3. **Roles and groups** – give each role its groups
   ([section 2](#2-roles-and-groups)). The step checks the roles the chosen
   functions need: always the catalog role (music librarians), with the
   concert folder also the conductor, and with the sharing with choir members
   also the role "Choir members"; without a group for it nobody sees what is
   shared. Before you save, the page lists which groups get or lose a role.
4. **Access to the archive folder** – share the folder with the groups of the
   roles (reading is enough) and **Check access** until nobody is listed
   ([Sharing the archive folder](#sharing-the-archive-folder)).
5. **Import the catalog** – a music librarian, in the app: **Archive
   management → Import catalog**, a dry run first
   ([section 4](#4-first-import)). A choir without a catalog file starts with
   the first **New accession** instead.
6. **File sync** – a music librarian, in the app: **Archive management →
   Run file sync**; it links the files of the archive folder to the copies.

Steps 1 to 4 can also be done by a group you give the settings page
([Giving the settings to a group](#giving-the-settings-to-a-group)); only
admins switch on what opens the archive to choir members, the public or
tools. Steps 5 and 6 need the catalog role. To try the app first, use the
[demo data](../tools/demo/README.md).

## 1. Installation

### Requirements

- Nextcloud 33–35 and PHP 8.2 or newer.
- MySQL, MariaDB or PostgreSQL as Nextcloud's database. The CI tests the
  app with MariaDB 11.8 and PostgreSQL 17; Nextcloud All-in-One, which uses
  PostgreSQL, works. Nextcloud refuses to install the app on SQLite or
  Oracle, which are not tested.
- Recommended: the Notifications app and a working background job runner
  (system cron). Without cron, weekly backups, deadline reminders and checksum
  checks run only when the instance is used ("AJAX" mode) and may be late.
- For the calendar features: the **dav** app, which is part of Nextcloud.
  The Calendar app is only needed to look at the calendars.

### From the App Store

Coming to the app store; until then from the release archive (below). Once
listed: Apps → search "Cantoria" → **Download and enable**. This is the only
way on managed instances without shell access.

### From a release archive

1. Download `cantoria-<version>.tar.gz` from the
   [releases of the repository](https://github.com/thoscut/Cantoria/releases).
2. Unpack it into the `apps` folder of your Nextcloud, so that the app lies
   in `apps/cantoria`.
3. Enable it under Apps, or run `occ app:enable cantoria`.

### From the source code

The folder must be named after the app id, `cantoria`. Building needs
Node.js 24 and npm 11:

```sh
cd /path/to/nextcloud/apps
git clone https://github.com/thoscut/Cantoria.git cantoria
cd cantoria
npm ci
npm run build
occ app:enable cantoria
```

The app needs no Composer packages at runtime; `composer install` only
installs the development tools.

## 2. Roles and groups

Permissions are bound to **groups**, never to persons: a change of office is a
change of group membership.

1. Create the groups under Users, for example "Music librarians",
   "Conductor", "Board".
2. Open **Administration → Cantoria** (the section of the app in
   Nextcloud's administration settings). In the app, **Settings** at the
   bottom of the navigation leads there.
3. Under **Roles and groups**, choose the groups for each role. Before you
   save, the page lists which groups get or lose a role, and warns when the
   catalog role would have no group. **Save roles**.
4. Check access to the archive folder: new role holders need it, too
   ([section 3](#checking-who-can-open-the-archive-folder)).

![The section "Roles and groups" under Administration → Cantoria: each role with the groups assigned to it and a short description, for example "Music librarians" for the catalog role and "Choir members" for the role that sees only shared excerpts, and the button "Save roles".](screenshots/settings-roles.png)

The page **Administration → Cantoria** holds all settings of the app:
archive folder, roles and groups, access to the archive folder (see
[section 3](#3-archive-folder)), modules ([section 12](#12-modules-and-presets)),
repertoire and, for admins, the complete backup and restore
([section 5](#5-backups-and-restore)). How each person sees the app
(**Customize view**) stays in the app.

| Role (German interface) | Typical holder | May |
|---|---|---|
| Catalog (music librarian) – *Bestand (Archivverwaltung)* | the person who keeps the catalog | edit works, versions and rights; confirm rights; licenses and releases; imports, file sync, exports, backups and restore; accept proposals; close tasks; new accessions, persons, merges; everything operations may do with copies |
| Operations (music librarian) – *Betrieb (Archivverwaltung)* | the person who hands out the binders | status, kind and counts of copies; inventory |
| Conductor – *Chorleitung* | conductor and deputy | choose the valid version; key, scoring, language, duration and review of a transcription; answer questions; plan concerts and song lists |
| Proposals (tools) – *Vorschläge (Werkzeuge)* | transcription rounds, scripts | only propose changes, which a music librarian accepts; ask questions |
| Read only (board, auditors) – *Lesen (Vorstand, Revision)* | board, auditors | read everything including the audit log |
| Choir members (shared pieces and excerpts only) – *Chormitglieder (nur geteilte Stücke und Ausschnitte)* | the singers | no archive role: only the page "Shared with me" with the pieces and excerpts shared with choir members, and only while the module "Links for choir members" is on (see [section 14](#14-sharing-with-choir-members-and-the-public)) |

Concerts and song lists are planned by the conductor and the catalog role
together. Practice files are made by the catalog role and the conductor; only
these two may view internal preservation copies, and nobody plays them.

> [!IMPORTANT]
> Accounts without any role do not see the app; the server refuses every
> request. Admins without a role read the catalog, the lists and the
> programmes and change the settings. The proposals inbox and internal
> preservation copies stay closed to them, and they write catalog data only
> if they also hold a role. To do that, add yourself to a group with the role
> you need. To open scores and scans, their account needs access to the
> archive folder like everybody else ([section 3](#sharing-the-archive-folder)).

**Repertoire** in the same settings sets when a work counts as current
repertoire (sung within the last 3 years by default) and when as dormant
(within 10 years); earlier performances make it "earlier". The years are
counted back from the **reference year**: empty means the current year, so
the limits move on every New Year; a fixed year keeps them where they are.
A choir that defines "current" as "sung in 2023 or later" enters the
reference year 2026 with 3 years for "current" and changes the setting
only when it decides to.

### Giving the settings to a group

Admins can give the settings page to a group, for example to the archive
management, so that changing a setting does not need an admin:

1. **Administration → Administration privileges**.
2. At **Music archive**, add the group.

Members of that group then see **Administration → Cantoria** and may
change the roles and groups, the modules and the repertoire thresholds, and
run the access check. This gives them **no role**: they see the app only if
they hold a role as well. Some things stay with admins:

- giving a role to a group the person belongs to (they can arrange the roles
  of other groups);
- setting or changing the archive folder, because background jobs and
  backups run as the account that sets it;
- switching on the modules that open the archive to the outside: the
  interface for agents, links for choir members and the public, the public
  repertoire and the mirror folder of the print station (switching them off
  is allowed);
- complete backup and restore (also with the catalog role in the archive
  management of the app); the page does not show them to the group.

Every change of roles and groups and of the archive folder is in the audit
log, with the old and the new value.

> [!WARNING]
> Whoever may change the settings can still give a role to a group they do
> not belong to, and add themselves to that group if they may manage groups.
> Give the page only to people you would also entrust with the catalog
> role.

On self-hosted instances the roles can also be set with
`occ cantoria:setup <account> --role librarian=<group>,<group> --role conductor=<group> …`
(roles: `librarian`, `operations`, `conductor`, `contributor`, `reader`,
`member` for the choir members).

## 3. Archive folder

The archive folder holds the score files, for example one subfolder per
binder.

1. **Administration → Cantoria** → **Archive folder** → **Choose folder …**.
2. Choose the folder. Before you save, the page says what saving does and
   lists the accounts of the role groups that cannot open the chosen folder;
   share it with their groups (see below).
3. **Save archive folder**.

It should be a group folder or a share that every role holder can open in
their own Nextcloud. The app reads files through the account of the person
who uses it, so everybody only sees files they may see anyway. Background
jobs (weekly backup, checksums) read through the account that chose the
folder. The app never changes, moves or deletes files; it only writes into
its own subfolder `_cantoria-app`, for exports of the catalog, and into
the backup folder outside the archive folder (section 5). One exception
writes into the archive folder, only with its module: a small correction
of a MusicXML file (module "Small corrections") is saved as a new file next
to the old one, which stays unchanged. The folders for the print station
and the choir system (sections 16 and 17) lie outside the archive folder.
Everyone who can open the archive folder can read `_cantoria-app`, so its exports contain no
accounts and no internal preservation copies. Only an
administrator sets or changes the archive folder: background jobs and
backups run as the account that set it.
The one exception is a small correction of a MusicXML in the score view
(module "Small corrections"): the app saves it as a **new file**
next to the old one, with the Nextcloud permissions of the person who
corrects (for example `5-01_Title (korrigiert 2026-10-22).mxl`); the old file
stays unchanged. Without write permission in that folder the app says so and
saves nothing. The mirror folder for the print station (section 16) is the
other exception: the app writes into a target folder of its own, never into
the archive folder.

File names start with the shelf mark: `5-01_Title_Composer.pdf` belongs to
copy 5-1 (leading zeros do not matter). Folders whose name starts with `_` or
`.` are skipped. A file whose name does not fit can be linked to a copy by
hand; such a link stays. A file with a shelf mark whose name ends with
`bericht.json` (for example `5-01_Title - Bericht.json`) is the report of a
transcription: the file sync counts it as a report, not as a score file, and
reads it into review points (module "Reviewing transcriptions").

With shell access: `occ cantoria:setup <account> <folder>` (the folder
relative to the account's files). With an archive folder set, the command
ends with the access check below in short and names the accounts of the
role groups that cannot open the folder.

### Sharing the archive folder

The app reads files only with the permissions of the person who uses it. A
role holder whose account cannot open the archive folder sees the catalog,
but no scores, scans or practice files; the score view then says
"The file lies in a folder that is not shared with your account". Admins
without a role are no exception: to open scores they need access to the
folder, too.

- Share the archive folder with the **groups of the roles**, or keep it in a
  **team folder** (group folder) that these groups can open. Sharing with
  single persons works, but a group follows a change of office by itself.
- **Read permission is enough.** Permission to edit is only needed by those
  who put corrected files into the folder, and by those who store exports in
  its subfolder `_cantoria-app`: the catalog role (archive management) and
  the account that chose the folder.
- The backups and annual snapshots do not lie in the archive folder (see
  [section 5](#5-backups-and-restore)), so sharing it with the role groups
  shares no audit log, folder book or link tokens.

### Checking who can open the archive folder

**Administration → Cantoria → Access to the archive folder → Check
access** looks at every member of the role groups and at the admins without
a role:

![The access check: per role and group how many accounts can open the archive folder, the accounts that cannot, and what to do.](screenshots/admin-settings.png)

- For each role and group it says, in words and with an icon, whether every
  checked member can open the folder, and names the accounts that cannot
  (display name and account name). A group that was deleted after it was
  given a role is marked as well.
- It also tells whether you can open the folder yourself.
- Disabled accounts and accounts that have never logged in are not checked
  (Nextcloud would first have to set up their file storage); their access
  follows from their groups like that of the others. At most 500 accounts
  are checked; the page says so when it stopped there.
- The check only reads. It shares nothing and changes nothing; share the
  folder in **Files** (the page has a link to open it) and check again.

In the app, the link **Check access to the archive folder** in the score
view and in the notes about the archive folder leads straight to the check,
for everybody who may change the settings.

## 4. First import

An existing catalog is imported from a file with the columns of the
original catalog
([The columns of the catalog file](#the-columns-of-the-catalog-file)): an
Excel workbook (`.xlsx`), an OpenDocument spreadsheet (`.ods`, LibreOffice
and Nextcloud Office) or a CSV file (UTF-8, separated by semicolons).
Upload it to Nextcloud first; an import file may be at most 20 MB, and the
text of all cells of a workbook together no more either. A choir without a
catalog file can skip the import and start with the first **New
accession**.

1. **Archive management** (bottom of the navigation, music librarians) →
   **Import catalog** → **Choose file …**. The app runs a **dry run**
   right away; nothing is stored yet.

   ![The report of a repeated dry run: "Dry run – nothing has been changed yet", 23 rows, no new or changed copies, 7 with MusicXML, 1 internal preservation copy, the distribution of rights status, repertoire and publication, and one warning.](screenshots/import-report.png)

2. Check the report, above all the skipped rows and the warnings.
3. **Import now**. Before an import into a catalog that already holds data,
   the app stores a snapshot of the previous state: in `_cantoria-app`
   without accounts and internal preservation copies, and complete in the
   backup folder (section 5).
4. **File sync** → **Run file sync** links the files of the archive folder to
   the copies.

   ![The report of the file sync: files with a shelf mark in the name, files linked to a copy, files by type, one file that could not be assigned and one copy without a file.](screenshots/file-sync-report.png)

   The report lists files whose shelf mark is not in the catalog, copies
   without a file and the skipped folders. Files are only read.
5. Optionally import, in the same dialog, **performances and song lists**
   (`.xlsx` or `.csv`; unclear lines can be assigned afterwards) and the
   **persons** (CSV research list of composers, lyricists and arrangers).
   Both start with a dry run as well.

   The dry run of the performances shows the **counting rule** and lets you
   correct it before importing: a programme line counts as a documented
   performance when its participation is one of the *participations that
   count* (empty: the most frequent one in the file, usually the own choir;
   add joint concerts with `|`, for example `Chor A | joint`), when its
   state contains none of the *states that do not count* (drafts, reserve
   pieces, encores "if needed", uncertain lines, mere work or song lists)
   and when its shelf mark is assigned with certainty. A line of an event
   dated only by a year or a month (an annual list) does not count when the
   same work counts already in a concert with a day date in that year or
   month; the report shows these lines as "not counted twice". Dates are
   kept as the file has them: a day, a month (`2019-06`) or a year. For an
   unclear line that names a composer, the import puts the candidate whose
   composer or arranger matches first and adds a note; the decision stays
   with you under "Unclear programme lines".
6. **Merge duplicates:** every row without **Werkgruppe** becomes a work of
   its own. When the same song is there in two settings or two binders, the
   catalog then holds it twice, and the valid version cannot be chosen.
   Open **Merge** (module "Merging works", off in the preset **Simple**) and
   merge what is one work (user guide, "Merging works and moving copies").
7. **Derive contributors:** **Archive management** → **Import persons** →
   **Derive contributors from the catalog**
   ([below](#deriving-contributors-from-the-catalog)). Only then does the
   app propose protection terms.

> [!IMPORTANT]
> An import never takes the decisions that belong to people: it does not
> confirm rights and does not choose a valid version. Only restoring an
> extended export into an empty catalog takes over the decisions recorded in
> it.

A repeated import (while the file is still the leading source) matches
copies by shelf mark, updates changed values and keeps decisions taken in
the app. Copies missing from the file stay in the catalog; nothing is
deleted.

### When an import was wrong

Before the import the app stored a snapshot as CSV (see step 3). This is
the way back:

- **Wrong values:** choose the snapshot file under **Import catalog**. The
  dry run shows which values it sets back; only when that is right, choose
  **Import now**. Confirmed rights and other decisions in the app are not
  changed by an import anyway.
- **Wrong new copies:** an import deletes nothing, this one neither. Set
  them to **retired** with the reason "wrong import".
- **Everything back:** only with a complete backup from before the import,
  and only into an empty catalog ([Restore](#restore)). The administration
  does that.

To try the app first, [tools/demo](../tools/demo/README.md) builds the
invented archive of a fictitious choir with step-by-step instructions.

### The columns of the catalog file

**Archive management → Import catalog** offers a template to download:
**Template (CSV)** in the format of the import and **Template (ODS)** for
LibreOffice, Nextcloud Office or Excel. Both have the columns below and one
example row (Abendlied by Josef Rheinberger, with a note starting with
"Beispielzeile"); the import recognises it, leaves it out and says so in the
report, so you can add your rows below it. In the ODS template, on the sheet
"Werkverzeichnis", the column **Signatur** is formatted as text. The
column names are German, as in the catalog the format comes from; they are
the same in every language of the interface.

- Only **Signatur** is required. A missing column is named in the report of
  the dry run; unknown columns are ignored.
- A shelf mark is the number of the binder and the number in it, joined by a
  hyphen: `12-3` is the third piece in binder 12. A row without a shelf mark
  but with **Mappe** and **Nr** gets one from them (`12` and `3` give
  `12-3`). The dry run lists every shelf mark it cannot read, with this
  rule.
- An `.xlsx` or `.ods` file is imported as it is, the filled-in ODS template
  too. Of a file with several sheets the first one with the column
  **Signatur** is read, the report names it; rows above the column names
  (a title, for example) are left out. Formulas count with the value they
  show last; numbers count with their value, and a cell formatted as a date
  in Excel or LibreOffice becomes a date such as `2026-11-03`.
- Spreadsheet programs turn some entries into dates or numbers, `1-3` for
  example into the 3rd of January. Format the column **Signatur** as text
  before you type shelf marks (the ODS template already does). A shelf mark
  that has become a date is skipped, and the dry run names the row: format
  the column as text and type the shelf mark again.
- A CSV file is UTF-8, separated by semicolons. A file whose first line has
  no semicolon is read with commas or tabs, and the report says so. In
  Excel: **Save as** →
  **CSV UTF-8 (comma delimited)**; Excel uses the semicolon where the
  system's list separator is one, as in German. In LibreOffice: **Save as**
  → **Text CSV**, character set **UTF-8**, field delimiter `;`. The format
  follows the extension of the file name (`.xlsx`, `.ods`, otherwise CSV);
  an older Excel file (`.xls`) has to be saved as `.xlsx` first.
- Values are text. An import never confirms rights and never chooses a valid
  version, whatever the columns say, and it does not overwrite a rights
  status that someone confirmed in the app.

| Column | Meaning | Example |
|---|---|---|
| Mappe | Number of the binder; taken from the shelf mark if empty | `1` |
| Nr | Number in the binder; taken from the shelf mark if empty | `1` |
| Signatur | Shelf mark of the copy, **required**; a repeated import matches copies by it | `1-1` |
| Titel | Title of the work | `Abendlied` |
| Komponist | Composer | `Josef Rheinberger` |
| Bearbeiter/Text | Arranger and lyricist of the version | `Text: Lukas 24,29` |
| Anmerkung | Notes on the version | |
| Rechte-Ersteinschätzung | The first assessment of the rights in words | `Komponist gestorben 1901` |
| Rechtestatus | `gemeinfrei`, `geschützt` or `offen`: a recommendation until a music librarian confirms it in the app; `lizenziert` is read as `geschützt` with a note to record the license | `gemeinfrei` |
| Rechte bestätigt | A note on an earlier confirmation, kept as text | |
| Im Chorportal seit | Since when the version is in the singers' portal, as text; the former column name "Auf Singste seit" is still read on import | |
| Verlag / Bestellnummer | Publisher and order number | |
| Lizenz | The license in words; licenses with their uses are recorded in the app | |
| Erwerbsbeleg | Where the proof of purchase is | |
| Fassungen, PDF-Dateien, Titelquelle, Seiten, Formate, Dateien | Notes of the original catalog on the copy: versions, PDF files, source of the title, pages, formats and files of the scans | `4` (Seiten) |
| MusicXML, MusicXML-gilt, MusicXML-Stand, MusicXML-Herkunft, MusicXML-Prüfstand | The MusicXML file, the valid one, its date, its origin and its review, as text | |
| Veröffentlichung | Publication note; one starting with `frei`, `gesperrt` or `zu klären` sets the publication status, `nein … Erhaltungskopie` marks an internal preservation copy | |
| Veröffentlichung-Begründung | Reasoning of the publication note; for an internal preservation copy, `ZU PRÜFEN` (to be checked) in it sets "Original for the preservation copy" to the working assumption of the board | |
| Repertoire, Aufführungen belegt, Zuletzt aufgeführt, Notenliste | Figures of the original catalog, kept as text; the app derives repertoire and "last sung" from the concerts it documents | |
| Werkgruppe | Rows with the same value are versions of **one work**: the value is the shelf mark of its main copy (or a work number). Title and composer of the work come from the row of that shelf mark. A row whose copy already belongs to another work is reported; merge the works in the app, the import never moves versions. An empty cell leaves a work number a merge gave the work. Without the column, each row becomes a work of its own | `1-23` |
| Status | Status of the copy: `aktiv`, `ausgemustert`, `vermisst` or `verliehen`; empty means `aktiv`. The report counts the copies per status, so that gaps recorded as `vermisst` are not taken for works | `aktiv` |
| Fassung | Kind of version: `Original`, `Bearbeitung`, `Einrichtung`, `Neusatz`, `Abschrift`, `Transposition` or `Auszug` | `Bearbeitung` |
| Bezug | Relation to other shelf marks, in words | `Exemplar von 1-23` |
| Gilt für den Chor | Which version is valid for the choir: date and who set it, written by the export. The import leaves the column out and says so; the conductor sets the valid version in the app. Only a restore into an empty catalog reads it back | `2026-11-03 Lena Beispiel` |

The import reads further fields under their name `level.field`, as the
complete export (**Download (complete)**) adds them. A column "Anzahl" is
skipped as unknown; rename it like this:

| Column | Meaning | Example |
|---|---|---|
| `copy.originals_count` | number of originals | `24` |
| `copy.copies_count` | number of copies | `6` |
| `version.scoring` | scoring | `SATB` |
| `version.language` | language | `German` |
| `version.duration` | duration in seconds, as m:ss or h:mm:ss, also from cells in a time format (there `3:30` means three hours: write `0:03:30`) | `210`, `3:30` or `0:03:30` |
| `version.society_work_no` | work number (GEMA) | |

MusicXML that a notation scanner produced, for example a score MuseScore
recognised from a PDF or a photo, usually has wrong notes. Record its origin
in **MusicXML-Herkunft**, and check it with the review point by point and the
revisions (user guide) before it is shared.

### Deriving contributors from the catalog

The columns `Komponist` and `Bearbeiter/Text` stay text in the catalog. The
register of persons and the protection proposal, however, need persons with
their roles: the proposal waits for a composer and, for a version with text,
a lyricist, and for an arrangement an arranger. **Archive management → Import
persons → Derive contributors from the catalog** reads the texts and records
them, so that the music librarian does not have to set every role by hand.

The texts are read as segments separated by `;` or ` / `, each with a role
phrase, the name and the life dates in brackets:

| Text in the catalog | Becomes |
|---|---|
| `Josef Rheinberger (1839–1901)` in `Komponist` | the composer, with the years of birth and death |
| `Text: Matthias Claudius (1740–1815)` | a lyricist |
| `dt. Text:`, `Deutscher Text:`, `Übersetzung:`, `Deutsch von …` | a translator |
| `Satz:`, `Bearbeitung:`, `Einrichtung:`, `Tonsatz von …` | an arranger |
| `Musik:`, `Melodie:`, `Weise:` | a composer |
| `Deutscher Text und Satz: …` | a translator and an arranger (one person, two contributions) |
| `Volkslied`, `Volksweise`, `Spiritual`, `traditionell` in `Komponist` | no person; the melody is marked as traditional if nothing is recorded yet |
| `… zugeschrieben`, `?`, `vermutlich` | a person whose identification is "uncertain" |
| `(* 1944)` | born 1944 and living: a birth year without a death means living |
| `(1902–1983, GND 134446216)` | the life dates and the GND number of the person |

A segment of `Bearbeiter/Text` without a role phrase (for example a bare
name in a collection) is **not** recorded; the report lists it under
"segments without a role phrase" with its shelf mark, so that it can be
assigned by hand.

1. **Check (dry run)** runs the whole derivation and takes it back; the
   report shows what would happen: versions and segments read, new and
   existing persons, new contributions, roles set on contributions that had
   the role "unspecified" (from the person import), traditional melodies,
   uncertain attributions, the roles by number and the notes.
2. Check the list **Life dates differ**: a person who is already in the
   register with other life dates than the catalog gives. Nothing is changed
   there; decide in the register which dates are right.
3. **Derive now** records the result. Persons are found by name; a new
   person is at most "probable", an existing one is never changed once
   checked, otherwise only empty values are filled. Nothing is deleted, and a
   contribution that already has another role keeps it.

The derivation can be repeated after the catalog has been corrected; it only
adds what is missing.

## 5. Backups and restore

Nextcloud is no backup: synchronisation also replicates deletions. The app
therefore writes, every week, into the **backup folder**: a folder
"Music archive backups" (in German "Notenarchiv-Sicherungen") in the files
of the account that set the archive folder, **outside the archive folder**.
The role groups do not see it unless that account shares it with them; the
settings page shows its path. The app writes into it only while it is
private to that account: if the folder, a file or a folder in it (such as
a single backup or `annual-snapshots`) is shared, or the folder belongs to
another account after a move, the backup stops with a message that names
the folder. Stop sharing all of it, or delete the folder so that the app
creates a new one; a moved folder is found again by its id.
A folder of that name that is shared or lies inside the archive folder is
not reused; the app creates "Music archive backups (2)" next to it. The
app writes:

- `…_catalog_weekly.csv`: the catalog in the legacy column layout plus all
  fields, readable in any spreadsheet program
- `…_catalog_weekly.ods`: the same plus the audit log and the register of
  persons as further sheets
- `…_backup_weekly.json`: the **complete** backup of all tables (works,
  versions, copies, files, licenses, proposals, tasks, links, concerts and
  song lists with their programme lines, persons, contributions, merges,
  transcription reports and review points, the revisions of the versions,
  the folder book with its loans, the files of the mirror folder of the
  print station, audit log) for a lossless restore. Links are kept
  **without their tokens**: after a restore they are revoked and have to be
  shared again. The tables carry their names in the app (format 2, for
  example `works`), not those of the database; backups of older versions
  are still read.

![The backup sections of the archive management: storing a complete backup now, downloading the complete backup as JSON, and restoring a backup into an empty catalog.](screenshots/backup-restore.png)

In **Archive management**, **Store a complete backup now** writes the same
three files at once, for example before larger changes, and **Download
complete backup (JSON)** saves the backup on your computer; the audit log
records who downloaded it when, as such a copy is out of the app's reach.
The backup is written piece by piece and is never held in memory as a
whole.

> [!WARNING]
> The backups hold the complete catalog including the audit log (who changed
> what), tasks, the register of persons and the folder book (names of choir
> members until the retention period ends, section 15). Share the backup
> folder only with people who may read all of this, and never with all choir
> members. The role "Proposals (tools)" cannot download the complete backup.

**How long backups are kept.** Of the weekly backups the newest **eight**
stay; older ones are deleted when a new one is written. Backups stored by
hand stay until you delete them. Deleted files go to the **trash bin** of
the account, and Nextcloud keeps older **versions** of changed files: both
can still hold names after the retention period of the folder book. Set
`trashbin_retention_obligation` and `versions_retention_obligation` in
`config.php` (for example `auto, 30`) so that Nextcloud removes them, and
keep your server backups no longer than you need them. A restore brings
back data erased since the backup: after a restore, run the recorded
erasures (`occ cantoria:privacy-erase`) again.

**Exports.** The catalog export of the app (CSV) names no accounts, and it
contains internal preservation copies only for the catalog role and the
conductor. The complete catalog with accounts is in the backups.

**Missing backups.** The daily check notifies the catalog role when the last
complete backup is older than eight days, for example because the background
jobs of Nextcloud do not run.

**Annual snapshots.** Keep yearly snapshots that are never overwritten: the
module **Annual snapshots** writes one into `annual-snapshots/` of the backup
folder at the turn of the year (catalog as CSV and JSON, SHA-256 checksums of
every archive file), as the account that set the archive folder. A snapshot
is kept for years and therefore names **nobody**: it holds the catalog
without accounts, without the folder book, the audit log, tasks, proposals
and links. The checksums come from the checksum job while a file is
unchanged since, otherwise they are computed.

Open the CSV files in a spreadsheet program
through its import dialog (all columns as text) rather than by double-click,
or use the ODS file: the catalog CSV keeps every cell exactly as stored, so a
cell starting with `=` could be read as a formula; the ODS file stores every
cell as text. See also [SECURITY.md](../SECURITY.md).

### Restore

A backup can only be restored into an **empty** catalog, for example after
reinstalling the app. Nothing existing is overwritten.

1. **Archive management** → **Complete backup and restore** → **Restore from
   a backup …** (admins find the same under **Administration → Music
   archive**; giving the settings page to a group does not include it).
2. Choose a `…_backup_….json` file.
3. Confirm that it is the right and most recent backup and **Restore now**.

Download and restore run as a stream: the backup is written and read row
by row and is never held in memory as a whole. In the web interface a
backup file may be at most 512 MB. On self-hosted
instances `occ cantoria:restore <file> [<account>]` reads the file from the
server's file system without that limit, and
`occ cantoria:export --full` writes a complete backup to standard output.
Every value of the backup is checked against the database schema before
anything is written; a refused restore changes nothing.

Without the app, the CSV and ODS files still contain everything needed to
continue working on paper or in a spreadsheet. If a weekly backup fails,
music librarians and admins get a notification.

## 6. Notifications

The app notifies the members of the groups of a role through Nextcloud's
notifications. A notification is withdrawn when the matter is resolved.

![The Nextcloud notifications menu with notifications of the music archive, for example a proposal waiting in the inbox.](screenshots/notifications.png)

| Notification | To | When |
|---|---|---|
| Proposals waiting in the inbox | catalog role | while open proposals exist (one notification with the count) |
| Version to take out of the singers' portal | catalog role | daily check: in the portal, but no longer released |
| License ending or ended | catalog role | daily check: ends within 30 days or has ended |
| New question or task | the addressed role | when it is created |
| Answer to apply | catalog role | when a task is answered |
| Concert deadline | conductor and catalog role; "Clarify the rights of all pieces" catalog role only | 10, 8 (rights) and 6 weeks before a planned concert |
| Confirm what was sung | conductor and catalog role | after the date of the concert |
| Protection term ended | catalog role | daily check: marked protected, but public domain by the life dates |
| Public domain in doubt | catalog role | daily check: confirmed public domain, but protected by the suggestion after a change of persons or life dates |
| File changed without modification | catalog role | when the checksum job finds a deviation |
| Weekly backup failed | catalog role and admins | when the weekly backup fails |
| New review points | the role responsible: conductor (musical points) and/or catalog role (material, questions without a measure) | a transcription report brings review points; one notification per report and role, withdrawn when none of them is open any more |
| Correction received | catalog role (not the person who made it) | a correction was saved in the app, or a new round of a transcription closed review points |
| Print station sync failed | catalog role and admins | the daily sync of the mirror folder for the print station fails; withdrawn after the next sync that works |

Notifications never go to singers and contain no personal data. The deadline
notifications of a cancelled concert are withdrawn. Every user chooses in
their personal settings whether notifications also arrive by email and how
often (for example weekly).

## 7. Dashboard widget, calendar and Files app

### Dashboard widget

The dashboard widget **Cantoria – due** shows the same as the start page
of the app: concert deadlines, the start page cards and the tasks for the
user's roles, each with a link into the app. Nextcloud offers it only to
accounts with an archive role; admins without a role do not get it. It
contains concert titles and dates, numbers and shelf marks with titles, never
the text of a question or a person's name.

### Calendar

Concerts can be added to the users' own Nextcloud calendars and downloaded as
calendar files (iCalendar). This uses the calendars of the **dav** app;
accounts without a writable calendar can still download the files.

- New entries are created through Nextcloud's calendar interface for apps.
  That interface cannot change existing entries, so an entry that is already
  in a calendar is updated by the user's browser with a normal CalDAV request
  in the user's own session (the same as the Calendar app does). Proxies or
  web application firewalls that block `PUT` requests to `/remote.php/dav/`
  prevent these updates; the app then reports the entries it could not save.
- Times of a concert refer to the Nextcloud time zone of the account that
  entered them (personal settings). Check that the planners' time zones are
  right.

> [!NOTE]
> There is deliberately **no public subscription link** (webcal feed with a
> token): it would be a new way to the concert data without logging in, and
> it is a decision for the choir (who may see concerts, how links are
> revoked).

### Files app

With the module **Opening from the Files app** (on in the presets Standard
and Complete), files of the archive folder get the action **Open in music
archive** in the Files app: a click on MusicXML (`.musicxml`, `.mxl`) opens
the score view of its copy, other files of a copy (scans, MuseScore, audio)
open the copy from the actions menu. PDFs keep Nextcloud's viewer, and a
click on MusicXML stays with another app if one already opens MusicXML
through Nextcloud's viewer.

The Files app loads the small script of the action only for accounts with
an archive role and for admins, and only when the account can see the
archive folder; other accounts get nothing. Which copy a file belongs to is
decided by the server when the action runs. It answers only for files the
account can see in its own files (otherwise 404, the same as for a file that
is not listed), so the action tells nobody whether a file of another account
is in the archive. The score view checks the rights as always.

### Nextcloud search

With the module **Nextcloud search** (on in Standard and Complete) the search
in the Nextcloud header lists copies by shelf mark, title and person, in a
section "Cantoria"; a result opens the copy in the app. Nothing needs
to be set up. The section appears only for accounts with a role of the
catalog (librarian, operations, conductor, contributor, reader) and for
admins; other accounts, including a later role for choir members, get no
section and no results. Internal preservation copies are listed only for the
catalog librarian and the conductor. Each account may search 300 times in
10 minutes, which is far more than typing needs; results come in pages of at
most 50.

If the section is missing for an account with a role: check that the module
is on (**Settings → Modules**) and that the account's group holds a role
(section 2).

## 8. Security settings of the instance

The app works with Nextcloud's defaults; nothing has to be relaxed:

- The app page allows WebAssembly (`'wasm-unsafe-eval'` in its content
  security policy) for the bundled notation engine; no other exception.
- The app makes no requests to other servers: notation, fonts and sounds are
  bundled.
- Imports, exports, backups, statistics, calendar files and the file sync are
  rate limited per user. Guessing excerpt links is slowed down by Nextcloud's
  brute-force protection (Administration → Security shows blocked addresses;
  behind a reverse proxy, set `trusted_proxies` so that Nextcloud sees the
  real client addresses).

[SECURITY.md](../SECURITY.md) describes the design and how to report a
vulnerability.

## 9. Managed hosting

On instances without shell access the daily work is done in the web
interface: installation from the App Store, settings (Administration →
Cantoria), imports and restore. A few things need `occ` and are not
available there: the report and the erasure for a person (section 10), a
retention period of the audit log other than ten years, and the catalog to
take along for an administrator without the librarian role (section 14).

- **Check the database first.** The app runs on MySQL, MariaDB and
  PostgreSQL, which covers most managed offers and Nextcloud All-in-One;
  Nextcloud refuses to install it on SQLite or Oracle. **Administration →
  System** (the app *System*, `serverinfo`) shows the database, or ask the
  provider before you plan the archive around the app.
- **MuseScore files** (`.mscz`) are linked to their copy, but the app does
  not show them: the score viewer reads MusicXML. Export MusicXML from
  MuseScore for the score viewer. To look at `.mscz` files in Nextcloud
  itself, a viewer app from the App Store such as *MusicSheet Viewer* can
  help, if your provider offers it; the app does not depend on it.

The `occ` commands are a convenience for self-hosted instances:

| Command | Does |
|---|---|
| `occ cantoria:setup <account> [<folder>] [--role role=groups]` | sets the archive folder and the role groups; with an archive folder it names the accounts of the role groups that cannot open it |
| `occ cantoria:import <account> <file> [--execute]` | imports the catalog (CSV, `.xlsx` or `.ods`); a dry run unless `--execute` is given |
| `occ cantoria:export [--extended] [--full]` | writes the catalog CSV, all fields, or the complete backup (JSON) to standard output |
| `occ cantoria:file-sync <account>` | runs the file sync; refused (exit code 1) while another one is running |
| `occ cantoria:restore <file> [<account>]` | restores a complete backup into an empty catalog |
| `occ cantoria:modules list\|enable\|disable\|preset\|scenario` | shows and switches the modules (section 12) |
| `occ cantoria:privacy-report <account or name>` | writes what the app stores about a person as JSON (access, Art. 15 GDPR; section 10) |
| `occ cantoria:privacy-erase <account or name> [--execute]` | removes a person from the folder book and the audit log (erasure, Art. 17 GDPR); a dry run unless `--execute` is given |

## 10. Data protection

What the app stores about people:

- **Function holders.** The audit log records who changed what, as a
  snapshot of the display name with the account. That is the record of the
  catalog (legitimate interest, Art. 6 (1) f GDPR). Tasks, proposals,
  review points, links, concerts, confirmations and checks of persons keep
  who created or decided them.
- **Register of persons.** Names, life dates and roles of composers,
  arrangers, lyricists and other persons involved, from public sources
  (prints, publisher catalogues), kept for the rights assessment (Art. 6 (1)
  f GDPR). Informing each of them individually would take a
  disproportionate effort (Art. 14 (5) b GDPR); say so in your privacy
  notice. For persons without a known death the app keeps only the year of
  birth, also in the free text of the life dates and the notes (since 0.11,
  older entries were shortened on the update). The dead are not covered by
  the GDPR. If a living person objects (Art. 21 GDPR), remove the life dates
  in the app; the name stays as long as a version needs it for the rights.
- **Choir members.** The folder book (section 15) stores the name or the
  Nextcloud account of the person who has a choir folder and notes about
  the loan. Practice files are recorded with the day, the copy and the
  format only, without account or name, also when an archive role makes
  them, and without voice, measures or tempo; the audit log shows the
  entries of the current day only from the next day on. Internal and public links count
  calls without recording who opened them; links for choir members count
  none.
- **On the devices.** Practice settings and pieces kept "available without
  a network" are stored only in the browser of the device (`localStorage`,
  Cache Storage; IndexedDB holds a hash of the account for shared devices);
  microphone and recordings stay in the browser. The
  [legal background](legal-background.md#microphone-recordings-and-browser-storage)
  explains § 25 TDDDG.
- **Reports and review points.** Transcription reports are kept as received
  (as evidence, with their checksum); their rights section may name the
  persons involved in a work. Review points record who decided them and
  when.

The statistics contain no personal data of choir members and no account
names; calendar entries contain no notes and no persons; the dashboard
widget shows no question texts and no names.

**Deleted accounts.** When a Nextcloud account is deleted, the app removes
it from the folder book and the audit log: returned loans lose their
personal data; an open loan keeps the name of the holder (the folder is
still out), but no longer the account; audit entries lose the account and
keep the display name of who made a change.

**Retention of the audit log.** The daily check removes account and name
from audit entries older than **ten years** and keeps their roles; the
audit log records how many entries it changed. Ten years is the longest
time in which claims of rights holders become time-barred (§ 102 UrhG with
§ 199 BGB); until then the entries are evidence (Art. 17 (3) e GDPR). Set
another period with `occ config:app:set cantoria audit_retention_years
--value=<years> --type=integer`; `0` switches it off. Enter the period in
the register of processing activities.

**Access and erasure.** On self-hosted instances `occ
cantoria:privacy-report <account or name>` lists the loans, the audit
entries made by the person, the records in which the account or the name
is recorded as who created, decided, confirmed or checked something
(tasks, proposals, review points, links, concerts, versions and their
revisions, persons, merges, transcription reports) and persons of the same
name in the register of persons (JSON). `occ cantoria:privacy-erase <account or name> --execute`
removes the personal data of the loans (also from their audit entries; an
open loan stays recorded as out, without the holder) and the account and
name from the audit entries made by the person; the erasure itself is
recorded without the name. Without `--execute` it only shows what would be
erased. Persons of the register and the records are only reported: they
stay as evidence of who decided. On managed hosting ask
the provider to run the commands, or remove the data by hand: the folder
book in the app, the register of persons in the app.

**Public pages.** Public links and the public repertoire page are pages for
everyone. Nextcloud records the IP addresses of their visitors: in the web
server log (with the address of the link), in the brute-force protection
and the rate limit, and in `nextcloud.log` on errors. The app sets no cookies
of its own and loads nothing from third parties; practice settings and pieces
kept on a tap stay in the visitor's browser.
Before you switch these modules on, enter the addresses of the **imprint**
and the **privacy policy** under *Administration → Theming*: the public pages
show both in their footer, and the module settings warn while one is
missing. The privacy policy must name the server logs and how long they are
kept.

**Agents.** An agent that runs on a cloud language model passes what it
reads to the provider of the model (processor, Art. 28 GDPR; possibly a
third country, Art. 44 ff.). Give agents the role **Proposals (tools)**:
it does not read the folder book or its audit entries (section 13).

The [legal background](legal-background.md) explains the copyright rules
the rights checks rest on.

**Templates.** [privacy-templates.md](privacy-templates.md) has entries for
the register of processing activities (Art. 30 GDPR) and text blocks for
the information of choir members (Art. 13 GDPR) and the privacy policy of
the public pages. Adapt them; they are no legal advice.

## 11. Accessibility

The interface targets WCAG 2.2 AA: keyboard operation, screen reader labels,
sufficient contrast in the light and the dark theme, information never by
colour alone, zoom to 200 %, reduced motion respected. The score viewer offers
a text description of the excerpt, announces the current measure during
playback and offers playback and text references as alternatives to the
notation. The statistics show every figure as a number in a table; the bars
are only an addition. What is not accessible yet, and how to report a
problem, is in the [accessibility statement](accessibility.md).

## 12. Modules and presets

Not every choir needs every function. Everything outside the core is a
**module** that admins switch on and off under **Administration →
Cantoria → Functions and modules** (also the groups the settings page was given to). The core is always on: the catalog (works, versions, copies,
fields, search, status), the start page, the file sync with the archive
folder, roles, the audit log, CSV import and export, backup and restore, and
the settings.

Rules:

- **Off means off on the server, too.** The routes of a switched-off module
  answer 404 ("This function is switched off."); background jobs,
  notifications, start page cards and the dashboard widget leave it out, and
  the navigation, sidebar tabs and buttons disappear. Links to it (e.g. from
  older notifications) open the start page with a note.
- **Nothing is deleted.** The data of a module stay in the catalog, the CSV
  and the backups. Switching the module on again shows everything again.
- **Switching off never makes anything less safe.** The rights checks for the
  score view, playback, practice audio files and internal preservation copies
  apply whatever is switched on. Without the module "Rights confirmation and
  licenses" nothing can be confirmed or licensed, so nothing more is played or
  released than before.
- **Dependencies.** Some modules need others (e.g. playback needs the score
  view, the calendar needs the concerts). Switching a module on also switches
  on what it needs. Switching off a module that others need first lists them;
  their own switches stay as they are, they stop working and come back with
  the module. Each switch shows what it needs and why it is not working.

Every change of a switch is recorded in the audit log (object type
`settings`).

### What should Cantoria do for your choir?

Instead of looking for single modules, choose at the top of the page what
your choir uses the app for. Each choice says what the rights must allow
for it and asks first, with the list of the switches that change:

| Choice | Switches on |
|---|---|
| **Keep the archive in order** | the preset **Simple**: catalog, files and the score view with playback |
| **Archive, rights and concerts** | the preset **Standard** and the concert folder |
| **Also practising for the singers** | also "Shared with me" for the choir members, their practice files and practising without a network (with everything they need, e.g. the practice audio files) |
| **Also public pages** | also public links and the public repertoire page |

The choices build on each other; a narrower one switches off what only the
wider ones need (the data stay). The interface for agents, the mirror
folder of the print station and the hand-over folder for a choir system
stay as they are. Above them the page says which choice the switches match
at the moment, for example *Currently closest to "Archive, rights and
concerts", with 2 differences: Statistics (on), Calendar (off).* The single
switches below can be changed at any time; the notifications are folded.

Choir members see only versions released for the singers' portal; a piece
can be kept on a device only with confirmed public domain or a license for
download or self-printing together with one for digital score files (its
notes stay there as MusicXML), and the role "Choir members" needs a group (the
setup checks it). Public pages need confirmed public domain or a license for
online publication, and everyone with a public link can download the scan it
offers; enter the imprint and the privacy policy under
**Administration → Theming** first.

### Presets

| Preset | Switches on |
|---|---|
| **Simple** | the core, the score view with playback and the notifications (of the core only the one about a failed weekly backup is left) |
| **Standard** | everything except practice audio files, the print station, the proposals inbox, checksums, the folder book, annual snapshots and statistics |
| **Complete** | everything except the interface for agents, the modules for sharing and for practising without a network, the concert folder, the mirror folder for the print station and the hand-over folder for a choir system |

A preset sets every switch at once; the settings ask first and list what
changes. The presets are folded under the choices above: they set the same
switches, but none of them switches on sharing.

**New installations** start with the preset **Standard**. It is chosen for
small choirs with one volunteer music librarian: catalog, rights, scores,
questions, concerts and the care of the stock are what such a choir uses in
its first year. Left off, and easy to switch on when needed:

- *Practice audio files*: the files leave the app and are passed on; making
  them is a decision of the choir about rights.
- *Print station*: only for choirs that run one.
- *Proposals inbox*: only useful with tools or transcription rounds (role
  "Proposals (tools)").
- *Checksums*: the job reads all archive files again and again in the
  background; that is for large archives that must document their integrity.
  The weekly backup is the safety net of every installation.
- *Statistics and annual report*: figures for the board of a larger archive.
- *Folder book*: it stores names of choir members; the club decides first
  whether to keep it in the app (section 15).
- *Annual snapshots*: a frozen yearly state with checksums of every archive
  file, for archives that document their stock for the board or the
  auditors; the weekly backup already covers restoring.

*Nextcloud search* is on in **Standard**: it only finds what the account may
see in the app anyway, and it spares opening the app to look up a shelf
mark. **Simple** leaves it off.

*Reviewing transcriptions* and *small corrections in the app* are on in
**Standard**: they only show something where a transcription report or a
MusicXML exists, and they spare the conductor the detour over questions and
files. **Simple** leaves them off: it keeps to reading the catalog and the
scores. The corrections need only the score view, not the review, so that a
choir without transcription reports can still correct a wrong note.

*Revisions of a version* is on in **Standard** and **Complete**: it only
records what the corrections and the file sync already do, adds no file and
lets the choir know which state of a score it sings. **Simple** leaves it
off. The first file sync after the module is switched on reads every
MusicXML of the copies once to record revision 1 with its checksum; on a
large archive that sync takes a little longer. It runs as the account that
starts the file sync, which needs access to the archive folder.

The switches are stored on every
installation and update, so a later change of the defaults never switches
anything at an existing installation; a module added by a later version gets
its default. The **interface for agents** starts off everywhere and is
part of no preset: no preset switches it on or off, not even "Complete". It
is an access path for tools rather than a function for people, so the
administration switches it on on purpose (see section 13), and choosing a
preset later neither opens nor closes it. The same holds for the four
modules of the group **Sharing beyond the archive roles**: they open the
archive to choir members or the public, which the choir decides (see
section 14), and for the **mirror folder for the print station**: it
writes files into a folder others can open (see section 16).

### The modules

| Module | Needs | Standard | Switched off |
|---|---|---|---|
| Rights confirmation and licenses | – | on | No confirming, no licenses to add or change, no list of ending licenses, no license reminders; the file sync does not read the rights notices of MusicXML files. Existing licenses and confirmations still count for playback and releases. |
| Valid version | – | on | The conductor cannot choose or clear the valid version; no card "no valid version chosen". A chosen version stays recorded. |
| Register of persons | – | on | No register, no contributions, no import of a research list. |
| Protection terms | Register of persons | on | No protection proposal (also none for the special cases scientific edition and posthumous work, whose switches are hidden), no resubmission list, no notification about ended protection terms or public domain in doubt, no fields Melody and Text (traditional). |
| Releases | Rights confirmation and licenses | on | The three releases below are inactive. |
| Singers' portal | Releases | on | No portal list, no adding to or removing from the portal, no cards and notification; song lists without the portal column. |
| Print station | Releases | off | No print station list. |
| Mirror folder for the print station | Print station | off (in no preset) | No sync, no preview, no daily sync, no notification. The files in the target folder stay as they are. |
| Publication | Releases | on | The publication status is not shown. |
| Score view | – | on | No score view; the server does not hand out the MusicXML. |
| Playback | Score view | on | No playback. |
| Practice audio files | Playback | off | The server refuses every export. |
| Excerpt links | Score view | on | No new links, and existing links do not open (they are kept and expire as before). |
| Reviewing transcriptions | Score view | on | The file sync still recognises transcription reports, but does not read them; no review points, no correction orders, no review in the score view, no filter "open review points". Reports, points and decisions are kept. |
| Small corrections | Score view | on | No corrections in the score view; files corrected before stay as they are. |
| Facts from the scores | Score view | on | The hourly job reads no scores; no section "Music" with ranges and first bars, no choir profile, no filter "Our ranges", no programme band and no pitch sheet. Facts read before stay in the database and are shown again when the module is switched on. |
| Large-print parts | Score view | on | No large-print parts; the server refuses the check and the record. Parts printed before are on paper; the audit log keeps them. |
| Revisions of a version | Score view | on | No new revisions from corrections or the file sync, no list, no comparison, no current revision to set; concerts confirmed as sung keep no revision and outputs print no version line. Revisions recorded before and the revisions of past concerts are kept. |
| Opening from the Files app | – | on | The Files app has no action "Open in Cantoria"; a click on MusicXML in the archive folder does what it did before. Without the score view, MusicXML opens its copy instead. |
| Questions and tasks | – | on | No questions and tasks, no task cards and notifications. Existing tasks are kept. |
| Proposals inbox | – | off | No inbox; tools cannot propose. Open proposals are kept. |
| Concerts and song lists | – | on | No concerts and song lists, no deadlines on the start page, in the dashboard or as notifications. |
| Import of performance lists | Concerts and song lists | on | No import, no list of unclear programme lines. |
| Repertoire figures | Concerts and song lists | on | The catalog shows the repertoire values of the imported catalog; no thresholds in the settings. |
| Concerts in the calendar | Concerts and song lists | on | No calendar files and entries. Entries in calendars stay there. |
| Concert folder | Concerts and song lists, Score view | off (in no preset) | No page "Concert folder" and no entry in the navigation; its routes answer 404. What conductors kept on their devices is removed at their next visit with a network. |
| Songbooks | – | on | No songbooks from a programme, a song list or the catalog. Songbooks made before are printed already; the audit log keeps them. |
| Programme booklet | Concerts and song lists | on | No programme booklets. The lyrics in a booklet come from the module "Facts from the scores"; without it a booklet has the cover and the programme. |
| New accessions and shelf labels | – | on | No accession assistant and no labels. The import still creates copies. |
| Merging works | – | on | No merge proposals, no merging and no undo. Merges done stay. |
| Inventory | – | on | No inventory lists and no list of gaps in the shelf marks. Recorded counts stay in the catalog. |
| Folder book | – | off | No folder book. Folders and loans stay; names are still removed after the retention period. |
| Checksums | – | off | The hourly job does nothing; no checksum list, no notification. |
| Annual snapshots | – | off | No snapshots by hand or at the turn of the year, no comparison. Snapshots made before stay in the archive folder. |
| Statistics and annual report | – | off | No statistics, no annual report. |
| Dashboard widget | – | on | Nextcloud does not offer the widget. |
| Nextcloud search | – | on | The search of Nextcloud has no section "Cantoria". |
| Notifications | – | on | The app sends no notifications; notifications sent before disappear when they are shown. |
| One switch per occasion | Notifications and the module of the occasion | on | That notification is not sent; the daily checks withdraw it. Occasions: proposals waiting, remove from the singers' portal, license ends soon, license has ended, weekly backup failed, new question or task, question answered, concert deadlines, confirm what was sung, protection term ended, public domain in doubt, file changed unnoticed, new review points, correction received, print station sync failed. |
| Links for choir members | Excerpt links, Playback, Releases | off (in no preset) | Choir members see neither the app nor "Shared with me"; their routes answer 404; no links for choir members can be made. Existing links are kept and expire as before. |
| Practice audio for choir members | Links for choir members, Practice audio files | off (in no preset) | Choir members make no practice files; the server refuses every request. |
| Public links | Excerpt links, Playback, Publication | off (in no preset) | Every public link answers the same 404 page; no new public links. Existing links are kept and expire as before. |
| Public repertoire page | Rights confirmation and licenses | off (in no preset) | `/apps/cantoria/repertoire` answers 404; the work fields for the page are hidden. |
| Catalog to take along | Rights confirmation and licenses | off (in no preset) | No section "Catalog to take along" in the archive management; its routes answer 404 and the command refuses. Files and packages handed out before stay where they are. |
| Practising without a network | – | off (in no preset) | Nothing can be kept on a device from "Shared with me", a public link or the concert folder; the next visit with a network removes what was kept there. Works only together with **Links for choir members**, **Public links** or **Concert folder**. |
| Interface for agents | – | off (in no preset) | The API for agents (`/ocs/v2.php/apps/cantoria/api/v1/…`) answers 404; the MCP server reports the interface as switched off. Nothing else changes. |

### Command line

On instances with shell access the same is possible with `occ`; the command
resolves the dependencies and reports them:

```sh
occ cantoria:modules list            # table: switch, active, needs (--json for scripts)
occ cantoria:modules enable calendar # also switches on "concerts" if needed
occ cantoria:modules disable statistics practice_audio
occ cantoria:modules preset standard # simple | standard | complete
occ cantoria:modules scenario singers # archive | concerts | singers | public
```

Module keys are listed in `docs/api.md` ("Modules and the personal view").

### Personal view

Independently of the modules, every person can hide navigation areas and
start page cards they do not need (**Customize view** in the navigation). It
is stored on the server for the account and changes no permission; hidden
areas still open through links and notifications.

## 13. Agents and the API

Tools and assistants ("agents") can work with the archive through a fixed,
versioned interface: the **API for agents** (OCS, version 1, described in
[api-v1.md](api-v1.md) and in `openapi.json`) and an **MCP server** for
clients such as Claude Desktop or Claude Code ([tools/mcp](../tools/mcp/README.md)).
An agent can read the catalog, a copy with its rights, the due list,
concerts and statistics, build text references, ask questions, answer
questions addressed to its role and propose changes. For the review of
transcriptions it reads the review points of a copy and the correction
orders, and hands in the report of a transcription (`bericht.json`), which
becomes review points as if it had come through the file sync.

**Agents never decide.** The interface has no way to confirm a rights status,
to add or change licenses, to choose the valid version, to accept proposals,
to close tasks, to decide review points, to save corrections, to delete or
restore anything, to make backups or to change settings. People do that in
the app, as before. A proposal of an agent lands in the proposals inbox; a
question goes to the role it is addressed to; the review points of its
report go to the conductor and the catalog librarian. A corrected MusicXML
of the tool chain reaches the archive as a new file in the archive folder
(file sync), not through the interface.

Setting up:

1. Switch on the module **Interface for agents** (Settings → Modules, or
   `occ cantoria:modules enable agent_api`). For proposals, the
   **Proposals inbox** must be on as well; for questions, **Questions and
   tasks**; for review points and reports, **Reviewing transcriptions**.
2. Create an account that only the agent uses and a group for it, and give
   the group the role **Proposals (tools)** (reads, proposes, asks). Do not
   give agents **Read only**: it also reads the folder book with the names of
   choir members. Do not give agents the roles of the catalog or operations
   librarian or the conductor.
3. Create an app password for that account (Personal settings → Security,
   logged in as the agent's account) and give it to the agent's MCP
   configuration only. Revoke it when the agent is no longer used.

What the server enforces: every request is checked against the roles of
the agent's account and the modules, as in the app; every route is limited
per account; internal preservation copies stay hidden from roles that may
not view them; answers contain no account names. Proposals, questions and
reports of the agent appear in the audit log under its account.

**Data protection.** An agent passes what it reads to the provider of its
language model. Choose a provider with a data processing agreement (Art. 28
GDPR), check where the data are processed (Art. 44 ff. GDPR) and record the
agent in your register of processing activities. With the role "Proposals
(tools)" the agent reads the catalog, the register of persons (for living
persons only the year of birth) and the audit log without the folder book;
practice files appear there only with copy and format, without account or
name.

To stop all agents at once, switch the module off: the interface answers
404 immediately. Deleting an app password or the account ends the access of
one agent.

Note: Nextcloud lets every client with an app password also call the
internal interface of the app's user interface (with the same role checks).
The module does not open more than the roles allow; it offers a stable,
documented contract that stays the same across updates of the app.

## 14. Sharing with choir members and the public

Five modules in the group **Sharing beyond the archive roles** open parts of
the archive to people without an archive role. They are off on every
installation and part of no preset, not even "Complete": switch them on
one by one, after the choir has decided.

| Module | What it opens |
|---|---|
| **Links for choir members** | The role **Choir members** sees the page "Shared with me": the whole pieces or excerpts that the music librarians or the conductor share with the choir, to view and play with a voice emphasised, optionally with the scan (PDF). Only for versions released for the singers' portal. |
| **Practice audio for choir members** | Choir members make a WAV or MIDI file of one voice of such a piece or excerpt, where the rights allow practice audio files. Every file is recorded in the audit log. |
| **Public links** | A link that shows and plays a whole piece or an excerpt without login (`/apps/cantoria/p/<token>`), optionally with the scan (PDF). Only for versions released for publication that are confirmed public domain or have a license for online publication. |
| **Public repertoire page** | `/apps/cantoria/repertoire`: the works the catalog librarian chooses among those with a version confirmed as public domain, with life dates, scoring and links to CPDL and IMSLP. |
| **Practising without a network** | Choir members make pieces of "Shared with me" available without a network on their device and view, play and practise them there: in the browser, no app to install. Only for links whose version choir members may save and print. With **Public links**, visitors can take a public link along the same way, only where the public domain of the version is confirmed; with the **Concert folder**, the conductor a programme. |

Whatever the switches say, choir members and the public only ever get the
content for the view (the whole piece or the measures of an excerpt), never
the score file of the archive, and a scan only where the link includes it;
internal preservation copies are never shared; the rights are checked again on every call; links
expire after at most six months and can be revoked. [SECURITY.md](../SECURITY.md)
describes the threat model.

**Setting up the choir members:**

1. Create a group for the singers, for example "Choir", and add their
   accounts (how the accounts come about is in
   [Accounts for choir members](#accounts-for-choir-members)). Do not use a group that also holds an archive role: an account
   with an archive role always gets the archive, not "Shared with me".
2. Settings → **Roles and groups** → **Choir members (shared excerpts
   only)**: choose the group and **Save roles** (or
   `occ cantoria:setup <account> --role member=Choir`).
3. Switch on **Links for choir members** (Settings → Modules, or
   `occ cantoria:modules enable member_links`). It also switches on what
   it needs: excerpt links, playback and the releases.

**Recommended order:**

1. Keep the rights first: confirm public domain or record licenses with the
   use "Singers' portal". Without them no link for choir members is
   possible.
2. Then switch on **Links for choir members** and try it with one test
   account in the group.
3. **Practice audio for choir members** only when the licenses of the
   versions you share cover practice audio, or the versions are confirmed
   public domain.
4. **Public links** and the **Public repertoire page** last, after a
   decision of the board: they are reachable by everyone on the internet.
   Public links additionally need the publication status "Released for
   publication" on the version and confirmed public domain or a license with
   the use "Online publication (public links)".

**Risks to weigh:** what reaches a browser can be saved, the notes as well
as a scan, which the browser shows in its PDF viewer; legally an excerpt
counts as much as the whole sheet, which is why only released versions can
be shared, the whole piece, an excerpt and the scan alike. Links can be passed on until they expire or are revoked. The
note of a link for choir members is read by all choir members. Its calls
are not counted.

**Practising without a network** (module `offline`, `occ cantoria:modules
enable offline`):

- **What is kept, and where.** Nothing is kept until a choir member chooses
  **Available without a network** for a piece, optionally **With the scan (PDF)**.
  Then the notes of the link, the scan if chosen, the page "Shared with me"
  and its scripts are stored in the browser of that device (a service
  worker of the app at `/apps/cantoria/offline-worker`, which only
  answers from the device when the network does not). Passages and settings
  for practising are remembered in the browser as before. Nothing is
  written to the server without a network: practice files need it, as the
  server checks the rights and records each file.
- **Rights.** One rule for every way (RightsPolicy: "Shared with me", the
  concert folder, public links, the dialog for links and the header
  `X-Cantoria-Keep` of every answer the service worker keeps). Unless
  public domain is confirmed, a piece needs a license for download or
  self-printing, as for the scan and for printing, and for its notes a
  license "Passing on digital score files (MusicXML) to choir members
  (hand-over folder, pieces kept on devices)": the device keeps the notes
  as a MusicXML file, a complete digital edition from which new prints and
  parts can be made, as in the hand-over folder. A license for the
  singers' portal alone covers viewing, not a copy on the device. The
  device drops a piece on the last day of these licenses, also without a
  network. Viewing and playing in the browser are not affected: the page
  receives the MusicXML of what it shows to draw the notes, under the
  release of the notes (singers' portal, online publication). Tell a
  publisher so; "only as an image" would say too little. This reading is
  cautious and should be confirmed by a lawyer before 1.0 (R B26).
- **Expiry and revocation.** At every start with a network the page checks
  the kept pieces with the server; expired, revoked and no longer allowed
  ones are removed. Without a check for 30 days the kept pieces pause
  (**Paused without a network**) until the page is opened once with a
  network, and an expired link is never shown, also without a network. A piece shown
  from the device does not count as a call of the link.
- **Devices.** It needs HTTPS and a current browser. Pieces are kept per
  browser, not per device. On iPhone and iPad, add the page to the home
  screen first, open it from there and then switch the pieces on: the home
  screen has a storage and a sign-in of its own, apart from Safari, and
  Safari may delete what it kept after some days without use. The page
  says so before the first piece. At every start with a network the page
  keeps its scripts again, so that it opens without a network also after an
  update of the app.
- **Shared devices.** Choir members delete everything with **Delete
  everything on this device** at the end of the page, or with the same
  button at its top while pieces are kept. Signing out of Nextcloud
  usually deletes the pieces too: Nextcloud asks Firefox, Safari and Edge
  to delete the storage of the server at once (header `Clear-Site-Data`,
  only where Nextcloud sees HTTPS; behind a proxy set `overwriteprotocol`).
  To Chrome and the browsers on Android it does not send the header; there
  its login page deletes only the passages and settings, and Cantoria
  removes the kept pieces the next time one of its pages opens on this
  device, also without a network. When another account opens a page of
  Cantoria in the same browser, the pieces, passages and settings of the
  previous one are removed. Not covered: a sign-out that does not end on
  Nextcloud's login page (some single sign-on setups) and a session that
  ended without signing out; details in [SECURITY.md](../SECURITY.md).
- **Public links.** Where the public domain of the version is confirmed,
  the page of a public link offers **Available without a network**, too. Visitors
  have no account, so their pieces are kept per browser; each visit with a
  network is the check, and a revoked or expired link is removed from the
  device at the next one. A license is never enough here: it covers the
  public showing, not a copy on every visitor's device. The same holds for
  printing the notes of a public link. A rights conflict (confirmed public
  domain, but protected by the persons recorded now) closes both, as it
  closes the scan and playback, until the catalog librarian has checked
  the rights.
- **Switching it off.** The next visit with a network removes the service
  worker and everything it kept. After an update of the app the worker
  renews itself and drops the old scripts.

**Concert folder** (module `concert_folder`, `occ cantoria:modules
enable concert_folder`, group **Concerts and repertoire**, in no preset):
the conductor and the catalog librarian get a page of their own,
`/apps/cantoria/concert-folder` (also in the navigation), with the
programmes still to be sung and the score and scan of each item, also in a
stage view that keeps the screen on. Viewing follows the rights of the
score view; the folder does not open an internal preservation copy, which
is a copy for the archive and no material for the rehearsal and the
concert. With the module **Practising without a network** a whole
programme can be kept on the device for the rehearsal and the concert, but
only the pieces whose rights allow a copy: confirmed public domain, or a
license for download or self-printing (§ 53 (4) UrhG; a copy that stays on
the tablet for weeks is more than viewing), and for the notes a license for
digital score files, the same rule as for choir members. A piece leaves
the device on the last day of these licenses. It uses the same service
worker, with a cache of its own, the same check at every start with a
network and the same lock after 30 days. The folder only reads. Another
account in the same browser, a visit without the role or signing out (as
for choir members, above) removes what was kept; with **Practising without
a network** off, the next visit removes everything.

**Catalog to take along** (module `portable_catalog`, `occ cantoria:modules
enable portable_catalog`, in no preset): for people who have no account, or
for a choir whose Nextcloud is not always reachable. The catalog librarian
downloads the catalog in the archive management, as one HTML file with a
search or as a package (ZIP) for a web space. (An administrator without
the librarian role does not see the archive management and uses the
command below.) Neither
needs PHP, a database or Nextcloud where it is used.

- **The single file** lists every version with a copy in stock and opens
  with a double click, from a stick or from a mail. It holds no notes.
- **The package** also holds the notes, and on request the scans, of the
  versions that are released for publication and confirmed public domain,
  with the score view and the practice tools. Unpack it on any web space
  with HTTPS (a simple hosting package, a NAS, a static site host) and
  give out the address. After the first visit with a network the browser
  keeps the whole package; from then on it opens without one. A package
  opened from a folder does not work: browsers refuse that.
- **To renew it,** download a new package and replace the files on the web
  space. The devices fetch the new copy the next time they open the page
  with a network.

What to weigh: a file or package has no login and cannot be taken back.
Whoever gets it keeps it, so it holds only what everyone may keep: the
list (without preservation copies, internal notes, remarks, loans and
accounts) and public-domain sheet music. Works under a license are in the
list, never as sheet music. A package with many scans is made in one
request and downloaded completely by every device on its first visit, so
add scans deliberately. The shelf marks can be left out. Every download is in the audit
log. The command `occ cantoria:portable-catalog <user> <target>
[--package] [--scans] [--no-shelfmarks]` writes the same file, for example
from a nightly job that copies it to the web space; the app itself uploads
nothing.

**Common problems:**

| Problem | What to do |
|---|---|
| A choir member does not see the app | Check that **Links for choir members** is on and active (all its requirements on) and that the account is in the group of the role **Choir members**. |
| A choir member sees the archive instead of "Shared with me" | The account is also in a group with an archive role; remove it there. |
| The dialog says a link is not possible | It names the reason and the next step: usually the rights of the version are not confirmed, a license for the singers' portal or for online publication is missing, or the publication status is not "Released for publication". |
| The dialog says "This kind of link is switched off" | Switch on the module in the settings (Modules). |
| "The score of this link is not available at the moment." or "The scan of this link is not available at the moment." | The account that chose the archive folder (Settings → Archive folder) must still exist and see the folder, and the MusicXML file or the PDF scan must still be in it and linked to the copy. |
| A public scan shows "not found" | The same reasons as for the page, or the PDF is no longer in the archive folder; make a new link with the scan linked again. |
| A public link shows "not found" | It has expired, was revoked, the version is no longer released, or the module is off; the page does not tell which. Make a new link if needed. |
| **Available without a network** is missing | The module **Practising without a network** is off, or the browser cannot keep pieces (no HTTPS, a private window); the page says so under **Without a network**. For a single piece it says "Not available without a network" with the reason when the rights do not allow a copy. |
| Kept pieces are gone on an iPhone or iPad | Safari deletes the storage of a page after some days without use unless it was added to the home screen. Add it, open it once with a network and keep the pieces again. |

### Accounts for choir members

Whoever should practise with **Shared with me** needs an account of their
own in your Nextcloud. For a choir of 40 members that is 40 accounts. Plan
this step before switching on; it is usually more work than the settings in
Cantoria.

**Clarify first:**

- **Costs and limits:** with hosted Nextclouds, the price or the number of
  accounts allowed often depends on the plan. Ask your provider before you
  create accounts.
- **What the members see besides:** an account sees more in Nextcloud than
  Cantoria, at least its own files. Other apps (such as Talk or Calendar)
  you open only to the groups that need them, under **Apps** at the app
  with **Limit to groups**. Give the group of choir members a small storage
  quota under **Accounts**. Under **Administration settings → Sharing** you
  can restrict the autocompletion of account names, so that members do not
  see the names of all accounts when they share.
- **Data protection:** for every account Nextcloud keeps at least a name and
  an e-mail address. The [privacy templates](privacy-templates.md) help to
  inform the members.

**Creating the accounts**, one of these ways:

- **Invitation by e-mail:** under **Accounts** → **New account**, enter the
  name, the e-mail address and the group "Choir" and leave the password
  empty. When sending an e-mail to new accounts is switched on in the
  settings of the accounts, the member gets a mail with a link to set their
  own password. This way you hand out no passwords.
- **Many at once with `occ`:** from a list `choir.csv` with account name,
  display name and e-mail address per line (separated by semicolons):

  ```sh
  while IFS=';' read -r account name mail; do
    sudo -u www-data env OC_PASS="$(openssl rand -base64 18)" php occ user:add \
      --password-from-env --display-name="$name" --group="Choir" "$account"
    sudo -u www-data php occ user:setting "$account" settings email "$mail"
  done < choir.csv
  ```

  Nobody knows the random passwords; the members set their own with
  **Forgot password?** on the login page.

Whether the Guests app of Nextcloud is enough for choir members has not been
checked. Without accounts for the members, use the
[hand-over to your choir system](alongside-a-choir-system.md): the members
then practise there, and only the music librarians and the conductor need an
account.

#### Children's and youth choirs

With minors, the parents have a say. Before creating the accounts, settle
with the board (and, where there is one, the data protection officer of
your association) who consents and how you inform the parents; this section
is no legal advice. What usually matters to parents: the app does not count
who practises; microphone, pitch and recordings stay in the browser;
practice files are in the audit log without a name; **Delete everything on
this device** removes everything from the device. For the e-mail
invitation you can give the parents' address.

One account per child or one per family: both work. With a family account,
siblings in the same browser share the remembered voice, the practice
settings and what is marked **New**: whoever opens first sees it.

## 15. Folder book: retention period

The **folder book** (module "Folder book", in the preset "Complete") records
which choir folder is out with whom since when (see the
[user guide](user-guide.md#folder-book)). It is the one part of the app that
holds personal data of choir members: the name or the Nextcloud account of
the person who has a folder, and notes about the loan.

**Who sees it.** The catalog and operations roles keep it; the conductor
and the read-only role read it. Proposals (tools), administrators without a
role and any other role, for example choir members, do not see it, nor its
entries in the audit log; they cannot download the complete backup either.

**Retention period.** In **Settings → Folder book: retention period** you
set after how many months after the return (1 to 120, default 12) the app
removes the personal data of a loan:

| When | What happens |
|---|---|
| The folder is out | Name or account and the note stay; they are needed. |
| The folder comes back | The loan keeps name, days, condition, missing sheets and notes. |
| Retention period after the return | The daily check removes name, account and both notes from the loan and from its entries in the audit log (shown as `(anonymised)`). The loan stays as "former loan" with its days, condition and missing sheets; the audit log notes "Name removed after the retention period" without the name and without a user. |
| The folder does not come back | 36 months after the issue (a claim for the return expires after three years, § 195 BGB) the daily check removes name, account and the note in the same way; the folder stays recorded as out. The folder book shows the day 90 days ahead. |
| The account is deleted | Returned loans of the account lose their personal data at once; an open loan keeps the name, but no longer the account (section 10). |

The removal also runs while the folder book is switched off: switching off
never makes anything less safe. It needs Nextcloud's background jobs (cron).

> [!WARNING]
> Backups made before the removal still contain the names: the weekly files
> in the backup folder (CSV, ODS with the audit log, complete JSON backup)
> until they are rotated out after eight weeks, backups stored by hand,
> downloaded backups, the trash bin and file versions of Nextcloud and the
> regular backups of the server (section 5). Annual snapshots name nobody.
> Keep these backups no longer than the retention period, or record in your
> register of processing activities how long they are kept.

Write the purpose and the period into your register of processing
activities (GDPR Art. 30) and tell the choir members (GDPR Art. 13), for
example: "We record who has which choir folder, to get the folders back.
Names are deleted 12 months after the return."

## 16. Mirror folder for the print station

The module **Mirror folder for the print station** copies the PDF scans of
the versions on the list **Print station** into a folder of the print
station and keeps it up to date (see the
[user guide](user-guide.md#mirror-folder-for-the-print-station)). Besides
small corrections, it and the
[hand-over to a choir system](#17-hand-over-to-a-choir-system) are the only
functions that write files, each only into its own folder, never into the
archive folder (guideline 4 of the
[roadmap](../ROADMAP.md)). It is part of no preset; switch it on on purpose.

![The section "Print station: mirror folder" under Administration → Cantoria: what the mirror folder does, the warning that everyone who can open it can print the scans, the current target folder and, after choosing a folder, the message that it fits, with the buttons to cancel or save.](screenshots/settings-print-mirror.png)

Setting up:

1. Switch on **Print station** and **Mirror folder for the print station**
   (Settings → Modules, or `occ cantoria:modules enable print_mirror`).
2. Create or choose a folder for the print station **outside the archive
   folder**, for example a folder shared with the print station's account.
   Your account must be able to read the archive folder and to create,
   change and delete files in the target folder.
3. **Settings → Print station: mirror folder → Choose folder …**. The app
   checks the folder right away: not the archive folder, not inside it (also
   through shares), write permission. Then **Save target folder**.
4. Look at the preview and start the first sync (in the settings or in the
   list **Print station**). The daily sync starts only after this first sync
   by hand.

The app reads the scans and writes the files as the account that chose the
folder. Choosing another folder starts afresh: the files in the old folder
stay there and are no longer looked after. **Remove target folder** stops the
sync; the files stay.

What it copies: for every version on the list of the print station (rows
"add" and "not decided", the same rule as the list) the PDF scans of its
active copies, never internal preservation copies, named
`<shelf mark> <title>.pdf`, and a `LIESMICH.txt`. Every write and every
removal is in the audit log. It replaces or removes only files it wrote
itself and that nobody changed since (it keeps their checksums); every other
file in the folder stays. A file it wrote is removed when its version
leaves the list and also when the rights no longer allow it while the
version stays (a copy marked as an internal preservation copy); a file
that cannot be read at the moment stays until the next sync. If the daily sync fails (folder gone, no write
permission), the catalog role and the administrators get a notification
"Print station sync failed".

Risks:

- **Everyone who can open the target folder can print and copy the scans.**
  The list of the print station only says what may be printed there; share
  the folder only with the print station or the people who may print.
- The files leave the archive: a scan removed from the list is removed from
  the folder at the next sync, but copies made meanwhile stay where they
  were made.
- The app writes as the account that chose the folder; if that account is
  deleted or loses access, the sync stops and notifies.

## 17. Hand-over to a choir system

The module **Hand-over to the choir system** fills a folder for a choir
system (for example a member app or a choir website with a download area)
with what the singers' portal releases, and keeps it up to date (see the
[user guide](user-guide.md#hand-over-to-the-choir-system)). It works like
the [mirror folder for the print station](#16-mirror-folder-for-the-print-station):
a target folder of its own outside the archive folder, a preview, a first
sync by hand, then a daily sync. The app uploads nothing to the choir
system; someone of the choir takes the files from the folder, or the choir
system reads the folder itself. It is part of no preset; switch it on on
purpose.

Setting up:

1. Switch on **Singers' portal** and **Hand-over to the choir system**
   (Settings → Modules, or `occ cantoria:modules enable choir_handover`).
2. Create or choose a folder **outside the archive folder**, and not the
   folder of the print station, for example a folder shared with the
   account of the choir system. Your account must be able to read the
   archive folder and to create, change and delete files in the target
   folder.
3. **Settings → Hand-over to the choir system → Choose folder …**. The app
   checks the folder right away. Then **Save target folder**.
4. Look at the preview and start the first sync (in the settings or in the
   list **Singers' portal**).

What it copies, for every version released for the singers' portal (rows
"In order", "Add" and "No valid version chosen" of its list), from its active copies, never from internal
preservation copies:

- the scans (PDF), if choir members may save and print them (the same
  rule as the download button of the portal);
- the MusicXML files, with confirmed public domain or a license "Passing on
  digital score files (MusicXML) to choir members (hand-over folder, pieces
  kept on devices)": a
  MusicXML file is a complete digital edition from which new prints and
  parts can be made, which a license for printing does not cover. The app
  writes them checked and cleaned like the score of a link (no encoder,
  notes or comments), always uncompressed as `.musicxml`;
- the recordings (audio files in the archive folder), if the rights allow
  practice audio and a license "Passing on recordings to choir members
  (performers and producer agree; hand-over folder)" exists, also for
  works in the public domain: the performers and the producer of a
  recording have rights of their own (§§ 73, 77, 78, 85 UrhG). For a
  recording of your own conductor, record their consent as such a
  license. The app does not render new recordings for the hand-over;
- `Liste.csv`: one row per file with shelf mark, title, composer, version,
  current revision and since when it is valid, rights status and the
  license notice (confirmed public domain, or the notices of the valid
  licenses). Show the notice with the file in the choir system;
- `<shelf mark> <title> Hinweise.txt`: the notes of the conductor per
  passage, taken from the notes of the links for choir members that have
  not expired;
- `LIESMICH.txt`, which says what the folder is for.

Files are named `<shelf mark> <title>.pdf` or `.musicxml`, recordings
`<shelf mark> <title> - <file name>`. As with the print station, the app
replaces or removes only files it wrote itself and that nobody changed
since; every write and removal is in the audit log; if the daily sync
fails, the catalog role and the administrators get the notification
"Hand-over to the choir system failed". The sync removes a file it wrote
when its version leaves the list and also when a license it needed has
ended while the version stays on the list (download or self-printing for a
scan, digital score files for MusicXML, passing on recordings for a
recording); the preview lists these removals. A file that cannot be read
at the moment, or whose name is not allowed, stays until the next sync.
MusicXML files written by an older version of the app are cleaned only
when their source changes.

Risks:

- **Everyone who can open the folder can download the files in it.** Share
  it only with the account of the choir system.
- What the choir system does with the files is outside the app: a file
  removed from the folder must also be removed there. The read-me says so.
- The app writes as the account that chose the folder; if that account is
  deleted or loses access, the sync stops and notifies.

**Without a network, without the app: the folder in the Nextcloud app.**
Where choir members have Nextcloud accounts, the hand-over folder also
serves them directly. Share it with the group of the choir members, read
only. In the Nextcloud app on a phone or tablet they mark it **Available
offline** (Android: **Set as available offline**), or the desktop client
syncs it. The scans, MusicXML files and recordings are then on their
device and open in any PDF viewer or player; a file the hand-over removes
disappears there with the next sync. This needs no module beyond the
hand-over, but has none of the tools for practising: for those, keep
pieces with the module **Practising without a network** (see
[Sharing with choir members and the public](#14-sharing-with-choir-members-and-the-public)).
The folder holds only what the rights allow choir members to keep: from
the first sync after a license ends, the file is gone.

How the archive and a choir system share the work, and what never leaves
the archive, is in [Cantoria alongside a choir system](alongside-a-choir-system.md).

## Common problems

Each entry gives the message (in the German interface in brackets), its
cause and what to do.

### The score cannot be shown

*"The file lies in a folder that is not shared with your account"*
(*Die Noten können nicht angezeigt werden – Die Datei liegt in einem Ordner,
der nicht mit deinem Konto geteilt ist*). The same account also gets a note
at the top of the app and on the tab "Files".

- **Cause:** the app reads files only with the permissions of the person who
  uses it, and the archive folder is not shared with this account. This also
  happens to admins without a role.
- **To do:** share the archive folder with the group of the person's role,
  or keep it in a team folder; reading is enough. Then
  **Administration → Cantoria → Access to the archive folder → Check
  access** must list nobody
  ([Sharing the archive folder](#sharing-the-archive-folder)). People who may
  change the settings get a button to the check right in the message.

### File sync or export: the archive folder is not accessible

*"The archive folder is not accessible for this account."* (*Der
Archivordner ist für dieses Konto nicht erreichbar.*) or *"No write
permission for exports in the archive folder."* (*Keine Schreibberechtigung
für Exporte im Archivordner.*)

- **Cause:** the music librarian who runs the file sync or stores an export
  or backup cannot open the folder, or may only read it. The weekly backup
  writes through the account that chose the folder, so it fails the same way
  when that account loses access (the catalog role and admins are notified).
- **To do:** give the catalog role permission to edit the folder (at least
  its subfolder `_cantoria-app`), and make sure the account shown as
  "chosen by" under **Archive folder** still has access, or let an
  administrator choose the folder again with an account that has. Backups
  go into the backup folder of that account (section 5), which it must be
  allowed to create in its files.

### A run is already in progress

*"A file sync is already running."* (*Ein Dateiabgleich läuft bereits.*),
the same for the print station or an annual snapshot

- **Cause:** the file sync, the sync of the print station and the annual
  snapshot never run twice at the same time, whether they were started in
  the app, with `occ` or by a background job. The app uses the file locking
  of Nextcloud for this (`filelocking.enabled`, on by default; with Redis as
  `memcache.locking` the lock lives there). A run started in the app keeps
  going when the page is closed; **Archive management → File sync** shows
  since when a sync is running and, afterwards, the counts of the last one.
- **To do:** wait until the other run has finished and start again. A run
  that was cut off (server restart) gives its lock back after the lock
  lifetime of Nextcloud, at most an hour. The background jobs skip their run
  while one started by hand is in progress and try again later.

### No access to the music archive

*"You have no access to the music archive."* (*Du hast keinen Zugang zum
Notenarchiv.*)

- **Cause:** the account is in no group with a role (and is no admin).
- **To do:** add the person to the group of their role, or give that group
  the role under **Roles and groups** ([section 2](#2-roles-and-groups)).

### A role has a group that no longer exists

The setup list shows **Roles and groups** as a problem; the access check
says *"The group no longer exists"*.

- **Cause:** the group was deleted or renamed after it was given the role.
- **To do:** choose the right group for the role under **Roles and groups**
  and save.

### Music librarians do not see "Administration → Cantoria"

- **Cause:** the settings page is for admins only, unless it was given to a
  group.
- **To do:** an admin gives it to the group under **Administration →
  Administration privileges**
  ([Giving the settings to a group](#giving-the-settings-to-a-group)).
  Complete backup and restore stay with admins; music librarians find them
  in the archive management of the app.

### A restore is refused

*"A backup can only be restored into an empty catalog."* (*Eine Sicherung
lässt sich nur in einen leeren Bestand zurückspielen.*)

- **Cause:** nothing is ever overwritten; already one row in a table of the
  app (also an audit log entry) counts.
- **To do:** restore only into a new installation of the app; see
  [section 5](#5-backups-and-restore).

### Too many requests

*"Too many requests. Please wait a moment and try again."* (*Zu viele
Anfragen …*)

- **Cause:** expensive functions are limited per account, e.g. the access
  check to 20 runs in 10 minutes.
- **To do:** wait a few minutes.
