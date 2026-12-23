# Kavi – Der Fluch von Mondhain

Eigenständiges, browserbasiertes Pixel-Rollenspiel. **Version 5.0 – Verborgene Pfade:** sechs Regionen à 96 × 70 Kacheln (40.320 Außenkacheln statt 17.664), 26 Innenräume einschließlich sechs geheimer Höhlen, zwei zusammenhängende Kapitel. Originale Figuren und Spielwelt; keine Datenbank, keine KI-API und keine externen Laufzeitressourcen.

## Verborgene Pfade (V5)
* Vergrößerte, biomeigene Landschaften mit geschwungenen Wegen, Inseln, Lichtungen und abseitigen Schätzen. Die Weltkarte deckt Felder erst beim Erkunden auf; geheime Eingänge werden nicht markiert.
* Borik, Lumi und Ivo handeln mit Mondhammer, Rankenschere und Grabkralle. Ein Werkzeug bleibt im Inventar und öffnet passende Felsen, Wurzeln oder Bodeneingänge. Je ein Geheimort liegt in jeder Region; einige bergen für die Geschichte wichtige Gegenstände.
* Erkundung wird mit Handelsfunden belohnt. Sie wachsen nach 90 Sekunden aktiver Spielzeit nach und können u. a. bei Jori gegen Münzen eingetauscht werden. Dadurch ist Geldmangel kein dauerhafter Blocker.
* Rätsel verlangen eigene Schlüsse: vier Getrieberäder, fünf gekoppelte Leuchtkammern, ein steinernes Tor mit zwei Gegengewichten und drei drehbare Sternringe. Inschriften ergänzen sich; entdeckte Hinweise bleiben im Aufgabenbuch. Die Spielwelt verrät nicht die komplette Lösung.
* V4-Spielstände behalten Siegel, Münzen, Ausrüstung, Truhen-IDs, Erinnerungen und den Abschlussstatus. Noch nicht gelöste Maschinenrätsel erhalten die neuen Startanordnungen; die neuen Gebiete können auch nach Kapitel II erkundet werden.

## Kapitel II – Der Ruf der Dämmerung
Nach Kapitel I (Mondfluch aufheben) wartet Nox im östlichen Flüsterwald. Bestehende Spielstände bleiben einschließlich menschlicher Gestalt, Münzen, Siegeln und Inventar erhalten. Lerne den Lichtstoß und die freiwillige Verwandlung. Zwei Erinnerungen aus bekannten Gebieten und Glanzsplitter aus dem neuen Dämmerhain führen zur Kompasswerkstatt. Der Nachtkompass öffnet das Ruinenmoor mit drei Wächtern, Leuchtaltären und dem Echotempel. Heiltränke, ein zusätzliches Herz und kostenlose Rastplätze helfen unterwegs. Ein Scheitern kostet weder Geld noch Fortschritt. Der Rabe ermöglicht den freiwilligen Gestaltwechsel auch nach dem Ende.

**Steuerung:** F für Lichtstoß (auch eigene Touch-Taste), H für Heiltrank, E für Interaktion; die alten Übergänge und Spielstände bleiben kompatibel.

## Lokal spielen
```bash
python3 -m http.server 8080 --directory dist
```
Danach http://localhost:8080 öffnen. Tastatur (WASD/Pfeiltasten, E für Gespräche/Truhen/Rätsel, M für Karte) oder Touch-Steuerung. Offene Gebietsgrenzen und Türen werden ohne Bestätigung durchlaufen. Mondmünzen gibt es für Aufgaben und in 24 Truhen und durch Verkauf von Handelsfunden. Joris Handelshaus verkauft Hafenpass, Kristalllaterne und schnellere Wanderstiefel. Gesperrte Pfade zeigen die benötigte Ausrüstung oder Aufgabe an. Der Spielstand liegt lokal im Browser (LocalStorage); er bleibt daher an den Ursprung gebunden.

## Vorspann
Beim Laden läuft ein Vorspann im Stil eines 16-Bit-Moduls (`dist/intro.js`): „Tippen zum Starten“, „KAAI präsentiert“, drei Zeilen Geschichte, Titelbild mit Musik. Die Musik entsteht im Browser (Web Audio), es gibt keine Tondateien. Tippen oder eine Taste springt weiter, „Überspringen“ oder Esc führt sofort ins Startmenü, „♪ Ton an/aus“ (Taste M) wird im Browser gemerkt. Im Spiel läuft leise Hintergrundmusik (`dist/music.js`): je Region eine ruhige Melodie aus zwei Stimmen, abschaltbar im Pausenmenü („♪ Musik an/aus“); der Schalter gilt gemeinsam mit dem Vorspann. Am iPhone bleibt der Ton stumm, solange der Stummschalter an ist.

## Als App ablegen
Über „Zum Home-Bildschirm“ (iPhone: Teilen-Menü in Safari, Android: Browsermenü) landet das Spiel mit eigenem Symbol auf dem Gerät und startet ohne Browserleisten (`dist/manifest.json`, Symbole unter `dist/assets/icon-*.png`). Es braucht weiterhin eine Internetverbindung. Am iPhone hat die abgelegte App einen eigenen Speicher: Ein in Safari begonnener Spielstand wird nicht übernommen.

## Tests
```bash
node --check dist/game.js
node --check dist/intro.js
node --check dist/music.js
node tests/game.test.cjs
```
Der Logiktest prüft erreichbare Wege/Orte, Dialoge, Rätsel, sechs Siegel, das Sternenherz, Nebenaufgaben, direkte Karten- und Türübergänge, Sperren, Käufe, alle 24 Schatztruhen, das Spielende, V1/V2/V3/V4-Speichermigration, Touch- und Querformatsteuerung sowie die Musikdaten, Pixelschrift und Zeilenumbrüche des Vorspanns. Bereits beendete Spielstände behalten menschliche Gestalt und Siegel, starten in Mondhain mit 4 Mondmünzen pro bereits abgeschlossenem Siegel und können das neue Kapitel spielen. Zusätzlich werden alle sechs versteckten Zugänge, ihre Werkzeug-Sperren, die Gegengewichte, das Notizbuch und neue Rätsel geprüft. Der zweite End-to-End-Logiktest spielt Kapitel II durch: Sperren, Erinnerungen, Handwerk, Angriffe, Heilung, Respawn ohne Verlust, Wächter, Endrätsel und Gestaltwechsel. Browser- und Docker-Integrationstests ersetzen diese Prüfungen nicht.

## Hosting

Ziel: **https://kavi.kaai.at**. Eigenes Compose-Projekt `kavi` unter `/opt/kavi`, eigener Container ohne Host-Port, keine Daten-/Secret-Volumes, schreibgeschütztes Root-Dateisystem und Ressourcenlimits. Das interne Caddy bedient statische Inhalte auf 8080, ein bestehender Reverse Proxy übernimmt HTTPS. Beide sind über ein konfigurierbares Docker-Netz verbunden; Kavi hat keinen Zugriff auf die Daten-Volumes der anderen Anwendungen. Ein gemeinsames Proxy-Netz bedeutet aber keine vollständige Netzwerkisolation.

### Erstinstallation
1. Kontrollieren, dass die gewünschte Subdomain frei und als Workspace-Name reserviert ist. Im DNS dann einen spezifischen A-Record auf die IP des Zielservers einrichten.
2. Mit vorhandenem SSH-Zugang und Admin-Rechten zum Zielserver:
   ```bash
   git clone https://github.com/kasti/kavi-game.git
   cd kavi-game
   bash deploy/update.sh user@server proxy-netz proxy-container /pfad/zur/Caddyfile
   ```
   Der Ablauf nutzt den vorhandenen SSH-Zugang, prüft den Spielcode, überträgt ihn, startet den Container, prüft dessen Health-Endpoint aus dem Proxy-Netz und fügt ausschließlich den Kavi-Caddy-Block hinzu. Der vorhandene Proxy wird validiert, vor der Änderung gesichert und ohne Container-Neustart neu geladen. Bei einem Proxy-Reload-Fehler wird die vorherige Datei wiederhergestellt.
3. Der Block in `deploy/marketing.Caddyfile` muss auch in der Git-Quelle der bestehenden Proxy-Konfiguration stehen. Sonst kann der nächste Deployment-Lauf die Live-Konfiguration überschreiben.
4. Überprüfen: `curl -fsS https://kavi.kaai.at/healthz` und das Spiel im Browser öffnen. DNS und HTTPS-Validierung nicht als erfolgreich ansehen, bevor dieser Test bestanden ist.

### Updates
Nach einem Git-Pull vom Mac `bash deploy/update.sh user@server` erneut ausführen. Nur Kavi wird gebaut; das Marketing-System wird nicht neu gebaut oder neu gestartet.

Optional **automatische GitHub-Updates** alle 15 Minuten (erst nach erfolgreicher Installation):
```bash
ssh user@server 'bash /opt/kavi/current/deploy/enable-autoupdate.sh'
```
Bei öffentlichem Repository genügt HTTPS-Lesezugriff. Für ein privates Repository muss stattdessen ein eigener, ausschließlich lesender GitHub-Deploy-Key für Kavi eingerichtet werden (SSH-Alias `github-kavi`, verifizierte GitHub-Hostkeys); dann `enable-autoupdate.sh git@github-kavi:kasti/kavi-game.git` auf dem Server starten. Die automatische Aktualisierung übernimmt nur `dist/` aus GitHub, nicht zukünftige Docker-/SSH-/Proxy-Skripte. Die CI prüft den Code; nur vertrauenswürdige Committer sollten Zugriff auf main haben. Status: `systemctl status kavi-update.timer`, Protokoll: `journalctl -u kavi-update.service`. Abschalten: `systemctl disable --now kavi-update.timer`.

### Wiederherstellung
Vorherige Releases bleiben unter `/opt/kavi/releases/` erhalten. Bei einem fehlgeschlagenen Spielstart versucht die Deployment-Routine das vorherige Release wieder zu starten. Manuelle Wiederherstellung: `bash /opt/kavi/current/deploy/install-release.sh /opt/kavi/releases/<release> --game-only`. Proxy-Sicherungen liegen separat in `/opt/kavi/backups/`. Alte Kavi-Releases und Kavi-Images bei Bedarf separat bereinigen; kein globales Docker-Pruning aus diesem Projekt.

