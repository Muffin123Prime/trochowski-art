# Website Piotr Trochowski · Malerei

Statische Website ohne Baukasten und ohne Datenbank. Sie läuft auf jedem
Hosting, das HTML-Dateien ausliefert (z. B. kostenlos auf Cloudflare Pages).

## Aufbau der Seite (von oben nach unten)

1. **Start**: 3D-Raum mit schwebenden Bildern, beim Scrollen fliegt man hindurch
2. **Statement**: kurzer Text, Wort für Wort eingeblendet
3. **01 Ausstellung**: die Bilder aus „A New Playground“ hängen an einer Wand, im echten Größenverhältnis
4. **02 Werkverzeichnis**: 3D-Galerie zum seitlichen Wischen (am Computer ziehen oder Pfeile) oder als Liste; hinter dem mittleren Bild leuchten seine Farben
5. **03 Aus der Nähe**: Zoom in Gedankentanz. Welches Bild, wie weit und wohin gezoomt wird, steht in `index.html` am Button `closeArt` (`data-open`, `data-img`, `data-zoom`, `data-focus`)
6. **Über Piotr**, **Ein Bild kaufen**, **Kontakt**

In der Detailansicht jedes Werks gibt es **„An Ihrer Wand ansehen“**:
das Bild hängt in Originalgröße an der Wand, gezeichnet wie ein Hängeplan: darunter
ein 200 cm breites Sofa, daneben eine Figur von 1,75 m als Maßstab. Die Wandfarbe
lässt sich umschalten. Auf iPhone und iPad kommt ein AR-Knopf dazu: die Seite baut
dann ein 3D-Modell in echter Größe, und die Kamera hängt das Bild an die echte Wand
(Apple AR Quick Look). Im AR-Bild gibt es einen Knopf „Werk anfragen“.
Die Größe kommt aus `size` in `works.js`. Fehlen die Maße, wird die lange Seite
auf 70 cm geschätzt und das auch so angezeigt.

## Dateien

| Datei / Ordner | Inhalt |
|---|---|
| `index.html` | Die Startseite mit allen Texten |
| `assets/js/works.js` | **Alle Daten der Werke**: Titel, Preis, Maße, Technik, Status, Stripe-Link, Ausstellung; oben `SITE` mit E-Mail und Instagram |
| `assets/img/works/` | Die 25 bearbeiteten Bilder (`w01.webp` groß, `w01-m.webp` klein; `w07-zoom.webp` für „Aus der Nähe“) |
| `assets/img/glow/`, `assets/img/amb/` | Vorab berechneter Farbschein jedes Bildes für die Werkreihe (winzige, weichgezeichnete Bilder; so muss der Browser nicht live weichzeichnen). Bei einem neuen oder ausgetauschten Werk müssen diese beiden Dateien neu erzeugt werden |
| `assets/css/style.css` | Aussehen: Farben, Schriften, Abstände |
| `assets/js/app.js` | Ausstellungswand, Werkreihe, Zoom, Menü, Detailansicht, „An Ihrer Wand“ mit AR, sanftes Scrollen mit dem Mausrad |
| `assets/js/stage.js` | 3D-Startseite |
| `assets/vendor/three.min.js` | 3D-Bibliothek Three.js (MIT-Lizenz, siehe `three.LICENSE.txt`) |
| `assets/vendor/usdz.min.js` | Baut das AR-Modell (USDZ-Exporter aus Three.js mit fflate, beide MIT-Lizenz, siehe `fflate.LICENSE.txt`). Wird nur auf iPhone und iPad geladen |
| `assets/fonts/` | Schriften Sofia Sans und Newsreader, selbst gehostet (SIL Open Font License, siehe `LICENSE-*.txt`) |
| `impressum.html`, `datenschutz.html`, `agb.html` | Rechtliche Seiten (noch Platzhalter) |
| `titel.html` (+ `assets/js/titel.js`, `assets/css/titel.css`) | Interne Seite **„Werke benennen“**, erreichbar unter `/titel`. Ein Werk pro Bildschirm, Titel eintippen, weiterwischen. Optional Jahr, Maße, Technik, Preis und Notiz. Wird nur im Browser des Geräts gespeichert; am Ende als Text teilen, kopieren oder als Datei speichern. Nicht verlinkt und für Suchmaschinen gesperrt, aber nicht passwortgeschützt |

## Werke pflegen (`assets/js/works.js`)

- `title`, `size`, `technique`, `year`: leere Felder werden nicht angezeigt.
- `price`: Zahl in Euro, z. B. `6400`. Bei `null` steht dort „Preis auf Anfrage“.
- `status`: `""`, `"reserviert"` oder `"verkauft"`.
- `buyLink`: Stripe-Zahlungslink. Ist er eingetragen, wird aus „Werk anfragen“ der Button „Kaufen“.
- `exhibition`: Werke mit Ausstellung **und** Maßen hängen automatisch an der Ausstellungswand.

Titel, Maße und Preise von Black Stripes, Gedankentanz, Sturzflug, Broken Memories
und Selbstportrait stammen von der Seite der MUMA Gallery Hamburg (Stand Dezember 2026).
Alle anderen Werke heißen vorerst „Ohne Titel“.

## Was noch fehlt (Platzhalter)

1. **Titel, Maße und Preise** der übrigen 20 Werke (mit der Seite `/titel` sammeln)
2. **E-Mail-Adresse und Instagram**: oben in `works.js` bei `SITE`
3. **Stripe-Links**: pro Werk bei `buyLink`
4. **Texte in `index.html`**: Statement, „Über Piotr“ und die drei Schritte bei „Ein Bild kaufen“ sind Entwürfe, bitte mit Piotr abstimmen
5. **Impressum, Datenschutz, AGB und Widerrufsbelehrung**: bitte mit einem Generator erstellen

## Lokal ansehen

Wegen der 3D-Grafik muss die Seite über einen kleinen Webserver laufen
(einfaches Doppelklicken auf `index.html` zeigt die schwebenden Bilder nicht).
Im Ordner zum Beispiel ausführen:

    python3 -m http.server 8000

und dann im Browser `http://localhost:8000` öffnen.

Bilder-Quelle: 46 gelieferte Fotos → 25 einzelne Werke (Doppelte aussortiert,
Handyfotos zugeschnitten, entzerrt und farblich korrigiert; Broken Memories
farblich an das Foto der Galerie angeglichen). Das Foto von Gedankentanz ist nur
1024 Pixel hoch; mit einem schärferen Foto wird der Zoom in „Aus der Nähe“ deutlich besser.
