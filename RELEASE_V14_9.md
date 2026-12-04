# MS31 Goalie Academy 14.9: Freigabestand

## Stand und Umfang
- V14.9-App-Dateien aus `7843e88851d881e1c6879926fab1306ee30d2f40`: vereinfachte Navigation, drei U13-Szenen, Hockey English mit Spielansagen und lokal fortsetzbare Tagesmissionen.
- Live-Referenz: `2b49110646fa97dbdedf75fe5398bc6fdc3c5484`. Die HTML- und Service-Worker-Dateien auf der bestehenden GitHub-Pages-Adresse stimmten am 04.12.2026 per Git-Blob-Prüfsumme mit dieser Referenz überein.
- Lernstands-Schlüssel, PWA-ID, URL-Pfad und Sicherungsformat V16 bleiben unverändert. Zwischenstände sind lokal und nicht Teil des Exportes.

## Technische Abnahme
- Playwright 1.65.2, Chromium und WebKit, 320/390/768/1280 px: Navigation, Goalie-IQ, U13-Spielrunde, Ansteuerung der Sprachausgabe, Datenexport und Wiederherstellung, Offline-Start und Fortsetzen der Mission.
- Zusätzlicher browserbasierter Test: tatsächlicher veröffentlichter 14.7-Code → 14.9. Lernstände blieben bytegleich; nach dem Wechsel in den Offline-Modus ließ sich eine bereits beantwortete Frage samt Feedback fortsetzen. Beide Browser bestanden.
- Vorbereitung, kein Merge und kein neues Deployment. Die echte iPhone-Stimme sowie der Safari-Start vom Home-Bildschirm sind noch nicht auf einem physischen Gerät geprüft.

## Letzter iPhone-Praxistest vor der Live-Freigabe
1. Auf dem iPhone die bisherige App öffnen und im Bereich Einstellungen eine Datensicherung exportieren. Keine Browserdaten löschen und das bestehende App-Symbol nicht entfernen.
2. Beim Test der neuen Version zunächst online öffnen und auf Version 14.9 achten; Lernstand im Bereich Fortschritt vergleichen. Beim Wechsel aus der älteren App nicht den alten Aktualisieren-Knopf zum Leeren des Caches verwenden: normal online neu öffnen.
3. Hockey English öffnen, eine Spielansage abspielen und mit „Nochmal hören“ wiederholen. Prüfen, ob ein verständlicher Ton ankommt.
4. Eine Tagesfrage beantworten. Flugmodus aktivieren, die App vollständig schließen und vom Home-Bildschirm starten. „Mission fortsetzen“ muss dieselbe Frage und Erklärung zeigen.
5. Bei Abweichungen vor einer Freigabe den betroffenen Schritt und die sichtbare App-Version notieren.

## Veröffentlichung und Rückweg
- Auf der bestehenden URL nur den geprüften Stand bereitstellen; nicht zusätzlich die PWA-ID, Domain oder den Pfad wechseln.
- Vor der Umstellung den bisherigen veröffentlichten Commit festhalten. Bei einem Fehler den vorigen Code wieder auf derselben URL bereitstellen. Keine Anweisung zum Löschen des Browser-Speichers geben; ein Code-Rollback stellt keinen alten Lernstand wieder her.
