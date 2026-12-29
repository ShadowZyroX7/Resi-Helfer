# Resi-Helfer

Ein Tampermonkey-Skript für [rettungssimulator.online](https://rettungssimulator.online), das Erweiterungen bringt. Es macht die Leitstelle übersichtlicher und spart Klicks. Gespielt wird aber weiter von dir: Das Skript alarmiert nur selbst, wenn du ein Fahrzeug zur Weiteralarmierung vormerkst.

## Installation

1. Installiere [Tampermonkey](https://www.tampermonkey.net/) in deinem Browser (Firefox, Chrome, Edge, LibreWolf …).
2. Öffne den Installations-Link: **[resi-helfer.user.js](https://raw.githubusercontent.com/ShadowZyroX7/Resi-Helfer/main/resi-helfer.user.js)**
3. Klicke in Tampermonkey auf **„Installieren“** und lade den Rettungssimulator neu.

Im Kontrollzentrum steht oben auf jeder Seite der Knopf **„Auf Update prüfen“**. Tampermonkey holt Updates auch selbst. Gibt es eine neue Version, zeigt das Skript außerdem einen **Update-Hinweis** oben im Kontrollzentrum und am Symbol. Ein Klick auf „Installieren“ holt sie sofort.

## Funktionen

Alle Funktionen lassen sich an- und ausschalten: auf der Seite **Module** (Zusammengehöriges auf einer Karte) oder einzeln in den **Einstellungen**, die gleich gruppiert sind. Dafür gibt es links neben deinem Namen ein Symbol, das das **Kontrollzentrum** öffnet. Es sitzt wie ein Fenster des Spiels neben der Karte (oder per Knopf über die ganze Breite) und merkt sich die zuletzt geöffnete Seite. Wachen aus Realbau und Planer lassen sich direkt auf der Karte zeigen.

**Leitstelle**
- **Einsatzstichwörter:** Vor jedem Einsatznamen steht ein Stichwort, abgeleitet aus Art und Größe des Einsatzes. Sind bei einem Brand oder einer Hilfeleistung Patienten dabei, kommt die Schreibweise für Personen in Gefahr (z. B. B2Y, F2Y, B2P). Stichwörter sind höchstens 4 Zeichen lang. Vorauswahl für Bayern, Hessen, Rheinland-Pfalz, Schleswig-Holstein, Thüringen oder allgemein (Einstellungen › Einsatzliste), jedes Stichwort ist änderbar. Die Zuordnung ist eine Schätzung, kein amtlicher Alarmierungsplan.
- **Karten-Filter:** Über den Knopf oben rechts auf der Karte blendest du Einsätze, Fahrzeuge, Fahrtwege, Wachen, Schulen, Krankenhäuser oder Leitstellen aus. „Karte zentrieren“ zoomt dann passend auf das, was sichtbar ist.
- **Lehrgangs-Restzeiten:** Klappst du eine Schule auf, zeigt jeder laufende Lehrgang eine Kachel mit Name, Schülerzahl und laufender Restzeit (Maus darauf: wann er fertig ist).
- **Fahrzeug-Statusleiste:** Zähler S1–S8 über den Wachen. Ein Klick filtert die Wachenliste nach diesem Status.
- **Einsatz-Tempo:** Über der Einsatzliste, in einer Zeile mit der Sortierung, stellst du per Aufklapp-Knopf um, wie oft neue Einsätze kommen (Pause, 30 s, 1 min …). Die Stufen liest das Skript aus dem Spiel. Unter „Freigaben“ ist die Leiste ausgegraut.
- **Einsatz-Countdown:** Restzeit neben laufenden Einsätzen.
- **Einsatzinfos:** Mögliche Vergütung direkt in der Einsatzliste.
- **Einsatzliste sortieren:** Wie im Spiel, nach Alarmierung, Restzeit, Vergütung oder Entfernung zur nächsten eigenen Wache. Der Pfeil dreht die Richtung um. Einsätze und Freigaben merken sich ihre Sortierung getrennt.
- **Eigene Fahrzeuge bei Freigaben:** Ein Symbol zeigt, wie viele deiner Fahrzeuge bei einer Verbandsfreigabe sind. Ab einer einstellbaren Anzahl gilt sie als versorgt (grün) und rutscht ans Ende der Liste.
- **Freigaben-Empfehlung:** Die drei Verbandsfreigaben mit dem besten Verdienst für die Fahrzeit bekommen „★ Empfohlen“. Bei „Freigaben“ lässt sich auch danach sortieren. Gerechnet wird Verbandsvergütung geteilt durch Fahrzeit plus 10 Minuten; die Fahrzeit ist geschätzt, vom nächsten passenden freien Fahrzeug aus.
- **Ankunftszeit (ETA):** An jedem fahrenden eigenen Fahrzeug in der Wachenliste steht die Restfahrzeit. Gelb heißt Anfahrt zum Einsatz, pink Transport, grau Rückfahrt zur Wache. Die Uhrzeit der Ankunft zeigt der Tooltip. Im Einsatzfenster steht sie bei „Fahrzeuge auf Anfahrt“. Die Zeit stammt aus der Route, die das Spiel auf der Karte abfährt.
- **Wachen-Notizen:** Eigene Notizen an jeder Wache.
- **Personal:** Vorhandenes und benötigtes Personal pro Wache (nicht bei Leitstellen, Schulen und Krankenhäusern).
- **Personal-Mehrfachauswahl:** Im Wachenfenster (Reiter „Personal“) mehrere Personen auf einmal auswählen – per Kästchen, Shift für einen Bereich oder nach Merkmal (z. B. „ohne Lehrgang Gefahrgut“) – und gemeinsam einem Fahrzeug zuweisen oder für Lehrgänge vormerken.
- **Tagesleiste:** Eigene Einsätze, freie Fahrzeuge und Tagesverdienst in der Kopfzeile.
- **Reiter-Zähler:** Neue und gesamte Einsätze an den Reitern „Einsätze“ und „Freigaben“.

**Statistik**
- Auswertung nach Tag, Woche, Monat, Jahr und gesamt – direkt aus dem Münzverlauf des Spiels: Verdienst, Ausgaben, Bilanz, Einsätze, Ø pro Einsatz, Diagramm, häufigste Einsätze und Ausgaben nach Art.
- **Einsätze nach Uhrzeit:** Zu welcher Stunde die meisten Einsätze abgeschlossen werden.
- **Fahrzeug-Auslastung:** Alarme und Einsatzzeit je Fahrzeug sowie der Anteil der Zeit im Einsatz. Erfasst wird, solange die Leitstelle offen ist.

**Fuhrpark**
- Alle Fahrzeuge nach Typ oder nach Wache, einklappbar, mit Anzahl je Gruppe, Status und einem ungefähren Kilometerstand je Fahrzeug. Die Kilometer misst das Skript an den Fahrtrouten, die das Spiel auf der Karte abfährt, solange die Leitstelle offen ist.

**Varianten-Checker**
- Große Einsatzvarianten mit Verdienst und Anforderungen, abgeglichen mit deinem Fuhrpark. Daten aus dem BRV Verdienst-Helfer des Bayerischen ReSi Verbunds (Stand 22.01.2026), mit Einverständnis.

**Freischalt-Planer**
- Vergleicht alle Einsätze (und die großen Varianten) mit deinem Fuhrpark und dem Realbau: Was ist schon machbar, was wird durch geplante Fahrzeuge machbar, und was ist noch nicht geplant?
- **Nächster bester Schritt:** die Käufe mit dem besten Verhältnis aus Verdienst der freigeschalteten Einsätze und Kosten (inklusive Ausbau und Neubau), samt Wache.
- Fehlt ein Fahrzeug im Realbau, schlägt der Planer eine passende Wache vor. Mit „+ Vorschlag ins Soll“ trägst du ihn direkt ein.
- Als „machbar“ gilt ein Einsatz, wenn die benötigten Fahrzeuge vorhanden sind. RTW/NEF für Patienten und Personal werden nicht geprüft.

**Realbau**
- **Leitstellen:** Die Wachen stehen wie im Spiel unter ihrer Leitstelle. Zugeklappt verschwinden alle untergeordneten Gebäude, der Kopf zeigt weiter Anzahl, Stand und Kosten. Auch vorgemerkte Wachen lassen sich einer Leitstelle zuordnen.
- **Soll/Ist pro Wache:** Trag ein, welche echten Fahrzeuge an einer Wache stehen. Das Skript vergleicht mit deinem Spielstand und zeigt, was noch fehlt und was es kostet (Preise aus dem Fahrzeug-Shop). Mit „Ist übernehmen“ startest du vom aktuellen Bestand. Pro Fahrzeug lässt sich ein Funkrufname vormerken.
- **Realbau im Wachenfenster:** Im Reiter „Fahrzeuge“ jeder Wache zeigt eine Karte Soll/Ist, was noch fehlt, die Kosten und die vorgemerkten Funkrufnamen (✓ wenn schon vorhanden).
- **Kosten inkl. Ausbau:** Fehlen Stellplätze für die geplanten Fahrzeuge, rechnet das Skript den Ausbau mit ein (Staffel: Stufe 1–3 je 5.000, 4–6 je 10.000 …). Die Start-Stellplätze je Wachentyp (z. B. Polizei 2, Rettungswache 1) liest es aus dem Wachenfenster.
- **Kauf-Assistent:** Im Fahrzeug-Shop einer Wache sind die Fahrzeuge markiert, die laut Soll noch fehlen. Oben steht eine Übersicht mit Kosten. An jedem Fahrzeug steht der nächste vorgemerkte Funkrufname zum Kopieren.
- **Wachen vormerken:** Noch nicht gebaute Wachen planen – mit Typ, Notiz, Soll, Funkrufnamen und Baukosten. Ist sie gebaut, überträgt „Ist gebaut → übernehmen“ alles auf die echte Wache.
- **Vorgemerkte Wachen beim Kauf:** Im Gebäude-Shop und im Fenster „Neue Wache“ stehen deine vorgemerkten Wachen – Name und Adresse kopieren, oder per Knopf direkt ins Namensfeld bzw. in die Ortssuche eintragen.

**Alarme**
- **Töne** (ein Modul, einzeln unter Einstellungen › Töne & Hinweise): Sprechwunsch (S5) und neuer Anruf, mit Lautstärke und Probehören. Dazu die Desktop-Benachrichtigung.

**Einsatzfenster**
- **Freigabe-Hinweis:** Das Skript merkt sich bei eigenen Einsätzen Lagemeldung und Fahrzeuge vor Ort und lernt aus dem Münzverlauf, was die Variante gebracht hat. Ab welchem Betrag sich eine Freigabe lohnt, stellst du selbst ein.
- **Einsatz-Check:** Benötigte Fahrzeuge, was schon vor Ort, unterwegs oder ausgewählt ist, dazu Vergütung und Dauer.
- **Notarzt-Anzeige:** Neben „Patienten vor Ort“ steht, wie viele Notärzte gebraucht werden oder schon da sind.
- **Listenfilter:** „Nur benötigte“ und ein Umkreis in km.
- **Hotkeys (frei belegbar):** Alarmieren, Freigeben, Anlegen, mit Zusatztaste jeweils auch „& Schließen“ bzw. „& öffnen“. Mit **A** / **D** springst du zum vorherigen bzw. nächsten Einsatz, mit **Alt+Enter** alarmierst du und springst danach zum nächsten Einsatz.
- **Weiteralarmierung:** Im Einsatzfenster merkst du Fahrzeuge vor, die noch an einem anderen Einsatz gebunden sind. Die Liste zeigt Fahrzeugtyp und ungefähre Entfernung, die nächsten zuerst. Sobald sie dort fertig sind (Status 1/2), alarmiert das Skript sie automatisch zu diesem Einsatz. Dafür muss die Leitstelle offen sein. Ist der Zieleinsatz vorher erledigt, verfällt die Vormerkung. Mit ✕ brichst du sie ab.
- **Stichwort fokussieren:** Beim Anlegen eines Einsatzes steht der Cursor sofort im Einsatzstichwort.

## Datenschutz

Alle Einstellungen und Notizen bleiben lokal in deinem Browser. Das Skript spricht mit dem Rettungssimulator selbst und lädt von GitHub nur die eigene Versionsnummer (Update-Hinweis).

## Für Entwickler

```
node build.js <github-benutzer> [repo-name] [autor]
```

Der Befehl baut `resi-helfer.user.js` aus `resi-helper.js`. Für ein Update erhöhst du `VERSION` in `resi-helper.js`, baust neu und lädst die Datei hoch.

Zum Entwickeln gibt es einen Lader mit lokalem Server: `node server.js` starten und `resi-helper-loader.user.js` in Tampermonkey installieren. Dann reicht nach jeder Änderung ein F5 im Spiel.
