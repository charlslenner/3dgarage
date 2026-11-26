# Garage 3D – Interactive Workshop

Eine installierbare 3D-Werkstatt für den Ford Mustang Foxbody 5.0 V8 von 1989. Als Karosserie dient das dreitürige LX-Hatchback. Fahrzeug und Bauteile sind prozedurale, vereinfachte Modelle. Die Explosionsansichten veranschaulichen den Aufbau.

## Kostenlos über GitHub Pages veröffentlichen

1. Das ZIP vollständig entpacken. Auf GitHub ein **öffentliches** Repository anlegen, zum Beispiel `garage-3d`. GitHub Free unterstützt Pages für öffentliche Repositories.
2. Den **Inhalt** des entpackten Pakets ins Hauptverzeichnis des Branches `main` hochladen und committen. Im GitHub-Webinterface geht das über **Add file → Upload files**. `index.html`, `sw.js`, `manifest.webmanifest`, `style.css` und die Ordner `app`, `vendor`, `fonts` und `icons` müssen direkt im Hauptverzeichnis stehen. Die Ordnerstruktur beim Hochladen beibehalten.
3. **Settings → Pages → Build and deployment** öffnen. Bei **Source** „Deploy from a branch“ wählen. `main` und `/(root)` einstellen und mit **Save** speichern.
4. Nach der Bereitstellung **Visit site** öffnen. Bei einem Repository namens `garage-3d` lautet die Adresse `https://DEIN-NAME.github.io/garage-3d/`. Alle Pfade sind relativ und funktionieren auch bei anderen Repository-Namen.

[GitHub-Dokumentation zur Veröffentlichungsquelle](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Smartphone und Offline-Modus

- **iPhone mit Safari** – Die Pages-Adresse öffnen. Über **Teilen → Zum Home-Bildschirm** hinzufügen. Falls angezeigt, **Als Web-App öffnen** aktivieren.
- **Android mit Chrome** – Im Menü **⋮ → App installieren** oder **Zum Startbildschirm hinzufügen** wählen. Die genaue Bezeichnung hängt von der Chrome-Version ab.
- Die installierte App einmal mit Internetverbindung öffnen und auf **Offline bereit** warten. Danach lässt sie sich auch im Flugmodus über ihr Symbol starten. Der Offline-Speicher gehört zum jeweiligen Browser bzw. zur installierten App. Nach dem Löschen von Website-Daten ist ein neuer Online-Start nötig.

## Bedienung

| Aktion | Bedienung |
| --- | --- |
| Fahrzeug oder Baugruppe drehen | Mit einem Finger ziehen. Mit der Maus ziehen funktioniert ebenfalls. |
| Zoom ändern | Zwei Finger spreizen oder zusammenziehen. Alternativ `+`, `−` oder das Mausrad verwenden. |
| Plattform drehen | **Drehteller** antippen, zum Stoppen **Anhalten** wählen. |
| Baugruppe untersuchen | Markierung 01–04, eine Baugruppenkarte oder ein sichtbares Teil antippen. Die Kamera fährt zur Baugruppe und die Umgebung des Teils blendet aus. |
| Zerlegen und zusammensetzen | **Explosionsansicht** und anschliessend **Zusammenfügen** antippen. Ein erneuter Druck kann die Bewegung jederzeit umkehren. |
| Einzelteil hervorheben | Das Bauteil oder seinen Namen antippen. Der Inspektor zeigt seine Funktion. Ein zweites Antippen hebt die Markierung auf. |
| Übersicht wiederherstellen | **Fahrzeug** öffnet die Gesamtansicht. Das Fadenkreuz in den Eckklammern stellt die Kamera der aktuellen Ansicht zurück. |

## Lokal ausprobieren

Im entpackten Verzeichnis `python3 -m http.server 8000` starten (unter Windows alternativ `py -m http.server 8000`) und auf demselben Rechner `http://localhost:8000/` öffnen. Auf dem Smartphone die HTTPS-Adresse von GitHub Pages verwenden. Service Worker benötigen HTTPS oder `localhost`. Ein Doppelklick auf `index.html` startet keinen Webserver.

## Technik und Lizenzen

Statisches HTML, CSS, JavaScript-Module, Three.js r160 und WebGL. Three.js, der Geometriehelfer, die lokalen Schriften und die App-Icons sind im Paket enthalten. Im Betrieb werden keine externen Ressourcen angefordert. Die Lizenztexte liegen unter `vendor/THREE-LICENSE.txt` und `fonts/OFL.txt` (Barlow Condensed). Bei einer späteren Änderung veröffentlichter Dateien die Versionsnummer `v1` in `sw.js` erhöhen. Die neue Version wird aktiv, sobald die vorherige App geschlossen wurde und der Browser das Update installiert hat.
