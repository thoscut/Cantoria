/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

// The script of the web tour (docs/tour): paths by role, chapters and their
// scenes, in English and German. Edit here, then run `npm run tour`
// (README.md). German first: du-form as in the interface, plain language.
//
// A scene:
// - shot: name of a picture in docs/screenshots (without .png), the same
//   name in docs/screenshots/de; or { en, de } when the two languages show
//   different pictures. With deFromEnglish: true the German tour shows the
//   English picture (only where no German one exists yet).
// - title, text: { en, de }; at most 200 characters. Titles as tasks.
// - alt: { en, de }, a short description of the picture for screen readers
//   (they read title and text anyway); without it "Screenshot: <title>".
// - roles: the paths it appears in: member, conductor, librarian, board
//   (the path "all" shows every scene). path: 'member' instead makes it the
//   closing scene of that one path (or 'all').
// - who: the roles that do this, shown as "Done by: …" (optional).
// - try (optional): { en, de }, a hint "Try it: …".
// - steps (optional): { en: [...], de: [...] }, a short list (closing scenes).
// - link (optional): { href: { en, de }, label: { en, de } }.
// - highlight (optional): [x, y, width, height] in percent of the picture,
//   or { en, de } when the pictures differ. zoom: true moves onto it.

/** The roles of the paths and of the badge "Done by" */
export const ROLES = {
	member: { en: 'Choir members', de: 'Chormitglieder' },
	conductor: { en: 'Conductor', de: 'Chorleitung' },
	librarian: { en: 'Music librarians', de: 'Archivverwaltung' },
	board: { en: 'Board', de: 'Vorstand' },
}

/** Title and introduction of the tour */
export const meta = {
	title: { en: 'Getting to know Cantoria', de: 'Cantoria kennenlernen' },
	intro: {
		en: 'Depending on the path, 3 to 15 minutes. Afterwards you know where to find the music and how to practise. You can skip chapters.',
		de: 'Je nach Weg 3 bis 15 Minuten. Danach weißt du, wo du Noten findest und wie du übst. Kapitel kannst du überspringen.',
	},
	question: { en: 'What do you do in the choir?', de: 'Was machst du im Chor?' },
}

/** The paths of the start screen; hash: the name in the address (#path=… / #weg=…) */
export const paths = [
	{
		id: 'member',
		hash: { en: 'sing', de: 'singen' },
		label: { en: 'I sing in the choir', de: 'Ich singe im Chor' },
		hint: { en: 'Hear your voice and practise at home and on your phone.', de: 'Deine Stimme hören und üben, zu Hause und auf dem Handy.' },
	},
	{
		id: 'conductor',
		hash: { en: 'conduct', de: 'leiten' },
		label: { en: 'I conduct the choir', de: 'Ich leite den Chor' },
		hint: { en: 'Check scores, plan concerts, share pieces with the choir.', de: 'Noten prüfen, Konzerte planen, Stücke mit dem Chor teilen.' },
	},
	{
		id: 'librarian',
		hash: { en: 'archive', de: 'archiv' },
		label: { en: 'I look after the archive', de: 'Ich pflege das Archiv' },
		hint: { en: 'Catalog, files, rights and backups.', de: 'Werkverzeichnis, Dateien, Rechte und Sicherung.' },
	},
	{
		id: 'board',
		hash: { en: 'board', de: 'vorstand' },
		label: { en: 'I am on the board', de: 'Ich bin im Vorstand' },
		hint: { en: 'What the choir gets, what it decides, and the reports.', de: 'Was der Chor davon hat, was er entscheidet, und die Berichte.' },
	},
	{
		id: 'all',
		hash: { en: 'all', de: 'alles' },
		label: { en: 'Show everything', de: 'Alles ansehen' },
		hint: { en: 'Every scene, chapter by chapter.', de: 'Jede Szene, Kapitel für Kapitel.' },
	},
]

const GUIDE = { en: '../user-guide.md', de: '../../de/benutzerhandbuch.md' }

/** The chapters in order; within each path the scenes go from simple to complex */
export const chapters = [
	{
		id: 'archive',
		title: { en: 'The archive', de: 'Das Archiv' },
		scenes: [
			{
				shot: 'catalog',
				roles: ['librarian', 'conductor', 'board'],
				who: ['librarian'],
				title: { en: 'This is where all the music is', de: 'Hier stehen alle Noten' },
				text: {
					en: 'This is all the music of the choir. Each row is one sheet or one scan, a "copy". The shelf mark says where it is kept in the archive.',
					de: 'Hier stehen alle Noten des Chors. Jede Zeile ist ein Notenblatt oder ein Scan, ein „Exemplar“. Die Signatur sagt, wo es im Archiv liegt.',
				},
				alt: {
					en: 'A table of pieces with shelf mark, title, composer, rights, repertoire and files; menus on the left.',
					de: 'Eine Tabelle der Stücke mit Signatur, Titel, Komposition, Rechten, Repertoire und Dateien; links das Menü.',
				},
				try: { en: 'Search for a title or a shelf mark at the top left.', de: 'Such oben links nach einem Titel oder einer Signatur.' },
				highlight: [19.5, 14.5, 25, 40],
				zoom: true,
			},
			{
				shot: 'catalog',
				roles: ['librarian', 'conductor', 'board'],
				who: ['librarian'],
				title: { en: 'What the labels say', de: 'Was die Kennzeichen sagen' },
				text: {
					en: '"public domain (suggestion, unconfirmed)" means: the app assumes it, but nobody has checked yet. So the app shows early where there is something to do.',
					de: '„gemeinfrei (Vorschlag, unbestätigt)“ heißt: Die App vermutet es, aber noch hat es niemand geprüft. So zeigt sie früh, wo etwas zu tun ist.',
				},
				alt: {
					en: 'The rights column: green labels "public domain", yellow labels "suggestion, unconfirmed", one "open" and one "protected".',
					de: 'Die Spalte Rechte: grüne Kennzeichen „gemeinfrei“, gelbe „Vorschlag, unbestätigt“, eines „offen“ und eines „geschützt“.',
				},
				highlight: [57.5, 14.5, 18, 40],
				zoom: true,
			},
			{
				shot: 'copy-overview',
				roles: ['librarian', 'conductor'],
				who: ['librarian'],
				title: { en: 'How to open a piece', de: 'So öffnest du ein Stück' },
				text: {
					en: 'A click on a row opens the piece: details, rights, questions, files, history. Ranges and key help to judge whether it suits the choir.',
					de: 'Ein Klick auf eine Zeile öffnet das Stück: Details, Rechte, Fragen, Dateien, Verlauf. Stimmumfänge und Tonart helfen einzuschätzen, ob es dem Chor liegt.',
				},
				alt: {
					en: 'A side panel of one piece with five tabs, the first notes, the key and a chart of the ranges of the voices.',
					de: 'Eine Seitenleiste zu einem Stück mit fünf Reitern, den ersten Noten, der Tonart und einem Diagramm der Stimmumfänge.',
				},
				highlight: [1, 26, 98, 11],
			},
			{
				shot: { en: 'start-page-due', de: 'start-page' },
				roles: ['librarian', 'conductor'],
				who: ['librarian', 'conductor'],
				title: { en: 'How to see what is due', de: 'So siehst du, was ansteht' },
				text: {
					en: 'The start page "Due" shows what your role has to do now: the next concert, open tasks, ending licenses. The app shows problems early.',
					de: 'Die Startseite „Fällig“ zeigt, was für deine Rolle jetzt zu tun ist: das nächste Konzert, offene Aufgaben, endende Lizenzen. Die App zeigt Probleme früh.',
				},
				alt: {
					en: 'The next concert with "1 of 7 pieces ready", below boxes with counts such as open tasks and proposals.',
					de: 'Das nächste Konzert mit „1 von 7 Stücken bereit“, darunter Kästen mit Zahlen wie offene Aufgaben und Vorschläge.',
				},
				highlight: { en: [20, 15.5, 79, 17.5], de: [1.5, 15.5, 98, 26] },
			},
			{
				shot: 'file-sync-report',
				roles: ['librarian'],
				who: ['librarian'],
				title: { en: 'How your files come in', de: 'So kommen deine Dateien dazu' },
				text: {
					en: 'The file sync links the PDFs and digital notes (MusicXML) in your archive folder to the pieces, by the shelf mark in the file name. It changes no file.',
					de: 'Der Dateiabgleich ordnet PDFs und digitale Noten (MusicXML) aus deinem Archivordner den Stücken zu, über die Signatur im Dateinamen. Er ändert keine Datei.',
				},
			},
			{
				shot: 'import-report',
				roles: ['librarian'],
				who: ['librarian'],
				title: { en: 'How to bring in your old list', de: 'So übernimmst du deine bisherige Liste' },
				text: {
					en: 'Did you keep the music in a spreadsheet so far? Import it as Excel, OpenDocument or CSV. A dry run first shows what would change.',
					de: 'Hast du die Noten bisher in einer Tabelle geführt? Importiere sie als Excel, OpenDocument oder CSV. Ein Probelauf zeigt erst, was sich ändern würde.',
				},
				alt: {
					en: 'The import dialog with templates to download, a note "Dry run – nothing has been changed yet" and counts.',
					de: 'Der Importdialog mit Vorlagen zum Herunterladen, dem Hinweis „Probelauf – es wurde noch nichts geändert“ und Zahlen.',
				},
				try: { en: 'Download the template and enter a few pieces.', de: 'Lade die Vorlage herunter und trag ein paar Stücke ein.' },
				highlight: [1, 38.5, 98, 8.5],
			},
		],
	},
	{
		id: 'rights',
		title: { en: 'Rights', de: 'Rechte' },
		scenes: [
			{
				shot: 'rights-panel',
				roles: ['librarian', 'board'],
				who: ['librarian'],
				title: { en: 'Rights belong to the version', de: 'Die Rechte gehören zur Fassung' },
				text: {
					en: 'An old folk song can be protected in a new arrangement. So the music librarians record the rights per version and release it for the choir.',
					de: 'Ein altes Volkslied kann in einem neuen Satz geschützt sein. Darum hält die Archivverwaltung die Rechte je Fassung fest und gibt sie für den Chor frei.',
				},
				alt: {
					en: 'The tab Rights: a confirmation with reason and evidence, and the releases for the singers\' portal and the print station.',
					de: 'Der Reiter Rechte: eine Bestätigung mit Begründung und Beleg und die Freigaben für Chorportal und Druckstation.',
				},
				highlight: { en: [1, 60, 98, 18.5], de: [1, 52.5, 98, 18.5] },
			},
			{
				shot: 'protection-terms',
				roles: ['librarian'],
				who: ['librarian'],
				title: { en: 'When protection ends', de: 'Wann der Schutz endet' },
				text: {
					en: 'From the life dates of the people involved, Cantoria suggests when the protection of a work ends. This is only a suggestion. A person decides.',
					de: 'Aus den Lebensdaten der Beteiligten schlägt Cantoria vor, wann der Schutz eines Werks endet. Das ist nur ein Vorschlag. Die Entscheidung trifft ein Mensch.',
				},
				alt: {
					en: 'A list of pieces whose persons do not allow "public domain" yet, each with the reason.',
					de: 'Eine Liste von Stücken, bei denen die Beteiligten „gemeinfrei“ noch nicht erlauben, jeweils mit Grund.',
				},
			},
			{
				shot: 'rights-notice',
				roles: ['librarian'],
				who: ['librarian'],
				title: { en: 'Notices inside the files', de: 'Vermerke in den Dateien' },
				text: {
					en: 'If a file of digital notes contains a rights notice, Cantoria shows it. It changes nothing by itself until someone has checked it.',
					de: 'Steht in einer digitalen Notendatei ein Rechtevermerk, zeigt Cantoria ihn an. Er ändert nichts von selbst, bis jemand ihn geprüft hat.',
				},
			},
		],
	},
	{
		id: 'score',
		title: { en: 'Looking at and checking scores', de: 'Noten ansehen und prüfen' },
		scenes: [
			{
				shot: { en: 'score-voice-focus', de: 'score-voice' },
				roles: ['conductor', 'librarian'],
				who: ['conductor', 'librarian'],
				title: { en: 'How to listen to a version', de: 'So hörst du eine Fassung an' },
				text: {
					en: 'Digital notes (MusicXML) appear as a score and play in the browser. Choose a voice to hear it louder or alone.',
					de: 'Digitale Noten (MusicXML) erscheinen als Notenbild und spielen im Browser. Wähle eine Stimme, um sie lauter oder allein zu hören.',
				},
				alt: {
					en: 'The score view with Play, the choice of the focus voice and "Focus voice louder".',
					de: 'Die Notenansicht: zwei Notensysteme, die Altstimme farbig hervorgehoben.',
				},
				highlight: { en: [1, 12, 44, 17], de: [1.5, 31, 75, 51] },
				zoom: true,
			},
			{
				shot: 'review-points',
				roles: ['conductor', 'librarian'],
				who: ['conductor', 'librarian'],
				title: { en: 'How to check a transcription', de: 'So prüfst du eine Übertragung' },
				text: {
					en: 'Unsure spots of a transcription become review points: places a person should look at. Play the passage, then decide: right, correct it or ask.',
					de: 'Unsichere Stellen einer Übertragung werden Prüfpunkte: Stellen, die ein Mensch ansehen soll. Spiel die Stelle ab und entscheide: stimmt, korrigieren oder nachfragen.',
				},
				alt: {
					en: 'One measure of the score beside a review point "Uncertain reading" with the choices for the decision.',
					de: 'Ein Takt der Noten neben einem Prüfpunkt „Unsichere Lesung“ mit den Möglichkeiten zur Entscheidung.',
				},
				highlight: [67.5, 61, 31.5, 38.5],
				zoom: true,
			},
			{
				shot: 'revisions',
				roles: ['conductor', 'librarian'],
				who: ['librarian', 'conductor'],
				title: { en: 'Correction states', de: 'Korrekturstände' },
				text: {
					en: 'Every correction of the digital notes becomes a new correction state. So everyone knows which state of the notes the choir sings.',
					de: 'Jede Korrektur der digitalen Noten wird ein neuer Korrekturstand. So weiß jeder, welchen Stand der Noten der Chor singt.',
				},
			},
			{
				shot: 'practice-audio',
				roles: ['conductor', 'librarian'],
				who: ['conductor', 'librarian'],
				title: { en: 'How to make practice files', de: 'So erstellst du Übe-Dateien' },
				text: {
					en: 'Where the rights allow it, make an audio file (WAV) or MIDI per voice. Each file is recorded; files of choir members without a name.',
					de: 'Wo die Rechte es erlauben, erstellst du eine Audiodatei (WAV) oder MIDI je Stimme. Jede Datei wird protokolliert, die von Chormitgliedern ohne Namen.',
				},
				alt: {
					en: 'The dialog "Practice files" with a note on the rights and choices for voice, format, channels and count-in.',
					de: 'Der Dialog „Übe-Dateien“ mit einem Hinweis zu den Rechten und Auswahl für Stimme, Format, Kanäle und Einzähler.',
				},
				highlight: { en: [32, 13.5, 36, 13], de: [2, 8, 96, 14] },
			},
		],
	},
	{
		id: 'concerts',
		title: { en: 'Concerts', de: 'Konzerte' },
		scenes: [
			{
				shot: { en: 'concert-planning', de: 'concert' },
				roles: ['conductor', 'librarian'],
				who: ['conductor', 'librarian'],
				title: { en: 'How to plan a concert', de: 'So planst du ein Konzert' },
				text: {
					en: 'Put the programme together and see its duration and what still needs attention. Songbook and programme booklet come as PDF.',
					de: 'Stell das Programm zusammen und sieh die Dauer und was noch Aufmerksamkeit braucht. Liederbuch und Programmheft gibt es als PDF.',
				},
				alt: {
					en: 'A concert with buttons, the programme as a row of cards with times and a note "6 pieces need attention".',
					de: 'Ein Konzert mit Knöpfen, das Programm als Reihe von Karten mit Uhrzeiten und dem Hinweis „6 Stücke brauchen Aufmerksamkeit“.',
				},
				highlight: { en: [20, 29.5, 79, 12.5], de: [0.5, 23, 99, 14] },
			},
			{
				shot: 'calendar-dialog',
				roles: ['conductor'],
				who: ['conductor', 'librarian'],
				title: { en: 'Into your calendar', de: 'In deinen Kalender' },
				text: {
					en: 'A concert and its preparation deadlines go into one of your Nextcloud calendars. An entry already there is updated, not added twice.',
					de: 'Ein Konzert und seine Vorbereitungsfristen kommen in einen deiner Nextcloud-Kalender. Ein vorhandener Eintrag wird aktualisiert, nicht verdoppelt.',
				},
				alt: {
					en: 'A small dialog "Add to my calendar" with the choice of a calendar.',
					de: 'Ein kleiner Dialog „Zu meinem Kalender hinzufügen“ mit der Wahl des Kalenders.',
				},
			},
			{
				shot: 'task-question',
				roles: ['conductor', 'librarian'],
				who: ['conductor', 'librarian'],
				title: { en: 'How to ask about a passage', de: 'So fragst du nach einer Stelle' },
				text: {
					en: 'Ask about a passage or give a task to a role, right at the measure. The answer stays with the piece.',
					de: 'Frag nach einer Stelle oder gib einer Rolle eine Aufgabe, direkt am Takt. Die Antwort bleibt beim Stück.',
				},
				alt: {
					en: 'The tab Questions with an open question about measures 5 to 8 of Tenor II.',
					de: 'Der Reiter Fragen mit einer offenen Frage zu den Takten 5 bis 8 im Tenor II.',
				},
			},
			{
				shot: 'folder-book',
				roles: ['librarian'],
				who: ['librarian'],
				title: { en: 'Who has which choir folder', de: 'Wer welche Chormappe hat' },
				text: {
					en: 'The folder book shows which choir folder is out with whom, what it holds and what is missing. Names are deleted by themselves after a while.',
					de: 'Das Mappenbuch zeigt, welche Chormappe bei wem ist, was darin steckt und was fehlt. Namen werden nach einer Frist von selbst gelöscht.',
				},
				alt: {
					en: 'A table of choir folders with voice, holder, contents and condition, and buttons to issue and take back.',
					de: 'Eine Tabelle der Chormappen mit Stimme, Person, Inhalt und Zustand, und Knöpfen zum Ausgeben und Zurücknehmen.',
				},
				highlight: { en: [1, 46, 98, 52] },
			},
		],
	},
	{
		id: 'practise',
		title: { en: 'Practising as a choir member', de: 'Üben als Chormitglied' },
		scenes: [
			{
				shot: 'shared-with-me',
				roles: ['member', 'conductor', 'board'],
				who: ['member'],
				title: { en: 'What you get out of it', de: 'Was du davon hast' },
				text: {
					en: 'Hear your voice, as slowly as you like, at home and on your phone. You see the notes with your voice highlighted.',
					de: 'Deine Stimme hören, so langsam wie du willst, zu Hause und auf dem Handy. Du siehst die Noten mit deiner Stimme hervorgehoben.',
				},
				alt: {
					en: 'The page "Shared with me": on the left the shared pieces, on the right one piece with Play and the four voices.',
					de: 'Die Seite „Mit mir geteilt“: links die geteilten Stücke, rechts ein Stück mit Abspielen und den vier Stimmen.',
				},
			},
			{
				shot: 'shared-with-me-programmes',
				roles: ['member'],
				who: ['member'],
				title: { en: 'Where you find your pieces', de: 'Wo du deine Stücke findest' },
				text: {
					en: 'Under "Shared with me" you find what the conductor shares with you, sorted by concert. Each link is valid for a while.',
					de: 'Unter „Mit mir geteilt“ findest du, was die Chorleitung mit dir teilt, nach Konzert geordnet. Jeder Link gilt eine Zeit lang.',
				},
				alt: {
					en: 'The list "Shared with me" with a concert and its piece, and further pieces below.',
					de: 'Die Liste „Mit mir geteilt“ mit einem Konzert und seinem Stück, darunter weitere Stücke.',
				},
				try: { en: 'Open the link from the conductor\'s message: it leads straight to the piece.', de: 'Öffne den Link aus der Nachricht der Chorleitung: Er führt direkt zum Stück.' },
				highlight: [1, 20, 21, 42],
			},
			{
				shot: 'shared-with-me',
				roles: ['member'],
				who: ['member'],
				title: { en: 'How to practise your voice', de: 'So übst du deine Stimme' },
				text: {
					en: 'Press Play. Tap your voice (S, A, T or B) to hear it on its own or louder than the others.',
					de: 'Drück auf Abspielen. Tipp auf deine Stimme (S, A, T oder B), um sie allein oder lauter als die anderen zu hören.',
				},
				alt: {
					en: 'The bar above the notes: Play, Stop, measure, tempo and the buttons Soprano, Alto, Tenor, Bass.',
					de: 'Die Leiste über den Noten: Abspielen, Stopp, Takt, Tempo und die Knöpfe Sopran, Alt, Tenor, Bass.',
				},
				highlight: [22.5, 44, 76.5, 9.5],
				zoom: true,
			},
			{
				shot: 'shared-with-me',
				roles: ['member'],
				who: ['member'],
				title: { en: 'How to practise slowly and in parts', de: 'So übst du langsam und in Abschnitten' },
				text: {
					en: 'Choose the measures you want to practise and make the tempo slower. "Loop" plays them again and again.',
					de: 'Wähle die Takte, die du üben willst, und mach das Tempo langsamer. „Schleife“ spielt sie immer wieder.',
				},
				alt: {
					en: 'Fields "From measure" and "To measure", a tempo slider, count-in and the switch "Loop".',
					de: 'Felder „Von Takt“ und „Bis Takt“, ein Regler für das Tempo, Einzähler und der Schalter „Schleife“.',
				},
				try: { en: 'Set the tempo to 70 % and loop four measures.', de: 'Stell das Tempo auf 70 % und lass vier Takte in Schleife laufen.' },
				highlight: [22, 70, 55, 20],
				zoom: true,
			},
			{
				shot: 'shared-with-me-programmes',
				roles: ['member'],
				who: ['member'],
				title: { en: 'How to practise without a network', de: 'So übst du ohne Netz' },
				text: {
					en: 'Where the rights allow it, keep pieces on your phone and practise without a network, on the train for instance. On a shared device, delete them afterwards.',
					de: 'Wo die Rechte es erlauben, behältst du Stücke auf deinem Handy und übst ohne Netz, etwa im Zug. Auf einem fremden Gerät löschst du sie danach.',
				},
				alt: {
					en: 'The section "Without a network": how much is kept on this device, and the button "Delete everything on this device".',
					de: 'Der Abschnitt „Ohne Netz“: wie viel auf diesem Gerät liegt, und der Knopf „Alles auf diesem Gerät löschen“.',
				},
				highlight: [1, 63.5, 41, 20],
			},
			{
				shot: 'shared-with-me-programmes',
				roles: ['member', 'board'],
				who: ['member'],
				title: { en: 'What you may do with the music', de: 'Was du mit den Noten darfst' },
				text: {
					en: 'Scans and practice files are only for you, to practise in this choir. Please do not pass them on: the licenses of the choir usually cover its members only.',
					de: 'Scans und Übe-Dateien sind nur für dich, zum Üben in diesem Chor. Bitte gib sie nicht weiter: Die Lizenzen des Chors gelten meist nur für seine Mitglieder.',
				},
				alt: {
					en: 'The top of "Shared with me": the pieces are for practising, and each link is valid for a limited time.',
					de: 'Der Anfang von „Mit mir geteilt“: Die Stücke sind zum Üben da, und jeder Link gilt nur eine begrenzte Zeit.',
				},
				highlight: [1, 10.5, 41, 5],
			},
		],
	},
	{
		id: 'sharing',
		title: { en: 'Sharing', de: 'Teilen' },
		scenes: [
			{
				shot: 'share-dialog',
				roles: ['conductor', 'librarian', 'board'],
				who: ['conductor', 'librarian'],
				title: { en: 'How to share a piece with the choir', de: 'So teilst du ein Stück mit dem Chor' },
				text: {
					en: 'Share a whole piece or some measures, the voice highlighted, from versions released for the choir. You set how long the link lasts and can extend it.',
					de: 'Teile ein ganzes Stück oder einige Takte, die Stimme hervorgehoben, aus Fassungen, die für den Chor freigegeben sind. Du legst fest, wie lange der Link gilt.',
				},
				alt: {
					en: 'The dialog "Share" with the choice who can open the link, what is shared, the voice, a note and the date until it is valid.',
					de: 'Der Dialog „Teilen“ mit der Wahl, wer den Link öffnen kann, was geteilt wird, der Stimme, einer Notiz und dem Gültigkeitsdatum.',
				},
				try: { en: 'Add a note for the choir, e.g. "please practise measures 9 to 16".', de: 'Schreib eine Notiz für den Chor dazu, etwa „bitte Takt 9 bis 16 üben“.' },
				highlight: [22, 13.5, 56, 6],
				zoom: true,
			},
			{
				shot: 'public-link',
				roles: ['board', 'conductor'],
				who: ['librarian', 'conductor'],
				title: { en: 'Public links, if the choir wants them', de: 'Öffentliche Links, wenn der Chor es will' },
				text: {
					en: 'A piece confirmed as public domain, or licensed for it, can go out without login, for instance to new singers.',
					de: 'Ein bestätigt gemeinfreies oder dafür lizenziertes Stück kann ohne Anmeldung hinausgehen, etwa an neue Sängerinnen und Sänger.',
				},
				alt: {
					en: 'A public page of a piece without the Nextcloud menu, with "Without a network" and the bar to play it.',
					de: 'Eine öffentliche Seite eines Stücks ohne das Nextcloud-Menü, mit „Ohne Netz“ und der Leiste zum Abspielen.',
				},
				highlight: [13, 35, 75, 15],
			},
			{
				shot: 'public-repertoire',
				roles: ['board', 'librarian'],
				who: ['librarian'],
				title: { en: 'A repertoire page for the website', de: 'Eine Repertoireseite für die Website' },
				text: {
					en: 'A public page with the works the choir sings, with life dates and scoring. It shows only what the music librarians choose.',
					de: 'Eine öffentliche Seite mit den Werken, die der Chor singt, mit Lebensdaten und Besetzung. Sie zeigt nur, was die Archivverwaltung auswählt.',
				},
			},
		],
	},
	{
		id: 'stage',
		title: { en: 'On stage', de: 'Auf der Bühne' },
		scenes: [
			{
				shot: 'concert-folder',
				roles: ['conductor'],
				who: ['conductor'],
				title: { en: 'The concert folder', de: 'Die Konzertmappe' },
				text: {
					en: 'Open the programme as a folder on the tablet, piece by piece. Where the rights allow it, keep it for a concert without a network.',
					de: 'Öffne das Programm als Mappe auf dem Tablet, Stück für Stück. Wo die Rechte es erlauben, behältst du es für ein Konzert ohne Netz.',
				},
				alt: {
					en: 'On the left the numbered pieces of the programme, on the right the score of the first piece with Play and Next.',
					de: 'Links die nummerierten Stücke des Programms, rechts die Noten des ersten Stücks mit Abspielen und Weiter.',
				},
				highlight: [0.5, 5, 23.5, 94],
			},
			{
				shot: 'stage-view',
				roles: ['conductor'],
				who: ['conductor'],
				title: { en: 'The stage view', de: 'Die Bühnenansicht' },
				text: {
					en: 'Only the notes and the most needed buttons, large enough for the music stand. One button leads to the next piece.',
					de: 'Nur die Noten und die wichtigsten Knöpfe, groß genug für das Notenpult. Ein Knopf führt zum nächsten Stück.',
				},
				alt: {
					en: 'A piece on the whole screen with a bar of large buttons above the notes.',
					de: 'Ein Stück auf dem ganzen Bildschirm mit einer Leiste großer Knöpfe über den Noten.',
				},
				highlight: [1.5, 5, 58, 7],
				zoom: true,
			},
		],
	},
	{
		id: 'after',
		title: { en: 'After the concert', de: 'Nach dem Konzert' },
		scenes: [
			{
				shot: { en: 'concert-planning', de: 'concert' },
				roles: ['board', 'conductor', 'librarian'],
				who: ['librarian', 'conductor'],
				title: { en: 'The song order for the music report', de: 'Die Liederfolge für die Musikmeldung' },
				text: {
					en: 'After the concert, confirm it as sung. "Song order (CSV)" lists the pieces like the music report of a collecting society (e.g. GEMA).',
					de: 'Nach dem Konzert bestätigst du es als gesungen. „Liederfolge (CSV)“ listet die Stücke wie der Musikfolgebogen einer Verwertungsgesellschaft (etwa GEMA).',
				},
				alt: {
					en: 'The buttons of a concert; one of them is "Song order (CSV)".',
					de: 'Die Knöpfe eines Konzerts; einer davon ist „Liederfolge (CSV)“.',
				},
				highlight: { en: [35, 21.3, 10.3, 3.4], de: [20.5, 13.4, 13.6, 4] },
				zoom: true,
			},
			{
				shot: 'statistics',
				roles: ['board', 'librarian'],
				who: ['librarian', 'board'],
				title: { en: 'Figures and the annual report', de: 'Zahlen und Jahresbericht' },
				text: {
					en: 'The statistics show stock, rights, repertoire and performances, without personal data of choir members. The annual report sums up a year.',
					de: 'Die Auswertungen zeigen Bestand, Rechte, Repertoire und Aufführungen, ohne personenbezogene Daten der Mitglieder. Der Jahresbericht fasst ein Jahr zusammen.',
				},
				alt: {
					en: 'The page "Statistics" with a period, links to its sections and a table of key figures.',
					de: 'Die Seite „Auswertungen“ mit Zeitraum, Links zu den Abschnitten und einer Tabelle der Kennzahlen.',
				},
				highlight: [19.5, 25, 40, 4.5],
			},
		],
	},
	{
		id: 'setup',
		title: { en: 'Setting up and safety', de: 'Einrichten und Sicherheit' },
		scenes: [
			{
				shot: 'setup-scenarios',
				roles: ['board', 'librarian'],
				who: ['board', 'librarian'],
				title: { en: 'Decide what Cantoria does for you', de: 'Entscheidet, was Cantoria für euch tut' },
				text: {
					en: 'Four steps, from "keep the archive in order" to "also public pages". Everything beyond that is switched on piece by piece, after the choir has decided.',
					de: 'Vier Stufen, von „Das Archiv ordnen“ bis „Dazu öffentliche Seiten“. Alles Weitere wird einzeln eingeschaltet, nachdem der Chor entschieden hat.',
				},
				alt: {
					en: 'Four cards to choose: keep the archive in order, archive with rights and concerts, practising for the choir, public pages.',
					de: 'Vier Karten zur Wahl: Archiv ordnen, Archiv mit Rechten und Konzerten, Üben für den Chor, öffentliche Seiten.',
				},
			},
			{
				shot: 'settings-roles',
				roles: ['board', 'librarian'],
				who: ['librarian'],
				title: { en: 'Who may do what', de: 'Wer was darf' },
				text: {
					en: 'Roles belong to Nextcloud groups, never to single people. Whoever has no role does not see the app.',
					de: 'Rollen hängen an Nextcloud-Gruppen, nie an einzelnen Personen. Wer keine Rolle hat, sieht die App nicht.',
				},
				alt: {
					en: 'The settings "Roles and groups" in three parts: archive management, choir and further roles. Each role with its groups and the link "What this role may do".',
					de: 'Die Einstellungen „Rollen und Gruppen“ in drei Teilen: Archivverwaltung, Chor und weitere Rollen. Jede Rolle mit ihren Gruppen und dem Link „Was diese Rolle darf“.',
				},
			},
			{
				shot: 'admin-settings',
				roles: ['librarian'],
				who: ['librarian'],
				title: { en: 'Access to the archive folder', de: 'Zugriff auf den Archivordner' },
				text: {
					en: 'The app reads files with the rights of the person using it. A check shows who of the roles cannot open the folder yet.',
					de: 'Die App liest Dateien mit den Rechten der Person, die sie benutzt. Eine Prüfung zeigt, wer aus den Rollen den Ordner noch nicht öffnen kann.',
				},
				alt: {
					en: 'A table: per role and group, how many accounts can open the archive folder.',
					de: 'Eine Tabelle: je Rolle und Gruppe, wie viele Konten den Archivordner öffnen können.',
				},
				highlight: { de: [0, 30.5, 100, 40] },
			},
			{
				shot: 'backup-restore',
				roles: ['librarian', 'board'],
				who: ['librarian'],
				title: { en: 'Backup and the way back', de: 'Sicherung und der Weg zurück' },
				text: {
					en: 'A full backup of the archive is stored every week; an export as CSV is always possible. Backing up the whole Nextcloud stays with its operator.',
					de: 'Jede Woche wird eine vollständige Sicherung des Archivs abgelegt; ein Export als CSV geht immer. Die Sicherung der ganzen Nextcloud bleibt Sache des Betreibers.',
				},
				alt: {
					en: 'The archive management with file sync, export, backup and restore.',
					de: 'Die Archivverwaltung mit Dateiabgleich, Export, Sicherung und Wiederherstellung.',
				},
				highlight: { en: [1, 38, 98, 14] },
			},
			{
				shot: 'files-action',
				roles: ['librarian', 'conductor', 'board'],
				who: ['librarian', 'conductor'],
				title: { en: 'Part of your Nextcloud', de: 'Teil eurer Nextcloud' },
				text: {
					en: '"Open in Cantoria" in Files, the search, the calendar, the notifications: Cantoria runs in your Nextcloud, on your own or a rented server.',
					de: '„In Cantoria öffnen“ in Dateien, die Suche, der Kalender, die Benachrichtigungen: Cantoria läuft in eurer Nextcloud, eigener Server oder gemietet.',
				},
				alt: {
					en: 'The Files app with the menu of a file; one entry is "Open in Cantoria".',
					de: 'Die Dateien-App mit dem Menü einer Datei; ein Eintrag ist „In Cantoria öffnen“.',
				},
				highlight: { en: [77.5, 36.8, 10, 3.6], de: [77, 36.8, 14.5, 3.6] },
				zoom: true,
			},
		],
	},
	{
		id: 'begin',
		title: { en: 'Getting started', de: 'Loslegen' },
		scenes: [
			{
				shot: 'shared-with-me',
				path: 'member',
				title: { en: 'How to get started', de: 'So fängst du an' },
				text: {
					en: 'You have seen where your pieces are, how to practise your voice and what you may do with the music. Now:',
					de: 'Du hast gesehen, wo deine Stücke sind, wie du deine Stimme übst und was du mit den Noten darfst. Und jetzt:',
				},
				steps: {
					en: [
						'Your Nextcloud account comes from the person who looks after your choir\'s Nextcloud.',
						'Open the link in the conductor\'s message, or "Shared with me" in Cantoria.',
						'You cannot break anything: you see only what is shared with you.',
						'Questions? Ask at the next rehearsal.',
					],
					de: [
						'Dein Nextcloud-Konto bekommst du von der Person, die bei euch die Nextcloud betreut.',
						'Öffne den Link aus der Nachricht der Chorleitung oder „Mit mir geteilt“ in Cantoria.',
						'Du kannst nichts kaputt machen: Du siehst nur, was mit dir geteilt ist.',
						'Fragen? Sprich in der nächsten Probe jemanden an.',
					],
				},
				link: { href: { en: '../for-choir-members.md', de: '../../de/fuer-chormitglieder.md' }, label: { en: 'Guide for choir members', de: 'Anleitung für Chormitglieder' } },
			},
			{
				shot: { en: 'start-page-due', de: 'start-page' },
				path: 'conductor',
				title: { en: 'How to get started', de: 'So fängst du an' },
				text: {
					en: 'You have seen how to listen to and check scores, plan a concert, share pieces and use the concert folder. Now:',
					de: 'Du hast gesehen, wie du Noten anhörst und prüfst, ein Konzert planst, Stücke teilst und die Konzertmappe nutzt. Und jetzt:',
				},
				steps: {
					en: [
						'Ask the administration to put you in the group of the role "Conductor".',
						'Open the next concert on the start page and check its warnings.',
						'Share one piece with the choir and try the link yourself.',
					],
					de: [
						'Bitte die Administration, dich in die Gruppe der Rolle „Chorleitung“ aufzunehmen.',
						'Öffne auf der Startseite das nächste Konzert und sieh dir die Hinweise an.',
						'Teile ein Stück mit dem Chor und probier den Link selbst aus.',
					],
				},
				link: { href: GUIDE, label: { en: 'User guide', de: 'Benutzerhandbuch' } },
			},
			{
				shot: 'catalog',
				path: 'librarian',
				title: { en: 'How to get started', de: 'So fängst du an' },
				text: {
					en: 'You have seen the catalog, the files, the rights and the backup. Now:',
					de: 'Du hast das Werkverzeichnis, die Dateien, die Rechte und die Sicherung gesehen. Und jetzt:',
				},
				steps: {
					en: [
						'Have the administration set the archive folder and the groups of the roles.',
						'Import your list with a dry run first, then run the file sync.',
						'Confirm the rights of the pieces the choir sings now.',
					],
					de: [
						'Lass die Administration den Archivordner und die Gruppen der Rollen einstellen.',
						'Importiere deine Liste, erst als Probelauf, und starte dann den Dateiabgleich.',
						'Bestätige die Rechte der Stücke, die der Chor gerade singt.',
					],
				},
				link: { href: GUIDE, label: { en: 'User guide', de: 'Benutzerhandbuch' } },
			},
			{
				shot: 'setup-scenarios',
				path: 'board',
				title: { en: 'What the board decides', de: 'Was der Vorstand entscheidet' },
				text: {
					en: 'You have seen what the choir gets, how rights and sharing work, and the reports. To decide:',
					de: 'Du hast gesehen, was der Chor davon hat, wie Rechte und Teilen funktionieren, und die Berichte. Zu entscheiden:',
				},
				steps: {
					en: [
						'Who takes on which role: music librarians, conductor, board.',
						'Which step: archive only, with concerts, practising for the choir, public pages.',
						'Who looks after the Nextcloud and its backup.',
					],
					de: [
						'Wer welche Rolle übernimmt: Archivverwaltung, Chorleitung, Vorstand.',
						'Welche Stufe: nur Archiv, mit Konzerten, Üben für den Chor, öffentliche Seiten.',
						'Wer die Nextcloud und ihre Sicherung betreut.',
					],
				},
				link: { href: { en: '../admin-guide.md', de: '../../de/administrationshandbuch.md' }, label: { en: 'Administration guide', de: 'Administrationshandbuch' } },
			},
			{
				shot: 'catalog',
				path: 'all',
				title: { en: 'How to get started', de: 'So fängst du an' },
				text: {
					en: 'You have seen the archive, rights, scores, concerts, practising and sharing, and the setup. The paths by role go into more detail.',
					de: 'Du hast Archiv, Rechte, Noten, Konzerte, Üben und Teilen und das Einrichten gesehen. Die Wege nach Rolle zeigen mehr dazu.',
				},
				steps: {
					en: [
						'Choose a path for your role on the start screen of this tour.',
						'Read the guide for your role.',
					],
					de: [
						'Wähl auf der Startseite dieses Rundgangs den Weg für deine Rolle.',
						'Lies die Anleitung für deine Rolle.',
					],
				},
				link: { href: GUIDE, label: { en: 'User guide', de: 'Benutzerhandbuch' } },
			},
		],
	},
]
