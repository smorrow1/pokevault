# PokéVault — Projektkontext für Claude Code

> Diese Datei wird von Claude Code beim Start automatisch gelesen. Sie enthält den
> gesamten Kontext, Architektur-Entscheidungen und offene Punkte, damit keine Arbeit
> verloren geht. Bei größeren Änderungen bitte diese Datei mit aktualisieren.

## Was ist das?

PokéVault ist eine **Single-File Progressive Web App** (eine einzige `index.html`) zum
Erfassen, Bewerten und Vervollständigen einer Pokémon-Karten-Sammlung. Sie wurde als
Überraschungsgeschenk für den ~10-jährigen Sohn des Besitzers gebaut. Die App läuft als
PWA (über GitHub Pages gehostet, "Zum Home-Bildschirm" auf iOS) — **kein App Store, kein
Backend, kein Build-Schritt**.

Repository: https://github.com/smorrow1/pokevault — die Datei heißt dort `index.html`.

## Wichtigste Design-Prinzipien (nicht ohne Grund ändern)

1. **Eine einzige HTML-Datei** (plus `sw.js`). Kein Build-System, keine externen JS-Module.
   CSS und JS sind inline. Das ist bewusst so — es hält die App wartbar und sofort deploybar.
   **Einzige bewusste Ausnahme:** `sw.js` (Service Worker) liegt als eigene Datei vor, weil
   ein SW technisch nicht inline registriert werden kann (Scope). Wenn das Projekt stark
   wächst, wäre ein Wechsel zu Vite + Vanilla-JS-Modulen der nächste Schritt, aber erst
   wenn es wirklich nötig ist. Zweite Ausnahme: `apple-touch-icon.png` (180×180, deckend) ist das
   Homescreen-Icon, weil iOS dafür eine PNG-Datei braucht. Dasselbe Logo liegt als Inline-SVG in der Topbar.
2. **Mobile-first, iOS-first.** Primär getestet auf iPhone (Vater: iPhone 17 Pro, Sohn:
   iPhone 12). Touch-Targets großzügig, kindgerecht.
3. **Kein Overengineering.** Lieber pragmatische, robuste Lösungen als "schlaue" fragile.
   (Beispiel: Es gibt inzwischen einen **leichtgewichtigen Auto-Auslöser** — reines JS,
   Schärfe- + Bewegungsmessung auf einem groben Raster. Schwere CV-Libs wie OpenCV werden
   weiterhin bewusst vermieden, weil sie auf älteren iPhones träge liefen.)
4. **Daten gehören dem Nutzer.** Alles in localStorage; Export/Import als Backup ist
   Pflicht, weil ein geleerter Cache sonst die Sammlung vernichtet.

## Technische Architektur

### Datenquellen (APIs)
- **TCGdex** (`api.tcgdex.net/v2/...`) — kostenlos, kein Key nötig. Liefert Kartendaten,
  Bilder, Set-Infos und **Preise**. Preise stammen von **Cardmarket** (EUR), Felder:
  `pricing.cardmarket.{trend, avg7, avg30, avg, updated}`. Auch `pricing.tcgplayer` (USD)
  wird wo vorhanden angezeigt. Nicht jede Karte hat Preisdaten → "Kein Preis" ist normal.
  - Karten-Suche: `/v2/{de|en}/cards?name=...` (zuerst DE, dann EN als Fallback)
  - Karten-Detail: `/v2/en/cards/{id}` (Detail immer EN wegen Preisdaten)
  - Set-Kartenliste (für "fehlende Karten"): `/v2/en/sets/{setId}`
- **Anthropic API** (`api.anthropic.com/v1/messages`) — für die Kamera-Erkennung
  (Claude Vision liest Name + Kartennummer vom Foto). Nutzt den **eigenen API-Key des
  Nutzers** (Header `x-api-key` + `anthropic-dangerous-direct-browser-access: true`).
  Modell: `claude-sonnet-5-6` mit `effort: 'low'`. Es denkt immer nach, und das zählt zu `max_tokens`: nicht wieder auf 300
  senken, sonst wird die Antwort abgeschnitten. Im Test mit 12 echten Kartenfotos las es mehr Nummern richtig als `claude-sonnet-4-6`,
  gleich schnell. **WICHTIG:** Der Nutzer braucht Guthaben auf seinem
  Anthropic-Konto, sonst kommt "credit balance too low" (wird freundlich abgefangen).
  Die manuelle Suche funktioniert komplett ohne API-Key.

### localStorage-Schlüssel
- `pokevault_v6` — die Sammlung (Array von Karten-Objekten). **Versionierter Key**: bei
  Breaking Changes am Datenmodell hochzählen (v7, ...) und ggf. migrieren. (Noch v6.)
- `pokevault_apikey` — Anthropic API-Key (Klartext, nur lokal)
- `pokevault_achievements` — Array freigeschalteter Achievement-IDs
- `pokevault_achievementTimes` — `{id: ts}` Freischalt-Zeitstempel (für Detail-Ansicht)
- `pokevault_challengeStart` — Anker-Timestamp (Montag) der Wochen-Challenges
- `pokevault_challengesDone` — `{absoluteWeek: ts}` erledigte Challenges
- `pokevault_setCache` — gecachte TCGdex-Set-Kartenlisten (TTL 7 Tage, getrimmt)
- `pokevault_wishlist` — Wunschliste: Array `{setId, set, setDe, localId, name, nameDe, image}`
- `pokevault_autoCapture` — Auto-Auslöser an/aus (`'0'` = aus)
- `pokevault_lastBackup` — Timestamp des letzten Backups
- `pokevault_viewMode` — `grid` | `list` | `sets`
- `pokevault_installHintDismissed` — ob der iOS-Install-Hinweis weggetippt wurde
- `pokevault_onboardingDismissed` — ob der Erststart-Hinweis weggetippt wurde
- `pokevault_collectorName` — optionaler Sammler-Name (zeigt „{Name}' Sammlung" in der Topbar)
- `pokevault_level` — höchstes erreichtes Trainer-Level (nur damit ein Aufstieg genau einmal gefeiert wird)
- `pokevault_quiz` — `{xp, best, day, today}`: Quiz-XP gesamt, Rekord in Sternen, heute schon verdiente XP
- `pokevault_arena` — Anzahl besiegter Arena-Trainer (immer der Reihe nach)
- `pokevault_secret` — Szene mit dem geheimen Gegner schon gesehen
- `pokevault_cups` — Anzahl gewonnener Turniere
- `pokevault_stars` — `{ARENA-Index: [bool, bool, bool]}`: Sterne je Trainer, Reihenfolge wie `STARS`
- `pokevault_tower` — höchste geschaffte Etage im Endlos-Turm
- `pokevault_towerRun` — laufender Aufstieg (Etage, Team mit KP, verbrauchte Karten, nächster Gegner), fehlt ohne Aufstieg
- `pokevault_guests` — Gast-Trainer (höchstens 12): Name, Figur, Spruch, drei Karten mit Kampfdaten, Siege/Niederlagen
- `pokevault_figure` — eigene Trainer-Figur als Text (`FIG_KEYS`)
- `pokevault_look` — gewähltes Design (`blau`|`rot`|`neon`|`pixel`|`gold`)
- `pokevault_favCard` — `uid` der Lieblingskarte auf der Trainer-Karte (Default = teuerste Karte)
- `pokevault_sound` — Sounds an/aus (`'0'` = aus)
- `pokevault_lang` — UI-Sprache `de`|`en` (Default = Gerätesprache)

### Seiten und Design-Standard (seit v49)
- **Vier Tabs** (`.tabbar`, `showTab()`): Start, Sammlung, Alben, Spielen, dazu in der Mitte der Scan-Knopf (`#scanTrigger`).
  Alle Seiten sind `<main class="tab">` in derselben Datei, CSS zeigt die zu `body[data-tab]` passende. Die App startet immer auf Start.
- **Der Scan-Ablauf lebt auf Start.** Alles, was dort etwas anzeigt (`startScan()`, `changeEdition()`), ruft vorher `showTab('home')`.
  Solange Erkennung, Auswahl oder Treffer offen ist, blendet eine `:has()`-Regel den Rest der Startseite aus.
- **Fenster sind Bottom-Sheets** (`.modal`). Oben Titel (`.sheet-title`, im Duell über `sheetHead()`), geschlossen wird nur über das
  mitlaufende X (`.modal-close`), kein zusätzlicher „Schließen"-Knopf.
- **Bausteine** stehen als Block „Design standard" oben im `<style>`: `.btn` (`.quiet`, `.plain`), `.btns`, `.panel`, `.tiles`/`.tile`,
  `.field`, `.seg`, `.sheet-title`, `.sec-title`, `.hint`, `noteHtml()` für Hinweise. Neue Oberflächen daraus bauen, keine eigenen Knopf-Stile.
- **Regeln:** ein farbiges Element pro Seite, sonst ruhig. Reihenfolge der Knöpfe: gefüllt, `quiet`, `plain`. Sehr wenige Worte. Schriftgrößen
  26/22/17/15/13, nichts unter 12px, keine Versal-Überschriften. Radius `--r-l` oder `--r-m`, Rahmen 1px, Tippflächen ab 44px.
- **Karte löschen** geht nur im Karten-Fenster ganz unten (früher ein X auf jeder Karte, zu leicht aus Versehen), „Rückgängig" bleibt.

### CSS / Theming
- **Look (seit v26):** Blau/Gelb im Sammelkarten-Spiel-Stil. Schrift `ui-rounded` (auf iOS SF Rounded,
  kein Download), Buttons mit fester Unterkante (`--c-press`/`--c-edge`), Strahlen-Muster per
  `repeating-conic-gradient`. Kartenrahmen in **Typ-Farbe** (`data-type` → `--ty`, aus `types[0]`;
  ältere Scans ohne `types` bekommen Blau), **Holo-Rahmen** über `cardLook()`/`HOLO_RE`. In Listen
  KEINE Endlos-Animationen oder Blend-Modes (iPhone 12).
- **Design-Tokens** liegen in `:root`: Marke (`--c-brand`, `--c-brand-d/-dd`), Flächen
  (`--c-surface`, `--c-surface-2`, `--c-ph`), Text (`--c-text`, `--c-n-444…ccc` Grautöne),
  Rahmen (`--c-border`, `--c-bd2`, `--c-track`), Akzente (`--c-mint`, `--c-mint-bd`, `--c-gold`,
  `--c-gold-tint`, `--c-brand-tint`) und **`--c-on-brand`/`--c-on-brand-2`** (helle Schrift auf
  der blauen Topbar — bleiben in BEIDEN Modi hell!). Neue Kernfarben über Tokens.
- **Dark Mode**: `@media (prefers-color-scheme: dark)` überschreibt die Tokens (folgt der
  iOS-Systemeinstellung, kein manueller Schalter). **Regeln, nicht regressieren:**
  - `--c-mint`/`--c-mint-bd` (historischer Name, seit v26 hellblau) sind **Flächen/Border** (werden
    dunkel) — für helle Schrift auf Blau **`--c-on-brand`** nutzen, sonst wird die Topbar-Schrift im Dark Mode unsichtbar.
  - `--c-brand` nicht als **Textfarbe** nutzen (zu dunkel im Dark Mode) → `--c-brand-d`.
  - `#fff` als **Fläche** → `var(--c-surface)`; `#fff` als **Schrift auf Farbe** bleibt `#fff`.
  - **Achtung:** Tokens NUR im `<style>`-Block und in `style="…"`-Attributen verwenden —
    NICHT in JS-Farb-Arrays (Konfetti) oder in `<head>`-Meta / SVG-Data-URIs (dort kein `var()`).
  - Inline-Textfarben in HTML/JS-Templates sollten Tokens nutzen, damit sie im Dark Mode
    lesbar bleiben.

- **Designs** (seit v31): `:root[data-look=…]` am Ende des `<style>`-Blocks, steht bewusst NACH dem Dark-Mode-Block
  und schlägt ihn per Spezifität. Neon, Pixel und Gold sehen in beiden Modi gleich aus, Rot hat eine dunkle Variante.
  Neue Komponenten in allen fünf Designs prüfen. `--frame` ist der Karten-/Trainer-Rahmen. Bei Neon und Gold ist
  `--c-brand` fast schwarz: gefüllte Buttons dort auf `--c-brand-d` setzen (Sammelregel am Ende).

### Karten-Datenmodell (ein Eintrag in der Sammlung)
```js
{
  uid,          // stabile lokale ID (NIE Array-Index für Referenzen nutzen!)
  name, set, setId, setTotal, serie, releaseDate, rarity,
  price,        // Zahl (Cardmarket trend/avg), 0 wenn unbekannt
  image,        // TCGdex Bild-URL (high.webp) — Listen leiten via thumbUrl() low.webp ab
  pricing,      // komplettes TCGdex pricing-Objekt (für Detail-Modal)
  cardId,       // TCGdex Karten-ID
  cardNumber,   // localId, z.B. "58"
  hp,           // Zahl oder null (für KP-Challenges; nur bei neueren Scans gesetzt)
  types,        // Array, z.B. ["Fire"] (TCGdex EN; für Typ-Challenges)
  addedAt,      // Timestamp
  nameDe,       // deutscher Name (`name` ist englisch), fehlende lädt `fillGermanNames()` nach. Anzeigen immer über `quizName(c)`!
  friend,       // optional: { n: Duelle, w: Siege, log: letzte fünf } für die Freundschaft
  duel          // optional: { v, hp, types, weak, atks } fürs Karten-Duell; hp 0 = kann nicht kämpfen
}
```

### Wichtige Architektur-Entscheidungen / gelöste Bugs (nicht regressieren!)
- **Stabile `uid` statt Array-Index.** Früher hat das Löschen bei aktivem Filter die
  falsche Karte erwischt. Alle Karten-Referenzen (openModal, removeCard, Edition-Tausch)
  laufen über `uid`. **Niemals** wieder auf den gefilterten Array-Index zurückfallen.
- **`fetchWithTimeout`**: `signal` muss VOR `...opts` stehen
  (`{ signal: ctrl.signal, ...opts }`), sonst gab es 400er.
- **Bild-Downscaling auf max. 1024px** vor dem Vision-Call (sonst zu große Payload → 400).
- **Such-Scoring** (`rankCards()`): exakter Name +100, Nummer +200, Set-Größe +200 (aus `/v2/en/sets`, einmal je App-Start), ähnliche
  Ziffern bis +30. So steht bei einem Lesefehler („17/165" statt „67/165") die richtige Karte vorn. Mit Nummer werden nur die
  besten 3 geladen, ohne 12, der Rest über „Mehr laden". Nach Änderungen `node tests/scan.js`. Sets aus Pokémon Pocket (IDs mit
  Großbuchstaben, z.B. `A1`) sind keine echten Karten und fallen raus.
- **Kamera-Rahmen** hat festes 5:7-Seitenverhältnis (echte Kartenproportion), NICHT
  prozentual zur Display-Höhe — sonst sah er auf iPhone 17 Pro vs. 12 unterschiedlich aus.
- **`frameRect(factor)` ist die einzige Quelle für den Bildausschnitt**: rechnet den sichtbaren Rahmen in
  Video-Pixel um. Messung (0.66) und Foto (1.12) nutzen sie beide. Die Schwellen sind auf 0.66 abgestimmt.
- **`scanToken`**: Jeder async Scan-Schritt prüft nach dem `await`, ob sein Token noch gilt. Sonst lief die
  Kamera nach „Abbrechen" während der Berechtigungsfrage weiter.
- **Bestes Foto im Countdown**: `bestFocus` vergleicht echte Pixel (192×192), das schärfste Bild liegt in `#snap`.
  Relativer Vergleich, also keine Schwelle zum Kalibrieren.
- **`searchAllCards` liefert `best`** nur, wenn genau eine Karte Nummer UND Set-Größe trifft, sonst wählt das Kind. Ist das Modell
  unsicher (`confident: false`), wird immer gewählt. Auf `confident: true` nie allein verlassen: Lesefehler kamen auch damit. Bei
  `ex`/`GX` werden beide Schreibweisen gesucht (TCGdex: „Glurak-ex" neu, „Glurak EX" alt), bei Icognito/Unown ohne den Buchstaben
  („Icognito A", „Unown [A]"). Immer `showSearchResult()` nutzen.
- **Karten hintereinander scannen** (`scanSeries`, `continueScan()`): Nach dem Speichern einer gescannten Karte öffnet sich die Kamera wieder,
  aber erst nach XP-Balken und Feier-Popups und nur, wenn niemand inzwischen etwas anderes macht. Schluss ist mit dem X der Kamera.
- **Eingabefelder mindestens 16px Schrift**, sonst zoomt iOS beim Antippen.
- **Schärfe-Indikator**: misst Kanten-Varianz im Bildzentrum (~6 fps, reines JS, kein
  Paket). Loop-Start hat einen Fallback-Timeout, falls iOS `onloadedmetadata` nicht feuert.
- **Thumbnails laden `low.webp`** (Helper `thumbUrl()` leitet aus der gespeicherten
  high.webp-URL ab). Nur Detail-Modal/Set-Detail nutzen high.webp. Nicht zurück auf
  `c.image` in Listen/Grid/Picker wechseln (Bandbreite/RAM).
- **Auto-Auslöser** verlangt scharf UND ruhig (Bewegung auf grobem 8×11-Raster, damit
  Handzittern toleriert wird) + Arming-Delay. Bewegung NICHT pixelweise messen (löste bei
  detailreichen Karten schon bei 1px Versatz aus). Schwellen: `MOTION_STABLE_THRESHOLD`,
  `AUTO_CAPTURE_DWELL_MS`, `AUTO_ARM_DELAY_MS`.
- **Scan ist ein Vollbild-Overlay** (`#videoWrap` fixed), Auslöser fest unten mit
  Safe-Area. Body-Scroll wird währenddessen gesperrt und in `hideCamera()` wieder freigegeben.
- **Service Worker (`sw.js`)**: HTML **network-first** (online immer frische Version, kein
  „stuck on stale"), Bilder/Font stale-while-revalidate, API-Hosts NIE cachen. Diese
  Reihenfolge nicht umdrehen, sonst kehrt das iOS-Cache-Update-Problem zurück.
- **Sounds nur über `playSound()`** und das eine gemeinsame `<audio>` (`sfx`): iOS erlaubt `play()` ohne Tippen
  (Auto-Auslöser) nur für ein Element, das schon in einem Tipp gestartet wurde. Kein Web Audio (war auf dem iPhone
  nicht hörbar). Die MP3s sind eigene Melodien, keine Originale aus den Spielen übernehmen.
- **Fang-Ablauf (v32)**: `captureFrame()` startet `recognizeShot()` (wirft nie) und parallel `throwBall()` →
  `wobbleUntil()`. Das Wackeln IST die Wartezeit, nach dem Ergebnis kommt keine extra Animation. Alles läuft über
  `anim()` (Web Animations, nur transform/opacity, respektiert „Bewegung reduzieren"); `resetCatch()` räumt auf.
  Die Zeiten in `throwBall()` stecken auch im Sound `throw`: nur zusammen ändern. „Gefangen" sagt die App erst in
  `addCard()`, vorher nur „erkannt", weil die Karte erst dann gespeichert ist.
- **Textfenster `say()`**: schließt per Tipp oder nach `hold` ms. Ein neues `say()` ersetzt das alte.
- **`addCard()` hält Popups und Level-Karte zurück** (`celebrationActive`, `xpFilling`), bis der XP-Balken voll ist.
- **Entwicklungs-Szene**: `EVO_LINES` ist eine feste Liste englischer Namen (ohne Baby-Pokémon), dadurch braucht sie kein
  Netz und kein neues Feld am Kartenmodell. `evoSpecies()` nimmt den längsten Treffer als ganzes Wort („Dark Charizard",
  „Raichu ex"). Läuft über die `celebrationQueue` vor den Popups. `EVO_MS` = Länge des Sounds `evolve`: nur zusammen
  ändern. Wechsel im Flackern nie schneller als 170 ms (Krampfanfall-Risiko).
- **Feier-Popups sind gequeut** (`showCelebration`), damit Erfolg + Challenge im selben
  Scan nacheinander statt übereinander erscheinen.

## Features (Stand v51)

- **Scan** als Vollbild-Overlay (5:7-Rahmen, Schärfe-Indikator, Tap-to-Focus,
  **Auto-Auslöser** bei scharfer+ruhiger Karte mit Countdown, Auto-Schalter) ODER
  manuelle Namenssuche (ohne API-Key). Während der Erkennung bleibt das Overlay mit Foto + Scan-Strahl offen
  (`#videoWrap.busy`); klappt sie nicht, gibt es „Nochmal scannen".
- **Editions-Picker** mit Set-Filter und "Mehr laden"; Auto-Sprung bei eindeutigem Treffer.
- **Duplikat-Erkennung**: bei bereits vorhandener Karte ist "Überspringen" die
  Primäraktion, "Trotzdem" fügt als Dublette hinzu.
- **Sammlung**: Suche, Mehrfach-Filter (Seltenheit/Wert/Set, einklappbares Panel mit
  Badge), Sortierung, **3 Ansichten** (Kacheln / kompakte Liste / nach Set gruppiert),
  **Alphabet-Sprungleiste** (bei Namens-Sortierung + >20 Karten).
- **Sammelalben** (Tab „Alben", `openSetDetail()`): jedes Set ist ein Album mit 9 Fächern pro Seite,
  fehlende Karten als Schatten. Geblättert wird per nativem Scrollen: leere `.album-stop` als Snap-Punkte, `.album-stage`
  ist `sticky`, `turnAlbum()` dreht nur das oberste Blatt. Blätter nicht per JS verschieben (ruckelt auf iOS).
- **Wunschliste**: Tipp auf eine Schattenkarte. `openWishes()` blendet vorhandene Karten nur aus, gelöscht wird nichts,
  so bleibt „Rückgängig" richtig. Verschicken als Text über das Teilen-Menü, Karten- und Set-Namen auf Deutsch.
- **Tab „Spielen"**: Karten-Duell als einziges farbiges Banner, Karten-Quiz, nächster Erfolg und alle Abzeichen.
- **Achievements**: 18 Abzeichen, Fortschritt in der antippbaren Detail-Ansicht,
  „Nächster Erfolg"-Nudge und 3 **geheimen** Erfolgen. Freischaltung mit Konfetti + Popup.
- **Trainer-Level** (`#trainerPanel` auf Start, mit Kartenzahl und Gesamtwert): XP werden in `getLevel()` aus Karten, Erfolgen, Challenges und
  Quiz-XP **abgeleitet**, nicht gespeichert. Feier nur über `syncLevel(true)`.
- **Trainer-Karte + Designs** (`openLevelInfo()`, Tipp auf die Level-Karte): kippbare Karte mit Name, Rang,
  Lieblingskarte, Erfolgen und Quiz-Rekord. Darunter die Designs, freigeschaltet über `LOOKS[].level`
  (höchstes je erreichtes Level zählt).
- **Partner-Karte** (`#partner`, oben auf Start): die Lieblingskarte (`favCard()`) begrüßt je nach Uhrzeit
  (`dayTime()`), freut sich über Karten von heute (die neueste steht klein daneben) und sagt bei jedem Tipp etwas
  anderes (`partnerLines()`). Alles aus Uhrzeit und `addedAt` abgeleitet, kein eigener Schlüssel. Nie auf Pausen
  hinweisen („lange nicht gesehen"): kein Druck.
- **Fang-Szene** beim Scannen (Wurf, Ball wackelt, Klick, Fanfare, oder die Karte springt wieder raus), **Textfenster**,
  **XP-Balken** nach dem Hinzufügen, **Blenden-Übergang** ins Quiz (`battleWipe()`).
- **Entwicklung** (`playEvolution()`): kommt die letzte fehlende Art einer Reihe dazu (Glumanda, Glutexo, Glurak), verwandeln
  sich die eigenen Karten ineinander. Nochmal ansehen über „Entwicklung ansehen" im Detail-Modal, auch für ältere Reihen.
- **Sounds** beim Auslösen, Treffer, Hinzufügen, im Quiz und bei Feiern, abschaltbar in den Einstellungen.
- **Karten-Quiz** (Tab „Spielen", ab 4 verschiedenen Karten mit Bild): eigene Karten am langsam schärfer
  werdenden Bild erkennen. `.quiz-img` zeigt nur das Artwork-Fenster, der Name darüber bleibt abgeschnitten.
  XP pro Tag gedeckelt (`QUIZ_XP_PER_DAY`), gespielt werden darf beliebig oft.
- **Duell-Menü** (`openDuelHome()`): oben die Arena als einziger farbiger Knopf, darunter ruhige Kacheln (`.tile`) mit Name und höchstens
  drei Worten. Muss ohne Scrollen passen. Neue Spielarten als Kachel, Erklärungen auf deren eigene Seite. Trainerliste: `openArena()`.
- **Karten-Duell** (Banner in „Spielen", `openDuelHome()`; zu zweit ab 6 Pokémon-Karten): zwei Spieler, das iPhone liegt zwischen ihnen, darum steht
  die obere Hälfte auf dem Kopf (`.duel-half.far`). Je 3 Karten, 1 Kraft pro Zug, Angriffe kosten so viel Kraft wie auf der Karte.
  Schaden nur über `duelDamage()`: Anteil der gegnerischen KP statt aufgedruckter Zahl, damit kleine Karten Chancen haben.
  Nach Änderungen daran `node tests/duel.js`. Kampfdaten liegen als `duel` auf der Karte (offline spielbar), alte Stände
  (`duel.v` < `DUEL_DATA`) werden nachgeladen. Nach jedem `await` prüfen, ob `duel` noch dasselbe Spiel ist.
- **Arena** (im Karten-Duell, allein, ab 3 Pokémon-Karten): zehn Trainer aus `ARENA`, `duel.foe` ist der Index (fehlt bei zwei
  Spielern). Spieler 1 im Code ist dann der Computer: `duelBotMove()` denkt mit Wahrscheinlichkeit `skill`, sonst Zufall.
  Trainerkarten stehen mit Kampfdaten im Code (Set 151), eigene Namen, keine Figuren aus den Spielen (Rayene und Sönke auf Wunsch des Besitzers). Neue Trainer oder andere
  `skill`-Werte mit `node tests/duel.js` prüfen (Siegquote je Trainer). Jeder erste Sieg gibt 50 XP. `pokevault_arena` ist eine Anzahl: Reihenfolge nicht ändern.
  Der letzte (`secret`) ist geheim: Er taucht erst auf, wenn alle anderen besiegt sind und `playSecret()` lief. Vorher nirgends erwähnen.
  Er startet mit Kraft-Vorsprung (`energy`), weil große KP durch die Schadensregel allein nicht stärker machen.
  Die Pixel-Bilder (`TRAINER_ART`, Base64-PNG) sind selbst gezeichnet, keine Grafiken aus den Spielen übernehmen.
- **Spezialattacken**: `duelFx()` liest den englischen Kartentext und erkennt Gift, Brand, Schlaf, Lähmung, Verwirrung, Heilung,
  Schutz und Münzwurf, alles andere zählt nicht. Regeln nur in `duelUpkeep()` und `duelHit()` (ohne DOM, laufen im Test mit).
  Niemand setzt zwei Züge hintereinander aus (`rested`), Auswechseln heilt den Zustand.
- **Turnier** (`openDuelCup()`): drei Trainer nacheinander mit denselben drei Karten, dazwischen geheilt. Gibt nur einen Pokal
  (`pokevault_cups`), keine XP für den Turniersieg.
- **Endlos-Turm** (`openTower()`, im Karten-Duell): Schaden bleibt von Etage zu Etage, nach jedem Sieg eine von drei Hilfen (Trank,
  Kraft, frische Karte). Jede Karte darf pro Aufstieg nur einmal mit, darum hilft eine große Sammlung. Jede fünfte Etage ist ein Boss
  mit eigenen Karten, danach sind alle wieder fit. `duel.run` = laufender Aufstieg, gespeichert zwischen den Etagen (Pause geht immer).
  Schwierigkeit nur über `towerPower()`, danach `node tests/duel.js` (spielt ganze Aufstiege). XP nur für neue Rekorde.
- **Gast-Trainer** (`openGuests()`): ein Freund schickt sein Team als QR-Code oder Nachricht, kein Server. Der Code (`guestCode()` /
  `readGuestCode()`) enthält nur Karten-IDs, Name, Figur und Spruch; Kampfdaten kommen immer von TCGdex. Alles daraus ist fremde Eingabe:
  immer `esc()`. `duel.foe` ist beim Gast nur die Figur, `duel.guest` der Gast: keine Orden, Sterne oder XP.
  Kein Link im QR-Code: Er würde Safari öffnen, und dort liegt nicht die Sammlung der Homescreen-App.
- **Eigene Trainer-Figur** (`openFigure()`, in der Figurenauswahl bei Gast-Code und Live-Kampf): `figArt()` zeichnet sie im Code mit derselben
  Methode wie die Arena-Trainer (64×83). Eine Figur ist ein Text aus 11 Zeichen (`FIG_KEYS`): neue Auswahl nur hinten an die Listen anhängen.
  `figFromPhoto()` liest aus dem Selfie nur Haut-, Haar-, Kleiderfarbe und lange Haare, das Foto wird nie gespeichert oder verschickt.
  Gäste immer über `guestArt()`/`guestFace()` zeichnen, nicht über `trainerArt(fig)`.
- **Freundschaft** (`friendsFought()` am Ende jedes Duells): Karten zählen gemeinsame Kämpfe, Siege doppelt, Niederlagen nie negativ. Herzen
  (`FRIEND_STEPS`), Tagebuch im Detail-Modal, ab 5 Herzen eigener Rahmen (`.bff`). Macht Karten bewusst nie stärker.
- **Live-Kampf** (`openLive()`, im Karten-Duell): zwei Freunde, zwei iPhones, direkt verbunden per WebRTC. Nebeneinander scannen sie sich
  gegenseitig (`PL2` hin, `PL3` zurück, `packLine()`), das braucht keinen Dienst. Klappt das nicht, reißt die Verbindung ab oder ist der
  Freund woanders (`PL1` als Nachricht), hilft der öffentliche Dienst PeerJS beim Verbinden (`goOnline()`), vorher wird er nicht geladen.
  Beide Geräte rechnen dasselbe Duell: jeder ist bei sich Spieler 0, übertragen werden nur Züge (`sendMove()`), alle Münzen kommen aus
  `duel.rand` mit gemeinsamem Startwert. **In Duell-Regeln nie `Math.random()` direkt nehmen**, sonst laufen die Geräte auseinander
  (`duelSum()` merkt es und bricht ab). Beide brauchen dieselbe `APP_VERSION`. Nachrichten sind nummeriert und werden nach einer Pause
  nachgeschickt. Alles vom Freund ist fremde Eingabe: prüfen und `esc()`. Keine Orden, Sterne oder XP.
- **Sterne**: drei Aufgaben je Arena-Trainer (`STARS`, `starChecks()`), werden am Duellende von selbst erkannt, auch im Turnier.
- **3D-Karte** im Detail-Modal: `initTilt()` kippt `.card3d` zum Finger. `touch-action:pan-y` nicht entfernen,
  sonst lässt sich das Modal auf der Karte nicht mehr scrollen.
- **Wochen-Challenges**: jede Woche eine neue Aufgabe (12er-Zyklus, Scan-to-complete),
  z.B. „Karte mit B", „>130 KP", „Feuer-Pokémon".
- **Detail-Modal** pro Karte mit allen Preisdaten (Cardmarket EUR + TCGplayer USD).
- **Set-Detail mit Cache + Prefetch** (`pokevault_setCache`) → öffnet meist ohne Spinner.
- **Backup**: Export/Import als JSON, Backup-Erinnerung. Enthält seit v27 auch Erfolge, Challenges und
  Sammler-Name (`BACKUP_STATE_KEYS`; Restore nur bei leerer Sammlung). Der API-Key ist bewusst NICHT drin.
- **PWA**: Apple-Meta inline, "Zum Home-Bildschirm"-Hinweis, **Service Worker** (`sw.js`)
  für echtes Offline (Sammlung sichtbar) + schnelleren Wiederstart.
- **Sichtbarer Versions-Tag** in der Topbar (`APP_VERSION`).
- **Erststart-Onboarding**: wegklickbarer Willkommens-Block bei leerer Sammlung
  (erklärt Scan vs. Suche ohne API-Key). Nur einmal, danach gemerkt.
- **Dark Mode**: folgt automatisch der iOS-Systemeinstellung (kein Schalter).
- **Einstellungen-Menü** (Zahnrad in der Topbar → `openSettings()`, Reuse des Modals):
  bündelt **API-Key**, **Auto-Auslöser**- und **Sound**-Schalter und **Backup** (Export/Import) + Versions-Tag.
  Die früheren eigenständigen Sektionen `api-section`/`backup-section` wurden dorthin verlagert
  (Startseite aufgeräumt). Der versteckte `#importFile`-Input lebt jetzt auf Body-Ebene.
  Funktionen `saveApiKey`/`exportCollection`/`importCollection`/`updateBackupNote` unverändert
  wiederverwendet; `lastBackupNote` existiert nur, wenn das Menü offen ist (Update guarded).
- **Sammler-Name** (optional, im Trainer-Karten-Fenster): `updateTopbarGreeting()` zeigt „{Name}' Sammlung"
  (deutscher Genitiv: Namen auf s/x/z nur Apostroph), sonst Default „Deine Karten-Sammlung".

## Deployment-Workflow

1. Änderungen an `index.html` (ggf. `sw.js`) machen.
2. Versions-Marker im Kommentar oben **und** `APP_VERSION` hochzählen (`PokéVault vX — ...`)
   — der Tag ist in der Topbar sichtbar, so sieht man nach dem Deploy, ob die neue Version
   geladen ist.
3. Committen + nach GitHub pushen (Claude Code kann das). Merge nach `main` (GitHub Pages
   serviert `main`). **Hinweis:** `CLAUDE.md` lebt auf `main`; bei Feature-Branch-Merges
   bleibt sie durch den 3-Wege-Merge erhalten.
4. Dank Service-Worker (HTML network-first) kommt die neue Version online normalerweise von
   selbst. Bei hartnäckigem Cache: einmal neu laden; im Notfall PWA vom Homescreen löschen
   und neu hinzufügen. Wenn nur Assets festhängen, `CACHE`-Name in `sw.js` hochzählen.

## Konventionen

- Sprache der UI: **DE/EN umschaltbar** (Settings) via i18n-Schicht `STRINGS={de,en}` + `t(key,vars)`
  + `applyI18n()` (füllt `data-i18n`/`-ph`/`-html`-Attribute) + `setLang()`. **Stand: Schritt 2
  (vollständig)** — alle sichtbaren Strings sind übersetzt: statische Shell + Settings über
  `data-i18n`, dynamische Strings (Picker/Result/Detail-Modal, Toasts, Scan-/Kamera-Status,
  Backup-Notiz, Fehler) über `t()`. Die **Erfolge/Challenges-Texte** (Titel/Beschreibung) liegen
  nicht in `STRINGS`, sondern in der Map **`DYN_EN={ch:{}, ach:{}}`** (per-ID `[title, desc]`);
  Helfer **`chT/chD/achT/achD`** liefern EN, wenn `LANG==='en'` und ein Eintrag existiert, sonst
  das deutsche `o.title`/`o.desc` aus dem CHALLENGES/ACHIEVEMENTS-Array. **Neue Challenges/Erfolge:
  Eintrag in DYN_EN nicht vergessen.** Wichtig bei `innerHTML`-Templates: in `t()`-Variablen
  eingesetzte Werte selbst `esc()`'n (z.B. `t('res.dup',{name:esc(...)})`); bei `showError(t(...))`
  dagegen RAW übergeben (showError esc()'t die ganze Meldung). Neue sichtbare Strings IMMER über
  `t()`/`data-i18n`, nicht hartkodieren. Code-Kommentare: Englisch (kurz, wo nötig).
- Vor jedem Commit: JS-Syntax prüfen (`node --check` auf den extrahierten Script-Block).
- Klammer-Balance der ganzen Datei nach Edits gegenchecken.
- Keine externen JS-Libs einbauen ohne guten Grund (Ausnahmen: Tabler-Icons-Webfont via CDN;
  jsQR, qrcode-generator und PeerJS für Gast-Trainer und Live-Kampf, erst bei Bedarf geladen, feste Version + `integrity`-Hash, weil der API-Key im selben Speicher liegt).

## Mögliche nächste Schritte (vom Nutzer/Strategie genannt, NICHT umgesetzt)

- **Preishistorie** über Zeit (bräuchte eigenes Backend mit Speicherung).
- Tägliche Scan-Streak (falls Achievements gut ankommen).
- **Cardmarket-API direkt** statt TCGdex (genauere/vollständigere Preise, braucht aber
  Entwickler-Registrierung + Key).
- **Monetarisierung** (nur Hypothese, mit echten Nutzern testen): größtes Hindernis ist
  der eigene-API-Key-Zwang. Für ein echtes Produkt müsste die Erkennung über ein eigenes
  Backend gebündelt und eingepreist werden (Free-Tier mit Scan-Limit, Pro ~3–5 €/Monat
  mit unbegrenzten Scans + Cloud-Sync + Set-Fortschritt + Preisalarm).
  Zielgruppe laut Analyse: **Set-Komplettierer + Familien**.

## Bekannte technische Schulden

- `body.style.overflow='hidden'` beim Modal könnte bei einem Fehler zwischen open/close
  gesetzt bleiben (besser try/finally oder zentraler Modal-State).
- localStorage-Größenlimit: **gemessen unkritisch** — 200 Karten mit Pricing ≈ 92 KB
  (~465 B/Karte), 500 Karten ≈ 230 KB, weit unter dem 5-MB-Limit. IndexedDB-Migration
  daher bewusst **aufgeschoben** (Aufwand/Risiko > Nutzen für eine Kindersammlung).
- Listen-Render schreibt die ganze Liste per `innerHTML` (gemessen ~32 ms für 200 Karten →
  flüssig). Virtualisierung erst erwägen, wenn Sammlungen real >500–800 Karten werden.
- Gesamte Logik in einer Datei (~3200 Zeilen). Ab einem gewissen Punkt modularisieren.
