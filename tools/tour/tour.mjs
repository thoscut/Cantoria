/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

// The script of the web tour (docs/tour): chapters with their scenes, in
// English and German. Edit here, then run `npm run tour` (README.md).
//
// A scene:
// - shot: name of a picture in docs/screenshots (without .png), the same
//   name in docs/screenshots/de; or { en, de } when the two languages show
//   different pictures. With deFromEnglish: true the German tour shows the
//   English picture (where no German one exists yet).
// - title, text: { en, de }; plain language, at most 200 characters; German
//   in the du-form of the user interface.
// - highlight (optional): the rectangle to point at, in percent of the
//   picture: [x, y, width, height]; or { en, de } when the pictures differ
//   (a language without a rectangle shows the whole picture).
// - zoom (optional): true moves the view onto the highlight.

/** Title and introduction of the tour */
export const meta = {
	title: { en: 'Cantoria in a few steps', de: 'Cantoria in wenigen Schritten' },
	intro: {
		en: 'A tour of the sheet music archive for choirs in Nextcloud, with the public demo data.',
		de: 'Ein Rundgang durch das Notenarchiv für Chöre in Nextcloud, mit den öffentlichen Demodaten.',
	},
}

/** The chapters in order */
export const chapters = [
	{
		id: 'start',
		title: { en: 'Start', de: 'Start' },
		scenes: [
			{
				shot: { en: 'start-page-due', de: 'start-page' },
				title: { en: 'What is due', de: 'Was fällig ist' },
				text: {
					en: 'The start page shows what your role has to do now: the next concert, open tasks, proposals and licenses that end.',
					de: 'Die Startseite zeigt, was für deine Rolle jetzt ansteht: das nächste Konzert, offene Aufgaben, Vorschläge und endende Lizenzen.',
				},
				highlight: { en: [20, 15.5, 79, 17.5], de: [1.5, 15.5, 98, 26] },
			},
		],
	},
	{
		id: 'catalog',
		title: { en: 'The catalog', de: 'Das Werkverzeichnis' },
		scenes: [
			{
				shot: 'catalog',
				title: { en: 'Every copy at a glance', de: 'Jedes Exemplar auf einen Blick' },
				text: {
					en: 'The catalog lists every copy with its shelf mark, composer, rights status, repertoire and files. Filters narrow it down.',
					de: 'Das Werkverzeichnis listet jedes Exemplar mit Signatur, Komposition, Rechtestatus, Repertoire und Dateien. Filter grenzen es ein.',
				},
				highlight: [57.5, 14.5, 18, 85],
				zoom: true,
			},
			{
				shot: 'import-report',
				title: { en: 'Import with a dry run', de: 'Import mit Probelauf' },
				text: {
					en: 'Bring your list in as CSV, Excel or OpenDocument. A dry run shows first what would change; nothing is deleted.',
					de: 'Bring deine Liste als CSV, Excel oder OpenDocument mit. Ein Probelauf zeigt zuerst, was sich ändern würde; gelöscht wird nichts.',
				},
				highlight: [1, 38.5, 98, 8.5],
			},
			{
				shot: 'file-sync-report',
				title: { en: 'Files from your archive folder', de: 'Dateien aus deinem Archivordner' },
				text: {
					en: 'The file sync links PDF and MusicXML files to their copies by the shelf mark in the file name. It only reads, it never changes a file.',
					de: 'Der Dateiabgleich verknüpft PDF- und MusicXML-Dateien über die Signatur im Dateinamen mit ihren Exemplaren. Er liest nur und ändert keine Datei.',
				},
			},
			{
				shot: 'copy-overview',
				title: { en: 'A piece in detail', de: 'Ein Stück im Detail' },
				text: {
					en: 'Each copy has tabs for details, rights, questions, files and history. Ranges and key show whether the choir can sing it.',
					de: 'Jedes Exemplar hat Reiter für Details, Rechte, Fragen, Dateien und Verlauf. Stimmumfänge und Tonart zeigen, ob der Chor es singen kann.',
				},
			},
		],
	},
	{
		id: 'rights',
		title: { en: 'Rights', de: 'Rechte' },
		scenes: [
			{
				shot: 'rights-panel',
				title: { en: 'Rights you can trace', de: 'Nachvollziehbare Rechte' },
				text: {
					en: 'The archive management confirms public domain with a reason and evidence, records licenses and releases a version for the choir.',
					de: 'Die Archivverwaltung bestätigt die Gemeinfreiheit mit Begründung und Beleg, trägt Lizenzen ein und gibt eine Fassung für den Chor frei.',
				},
				highlight: { en: [1, 30.5, 98, 27], de: [1, 25.5, 98, 24] },
			},
			{
				shot: 'protection-terms',
				title: { en: 'Protection terms', de: 'Schutzfristen' },
				text: {
					en: 'From the life dates of the persons involved, Cantoria proposes when protection ends. A proposal only: people decide.',
					de: 'Aus den Lebensdaten der Beteiligten schlägt Cantoria vor, wann der Schutz endet. Nur ein Vorschlag: Entscheiden tun Menschen.',
				},
			},
			{
				shot: 'rights-notice',
				title: { en: 'Notices from the files', de: 'Vermerke aus den Dateien' },
				text: {
					en: 'A rights notice inside a MusicXML file is shown as it is. It changes no rights status until someone checks it.',
					de: 'Ein Rechtevermerk in einer MusicXML-Datei wird angezeigt, wie er ist. Er ändert keinen Rechtestatus, bis ihn jemand prüft.',
				},
			},
		],
	},
	{
		id: 'score',
		title: { en: 'Score view and practising', de: 'Notenansicht und Üben' },
		scenes: [
			{
				shot: { en: 'score-voice-focus', de: 'score-voice' },
				title: { en: 'Notes in the browser', de: 'Noten im Browser' },
				text: {
					en: 'MusicXML is shown as notes and played in the browser. Choose your voice to hear it louder or alone, with tempo and loops.',
					de: 'MusicXML erscheint als Notenbild und spielt im Browser. Wähle deine Stimme, um sie lauter oder allein zu hören, mit Tempo und Schleife.',
				},
				highlight: { en: [1, 12, 44, 17], de: [1, 30, 98, 68] },
				zoom: true,
			},
			{
				shot: 'practice-audio',
				title: { en: 'Practice files', de: 'Übe-Dateien' },
				text: {
					en: 'Where the rights allow it, the conductor and the archive management make WAV or MIDI files per voice. Every file is recorded.',
					de: 'Wo die Rechte es erlauben, erstellen Chorleitung und Archivverwaltung WAV- oder MIDI-Dateien je Stimme. Jede Datei wird protokolliert.',
				},
				highlight: { en: [32, 13.5, 36, 13], de: [2, 8, 96, 14] },
			},
			{
				shot: 'review-points',
				title: { en: 'Checking transcriptions', de: 'Übertragungen prüfen' },
				text: {
					en: 'Uncertain spots of a transcription become review points. Play the passage, then decide: right, correct it or ask.',
					de: 'Unsichere Stellen einer Übertragung werden zu Prüfpunkten. Spiel die Stelle ab und entscheide: stimmt, korrigieren oder nachfragen.',
				},
				highlight: [67.5, 61, 31.5, 38.5],
				zoom: true,
			},
			{
				shot: 'revisions',
				title: { en: 'Revisions', de: 'Stände' },
				text: {
					en: 'Every correction of a MusicXML file becomes a new revision. So everyone knows which state of the notes the choir sings.',
					de: 'Jede Korrektur einer MusicXML-Datei wird ein neuer Stand. So weiß jeder, welchen Stand der Noten der Chor singt.',
				},
			},
		],
	},
	{
		id: 'concerts',
		title: { en: 'Concerts and programmes', de: 'Konzerte und Programme' },
		scenes: [
			{
				shot: { en: 'concert-planning', de: 'concert' },
				title: { en: 'Planning a concert', de: 'Ein Konzert planen' },
				text: {
					en: 'Put the programme together, see its duration and what still needs attention, and print a songbook or a programme booklet.',
					de: 'Stell das Programm zusammen, sieh die Dauer und was noch Aufmerksamkeit braucht, und drucke Liederbuch oder Programmheft.',
				},
				highlight: { en: [20, 29.5, 79, 12.5], de: [0.5, 23, 99, 14] },
			},
			{
				shot: 'calendar-dialog',
				title: { en: 'Into the calendar', de: 'In den Kalender' },
				text: {
					en: 'A concert and its preparation deadlines go into one of your Nextcloud calendars. An entry already there is updated, not added twice.',
					de: 'Ein Konzert und seine Vorbereitungsfristen kommen in einen deiner Nextcloud-Kalender. Ein vorhandener Eintrag wird aktualisiert, nicht verdoppelt.',
				},
			},
			{
				shot: 'task-question',
				title: { en: 'Questions and tasks', de: 'Fragen und Aufgaben' },
				text: {
					en: 'Ask about a passage or give a task to a role, right at the measure. The answer stays with the piece.',
					de: 'Frag nach einer Stelle oder gib einer Rolle eine Aufgabe, direkt am Takt. Die Antwort bleibt beim Stück.',
				},
			},
			{
				shot: 'folder-book',
				title: { en: 'Folder book', de: 'Mappenbuch' },
				text: {
					en: 'Which choir folder is out with whom, what it holds and what is missing. Names are removed by themselves after a while.',
					de: 'Welche Chormappe ist bei wem, was steckt darin und was fehlt. Namen werden nach einer Frist von selbst gelöscht.',
				},
				highlight: { en: [1, 46, 98, 52] },
			},
		],
	},
	{
		id: 'sharing',
		title: { en: 'Sharing with the choir', de: 'Mit dem Chor teilen' },
		scenes: [
			{
				shot: 'share-dialog',
				title: { en: 'Sharing a piece', de: 'Ein Stück teilen' },
				text: {
					en: 'Share a whole piece or some measures with the choir members, with their voice highlighted. Each link ends after at most six months.',
					de: 'Teile ein ganzes Stück oder einige Takte mit den Chormitgliedern, ihre Stimme hervorgehoben. Jeder Link endet nach höchstens sechs Monaten.',
				},
				highlight: [22, 13.5, 56, 6],
				zoom: true,
			},
			{
				shot: 'shared-with-me',
				title: { en: 'Shared with me', de: 'Mit mir geteilt' },
				text: {
					en: 'Choir members see only what was shared with them: view, listen and practise their voice, also on the phone.',
					de: 'Chormitglieder sehen nur, was mit ihnen geteilt wurde: ansehen, anhören und die eigene Stimme üben, auch auf dem Handy.',
				},
				highlight: [22.5, 44, 76.5, 9.5],
			},
			{
				shot: 'public-link',
				title: { en: 'Public links', de: 'Öffentliche Links' },
				text: {
					en: 'If the choir wants it, a piece in the public domain can go out without login, for instance to new singers.',
					de: 'Wenn der Chor es will, geht ein gemeinfreies Stück auch ohne Anmeldung hinaus, etwa an neue Sängerinnen und Sänger.',
				},
				highlight: [13, 35, 75, 15],
			},
			{
				shot: 'public-repertoire',
				title: { en: 'Public repertoire page', de: 'Öffentliche Repertoireseite' },
				text: {
					en: 'A page for the website: the works the choir sings, with life dates and scoring. Only what the archive management chooses.',
					de: 'Eine Seite für die Website: die Werke, die der Chor singt, mit Lebensdaten und Besetzung. Nur, was die Archivverwaltung auswählt.',
				},
			},
		],
	},
	{
		id: 'stage',
		title: { en: 'On stage and without a network', de: 'Auf der Bühne und ohne Netz' },
		scenes: [
			{
				shot: 'concert-folder',
				deFromEnglish: true,
				title: { en: 'Concert folder', de: 'Konzertmappe' },
				text: {
					en: 'The conductor opens the programme as a folder on the tablet, piece by piece, and keeps it for a concert without a network.',
					de: 'Die Chorleitung öffnet das Programm als Mappe auf dem Tablet, Stück für Stück, und behält es für ein Konzert ohne Netz.',
				},
				highlight: [0.5, 5, 23.5, 94],
			},
			{
				shot: 'stage-view',
				deFromEnglish: true,
				title: { en: 'Stage view', de: 'Bühnenansicht' },
				text: {
					en: 'Only the notes and the most needed buttons, large enough for the music stand. "Next" goes to the next piece.',
					de: 'Nur die Noten und die wichtigsten Knöpfe, groß genug für das Notenpult. „Weiter“ geht zum nächsten Stück.',
				},
				highlight: [1.5, 5, 58, 7],
				zoom: true,
			},
		],
	},
	{
		id: 'admin',
		title: { en: 'Settings and safety', de: 'Einstellungen und Sicherheit' },
		scenes: [
			{
				shot: 'settings-roles',
				title: { en: 'Roles and groups', de: 'Rollen und Gruppen' },
				text: {
					en: 'Roles belong to Nextcloud groups, never to single persons. Whoever has no role does not see the app.',
					de: 'Rollen hängen an Nextcloud-Gruppen, nie an einzelnen Personen. Wer keine Rolle hat, sieht die App nicht.',
				},
			},
			{
				shot: 'admin-settings',
				title: { en: 'Access to the archive folder', de: 'Zugriff auf den Archivordner' },
				text: {
					en: 'The app reads files with the rights of the person using it. A check shows who of the roles cannot open the folder yet.',
					de: 'Die App liest Dateien mit den Rechten der Person, die sie benutzt. Eine Prüfung zeigt, wer aus den Rollen den Ordner noch nicht öffnen kann.',
				},
				highlight: { de: [0, 30.5, 100, 40] },
			},
			{
				shot: 'backup-restore',
				title: { en: 'Backup and the way back', de: 'Sicherung und der Weg zurück' },
				text: {
					en: 'A complete backup is stored every week, and an export as CSV is always possible: your data never depend on the app.',
					de: 'Jede Woche wird eine vollständige Sicherung abgelegt, und ein Export als CSV geht immer: Deine Daten hängen nie an der App.',
				},
				highlight: { en: [1, 38, 98, 14] },
			},
			{
				shot: 'files-action',
				title: { en: 'Part of Nextcloud', de: 'Teil von Nextcloud' },
				text: {
					en: '"Open in Cantoria" in the Files app, the search, the calendar and the notifications: Cantoria is part of your Nextcloud, on your own server.',
					de: '„In Cantoria öffnen“ in der Dateien-App, die Suche, der Kalender und die Benachrichtigungen: Cantoria ist Teil deiner Nextcloud, auf deinem Server.',
				},
				highlight: { en: [77.5, 36.8, 10, 3.6] },
				zoom: true,
			},
		],
	},
]
