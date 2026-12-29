// ReSi-Helfer – Hauptskript (wird vom Lader im Seitenkontext ausgeführt)
(function () {
  'use strict';
  if (window.__resiHelfer) return; // nicht doppelt laden
  window.__resiHelfer = true;

  const isMainPage = window.top === window && !!document.getElementById('departments');
  const isMissionFrame = /^\/mission\/\d+/.test(location.pathname) && !!document.querySelector('.detail-title[missionid]');
  const isDepartmentFrame = /^\/department\/\d+/.test(location.pathname) && !!document.getElementById('countUserPersonals');
  const isMissionNewFrame = /^\/missionNew\/\d+/.test(location.pathname) && !!document.getElementById('newMissionNameInput');
  const isBuildingShopFrame = (/^\/departmentShop\/?$/.test(location.pathname) || /^\/departmentNew\/\d+/.test(location.pathname))
    && !!document.querySelector('.detail-header');
  const isVehicleShopFrame = /^\/vehicleShop\/\d+/.test(location.pathname) && !!document.querySelector('.detail-header');
  if (!isMainPage && !isMissionFrame && !isDepartmentFrame && !isMissionNewFrame && !isBuildingShopFrame && !isVehicleShopFrame) return;

  console.log('[ReSi-Helfer] geladen:', isMainPage ? 'Leitstelle' : isMissionFrame ? 'Einsatzfenster'
    : isMissionNewFrame ? 'Einsatz anlegen' : 'Wache');

  // =====================================================================
  // Einstellungen (im Browser gespeichert)
  // =====================================================================
  const SETTINGS_KEY = 'resiHelfer.settings';
  const DEFAULTS = {
    statusbar: true,
    mapFilter: true,         // Filter-Knopf auf der Karte
    mapHidden: [],           // auf der Karte ausgeblendet (siehe MAP_LAYERS)
    schoolTimes: true,       // Restzeit der Lehrgänge an den Schulen
    stichwort: true,         // Einsatzstichwort vor dem Einsatznamen
    stwLand: 'BY',           // Vorauswahl nach Bundesland (siehe STW_PRESETS)
    stwCodes: {},            // eigene Texte je Land: { BY: { b1: '…' } }
    stwTypes: {},            // eigenes Stichwort für einzelne Einsatztypen: { typId: '…' }
    sounds: true,            // Hauptschalter für alle Töne
    s5Sound: true,
    callSound: true,
    callDesktop: false,
    countdown: true,
    volume: 0.4,
    missionBox: true,        // Infobox "benötigte Fahrzeuge" im Einsatzfenster
    listOnlyNeeded: false,   // Fahrzeugliste: nur Fahrzeuge, die noch fehlen
    listBar: true,           // Filterleiste über der Fahrzeugliste anzeigen
    listMaxKm: 0,            // Fahrzeugliste: max. Entfernung in km (0 = alle)
    missionInfo: true,       // Einsatzliste: Vergütung
    missionSortBar: true,    // Sortier-Auswahl über der Einsatzliste
    missionSort: 'default',  // eigene Einsätze: default | unalarmed | time | credits | distance
    missionSortDir: 'asc',   // asc = Pfeil runter (kleinste zuerst), desc = Pfeil hoch (größte zuerst)
    missionSortShared: 'default', // Freigaben: eigene Auswahl
    missionSortDirShared: 'asc',
    shareThreshold: 5000,    // ab diesem Betrag lohnt sich eine Freigabe (0 = kein Hinweis)
    sharedMine: true,        // Freigaben: Symbol mit Anzahl eigener alarmierter Fahrzeuge
    shareTip: true,          // Freigaben: Empfehlung nach Verdienst und Fahrzeit
    naBadge: true,           // Einsatzfenster: benötigte Notärzte neben "Patienten vor Ort"
    variantCheck: true,      // Kontrollzentrum: Varianten-Checker
    sharedEnough: 4,         // ab so vielen eigenen Fahrzeugen gilt eine Freigabe als versorgt
    headerStats: true,       // Statistik-Leiste in der Kopfzeile
    vehicleUtil: true,       // Fahrzeug-Auslastung erfassen (Statistik)
    countdownSoon: 30,       // Countdown wird ab so vielen Sekunden grün
    statusShowAll: false,    // Statusleiste: auch leere Status 5–8 zeigen
    tabCounters: true,       // Zähler an den Reitern Einsätze/Freigaben
    personnel: true,         // Personal pro Wache
    personnelMulti: true,    // Wachenfenster: Mehrfachauswahl beim Personal
    planner: true,           // Kontrollzentrum: Freischalt-Planer
    speedBar: true,          // Einsatz-Tempo über der Einsatzliste
    ccWide: false,           // Kontrollzentrum über die ganze Breite
    ccPage: 'modules',       // zuletzt geöffnete Seite
    rbCollapsed: [],         // Realbau: zugeklappte Leitstellen
    realbauDept: true,       // Wachenfenster: Realbau-Karte (Soll/Ist) im Reiter Fahrzeuge
    plannedInShop: true,     // Gebäude-Kauf: vorgemerkte Wachen anzeigen
    followup: true,          // Weiteralarmierung
    eta: true,               // Ankunftszeit fahrender Fahrzeuge
    fleetKm: true,           // Kilometerstand je Fahrzeug erfassen (Fuhrpark)
    buyAssist: true,         // Fahrzeug-Shop: fehlende Fahrzeuge laut Soll + nächster Funkrufname
    hotkeys: true,           // Tastenkürzel im Einsatzfenster und beim Einsatz anlegen
    missionNewFocus: true,   // Einsatz anlegen: Cursor direkt ins Einsatzstichwort
    buildingNotes: true,     // eigene Notizen an Wachen
    keys: {                  // frei belegbare Tasten
      alarm: 'Enter',
      alarmClose: 'Shift+Enter',
      share: 'F',
      shareClose: 'Shift+F',
      create: 'Ctrl+Enter',
      createOpen: 'Ctrl+Shift+Enter',
      prevMission: 'A',
      nextMission: 'D',
      alarmNext: 'Alt+Enter',
    },
  };
  const settings = Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'));
  settings.keys = Object.assign({}, DEFAULTS.keys, settings.keys || {}); // neue Aktionen ergänzen
  const saveSettings = () => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  // Jedes Fenster (Leitstelle, Einsatz …) speichert den ganzen Satz – darum Änderungen der anderen sofort übernehmen,
  // sonst überschreibt die nächste Speicherung sie mit dem alten Stand
  window.addEventListener('storage', e => {
    if (e.key !== SETTINGS_KEY || !e.newValue) return;
    Object.assign(settings, JSON.parse(e.newValue));
    settings.keys = Object.assign({}, DEFAULTS.keys, settings.keys || {});
  });

  // =====================================================================
  // Realbau: gemeinsame Daten (Leitstelle und Wachenfenster)
  // =====================================================================
  const RB_KEY = 'resiHelfer.realbau';        // { wachenId: { fahrzeugTypId: soll } }
  const RBN_KEY = 'resiHelfer.realbauNames';  // { wachenId: { fahrzeugTypId: ['Funkrufname', …] } }
  const readJSON = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; } catch (e) { return fallback; } };
  // Gelernte Varianten: Lagemeldung + Fahrzeuge vor Ort -> später ausgezahlter Betrag
  const VAR_KEY = 'resiHelfer.variants';         // { typId: [{ m: meldung, s: vorOrt, coins: [] }] }
  const VARP_KEY = 'resiHelfer.variantsPending'; // { einsatzId: { type, name, finish, gone, obs: [{ m, s }] } }

  function variantObserve(missionId, type, name, finish, m, sig) {
    const pending = readJSON(VARP_KEY, {});
    const p = pending[missionId] ||= { type, name, finish: null, obs: [] };
    if (finish) p.finish = finish;
    if (p.obs.some(o => o.m === m && o.s === sig)) return;
    p.obs.push({ m, s: sig });
    localStorage.setItem(VARP_KEY, JSON.stringify(pending));
  }

  // exact = gleiche Meldung und gleiche Fahrzeuge vor Ort, sonst nur gleiche Meldung
  function variantLookup(type, obs) {
    const known = readJSON(VAR_KEY, {})[type] || [];
    const find = test => [...new Set(known.filter(k => obs.some(o => test(k, o))).flatMap(k => k.coins))].sort((a, b) => b - a);
    const exact = find((k, o) => k.m === o.m && k.s === o.s);
    return exact.length ? { exact: true, coins: exact } : { exact: false, coins: find((k, o) => k.m === o.m) };
  }

  function variantStore(p, coins) {
    const all = readJSON(VAR_KEY, {});
    const list = all[p.type] ||= [];
    for (const o of p.obs) {
      let k = list.find(x => x.m === o.m && x.s === o.s);
      if (!k) list.push(k = { m: o.m, s: o.s, coins: [] });
      if (!k.coins.includes(coins)) k.coins.push(coins);
    }
    localStorage.setItem(VAR_KEY, JSON.stringify(all));
  }


  // Fahrzeugkatalog aus dem Shop einer Wache (nur lesen), je Gebäudetyp einen Tag zwischengespeichert
  async function shopCatalog(buildingId, buildingType, force) {
    const key = 'resiHelfer.shop.' + buildingType;
    const cached = readJSON(key, null);
    if (!force && cached && Date.now() - cached.t < 86400000) return cached.list;
    const html = await fetch('vehicleShop/' + buildingId).then(r => r.text());
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const list = [...doc.querySelectorAll('.element-card[vehicleid]')].map(c => {
      const prices = [...c.textContent.replace(/\s+/g, ' ').matchAll(/([\d.]+)\s*Münzen/g)];
      return {
        id: +c.getAttribute('vehicleid'),
        name: c.querySelector('.element-card-description-name')?.textContent.trim() || '?',
        task: c.querySelector('.element-card-description-task')?.textContent.trim() || '',
        coins: prices.length ? +prices[prices.length - 1][1].replace(/\./g, '') : 0, // letzter Treffer = Preis
      };
    });
    const uniq = [...new Map(list.map(v => [v.id, v])).values()];
    localStorage.setItem(key, JSON.stringify({ t: Date.now(), list: uniq }));
    return uniq;
  }
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const normCall = s => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase(); // Funkrufnamen vergleichen

  // Reihenfolge, in der Fahrzeugtypen ins Soll aufgenommen wurden: { wachenId: ['typId', …] }
  const RBO_KEY = 'resiHelfer.realbauOrder';
  // natürliche Sortierung: "… 10/1" < "… 11/1" < "… 100/1"
  const callCmp = (a, b) => String(a).localeCompare(String(b), 'de', { numeric: true, sensitivity: 'base' });

  // Sortiert Soll/Ist-Zeilen: erst alle mit Funkrufnamen (vorgemerkt oder vorhanden) nach Funkrufname,
  // dann geplante ohne Namen in der Reihenfolge des Hinzufügens (neueste unten), zuletzt der Rest.
  // Zeile: { id, name, s, missing, sortName }
  function sortRealbauRows(rows, order) {
    const pos = id => { const k = (order || []).indexOf(String(id)); return k < 0 ? Infinity : k; };
    const group = r => (r.sortName ? 0 : r.s ? 1 : 2);
    return rows.sort((a, b) => group(a) - group(b)
      || (group(a) === 0 ? callCmp(a.sortName, b.sortName) : 0)
      || (group(a) === 1 && pos(a.id) !== pos(b.id) ? (pos(a.id) < pos(b.id) ? -1 : 1) : 0)
      || (b.missing > 0) - (a.missing > 0)
      || a.name.localeCompare(b.name, 'de'));
  }
  // Sortiername einer Zeile: erster vorgemerkter Funkrufname, sonst erster Name eines vorhandenen Fahrzeugs dieses Typs
  const rowSortName = (plannedNames, istNames) =>
    (plannedNames || []).find(Boolean) || [...(istNames || [])].sort(callCmp)[0] || '';

  // Ausbau: Stellplätze = Ausbaustufe + (Start-Stellplätze des Typs − 1). Die Start-Stellplätze unterscheiden sich je
  // Wachentyp (Feuerwache/Polizei 2, Rettungswache 1 …). Das Spiel nennt sie nur im Wachenfenster ("Stellplätze belegt x / y"),
  // deshalb lernt das Skript sie dort und merkt sie sich pro Typ.
  const SLOT_KEY = 'resiHelfer.slotBase'; // { gebäudetyp: stellplätze auf Stufe 1 }
  const SLOT_SEEN = { 1: 2, 3: 1, 5: 2 }; // im Spiel beobachtet
  const slotBase = type => +readJSON(SLOT_KEY, {})[type] || SLOT_SEEN[type] || 2;
  function learnSlotBase(type, level, capacity) {
    if (!type || !level || !capacity) return;
    const base = capacity - level + 1;
    if (base < 1 || base > 10) return;
    const m = readJSON(SLOT_KEY, {});
    if (m[type] !== base) { m[type] = base; localStorage.setItem(SLOT_KEY, JSON.stringify(m)); }
  }
  // "Stellplätze belegt 2 / 2" aus einem Wachenfenster lesen
  const readCapacity = root => +((root.textContent || '').replace(/\s+/g, ' ').match(/Stellplätze belegt\s*\d+\s*\/\s*(\d+)/)?.[1] || 0);
  // Preis je weiterem Stellplatz nach der im Spiel beobachteten Staffel:
  // Stufe 1–3: 5.000, 4–6: 10.000, 7–9: 15.000 … (alle 3 Stufen +5.000)
  const slotPrice = level => 5000 * Math.max(1, Math.ceil(level / 3));
  // Wie viele Stellplätze fehlen für so viele Fahrzeuge, und was kosten sie?
  function expansion(level, vehiclesAfter, maxLevel, base = 2) {
    let L = Math.max(1, +level || 1), need = Math.max(0, vehiclesAfter - (L + base - 1)), cost = 0, slots = 0;
    while (need > 0 && (!maxLevel || L < maxLevel)) { cost += slotPrice(L); L++; need--; slots++; }
    return { slots, cost, blocked: need }; // blocked: Fahrzeuge, die selbst auf Höchststufe nicht hineinpassen
  }
  // Restfahrzeit eines Fahrzeugs in ms. Die Leitstelle kennt für jedes fahrende eigene Fahrzeug die restlichen
  // Wegpunkte der Karte samt Fahrzeit je Abschnitt (pathPoints: [lat, lng, ms]) – die Summe ist die Zeit bis zum Ziel.
  // Ablauf im Spiel: Der Marker gleitet zum nächsten Punkt, danach wird der erreichte Startpunkt aus pathPoints entfernt.
  // pp[0] ist also das Ziel des laufenden Abschnitts (Rest aus der Karten-Animation), danach dauert pp[i] → pp[i+1] pp[i][2] ms.
  // Beim letzten Abschnitt entfernt das Spiel nichts mehr (pp = [Start, Ziel]) – dann zählt nur der Rest der Animation.
  // Nach der Ankunft löscht das Spiel den Marker, lässt pathPoints aber stehen – ohne Marker also keine ETA.
  function etaMs(vid) {
    try {
      const W = window.top.pathPoints ? window.top : window;
      const pp = W.pathPoints?.[vid];
      const marker = W.vehicles?.[vid];
      if (!marker || !Array.isArray(pp) || pp.length < 2) return null;
      let ms = marker._slideToUntil ? Math.max(0, marker._slideToUntil - W.performance.now()) : 0;
      const to = marker._slideToLatLng;
      const last = pp[pp.length - 1];
      const onLastLeg = to && Math.abs((to.lat ?? to[0]) - last[0]) < 1e-7 && Math.abs((to.lng ?? to[1]) - last[1]) < 1e-7;
      if (!onLastLeg) for (let i = 0; i < pp.length - 1; i++) ms += +pp[i][2] || 0;
      return ms < 500 ? null : ms;
    } catch (e) { return null; }
  }
  const fmtEta = ms => {
    const sec = Math.max(0, Math.round(ms / 1000));
    return sec >= 3600 ? `${Math.floor(sec / 3600)}:${String(Math.floor(sec % 3600 / 60)).padStart(2, '0')} h`
      : `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  };
  const etaClock = ms => new Date(Date.now() + ms).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  // In die Zwischenablage kopieren – in eingebetteten Fenstern ist die Zwischenablage oft gesperrt, dann Ersatzweg
  async function copyToClipboard(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* Ersatzweg */ }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { /* nichts */ }
    ta.remove();
    return ok;
  }
  // Echte Neubaupreise aus dem Gebäude-Shop (steigen mit der Zahl deiner Gebäude): { typId: münzen }
  async function buildingShopPrices() {
    const doc = new DOMParser().parseFromString(await fetch('departmentShop').then(r => r.text()), 'text/html');
    const prices = {};
    doc.querySelectorAll('.element-card[departmentid]').forEach(c => {
      const m = c.textContent.replace(/\s+/g, ' ').match(/Münzen Marken ([\d.]+)/);
      if (m) prices[c.getAttribute('departmentid')] = +m[1].replace(/\./g, '');
    });
    return prices;
  }
  // Vorgemerkte (noch nicht gebaute) Wachen: [{ id: 'p…', name, buildingType, note }]
  const RBP_KEY = 'resiHelfer.realbauPlanned';
  const FU_KEY = 'resiHelfer.followup'; // Weiteralarmierung: { fahrzeugId: { to: einsatzId, from, name, at } }

  // =====================================================================
  // Tastenkürzel (gemeinsam für alle Fenster)
  // =====================================================================
  const KEY_ACTIONS = [
    ['alarm',      'Alarmieren',               'Einsatzfenster'],
    ['alarmClose', 'Alarmieren & Schließen',   'Einsatzfenster'],
    ['share',      'Freigeben',                'Einsatzfenster'],
    ['shareClose', 'Freigeben & Schließen',    'Einsatzfenster'],
    ['create',     'Anlegen',                  'Einsatz anlegen'],
    ['createOpen', 'Anlegen & öffnen',         'Einsatz anlegen'],
    ['prevMission', 'Vorheriger Einsatz',      'Einsatzfenster – springt in der Einsatzliste nach oben'],
    ['nextMission', 'Nächster Einsatz',        'Einsatzfenster – springt in der Einsatzliste nach unten'],
    ['alarmNext',  'Alarmieren & nächster Einsatz', 'Einsatzfenster – alarmiert und springt danach zum nächsten Einsatz'],
  ];
  // "Ctrl+Shift+Enter" aus einem Tastendruck; Buchstaben/Ziffern unabhängig von Shift
  function comboFromEvent(e) {
    if (['Control', 'Shift', 'Alt', 'Meta', 'AltGraph', 'CapsLock'].includes(e.key)) return null;
    let k = e.code?.startsWith('Key') ? e.code.slice(3)
      : e.code?.startsWith('Digit') ? e.code.slice(5)
      : e.key === ' ' ? 'Space' : e.key;
    if (k.length === 1) k = k.toUpperCase();
    return [(e.ctrlKey || e.metaKey) && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', k].filter(Boolean).join('+');
  }
  const prettyCombo = c => c ? c.replace('Ctrl', 'Strg').replace('Shift', '⇧').split('+').map(p => `<kbd>${p}</kbd>`).join('+') : '<em>keine</em>';
  const isTypingEl = el => !!el?.closest?.('input, textarea, select, [contenteditable="true"], [contenteditable=""]');
  // Kürzel ohne Strg/Alt werden beim Tippen in Textfeldern ignoriert
  const needsFreeFocus = c => !/^(Ctrl|Alt)\+/.test(c);

  // =====================================================================
  // Hilfsfunktionen
  // =====================================================================
  // Text ändern, ohne die Beobachter auszulösen (nur die Zeichen, kein neuer Textknoten)
  const setText = (el, text) => {
    if (el.firstChild?.nodeType !== Node.TEXT_NODE) el.textContent = text;
    else if (el.firstChild.data !== text) el.firstChild.data = text;
  };
  // =====================================================================
  // Einsatzstichwörter: Art und Größe aus dem Einsatztyp, Schreibweise je Bundesland
  // =====================================================================
  const STW_KINDS = [ // [Schlüssel, Bedeutung, Farbgruppe]
    ['b1', 'Kleinbrand', 'fire'], ['b2', 'Mittlerer Brand', 'fire'], ['b3', 'Großer Brand', 'fire'], ['b4', 'Sehr großer Brand', 'fire'],
    ['t1', 'Kleine Hilfeleistung', 'tech'], ['t2', 'Mittlere Hilfeleistung', 'tech'], ['t3', 'Große Hilfeleistung', 'tech'],
    ['gas', 'Gasgeruch / Gasaustritt', 'haz'], ['abc', 'Gefahrstoffe', 'haz'],
    ['rd1', 'Rettungsdienst', 'med'], ['rd2', 'Rettungsdienst mit Notarzt', 'med'], ['pol', 'Polizei', 'pol'],
    // mit Personen in Gefahr (Brand: eingeschlossen, Hilfeleistung: eingeklemmt)
    ['b1y', 'Kleinbrand, Person in Gefahr', 'fire'], ['b2y', 'Mittlerer Brand, Person in Gefahr', 'fire'],
    ['b3y', 'Großer Brand, Person in Gefahr', 'fire'], ['b4y', 'Sehr großer Brand, Person in Gefahr', 'fire'],
    ['t1y', 'Kleine Hilfeleistung, Person in Gefahr', 'tech'], ['t2y', 'Mittlere Hilfeleistung, Person in Gefahr', 'tech'],
    ['t3y', 'Große Hilfeleistung, Person in Gefahr', 'tech'],
  ];
  // Reihenfolge wie STW_KINDS. Feuerwehr/Rettungsdienst nach den Katalogen der Länder; Polizei kennt keiner davon
  const stwList = codes => Object.fromEntries(STW_KINDS.map(([k], i) => [k, codes.split('|')[i]]));
  const STW_PRESETS = {
    BY: { name: 'Bayern (ABek, gekürzt)', codes: stwList('B1|B2|B3|B4|THL1|THL2|THL3|ABC1|ABC2|RD1|RD2|POL'
      + '|B2P|B2P|B3P|B4|THLP|THLP|THLP') },
    HE: { name: 'Hessen (Erlass 2024, gekürzt)', codes: stwList('F1|F2|F3|F4|H1|H2|HK1|GAS1|GEF1|R1|R2|POL'
      + '|F2Y|F2Y|F3Y|F4|H1Y|HK1Y|HK2Y') },
    RP: { name: 'Rheinland-Pfalz (Stand 2014)', codes: stwList('B1|B2|B3|B4|H1|H2|H3|G2|G3|RD1|RD2|POL'
      + '|B3|B3|B3|B4|H2|H2|H3') },
    SH: { name: 'Schleswig-Holstein (gekürzt)', codes: stwList('FEUK|FEU|FEU2|FEU3|THK|TH|TH2|GAS|THX|NOTF|NFNA|POL'
      + '|FEUY|FEUY|F2Y|F3Y|THY|THY|TH2Y') },
    TH: { name: 'Thüringen (ohne amtliche Liste)', codes: stwList('B1|B2|B3|B4|H1|H2|H3|G1|G2|RD1|RD2|POL'
      + '|B2Y|B2Y|B3Y|B4Y|H1Y|H2Y|H3Y') },
    XX: { name: 'Allgemein (andere Bundesländer)', codes: stwList('B1|B2|B3|B4|TH1|TH2|TH3|GAS|ABC|RD1|RD2|POL'
      + '|B2Y|B2Y|B3Y|B4Y|TH1Y|TH2Y|TH3Y') },
  };
  const stwPreset = () => STW_PRESETS[settings.stwLand] || STW_PRESETS.BY;
  const STW_MAX = 4; // Zeichen, damit der Einsatzname Platz behält
  const stwCode = kind => settings.stwCodes?.[settings.stwLand]?.[kind] ?? stwPreset().codes[kind];

  const STW_FIRE = /brand|brennend|feuer(?!wehr)|rauch aus|glasschmelz/i;
  const STW_DOCTOR = /schlaganfall|bewusstlos|bewusstlosigkeit|brustschmerz|atemnot|herz|geburt|krampf|amputation|pfählung|sepsis|trauma|allerg|sturz aus höhe|vergiftung|intox|gefäß|verschüttet|eingeklemmte person|stromunfall|badeunfall|schwerer verkehrsunfall/i;
  // Das Spiel nennt je Einsatzart die Patientenzahl: sicher vorhandene Patienten = Personen in Gefahr
  function stwKind(type) {
    const kind = stwBase(type);
    return /^[bt]\d$/.test(kind) && type.patients?.min > 0 ? kind + 'y' : kind;
  }
  function stwBase(type) {
    const name = type.name || '', need = type.neededVehicles || {}, keys = Object.keys(need);
    const police = k => /^(lpol|bpol|pol_all)$/.test(k);
    const total = keys.filter(k => !police(k)).reduce((n, k) => n + (+need[k] || 0), 0);
    if (!STW_FIRE.test(name)) {
      if (/gasgeruch|gasaustritt|kohlenstoffmonoxid/i.test(name)) return 'gas';
      if (/gefahrgut|gefahrstoff|chlorgas|ammoniak|säureaustritt|zyankali|reinigungsmittel/i.test(name)) return 'abc';
    }
    if (STW_FIRE.test(name)) {
      // Größe: benötigte Fahrzeuge oder höchste Vergütung – was mehr hergibt
      const pay = type.maxCredits || type.credits || 0;
      if (/seniorenheim|krankenhaus|kindergarten|schule|universität|hochhaus|hotel/i.test(name)) return 'b4'; // viele Menschen in Gefahr
      return 'b' + Math.max(total <= 1 ? 1 : total <= 3 ? 2 : total <= 7 ? 3 : 4, pay <= 1800 ? 1 : pay <= 3500 ? 2 : pay <= 8000 ? 3 : 4);
    }
    if (keys.length && !total) return 'pol';
    if (type.icon === 'medical' || (!keys.length && type.patients)) return STW_DOCTOR.test(name) || type.patients?.naChance >= 50 ? 'rd2' : 'rd1';
    return total <= 1 ? 't1' : total <= 3 ? 't2' : 't3';
  }
  // Stichwort vor einen Namen setzen bzw. wieder entfernen; Klick darauf ändert es für diesen Einsatztyp
  function renderStichwort(target, type) {
    if (!target) return;
    let tag = target.querySelector(':scope > .rh-stw');
    if (!settings.stichwort || !type) { tag?.remove(); return; }
    const kind = stwKind(type), own = settings.stwTypes?.[type.id];
    const code = String(own ?? stwCode(kind) ?? '').slice(0, STW_MAX);
    if (!code) { tag?.remove(); return; }
    if (!tag) {
      tag = document.createElement('span');
      target.prepend(tag);
    }
    const cls = 'rh-stw rh-stw-' + STW_KINDS.find(k => k[0] === kind)[2];
    if (tag.className !== cls) tag.className = cls;
    tag.dataset.type = type.id;
    tag.title = `${STW_KINDS.find(k => k[0] === kind)[1]} – anklicken, um das Stichwort für „${type.name.trim()}“ zu ändern`;
    setText(tag, code);
  }
  const stwCss = document.createElement('style');
  stwCss.textContent = `
    .rh-stw { display:inline-block; margin-right:6px; padding:0 6px; border-radius:4px; font-size:.78em; font-weight:700; line-height:1.55;
      vertical-align:.08em; white-space:nowrap; cursor:pointer; color:#fff; background:#636e72; box-shadow:0 0 0 1px rgba(255,255,255,.25); }
    .rh-stw-fire { background:#c4121a; } .rh-stw-tech { background:#1667c7; } .rh-stw-haz { background:#FFB300; color:#21242b; }
    .rh-stw-med { background:#fff; color:#c4121a; } .rh-stw-pol { background:#22306b; }`;
  document.head.appendChild(stwCss);
  let stwRefresh = () => {}; // setzt die jeweilige Ansicht
  // Capture: der Klick darf nicht zusätzlich den Einsatz öffnen
  document.addEventListener('click', e => {
    const tag = e.target.closest?.('.rh-stw');
    if (!tag) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const id = tag.dataset.type;
    const value = prompt(`Stichwort für diesen Einsatztyp (max. ${STW_MAX} Zeichen, leer = wieder automatisch):`, tag.textContent);
    if (value === null) return;
    settings.stwTypes = { ...settings.stwTypes };
    if (value.trim()) settings.stwTypes[id] = value.trim().slice(0, STW_MAX);
    else delete settings.stwTypes[id];
    saveSettings();
    stwRefresh();
  }, true);

  // Luftlinie in km zwischen zwei Punkten { lat, lng }
  function airKm(a, b) {
    const r = x => x * Math.PI / 180;
    const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  }
  function observe(el, fn, opts) {
    if (!el) return;
    let pending = false;
    new MutationObserver(() => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; fn(); });
    }).observe(el, Object.assign({ subtree: true, childList: true }, opts));
  }

  // Symbole aus der Font-Awesome-Bibliothek des Spiels – damit sie genauso aussehen wie die Spiel-Symbole
  const faIcon = name => `<i class="fas fa-${name}"></i>`;
  const renderFa = node => { try { window.FontAwesome?.dom?.i2svg({ node }); } catch (e) { /* Symbole fehlen dann nur */ } };

  // Töne ohne Audiodateien (Web Audio)
  let audioCtx = null;
  function beep(pattern) {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      let t = audioCtx.currentTime;
      for (const [freq, dur, pause] of pattern) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(settings.volume, t + 0.01);
        gain.gain.linearRampToValueAtTime(0, t + dur);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + dur + 0.02);
        t += dur + (pause || 0.05);
      }
    } catch (e) { console.warn('[ReSi-Helfer] Ton fehlgeschlagen', e); }
  }
  const SOUND_S5 = [[880, 0.12], [660, 0.12], [880, 0.12], [660, 0.18]];
  const SOUND_CALL = [[523, 0.15, 0.08], [784, 0.25]];
  // Browser erlauben Ton erst nach einer Interaktion -> beim ersten Klick freischalten
  document.addEventListener('pointerdown', () => {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  }, { once: true });

  if (isMissionFrame) { runMissionFrame(); return; }
  if (isDepartmentFrame) { runDepartmentFrame(); return; }
  if (isMissionNewFrame) { runMissionNewFrame(); return; }
  if (isBuildingShopFrame) { runBuildingShopFrame(); return; }
  if (isVehicleShopFrame) { runVehicleShopFrame(); return; }

  // =====================================================================
  // CSS
  // =====================================================================
  const css = document.createElement('style');
  css.textContent = `
    #rh-statusbar { display:flex; gap:4px; flex-wrap:wrap; align-items:center; padding:4px 10px 6px; }
    #rh-statusbar .rh-s { cursor:pointer; border-radius:4px; padding:1px 6px; font-size:12px;
      font-weight:bold; color:#fff; opacity:.9; user-select:none; }
    #rh-statusbar .rh-s:hover { opacity:1; }
    #rh-statusbar .rh-s.rh-active { outline:2px solid #fff; }
    #rh-statusbar .rh-s.rh-zero { opacity:.35; }
    .rh-hidden { display:none !important; }

    .rh-cd { display:inline-block; margin-left:6px; padding:0 5px; border-radius:3px; font-size:11px;
      font-weight:bold; background:rgba(0,0,0,.35); color:#fff; vertical-align:middle; }
    .rh-cd.rh-cd-soon { background:#2e9e44; }


    #radio-container-s5 .radio-vehicle-message { animation: rh-pulse 1s ease-in-out infinite; }
    @keyframes rh-pulse { 50% { box-shadow: 0 0 0 3px #b02ad1; } }

    /* Einsatzinfos in der Einsatzliste */
    .rh-minfo { display:flex; flex-wrap:wrap; align-items:center; gap:3px; margin-top:3px; font-size:10.5px; line-height:1.5; }
    .rh-minfo .rh-mi-coin { color:#ffd43b; font-weight:600; margin-right:3px; font-variant-numeric:tabular-nums; }

    /* Wachen-Notizen */
    .rh-note-btn { display:inline-flex; align-items:center; margin-right:7px; cursor:pointer; opacity:.7; vertical-align:middle; }
    .rh-note-btn:hover { opacity:1; }
    .rh-note-btn.rh-has { opacity:1; color:#ffd43b; }
    .rh-bnote { margin:4px 8px 2px; padding:4px 8px; font-size:11.5px; line-height:1.4; color:#fff; white-space:pre-wrap;
      background:rgba(255,212,59,.08); border-left:3px solid #ffd43b; border-radius:0 4px 4px 0; cursor:pointer; }
    #rh-note-pop { position:fixed; z-index:100000; width:280px; background:#282c35; border:1px solid rgba(255,255,255,.14); border-radius:10px;
      box-shadow:0 12px 32px rgba(0,0,0,.55); color:#fff; font-size:13px; overflow:hidden; animation:rh-pop .12s ease-out; }
    #rh-note-pop .rh-np-head { padding:9px 12px; font-weight:600; border-bottom:1px solid rgba(255,255,255,.07); display:flex; gap:8px; align-items:center; }
    #rh-note-pop .rh-np-head small { color:#868e96; font-weight:400; }
    #rh-note-pop textarea { display:block; width:100%; box-sizing:border-box; min-height:90px; resize:vertical; border:0; outline:0;
      padding:10px 12px; background:#21242b; color:#fff; font:inherit; }
    #rh-note-pop .rh-np-foot { display:flex; gap:6px; align-items:center; padding:8px 12px; border-top:1px solid rgba(255,255,255,.07); }
    #rh-note-pop .rh-np-foot span { flex:1; font-size:11px; color:#6c757d; }
    #rh-note-pop button { cursor:pointer; border:1px solid rgba(255,255,255,.14); background:transparent; color:#ced4da; border-radius:6px; padding:3px 10px; font-size:12px; }
    #rh-note-pop button.rh-primary { background:#28a745; border-color:#28a745; color:#fff; font-weight:600; }
    /* ---- Rettungssimulator-Design ---- */
    #rh-note-pop { background:#282c35; border:0; border-radius:15px; box-shadow:0 3px 3px rgba(0,0,0,.13), 0 12px 34px rgba(0,0,0,.45); }
    #rh-note-pop .rh-np-head { background:#DB1111; border-bottom:0; padding:6px 12px; }
    #rh-note-pop .rh-np-head small { color:rgba(255,255,255,.8); }
    #rh-note-pop textarea { background:#21242b; }
    #rh-note-pop .rh-np-foot { border-top:0; }
    #rh-note-pop button { border:2px solid #b1b1b1; background:transparent; color:#b1b1b1; border-radius:100px; font:700 12px Arial, sans-serif; padding:3px 12px; }
    #rh-note-pop button:hover { border-color:#fff; color:#fff; }
    #rh-note-pop button.rh-primary { border-color:#28a745; color:#28a745; background:transparent; }
    #rh-note-pop button.rh-primary:hover { background:#28a745; color:#fff; }
    @keyframes rh-pop { from { opacity:0; transform:translateY(-4px); } }

  `;
  document.head.appendChild(css);

  // =====================================================================
  // 1) Statusleiste über "Wachen & Gebäude"
  // =====================================================================
  const COLORS = { 1:'#2196F3', 2:'#28a745', 3:'#FFB300', 4:'#DB1111', 5:'#b02ad1', 6:'#5a5a5a', 7:'#DB115C', 8:'#7A11DB' };
  const LABELS = { 1:'frei über Funk', 2:'auf Wache', 3:'Anfahrt', 4:'am Einsatzort', 5:'Sprechwunsch', 6:'außer Dienst', 7:'Patient aufgenommen', 8:'am Transportziel' };

  const departments = document.getElementById('departments');
  const bar = document.createElement('div');
  bar.id = 'rh-statusbar';
  departments.querySelector('.panel-headline').after(bar);
  let filter = null;

  function vehicleStatus(el) {
    const m = el.querySelector('.vehicle-status')?.className.match(/\bs(\d+)\b/);
    return m ? +m[1] : null;
  }

  function renderStatusbar() {
    const counts = {};
    departments.querySelectorAll('.vehicle[uservehicleid]').forEach(v => {
      const s = vehicleStatus(v);
      if (s != null) counts[s] = (counts[s] || 0) + 1;
      v.classList.toggle('rh-hidden', settings.statusbar && filter != null && s !== filter);
    });
    const chips = !settings.statusbar ? '' : [1, 2, 3, 4, 5, 6, 7, 8]
      .filter(s => counts[s] || s <= 4 || settings.statusShowAll)
      .map(s => `<span class="rh-s${filter === s ? ' rh-active' : ''}${counts[s] ? '' : ' rh-zero'}"
                  data-s="${s}" title="Status ${s}: ${LABELS[s] || ''} – klicken zum Filtern"
                  style="background:${COLORS[s] || '#777'}">S${s}: ${counts[s] || 0}</span>`).join('');
    if (bar.dataset.html !== chips) { bar.dataset.html = chips; bar.innerHTML = chips; }
  }

  bar.addEventListener('click', e => {
    const s = +e.target.closest('.rh-s')?.dataset.s;
    if (!s) return;
    filter = filter === s ? null : s;
    renderStatusbar();
  });
  // =====================================================================
  // 1b) Notizen an Wachen
  // =====================================================================
  const NOTES_KEY = 'resiHelfer.buildingNotes';
  const notes = JSON.parse(localStorage.getItem(NOTES_KEY) || '{}');
  const NOTE_ICON = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h11l5 5v11H4z"/><path d="M15 4v5h5"/><path d="M8 13h8M8 17h5"/></svg>`;

  function decorateBuildings() {
    departments.querySelectorAll('.card[userdepartmentid]').forEach(card => {
      const id = card.getAttribute('userdepartmentid');
      const head = card.querySelector('.card-headline');
      const tools = head?.querySelector('.card-tools');
      let btn = tools?.querySelector('.rh-note-btn');
      let line = card.querySelector('.rh-bnote');
      if (!settings.buildingNotes) { btn?.remove(); line?.remove(); return; }
      if (tools && !btn) {
        btn = document.createElement('span');
        btn.className = 'rh-note-btn';
        btn.innerHTML = NOTE_ICON;
        tools.insertBefore(btn, tools.firstChild);
      }
      const text = notes[id] || '';
      if (btn) {
        btn.classList.toggle('rh-has', !!text);
        btn.title = text ? 'Notiz bearbeiten' : 'Notiz zur Wache hinzufügen';
      }
      if (!text) { line?.remove(); return; }
      if (!line) {
        line = document.createElement('div');
        line.className = 'rh-bnote';
        line.title = 'Klicken zum Bearbeiten';
        head.after(line);
      }
      if (line.textContent !== text) line.textContent = text;
    });
  }

  function closeNoteEditor() { document.getElementById('rh-note-pop')?.remove(); }

  function openNoteEditor(card) {
    closeNoteEditor();
    const id = card.getAttribute('userdepartmentid');
    const name = card.getAttribute('userbuildingname') || 'Wache';
    const pop = document.createElement('div');
    pop.id = 'rh-note-pop';
    pop.innerHTML = `
      <div class="rh-np-head">${NOTE_ICON}<span>Notiz <small>· ${name.replace(/</g, '&lt;')}</small></span></div>
      <textarea placeholder="z. B. „Personal knapp“, „DLK nur für Großeinsätze“ …"></textarea>
      <div class="rh-np-foot"><span>Strg+Enter speichert</span>
        <button data-a="del">Löschen</button><button data-a="save" class="rh-primary">Speichern</button></div>`;
    document.body.appendChild(pop);
    const ta = pop.querySelector('textarea');
    ta.value = notes[id] || '';
    const r = card.querySelector('.card-headline').getBoundingClientRect();
    pop.style.top = Math.min(window.innerHeight - pop.offsetHeight - 8, r.bottom + 6) + 'px';
    pop.style.left = Math.max(8, Math.min(window.innerWidth - pop.offsetWidth - 8, r.right - pop.offsetWidth)) + 'px';
    ta.focus();

    const save = text => {
      if (text.trim()) notes[id] = text.trim(); else delete notes[id];
      localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
      decorateBuildings();
      closeNoteEditor();
    };
    pop.addEventListener('click', e => {
      const a = e.target.closest('button')?.dataset.a;
      if (a === 'save') save(ta.value);
      if (a === 'del') save('');
    });
    ta.addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.ctrlKey) save(ta.value);
      if (e.key === 'Escape') closeNoteEditor();
    });
  }

  // Klick auf Symbol oder Notiz -> Editor (vor dem Spiel abfangen, damit die Karte nicht auf-/zuklappt)
  departments.addEventListener('click', e => {
    const target = e.target.closest('.rh-note-btn, .rh-bnote');
    if (!target) return;
    e.stopPropagation();
    e.preventDefault();
    openNoteEditor(target.closest('.card[userdepartmentid]'));
  }, true);
  document.addEventListener('mousedown', e => {
    if (!e.target.closest('#rh-note-pop, .rh-note-btn, .rh-bnote')) closeNoteEditor();
  });

  observe(departments.querySelector('.panel-body'), () => { renderStatusbar(); decorateBuildings(); },
    { attributes: true, attributeFilter: ['class'] });
  renderStatusbar();
  decorateBuildings();

  // =====================================================================
  // 2) Sprechwunsch-Alarm (Status 5)
  // =====================================================================
  const s5Container = document.getElementById('radio-container-s5');
  let knownS5 = new Set();

  function checkS5() {
    const items = [...s5Container.querySelectorAll('[uservehicleid]')];
    const ids = new Set(items.map(el => el.getAttribute('uservehicleid')));
    const isNew = [...ids].some(id => !knownS5.has(id));
    knownS5 = ids;
    if (isNew && settings.sounds && settings.s5Sound) beep(SOUND_S5);
  }
  // vorhandene Sprechwünsche beim Laden nicht anpiepen
  knownS5 = new Set([...s5Container.querySelectorAll('[uservehicleid]')].map(el => el.getAttribute('uservehicleid')));
  observe(s5Container, checkS5);

  // =====================================================================
  // 3) Einsätze: Countdown + Farbe nach Einsatzart
  // =====================================================================
  // Reihenfolge zählt: der erste Treffer gewinnt
  function missionName(mission) {
    const live = window.ControlCenter?.missions?.[mission.getAttribute('usermissionid')];
    if (live?.missionName) return live.missionName;
    const el = mission.querySelector('.mission-list-name');
    if (!el) return '';
    // nur der Text des Spiels, ohne unseren Countdown
    return [...el.childNodes].filter(n => n.nodeType === Node.TEXT_NODE).map(n => n.textContent).join('').trim();
  }


  const missionContainers = ['missions-container-own', 'missions-container-shared']
    .map(id => document.getElementById(id)).filter(Boolean);

  // Einsatztypen + Fahrzeugkategorien vom Spiel (für die Einsatzinfos)
  let missionTypesByName = null;
  // Namen robust vergleichen: manche Einsatztypen haben im Spiel z. B. ein Leerzeichen am Anfang
  // (" Austritt Kohlenstoffmonoxid") – also Leerzeichen und Groß-/Kleinschreibung angleichen
  const normName = s => String(s || '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
  // Typ eines Einsatzes bestimmen. Verbandseinsätze haben einen frei gewählten Namen,
  // daher: erst die gemerkte Typ-ID, dann der Name, sonst einmalig das Einsatzfenster lesen
  let missionTypesById = null;
  const TYPEID_KEY = 'resiHelfer.missionTypeIds'; // { einsatzId: typId }
  const typeIdCache = readJSON(TYPEID_KEY, {});
  const typeIdFetching = new Set();
  const typeIdQueue = [];
  let typeIdBusy = false;

  function saveTypeIds() {
    const keys = Object.keys(typeIdCache);
    if (keys.length > 500) keys.slice(0, keys.length - 500).forEach(k => delete typeIdCache[k]);
    localStorage.setItem(TYPEID_KEY, JSON.stringify(typeIdCache));
  }

  async function drainTypeIds() {
    typeIdBusy = true;
    while (typeIdQueue.length) {
      const id = typeIdQueue.shift();
      try {
        const html = await fetch('/mission/' + id).then(r => r.text());
        const tid = new DOMParser().parseFromString(html, 'text/html')
          .querySelector('.detail-title[missionid]')?.getAttribute('missionid');
        if (tid) {
          typeIdCache[id] = tid;
          saveTypeIds();
          decorateMissions(); // sofort anzeigen, nicht erst nach der ganzen Warteschlange
        } else console.warn('[ReSi-Helfer] Keine Typ-ID im Einsatzfenster', id);
      } catch (e) { console.warn('[ReSi-Helfer] Einsatzfenster nicht geladen', id, e); }
      await new Promise(r => setTimeout(r, 400)); // Server schonen
    }
    typeIdBusy = false;
  }

  function missionTypeOf(el) {
    if (!missionTypesById) return null;
    const id = el.getAttribute('usermissionid');
    const type = missionTypesById.get(typeIdCache[id]) || missionTypesByName.get(normName(missionName(el)));
    if (type) return type;
    if (!typeIdFetching.has(id) && el.closest('#missions-container-shared')) {
      typeIdFetching.add(id);
      typeIdQueue.push(id);
      if (!typeIdBusy) drainTypeIds();
    }
    return null;
  }

  fetch('/api/missions').then(r => r.json()).then(types => {
    missionTypesByName = new Map(Object.values(types).map(t => [normName(t.name), t]));
    missionTypesById = new Map(Object.values(types).map(t => [String(t.id), t]));
    decorateMissions();
  }).catch(e => console.warn('[ReSi-Helfer] Einsatztypen nicht geladen', e));

  const kShort = n => n >= 1000
    ? (n / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + 'k'
    : String(n);

  function renderMissionInfo(m) {
    let info = m.querySelector('.rh-minfo');
    const type = settings.missionInfo && missionTypeOf(m);
    if (!type) { info?.remove(); return; }
    if (info?.dataset.k === String(type.id)) return;
    if (!info) {
      info = document.createElement('div');
      info.className = 'rh-minfo';
      m.querySelector('.mission-list-text')?.appendChild(info);
    }
    info.dataset.k = type.id;
    // Verbandseinsätze bringen 80 % (wie im Einsatz-Check unter "Verband")
    const shared = !!m.closest('#missions-container-shared');
    const min = Math.round(type.credits * (shared ? 0.8 : 1));
    const max = Math.round((type.maxCredits || type.credits) * (shared ? 0.8 : 1));
    const coins = max > min ? `${kShort(min)}–${kShort(max)}` : kShort(min);
    info.innerHTML = `<span class="rh-mi-coin" title="${shared ? 'Verbandsvergütung' : 'Vergütung'}: ${min} bis ${max} Münzen">◉ ${coins} Münzen</span>`;
  }

  function decorateMissions() {
    for (const c of missionContainers) {
      for (const m of c.querySelectorAll('.mission-list-mission')) {
        renderStichwort(m.querySelector('.mission-list-name'), missionTypeOf(m));
        const nameEl = m.querySelector('.mission-list-name');
        if (nameEl && !nameEl.querySelector('.rh-cd')) {
          const cd = document.createElement('span');
          cd.className = 'rh-cd rh-hidden';
          nameEl.appendChild(cd);
        }
        renderMissionInfo(m);
        renderMine(m);
      }
    }
    tickCountdowns();
    applyMissionSort();
  }

  function tickCountdowns() {
    const now = Date.now();
    for (const c of missionContainers) {
      for (const m of c.querySelectorAll('.mission-list-mission')) {
        const cd = m.querySelector('.rh-cd');
        if (!cd) continue;
        // Live-Daten des Spiels bevorzugen; das HTML-Attribut gibt es nur direkt nach dem Seitenladen
        const live = window.ControlCenter?.missions?.[m.getAttribute('usermissionid')];
        const ft = live ? live.finishTime : m.querySelector('.mission-list-progress')?.getAttribute('finishtime');
        const left = ft ? Math.round((Date.parse(ft) - now) / 1000) : NaN;
        if (!settings.countdown || !(left > 0)) { cd.classList.add('rh-hidden'); continue; }
        const txt = `⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
        setText(cd, txt);
        cd.classList.remove('rh-hidden');
        cd.classList.toggle('rh-cd-soon', left <= (+settings.countdownSoon || 0));
      }
    }
  }

  // =====================================================================
  // Einsatzliste sortieren + eigene Fahrzeuge bei Verbandsfreigaben
  // =====================================================================
  const SORTS = [
    ['default',   'Wie im Spiel'],
    ['unalarmed', 'Alarmierung'],
    ['time',      'Restzeit'],
    ['credits',   'Vergütung'],
    ['distance',  'Entfernung'],
    ['tip',       'Empfehlung'], // nur bei Freigaben
  ];
  const SORT_DEFAULT_DIR = { default: 'asc', unalarmed: 'asc', time: 'asc', credits: 'desc', distance: 'asc', tip: 'desc' };
  const SORT_LABELS = { // [Pfeil runter, Pfeil hoch]
    unalarmed: ['Unalarmierte zuerst', 'Alarmierte zuerst'],
    time:      ['Kürzeste Restzeit', 'Längste Restzeit'],
    credits:   ['Min. Vergütung', 'Max. Vergütung'],
    distance:  ['Nächste zuerst', 'Weiteste zuerst'],
    tip:       ['Schwächste zuerst', 'Beste Empfehlung zuerst'],
  };
  // Einsätze und Freigaben merken sich Sortierung und Richtung getrennt
  const sortKeys = shared => shared
    ? { mode: 'missionSortShared', dir: 'missionSortDirShared' }
    : { mode: 'missionSort', dir: 'missionSortDir' };
  const usesSort = mode => settings.missionSort === mode || settings.missionSortShared === mode;
  const sharedTabOpen = () => !!document.getElementById('missions-container-shared')?.getClientRects().length;
  let ownByMission = new Map();   // Einsatz-ID -> Anzahl eigener Fahrzeuge
  let buildingSpots = [];         // Standorte deiner Wachen (für "Entfernung")
  // ---------- Freigaben-Empfehlung ----------
  let ownList = [], spotById = new Map(), shareCats = null;
  let shareTips = new Map();      // Einsatz-ID -> { rank, score, money, minutes, vehicle }
  const needsSpots = () => usesSort('distance') || settings.shareTip;
  const firstSeen = new Map(); let seenCounter = 0;

  const sortCss = document.createElement('style');
  sortCss.textContent = `
    /* Tempo und Sortierung teilen sich eine Zeile, damit für die Einsätze mehr Platz bleibt */
    #rh-tools { display:flex; align-items:center; gap:6px; min-width:0; padding:0 12px; }
    #rh-sortbar { flex:1; display:flex; align-items:center; gap:6px; min-width:0; padding:6px 0 2px; font-size:12px; color:#b1b1b1; }
    /* width:0 + flex:1: die Auswahl richtet sich nach der Spalte, statt sie mit langen Texten breiter zu drücken */
    #rh-sortbar select { flex:1 1 0; width:0; min-width:0; height:24px; text-overflow:ellipsis; background:#21242b; color:#fff; border:2px solid #b1b1b1; border-radius:100px;
      padding:0 8px; font:700 12px Arial, sans-serif; cursor:pointer; outline:none; }
    #rh-sortbar select:focus { border-color:#28a745; }
    #rh-sortbar button { flex:none; width:26px; height:24px; padding:0; background:#21242b; color:#fff; border:2px solid #b1b1b1;
      border-radius:100px; font:700 13px Arial, sans-serif; line-height:16px; cursor:pointer; }
    #rh-sortbar button:disabled { opacity:.35; cursor:default; }
    .rh-mine { display:inline-flex; align-items:center; gap:4px; margin-top:3px; padding:0 7px; border-radius:20px;
      background:#3c414b; color:#fff; font-size:10.5px; font-weight:700; line-height:16px; cursor:default; }
    .rh-mine svg { width:11px; height:11px; }
    .rh-mine.rh-enough { background:#28a745; }
    .rh-tip { display:inline-block; margin:3px 0 0 4px; padding:0 7px; border-radius:20px; background:#FFB300; color:#21242b;
      font-size:10.5px; font-weight:700; line-height:16px; cursor:default; }
  `;
  document.head.appendChild(sortCss);

  // Sortier-Auswahl unter den Reitern "Einsätze | Freigaben"
  const sortBar = document.createElement('div');
  sortBar.id = 'rh-sortbar';
  sortBar.innerHTML = `<select title="Einsatzliste sortieren" aria-label="Einsatzliste sortieren">
    ${SORTS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select><button type="button"></button>`;
  const toolRow = document.createElement('div'); // gemeinsame Zeile: links Tempo, rechts Sortierung
  toolRow.id = 'rh-tools';
  document.querySelector('#missions .panel-headline')?.after(toolRow);
  toolRow.appendChild(sortBar);
  const sortSelect = sortBar.querySelector('select');
  const sortDirBtn = sortBar.querySelector('button');

  // =====================================================================
  // Einsatz-Tempo: Einsatzgeschwindigkeit direkt über der Einsatzliste umstellen
  // =====================================================================
  // Die Stufen kommen aus den Knöpfen ".save-mission-speed" des Spiels (value = gespeicherte Stufe,
  // seconds = Abstand in Sekunden). Nichts davon ist fest eingebaut – ändert das Spiel die Stufen, ändert sich die Leiste mit.
  const SPEED_KEY = 'resiHelfer.speedOptions'; // { t, url, list: [{ value, seconds, label }] }
  const speedCss = document.createElement('style');
  speedCss.textContent = `
    #rh-speed { position:relative; flex:none; padding:6px 0 2px; font-size:12px; color:#b1b1b1; }
    #rh-speed button { display:flex; align-items:center; justify-content:center; height:24px; min-width:0; padding:0; border:0;
      background:transparent; color:#ced4da; border-radius:100px; font:700 12.5px/24px Arial, sans-serif; font-variant-numeric:tabular-nums;
      white-space:nowrap; cursor:pointer; transition:background .15s, color .15s; }
    #rh-speed button small { margin-left:1px; font-size:9.5px; font-weight:400; opacity:.65; }
    #rh-speed button svg { width:11px; height:11px; fill:currentColor; }
    #rh-speed button:focus-visible { outline:2px solid #fff; outline-offset:-2px; }
    #rh-speed .rh-sp-now { gap:5px; padding:0 9px; background:#28a745; color:#fff; }
    #rh-speed .rh-sp-now.rh-pause { background:#FFB300; color:#21242b; }
    #rh-speed .rh-sp-now i { font-style:normal; font-size:9px; opacity:.8; }
    #rh-speed .rh-sp-menu { position:absolute; top:100%; left:0; z-index:1000; width:196px; margin-top:3px; padding:4px; background:#21242b;
      border:1px solid rgba(255,255,255,.18); border-radius:14px; box-shadow:0 10px 24px rgba(0,0,0,.55); }
    #rh-speed .rh-sp-title { padding:2px 6px 5px; font-size:11px; }
    #rh-speed .rh-sp-seg { display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:3px; }
    #rh-speed .rh-sp-seg button:hover:not(:disabled):not(.rh-act) { background:rgba(255,255,255,.09); color:#fff; }
    #rh-speed .rh-sp-seg button.rh-act { background:#28a745; color:#fff; }
    #rh-speed .rh-sp-seg button.rh-act.rh-pause { background:#FFB300; color:#21242b; }
    #rh-speed button:disabled { cursor:wait; opacity:.6; }
    #rh-speed.rh-off .rh-sp-now { opacity:.38; filter:grayscale(1); cursor:not-allowed; }
    #rh-speed .rh-sp-msg button { display:inline-block; margin-top:6px; padding:0 9px; border:2px solid #b1b1b1; }
  `;
  document.head.appendChild(speedCss);

  const speedBar = document.createElement('div');
  speedBar.id = 'rh-speed';
  toolRow.prepend(speedBar);
  let speedOpen = false; // Stufen aufgeklappt?
  let speedList = readJSON(SPEED_KEY, null)?.list || [];
  let speedBusy = false, speedState = '', speedLoading = false;

  const speedLabel = sec => !sec ? 'Pause' : sec < 60 ? `${sec} s`
    : sec % 60 ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')} min` : `${sec / 60} min`;

  // kurze Beschriftung im Knopf: große Zahl, kleine Einheit
  const PAUSE_SVG = '<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="1.5" y="1" width="3.2" height="10" rx="1"/><rect x="7.3" y="1" width="3.2" height="10" rx="1"/></svg>';
  const speedFace = sec => !sec ? PAUSE_SVG : sec < 60 ? `${sec}<small>s</small>`
    : sec % 60 ? speedLabel(sec).replace(' min', '<small>m</small>') : `${sec / 60}<small>m</small>`;

  function parseSpeeds(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const list = [...doc.querySelectorAll('.save-mission-speed[value][seconds]')].map(el => {
      const value = parseInt(el.getAttribute('value'), 10), seconds = parseInt(el.getAttribute('seconds'), 10);
      return { value, seconds, label: speedLabel(seconds), title: el.textContent.replace(/\s+/g, ' ').trim() };
    }).filter(o => Number.isFinite(o.value) && Number.isFinite(o.seconds) && o.seconds >= 0);
    return [...new Map(list.map(o => [o.value, o])).values()].sort((a, b) => a.seconds - b.seconds);
  }

  // Seite des Spiels mit den Tempo-Knöpfen suchen: nur Fenster, die die Leitstelle selbst verlinkt, ohne Einsätze/Wachen
  function speedPageCandidates() {
    const urls = [...document.querySelectorAll('[frame-url]')].map(el => ({
      url: el.getAttribute('frame-url'), near: !!el.closest('#mission-speed-pause, #missions .panel-headline'),
    })).filter(x => x.url && !/^\/?(mission|missionNew|department|vehicle|departmentNew|vehicleShop|profile)\//i.test(x.url));
    const rank = x => (x.near ? 0 : /speed|tempo|generat/i.test(x.url) ? 1 : /setting|einstellung/i.test(x.url) ? 2 : 3);
    // nur Fenster, die nach Tempo oder Einstellungen aussehen – nicht wahllos Seiten des Spiels aufrufen
    const list = urls.filter(x => rank(x) < 3).sort((a, b) => rank(a) - rank(b)).map(x => x.url);
    return [...new Set([readJSON(SPEED_KEY, null)?.url, ...list, 'settings'].filter(Boolean))].slice(0, 6);
  }

  async function loadSpeeds(force) {
    const cached = readJSON(SPEED_KEY, null);
    if (!force && cached?.list?.length && Date.now() - cached.t < 86400000) return;
    speedLoading = true;
    renderSpeed();
    for (const url of speedPageCandidates()) {
      try {
        const list = parseSpeeds(await fetch(url).then(r => (r.ok ? r.text() : '')));
        if (list.length < 2) continue;
        speedList = list;
        localStorage.setItem(SPEED_KEY, JSON.stringify({ t: Date.now(), url, list }));
        break;
      } catch (e) { /* nächste Seite versuchen */ }
    }
    speedLoading = false;
    renderSpeed();
  }

  const gameSettings = () => { try { return ReSi.settings; } catch (e) { return null; } };
  const gameCenter = () => { try { return ControlCenter; } catch (e) { return window.ControlCenter || null; } };

  // Pausiert zeigt das Spiel über sein Pause-Banner an – den gespeicherten Sekundenwert lässt es dabei stehen
  function currentSpeed() {
    const banner = document.getElementById('mission-speed-pause');
    if (banner?.style.display === 'block') return 0;
    return +gameSettings()?.missionGenerationSpeed || 0;
  }

  function renderSpeed() {
    speedBar.style.display = settings.speedBar ? '' : 'none';
    if (!settings.speedBar) return;
    const now = currentSpeed();
    const shared = sharedTabOpen(); // Verbandseinsätze: das Tempo gilt nur für eigene Einsätze
    speedBar.classList.toggle('rh-off', shared);
    speedBar.title = shared ? 'Das Tempo gilt nur für eigene Einsätze – wechsle zum Reiter „Einsätze“' : '';
    if (shared) speedOpen = false;
    const state = JSON.stringify([speedList, now, speedBusy, speedLoading, shared, speedOpen]);
    if (state === speedState) return;
    speedState = state;
    const menu = speedList.length ? `<div class="rh-sp-title">Wie oft neue Einsätze kommen</div>
      <div class="rh-sp-seg" role="group" aria-label="Einsatzgeschwindigkeit">${speedList.map(o => `
        <button type="button" data-speed="${o.value}" aria-pressed="${o.seconds === now}"
          class="${o.seconds === now ? 'rh-act' : ''}${o.seconds ? '' : ' rh-pause'}" ${speedBusy ? 'disabled' : ''}
          title="${esc(o.seconds ? `Neuer Einsatz etwa alle ${speedLabel(o.seconds)}` : 'Pause – keine neuen Einsätze')}"
          aria-label="${esc(speedLabel(o.seconds))}">${speedFace(o.seconds)}</button>`).join('')}</div>`
      : `<div class="rh-sp-msg">${speedLoading ? 'Lade Stufen …'
        : 'Stufen nicht gefunden – einmal die Tempo-Auswahl im Spiel öffnen.<button type="button" data-speed-retry>Erneut suchen</button>'}</div>`;
    speedBar.innerHTML = `<button type="button" class="rh-sp-now${speedList.length && !now ? ' rh-pause' : ''}" data-speed-menu aria-expanded="${speedOpen}"
        aria-label="Einsatz-Tempo">${speedList.length ? speedFace(now) : 'Tempo'}<i>▾</i></button>
      ${speedOpen ? `<div class="rh-sp-menu">${menu}</div>` : ''}`;
  }

  // wie das Spiel selbst: Stufe speichern, dann dem laufenden Einsatz-Takt die Sekunden mitgeben
  async function setSpeed(value) {
    const option = speedList.find(o => o.value === value);
    const center = gameCenter(), game = gameSettings();
    if (!option || !center?.setMissionSpeed || !game || speedBusy || sharedTabOpen()) return;
    speedBusy = true;
    renderSpeed();
    try {
      const res = await fetch('api/settings', {
        method: 'POST',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        body: new URLSearchParams({ setting: 'missionGenerationSpeed', value: String(option.value) }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || data?.status === 'error') throw new Error(data?.msg?.content || 'HTTP ' + res.status);
      // Der Takt läuft nur dann noch nicht, wenn die Leitstelle pausiert geladen wurde (Sekunden = 0)
      const start = !game.missionGenerationSpeed;
      center.setMissionSpeed(option.seconds);
      if (start && option.seconds) center.generateNewMission();
    } catch (e) {
      console.warn('[ReSi-Helfer] Tempo nicht gespeichert', e);
      alert('Das Tempo konnte nicht gespeichert werden: ' + e.message);
    }
    speedBusy = false;
    renderSpeed();
  }

  speedBar.addEventListener('click', e => {
    if (e.target.closest('[data-speed-retry]')) return loadSpeeds(true);
    if (e.target.closest('[data-speed-menu]')) {
      if (!sharedTabOpen()) { speedOpen = !speedOpen; renderSpeed(); }
      return;
    }
    const b = e.target.closest('[data-speed]');
    if (b) { speedOpen = false; setSpeed(+b.dataset.speed); renderSpeed(); }
  });
  // Klick daneben klappt die Stufen wieder zu
  document.addEventListener('click', e => { if (speedOpen && !speedBar.contains(e.target)) { speedOpen = false; renderSpeed(); } }, true);
  // wurde das Tempo im Spiel selbst geändert, zieht die Leiste nach
  setInterval(renderSpeed, 1000);
  // beim Wechsel zwischen "Einsätze" und "Freigaben" sofort nachziehen (das Spiel schaltet erst nach dem Klick um)
  document.querySelector('#missions .panel-headline')?.addEventListener('click', () => setTimeout(renderSpeed, 50));
  // Öffnet man die Tempo-Auswahl im Spiel, liest die Leiste die Stufen direkt aus diesem Fenster
  document.getElementById('iframe')?.addEventListener('load', e => {
    try {
      const list = parseSpeeds(e.target.contentDocument.documentElement.outerHTML);
      if (list.length < 2) return;
      speedList = list;
      const url = e.target.contentWindow.location.pathname;
      localStorage.setItem(SPEED_KEY, JSON.stringify({ t: Date.now(), url, list }));
      renderSpeed();
    } catch (err) { /* fremdes oder leeres Fenster */ }
  });
  renderSpeed();
  if (settings.speedBar) loadSpeeds();

  // Auswahl und Pfeil zeigen die Einstellung des gerade offenen Reiters
  function updateSortBar() {
    const k = sortKeys(sharedTabOpen());
    const mode = settings[k.mode] || 'default';
    const up = settings[k.dir] === 'desc';
    for (const o of sortSelect.options) {
      if (o.value === 'tip') o.hidden = o.disabled = !(sharedTabOpen() && settings.shareTip);
      const text = o.value === mode && SORT_LABELS[mode] ? SORT_LABELS[mode][up ? 1 : 0] : SORTS.find(x => x[0] === o.value)[1];
      if (o.textContent !== text) o.textContent = text;
    }
    if (sortSelect.value !== mode) sortSelect.value = mode;
    const arrow = up ? '↑' : '↓';
    if (sortDirBtn.textContent !== arrow) sortDirBtn.textContent = arrow;
    sortDirBtn.disabled = mode === 'default';
    sortDirBtn.title = SORT_LABELS[mode] ? `Umstellen auf: ${SORT_LABELS[mode][up ? 0 : 1]}` : '';
  }
  function sortChanged() {
    saveSettings();
    if (needsSpots() && !buildingSpots.length) loadBuildingSpots();
    if (!usesSort('default')) loadOwnVehicles();
    applyMissionSort();
  }
  sortSelect.addEventListener('change', () => {
    const k = sortKeys(sharedTabOpen());
    settings[k.mode] = sortSelect.value;
    settings[k.dir] = SORT_DEFAULT_DIR[sortSelect.value];
    sortChanged();
  });
  sortDirBtn.addEventListener('click', () => {
    const k = sortKeys(sharedTabOpen());
    settings[k.dir] = settings[k.dir] === 'desc' ? 'asc' : 'desc';
    sortChanged();
  });
  // Reiterwechsel: kurz warten, bis das Spiel umgeschaltet hat
  document.addEventListener('click', () => setTimeout(updateSortBar, 100), true);

  async function loadOwnVehicles() {
    if (!settings.sharedMine && !settings.shareTip && settings.missionSort === 'default' && settings.missionSortShared === 'default') return;
    try {
      const list = await fetch('/api/userVehicles').then(r => r.json());
      const map = new Map();
      list.forEach(v => { if (v.userMissionID) map.set(String(v.userMissionID), (map.get(String(v.userMissionID)) || 0) + 1); });
      ownByMission = map;
      ownList = list;
      if (settings.shareTip && !shareCats) {
        shareCats = typeof vehicleCategories !== 'undefined' ? vehicleCategories : await fetch('/api/vehicleCategories').then(r => r.json());
      }
      decorateMissions();
    } catch (e) { console.warn('[ReSi-Helfer] userVehicles fehlgeschlagen', e); }
  }
  async function loadBuildingSpots() {
    try {
      const list = await fetch('/api/userBuildings').then(r => r.json());
      buildingSpots = list.filter(b => !NO_STAFF_TYPES.has(b.buildingType)).map(b => b.location).filter(l => l && isFinite(l.lat) && isFinite(l.lng));
      spotById = new Map(list.filter(b => isFinite(b.location?.lat) && isFinite(b.location?.lng)).map(b => [String(b.userBuildingID), b.location]));
      applyMissionSort();
    } catch (e) { console.warn('[ReSi-Helfer] userBuildings fehlgeschlagen', e); }
  }
  // Luftlinie in km zur nächsten eigenen Wache
  function nearestKm(lat, lng) {
    if (!buildingSpots.length || !isFinite(lat) || !isFinite(lng)) return Infinity;
    return Math.min(...buildingSpots.map(b => airKm({ lat, lng }, b)));
  }

  const enoughLimit = () => Math.max(1, +settings.sharedEnough || 1);

  // Symbol "deine Fahrzeuge" an Freigaben
  function renderMine(m) {
    let chip = m.querySelector('.rh-mine');
    const shared = m.closest('#missions-container-shared');
    const n = ownByMission.get(m.getAttribute('usermissionid')) || 0;
    if (!settings.sharedMine || !shared || !n) { chip?.remove(); return; }
    const enough = n >= enoughLimit();
    const key = `${n}|${enough}`;
    if (chip?.dataset.k === key) return;
    if (!chip) {
      chip = document.createElement('span');
      chip.className = 'rh-mine';
      m.querySelector('.mission-list-text')?.appendChild(chip);
    }
    chip.dataset.k = key;
    chip.classList.toggle('rh-enough', enough);
    chip.title = `Du hast ${n} ${n === 1 ? 'Fahrzeug' : 'Fahrzeuge'} alarmiert` +
      (enough ? ` – versorgt (ab ${enoughLimit()})` : ` – versorgt ab ${enoughLimit()}`);
    chip.innerHTML = `${faIcon('truck')} ${enough ? '✓ ' : ''}${n}`;
    renderFa(chip);
  }

  // Fahrzeit schätzen: Das Spiel rechnet die Entfernung als 1,4 × Luftlinie (so steht sie im Einsatzfenster).
  // Die Dauer je Strecke ist an laufenden Fahrten gemessen: kurz etwa 65 km/h, weit bis etwa 185 km/h.
  const ROAD_FACTOR = 1.4;
  const DRIVE_POINTS = [[0, 0], [2, 108], [13, 460], [111, 2164], [125, 2420]]; // [km, Sekunden]
  function driveSeconds(km) {
    let i = 1;
    while (i < DRIVE_POINTS.length - 1 && km > DRIVE_POINTS[i][0]) i++;
    const [k0, s0] = DRIVE_POINTS[i - 1], [k1, s1] = DRIVE_POINTS[i];
    return s0 + (km - k0) * (s1 - s0) / (k1 - k0);
  }
  // Rangfolge der Freigaben: Verbandsverdienst je Minute (Fahrzeit + 10 Minuten, damit nicht jeder Kleinsteinsatz nebenan gewinnt)
  function computeShareTips() {
    const tips = [];
    if (settings.shareTip && shareCats && spotById.size) {
      const free = ownList.filter(v => (v.fms === 1 || v.fms === 2) && spotById.has(String(v.userBuildingID)));
      const now = Date.now();
      for (const el of document.querySelectorAll('#missions-container-shared .mission-list-mission[usermissionid]')) {
        const id = el.getAttribute('usermissionid');
        const live = window.ControlCenter?.missions?.[id];
        const type = missionTypeOf(el);
        const lat = +live?.lat, lng = +live?.lng;
        if (!type || !isFinite(lat) || !isFinite(lng)) continue;
        if (ownByMission.get(id) || (live.ownParticipation && live.ownParticipation !== 'false')) continue; // schon dabei
        const needed = Object.keys(type.neededVehicles || {});
        if (type.patients) needed.push('rtw');
        const ids = new Set(needed.flatMap(c => [...categoryIds(shareCats, c)]));
        let best = null;
        for (const v of free) {
          if (!ids.has(v.vehicleID)) continue;
          const sec = driveSeconds(airKm(spotById.get(String(v.userBuildingID)), { lat, lng }) * ROAD_FACTOR);
          if (!best || sec < best.sec) best = { sec, vehicle: v.userVehicleName };
        }
        if (!best) continue; // kein passendes Fahrzeug frei
        const end = Date.parse(live.finishTime);
        if (end && end - now < best.sec * 1000) continue; // vorbei, bevor du ankommst
        const money = Math.round((type.maxCredits || type.credits) * 0.8);
        const minutes = Math.max(1, Math.round(best.sec / 60));
        tips.push({ id, money, minutes, vehicle: best.vehicle, score: money / (minutes + 10) });
      }
    }
    tips.sort((a, b) => b.score - a.score);
    shareTips = new Map(tips.map((t, i) => [t.id, { ...t, rank: i + 1 }]));
  }

  // "★ Empfohlen" an den drei besten Freigaben
  function renderShareTips() {
    computeShareTips();
    for (const m of document.querySelectorAll('#missions-container-shared .mission-list-mission')) {
      const tip = shareTips.get(m.getAttribute('usermissionid'));
      let chip = m.querySelector('.rh-tip');
      if (!tip || tip.rank > 3) { chip?.remove(); continue; }
      const key = `${tip.rank}|${tip.minutes}|${tip.money}|${tip.vehicle}`;
      if (chip?.dataset.k === key) continue;
      if (!chip) {
        chip = document.createElement('span');
        chip.className = 'rh-tip';
        m.querySelector('.mission-list-text')?.appendChild(chip);
      }
      chip.dataset.k = key;
      chip.textContent = `★ Empfohlen · ca. ${tip.minutes} Min.`;
      chip.title = `Platz ${tip.rank}: bis ${tip.money.toLocaleString('de-DE')} Münzen, ca. ${tip.minutes} Min. Anfahrt mit ${tip.vehicle} (geschätzt)`;
    }
  }

  // Sortiert, indem die Einträge in der passenden Reihenfolge neu angehängt werden.
  // Nur wenn sich die Reihenfolge wirklich ändert – sonst würde jede Änderung eine neue auslösen.
  // Unbekannte Werte (Infinity) stehen in beiden Richtungen unten
  function compareSort(a, b, factor) {
    if (a === b) return 0;
    if (a === Infinity) return 1;
    if (b === Infinity) return -1;
    return (a - b) * factor;
  }
  function applyMissionSort() {
    updateSortBar();
    renderShareTips();
    sortBar.style.display = settings.missionSortBar ? '' : 'none';
    const now = Date.now();
    for (const c of missionContainers) {
      const shared = c.id === 'missions-container-shared';
      const k = sortKeys(shared);
      let mode = settings.missionSortBar ? (settings[k.mode] || 'default') : 'default';
      if (mode === 'tip' && !(shared && settings.shareTip)) mode = 'default';
      const factor = settings[k.dir] === 'desc' && mode !== 'default' ? -1 : 1;
      // auch verschachtelte Einträge finden (nicht nur direkte Kinder der Liste)
      const items = [...c.querySelectorAll('.mission-list-mission')];
      if (items.length < 2) continue;
      // Reihenfolge des Spiels merken (wann wir einen Einsatz zuerst gesehen haben) – für 'Wie im Spiel' und Gleichstand
      items.forEach(el => { const id = el.getAttribute('usermissionid'); if (!firstSeen.has(id)) firstSeen.set(id, seenCounter++); });
      const keyOf = el => {
        const id = el.getAttribute('usermissionid');
        const live = window.ControlCenter?.missions?.[id] || {};
        const own = ownByMission.get(id) || 0;
        // versorgte Freigaben immer ans Ende
        const enough = shared && settings.sharedMine && own >= enoughLimit() ? 1 : 0;
        let primary = 0;
        if (mode === 'unalarmed') {
          // Freigabe: "unalarmiert" = ich habe noch kein eigenes Fahrzeug dort
          primary = shared ? (own > 0 || live.ownParticipation ? 1 : 0) : (live.status === 1 ? 0 : 1);
        } else if (mode === 'time') {
          const ft = live.finishTime || el.querySelector('.mission-list-progress')?.getAttribute('finishtime');
          const left = ft ? Date.parse(ft) - now : NaN;
          primary = left > 0 ? left : Infinity;
        } else if (mode === 'credits') {
          const t = missionTypeOf(el);
          primary = t ? (t.maxCredits || t.credits || 0) : Infinity;
        } else if (mode === 'tip') {
          primary = shareTips.get(id)?.score ?? Infinity; // ohne Empfehlung ans Ende
        } else if (mode === 'distance') {
          const pin = el.querySelector('.mapLocate');
          primary = nearestKm(+(live.lat ?? pin?.getAttribute('lat')), +(live.lng ?? pin?.getAttribute('lng')));
        }
        return [enough, primary];
      };
      // Verschoben wird die äußerste Hülle, die nur diesen einen Einsatz enthält; sortiert wird je Elternelement
      const groups = new Map();
      for (const el of items) {
        let box = el;
        while (box.parentElement !== c && box.parentElement.querySelectorAll('.mission-list-mission').length === 1) box = box.parentElement;
        const entry = { box, i: firstSeen.get(el.getAttribute('usermissionid')), k: keyOf(el) };
        if (!groups.has(box.parentElement)) groups.set(box.parentElement, []);
        groups.get(box.parentElement).push(entry);
      }
      for (const [parent, entries] of groups) {
        const sorted = [...entries].sort((a, b) => (a.k[0] - b.k[0]) || compareSort(a.k[1], b.k[1], factor) || (a.i - b.i));
        if (sorted.every((x, i) => x === entries[i])) continue; // schon richtig sortiert
        const frag = document.createDocumentFragment();
        sorted.forEach(x => frag.appendChild(x.box));
        parent.appendChild(frag);
      }
    }
  }

  setInterval(loadOwnVehicles, 20000);
  setInterval(applyMissionSort, 5000); // Restzeiten ändern sich laufend
  try {
    let t = null;
    window.socket?.on('vehicleFMS', () => { clearTimeout(t); t = setTimeout(loadOwnVehicles, 1500); });
  } catch (e) { /* ohne Socket reicht das Intervall */ }
  loadOwnVehicles();
  if (needsSpots()) loadBuildingSpots();

  missionContainers.forEach(c => observe(c, decorateMissions, { attributes: true, attributeFilter: ['finishtime'] }));
  setInterval(tickCountdowns, 1000);
  decorateMissions();

  // =====================================================================
  // 4) Hinweis bei neuen Anrufen
  // =====================================================================
  const callsPanel = document.getElementById('calls');
  const callIds = () => new Set([...callsPanel.querySelectorAll('.call[usermissionid]')].map(c => c.getAttribute('usermissionid')));
  let knownCalls = callIds();

  function checkCalls() {
    const now = callIds();
    const fresh = [...now].filter(id => !knownCalls.has(id));
    knownCalls = now;
    if (!fresh.length) return;
    if (settings.sounds && settings.callSound) beep(SOUND_CALL);
    if (settings.callDesktop && 'Notification' in window && Notification.permission === 'granted' && document.hidden) {
      const card = callsPanel.querySelector(`.call[usermissionid="${fresh[0]}"] .answers`);
      const body = card?.getAttribute('object') || 'Neuer Notruf eingegangen';
      const n = new Notification('📞 Neuer Anruf – Rettungssimulator', { body, tag: 'resi-call' });
      n.onclick = () => { window.focus(); n.close(); };
    }
  }
  observe(callsPanel, checkCalls);

  // =====================================================================
  // Symbol in der Kopfleiste öffnet das Kontrollzentrum
  // =====================================================================
  const VERSION = '0.24.6';
  // Name und Erklärung je Einstellung – gleich auf der Modul-Seite und in den Einstellungen
  const FEATURES = {
    speedBar:        ['Einsatz-Tempo',            'Pause, 30 s, 1 min … direkt über der Einsatzliste umstellen'],
    missionSortBar:  ['Einsätze sortieren',       'Nach Alarmierung, Restzeit, Vergütung oder Entfernung'],
    missionInfo:     ['Vergütung in der Liste',   'Mögliche Münzen an jedem Einsatz'],
    countdown:       ['Restzeit-Countdown',       'Restzeit neben laufenden Einsätzen'],
    sharedMine:      ['Mein Anteil an Freigaben', 'Wie viele deiner Fahrzeuge bei einer Freigabe sind'],
    stichwort:       ['Einsatzstichwörter',       'Setzt ein Stichwort wie B3 oder THL 1 vor jeden Einsatznamen'],
    shareTip:        ['Freigaben-Empfehlung',     'Markiert die Freigaben mit dem besten Verdienst für die Fahrzeit'],
    naBadge:         ['Notarzt-Anzeige',          'Wie viele Notärzte die Patienten vor Ort brauchen'],
    tabCounters:     ['Zähler an den Reitern',    'Neue und gesamte Einsätze bei „Einsätze“ und „Freigaben“'],
    missionBox:      ['Einsatz-Check',            'Benötigte Fahrzeuge, Vergütung und Dauer'],
    listBar:         ['Fahrzeugfilter',           '„Nur benötigte“ und Umkreis über der Fahrzeugliste'],
    followup:        ['Weiteralarmierung',        'Gebundene Fahrzeuge vormerken – sie fahren nach Status 1/2 weiter'],
    hotkeys:         ['Tastenkürzel',             'Eigene Tasten zum Alarmieren, Freigeben und Anlegen'],
    missionNewFocus: ['Stichwort sofort tippen',  'Beim Einsatz anlegen steht der Cursor schon im Einsatzstichwort'],
    mapFilter:       ['Karten-Filter',            'Fahrzeuge, Wege, Wachen oder Einsätze auf der Karte ausblenden'],
    schoolTimes:     ['Lehrgangs-Restzeiten',     'Laufende Lehrgänge mit Restzeit direkt an der Schule'],
    statusbar:       ['Statusleiste S1–S8',       'Zähler über den Wachen, ein Klick filtert'],
    eta:             ['Ankunftszeiten',           'Restfahrzeit fahrender Fahrzeuge in Wachenliste und Einsatz'],
    personnel:       ['Personal an der Wache',    'Vorhandenes und benötigtes Personal in der Wachenliste'],
    personnelMulti:  ['Personal-Mehrfachauswahl', 'Mehrere Personen auf einmal einem Fahrzeug oder Lehrgang zuordnen'],
    buildingNotes:   ['Wachen-Notizen',           'Eigene Notizen an jeder Wache'],
    planner:         ['Freischalt-Planer',        'Zeigt, welcher Kauf neue Einsätze freischaltet'],
    variantCheck:    ['Varianten-Checker',        'Große Einsatzvarianten gegen deinen Fuhrpark prüfen'],
    realbauDept:     ['Soll/Ist an der Wache',    'Karte mit Bedarf und Funkrufnamen im Wachenfenster'],
    buyAssist:       ['Kauf-Assistent',           'Im Fahrzeug-Shop: was laut Soll fehlt, mit Funkrufnamen'],
    plannedInShop:   ['Vorgemerkte Wachen beim Bauen', 'Name und Adresse beim Gebäudekauf übernehmen'],
    headerStats:     ['Tagesleiste',              'Einsätze, freie Fahrzeuge und Tagesverdienst oben'],
    vehicleUtil:     ['Fahrzeug-Auslastung',      'Alarme und Einsatzzeit je Fahrzeug erfassen'],
    fleetKm:         ['Kilometerstand',           'Gefahrene Kilometer je Fahrzeug für den Fuhrpark erfassen'],
    sounds:          ['Töne',                     'Ton bei Sprechwunsch und neuem Anruf'],
    callDesktop:     ['Desktop-Benachrichtigung', 'Meldung bei neuem Notruf, wenn das Spiel im Hintergrund ist'],
  };
  // Gruppen: Modul-Seite und Einstellungen nutzen dieselben Namen in derselben Reihenfolge
  const GROUPS = {
    list: 'Einsatzliste', mission: 'Einsatzfenster', stations: 'Wachen & Fahrzeuge',
    plan: 'Planung & Ausbau', stats: 'Statistik', alerts: 'Töne & Hinweise',
  };
  // Eine Karte kann mehrere Einstellungen zusammenfassen: [Gruppe, Einstellungen, Name?, Text?, Abschnitt mit Optionen?]
  const MODULES = [
    ['list',     ['speedBar']],
    ['list',     ['missionSortBar']],
    ['list',     ['missionInfo', 'countdown'], 'Vergütung & Restzeit', 'Münzen und Countdown direkt an jedem Einsatz', 'list'],
    ['list',     ['sharedMine'], null, null, 'list'],
    ['list',     ['shareTip']],
    ['list',     ['stichwort']],
    ['list',     ['tabCounters']],
    ['mission',  ['missionBox'], null, null, 'mission'],
    ['mission',  ['naBadge']],
    ['mission',  ['listBar'], null, null, 'mission'],
    ['mission',  ['followup']],
    ['mission',  ['hotkeys'], null, null, 'keys'],
    ['mission',  ['missionNewFocus']],
    ['stations', ['statusbar'], null, null, 'stations'],
    ['stations', ['eta']],
    ['stations', ['mapFilter']],
    ['stations', ['schoolTimes']],
    ['stations', ['personnel', 'personnelMulti'], 'Personal', 'Bedarf je Wache sehen und Personal gesammelt zuordnen', 'stations'],
    ['stations', ['buildingNotes']],
    ['plan',     ['planner']],
    ['plan',     ['variantCheck']],
    ['plan',     ['realbauDept', 'buyAssist', 'plannedInShop'], 'Realbau im Spiel', 'Soll/Ist an der Wache, Hilfe beim Kaufen und beim Bauen', 'plan'],
    ['stats',    ['headerStats'], null, null, 'stats'],
    ['stats',    ['vehicleUtil', 'fleetKm'], 'Auslastung & Kilometer', 'Erfasst je Fahrzeug Einsatzzeit und gefahrene Kilometer', 'stats'],
    ['alerts',   ['sounds'], null, null, 'alerts'],
    ['alerts',   ['callDesktop']],
  ].map(([group, keys, name, desc, options]) => ({
    group, keys, options, name: name || FEATURES[keys[0]][0], desc: desc || FEATURES[keys[0]][1],
  }));
  const moduleState = m => m.keys.filter(k => settings[k]).length;
  // Frühere Namen, damit die Suche sie weiterhin findet
  const OLD_BY_KEY = { statusbar: 'Fahrzeug-Statusleiste', countdown: 'Einsatz-Countdown', missionInfo: 'Einsatzinfos', missionSortBar: 'Einsatzliste sortieren',
    sharedMine: 'Eigene Fahrzeuge bei Freigaben', tabCounters: 'Reiter-Zähler', listBar: 'Listenfilter', hotkeys: 'Einsatz-Hotkeys',
    missionNewFocus: 'Stichwort fokussieren', realbauDept: 'Realbau im Wachenfenster', plannedInShop: 'Vorgemerkte Wachen beim Kauf',
    eta: 'Ankunftszeit ETA', callDesktop: 'Desktop-Hinweis' };

  const ICON = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/>
      <path d="M6 12.5h3l1.6-4 2.8 8 1.6-4H18"/></svg>`;

  const menuCss = document.createElement('style');
  menuCss.textContent = `
    #rh-navbtn { display:flex; align-items:center; margin-right:16px; cursor:pointer; color:inherit;
      position:relative; transition:opacity .15s; }
    #rh-navbtn:hover { opacity:1; }
    /* Schmale Wachenliste (Spiel-Fenster offen): Plaketten in die nächste Zeile, statt den Namen zu zerquetschen */
    #departments .card-headline:has(.rh-pers, .rh-note-btn) { flex-wrap:wrap; }
    #departments .card-headline:has(.rh-pers, .rh-note-btn) > .frame-opener { flex:1 1 100px; min-width:100px; }
    #departments .card-headline:has(.rh-pers, .rh-note-btn) > .card-tools { margin-left:auto; }
    /* ---- Update-Hinweis ---- */
    #rh-navbtn.rh-open { color:#28a745; }
    #rh-navbtn .rh-upd-badge { display:none; position:absolute; top:-7px; right:-14px; background:#28a745; color:#fff;
      border-radius:20px; padding:.9px 4.5px; font:700 9px/1.25 Arial, sans-serif; }
    #rh-navbtn.rh-upd .rh-upd-badge { display:block; }
    #rh-cc .rh-upd-btn { cursor:pointer; border:3px solid #28a745; background:transparent; color:#28a745;
      border-radius:100px; font:700 12px Arial, sans-serif; padding:3px 12px; white-space:nowrap; }
    #rh-cc .rh-upd-btn:hover { background:#28a745; color:#fff; }
    #rh-cc .rh-upd-new { background:#28a745; color:#fff; }
    #rh-cc .rh-upd-check { border-color:#707070; color:#ced4da; }
    #rh-cc .rh-upd-check:hover { border-color:#b1b1b1; background:transparent; }
    #rh-cc .rh-upd-ok, #rh-cc .rh-upd-ok:hover { border-color:#28a745; color:#3ddc63; }
    #rh-cc .rh-upd-error, #rh-cc .rh-upd-error:hover { border-color:#DB1111; color:#ff6b6b; }
  `;
  document.head.appendChild(menuCss);

  const navBtn = document.createElement('div');
  navBtn.id = 'rh-navbtn';
  navBtn.title = 'ReSi-Helfer';
  navBtn.innerHTML = faIcon('sliders-h') + '<span class="rh-upd-badge">neu</span>';
  renderFa(navBtn);
  const headerRight = document.querySelector('header .right');
  headerRight?.insertBefore(navBtn, headerRight.firstChild);


  function applySettings() {
    renderStatusbar();
    renderSpeed();
    if (settings.speedBar && !speedList.length && !speedLoading) loadSpeeds();
    decorateBuildings();
    decorateMissions();
    renderMapFilter();
    renderCourses();
    renderHeaderStats();
    renderTabCounters();
    loadOwnVehicles();
    if (needsSpots() && !buildingSpots.length) loadBuildingSpots();
    if (settings.personnel && !buildingInfo.size) loadBuildings(); else decoratePersonnel();
  }

  // =====================================================================
  // Karten-Filter: blendet nur per CSS aus, dadurch gilt er auch für neu gesetzte Symbole
  // =====================================================================
  const MAP_LAYERS = [ // [Schlüssel, Name, CSS-Auswahl innerhalb der Karte]
    ['missions',  'Einsätze',       ['img[src*="marker/missions/"]']],
    ['vehicles',  'Fahrzeuge',      ['img[src*="vehicleGraphicFile"]', 'img[src*="marker/vehicles/"]']],
    ['routes',    'Fahrtwege',      ['.leaflet-overlay-pane path[fill="none"]']],
    ['stations',  'Wachen',         ['img[src*="marker/departments/"][src*="Department."]']],
    ['schools',   'Schulen',        ['img[src*="marker/departments/"][src*="School."]']],
    ['hospitals', 'Krankenhäuser',  ['img[src*="marker/departments/hospital"]']],
    ['control',   'Leitstellen',    ['img[src*="marker/departments/controlCenter"]']],
  ];
  let mapFilterBox = null, mapFilterOpen = false;
  const mapEl = document.getElementById('mapid');
  if (mapEl) {
    const css = document.createElement('style');
    css.textContent = MAP_LAYERS.map(([k, , sel]) => sel.map(x => `#mapid.rh-hide-${k} ${x}`).join(',') + ' { display:none !important; }').join('\n') + `
      #rh-mapfilter { position:absolute; top:10px; right:10px; z-index:1000; display:flex; flex-direction:column; align-items:flex-end; gap:4px;
        font:12px Arial, sans-serif; color:#fff; cursor:default; }
      #rh-mapfilter > button { display:flex; align-items:center; justify-content:center; width:34px; height:34px; padding:0; cursor:pointer;
        background:#fff; color:#222; border:2px solid rgba(0,0,0,.25); border-radius:6px; }
      #rh-mapfilter > button.rh-on { background:#FFB300; }
      #rh-mapfilter .rh-mf-list { padding:4px; background:#21242b; border:1px solid rgba(255,255,255,.18); border-radius:10px;
        box-shadow:0 10px 24px rgba(0,0,0,.5); }
      #rh-mapfilter label { display:flex; align-items:center; gap:7px; margin:0; padding:4px 8px; white-space:nowrap; cursor:pointer;
        font-weight:400; border-radius:6px; }
      #rh-mapfilter label:hover { background:rgba(255,255,255,.08); }
      #rh-mapfilter input { accent-color:#28a745; margin:0; }`;
    document.head.appendChild(css);
  }
  function renderMapFilter() {
    if (!mapEl) return;
    const hidden = settings.mapFilter ? settings.mapHidden || [] : [];
    MAP_LAYERS.forEach(([k]) => mapEl.classList.toggle('rh-hide-' + k, hidden.includes(k)));
    if (!settings.mapFilter) { mapFilterBox?.remove(); mapFilterBox = null; return; }
    if (!mapFilterBox) {
      mapFilterBox = document.createElement('div');
      mapFilterBox.id = 'rh-mapfilter';
      // Klicks und Mausrad nicht an die Karte weiterreichen (sonst zoomt oder verschiebt sie)
      ['click', 'dblclick', 'mousedown', 'pointerdown', 'touchstart', 'wheel'].forEach(t => mapFilterBox.addEventListener(t, e => e.stopPropagation()));
      mapFilterBox.addEventListener('click', e => {
        if (e.target.closest('button')) { mapFilterOpen = !mapFilterOpen; renderMapFilter(); }
      });
      mapFilterBox.addEventListener('change', e => {
        const set = new Set(settings.mapHidden || []);
        e.target.checked ? set.delete(e.target.value) : set.add(e.target.value);
        settings.mapHidden = [...set];
        saveSettings();
        renderMapFilter();
      });
      mapEl.appendChild(mapFilterBox);
    }
    mapFilterBox.innerHTML = `<button type="button" class="${hidden.length ? 'rh-on' : ''}" aria-expanded="${mapFilterOpen}"
        title="Karten-Filter${hidden.length ? ` – ${hidden.length} ausgeblendet` : ''}" aria-label="Karten-Filter">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/></svg></button>
      ${mapFilterOpen ? `<div class="rh-mf-list">${MAP_LAYERS.map(([k, name]) =>
        `<label><input type="checkbox" value="${k}"${hidden.includes(k) ? '' : ' checked'}> ${name}</label>`).join('')}</div>` : ''}`;
  }
  renderMapFilter();
  document.addEventListener('click', () => { if (mapFilterOpen) { mapFilterOpen = false; renderMapFilter(); } });

  // "Karte zentrieren": auf das zoomen, was nach dem Filter sichtbar ist. Das Spiel rechnet nur in ganzen
  // Zoomstufen (viel Rand) und merkt sich auch längst beendete Einsätze.
  function centerPoints() {
    const map = window.mymap, shown = m => m?._icon && getComputedStyle(m._icon).display !== 'none';
    const points = [], vehiclePoints = [], otherPoints = [];
    Object.values(map?._layers || {}).forEach(m => {
      if (!m._latlng || !shown(m)) return;
      const src = m.options.icon?.options.iconUrl || '', url = m.options.url || '';
      if (src.includes('marker/missions/')) {
        const live = window.ControlCenter?.missions?.[url.split('/')[1]];
        if (live && String(live.isShared) !== 'true') points.push(m._latlng); // Freigaben anderer liegen oft weit weg
      } else if (/marker\/departments\/\w+Department\./.test(src)) points.push(m._latlng);
      else if (src.includes('marker/departments/')) otherPoints.push(m._latlng); // Schulen, Krankenhäuser, Leitstellen
      else if (/vehicleGraphicFile|marker\/vehicles\//.test(src)) vehiclePoints.push(m._latlng);
    });
    return points.length ? points : vehiclePoints.length ? vehiclePoints : otherPoints;
  }
  document.addEventListener('click', e => {
    if (!settings.mapFilter || !e.target.closest?.('#mapCenter')) return;
    const map = window.mymap, points = centerPoints();
    if (!map || !points.length) return; // nichts Sichtbares: das Spiel zentriert wie gewohnt
    e.preventDefault();
    e.stopImmediatePropagation();
    const snap = map.options.zoomSnap;
    map.options.zoomSnap = 0.1;
    // oben mehr Rand: die Symbole ragen über ihren Standort hinaus
    map.fitBounds(window.L.latLngBounds(points), { paddingTopLeft: [16, 40], paddingBottomRight: [16, 8], maxZoom: 15, animate: false });
    map.options.zoomSnap = snap;
  }, true);

  // =====================================================================
  // Lehrgänge: Restzeit an den Schulen (die Daten stehen nur im Wachenfenster)
  // =====================================================================
  const courseCache = new Map(); // Schul-ID -> { at, list:[{ name, end, pupils }], busy }
  async function loadCourses(id) {
    const entry = courseCache.get(id) || { at: 0, list: null };
    if (entry.busy || Date.now() - entry.at < 30000) return;
    entry.busy = true;
    courseCache.set(id, entry);
    try {
      const html = await fetch('/department/' + id).then(r => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status))));
      const doc = new DOMParser().parseFromString(html, 'text/html');
      entry.list = [...doc.querySelectorAll('tr')].filter(tr => tr.querySelector('.time-countdown[endtime]')).map(tr => ({
        id: tr.querySelector('a[href^="course/"]')?.getAttribute('href').split('/')[1],
        end: +tr.querySelector('.time-countdown').getAttribute('endtime') * 1000,
      }));
    } catch (e) { console.warn('[ReSi-Helfer] Lehrgänge nicht lesbar', e); }
    entry.at = Date.now();
    entry.busy = false;
    renderCourses();
  }
  const courseLeft = end => { // läuft sekundengenau wie eine Uhr
    const t = Math.round((end - Date.now()) / 1000);
    if (t <= 0) return 'fertig';
    const d = Math.floor(t / 86400), two = n => String(n).padStart(2, '0');
    return `${d ? d + ' T ' : ''}${two(Math.floor(t / 3600) % 24)}:${two(Math.floor(t / 60) % 60)}:${two(t % 60)}`;
  };
  // ersetzt die Lehrgangszeile des Spiels durch eine eigene Kachel; der Klick öffnet weiterhin den Lehrgang
  function renderCourses() {
    document.querySelectorAll('#departments .vehicle[usercourseid]').forEach(row => {
      const card = row.closest('.card[userdepartmentid]');
      const name = row.querySelector('.vehicle-name');
      let tile = row.querySelector('.rh-course');
      const restore = () => { tile?.remove(); row.classList.remove('rh-course-row'); };
      if (!settings.schoolTimes || !card || !name) return restore();
      if (card.classList.contains('collapsed')) return;
      const id = card.getAttribute('userdepartmentid');
      loadCourses(id);
      const course = courseCache.get(id)?.list?.find(c => c.id === row.getAttribute('usercourseid'));
      if (!course) return restore(); // ohne Zeitangabe bleibt die Zeile des Spiels stehen
      if (!tile) {
        tile = document.createElement('div');
        tile.className = 'rh-course';
        tile.innerHTML = `<div class="rh-course-name"></div><div class="rh-course-foot">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
          <b class="rh-course-left"></b><span class="rh-course-pupils" title="Schüler / Plätze"></span></div>`;
        row.appendChild(tile);
        row.classList.add('rh-course-row');
      }
      // Name und Schülerzahl aus der (ausgeblendeten) Zeile des Spiels übernehmen
      const pupils = name.querySelector('span');
      setText(tile.querySelector('.rh-course-name'), [...name.childNodes].filter(n => n.nodeType === Node.TEXT_NODE).map(n => n.textContent).join('').trim());
      setText(tile.querySelector('.rh-course-pupils'), (pupils?.textContent || '').replace(/[()]/g, ''));
      setText(tile.querySelector('.rh-course-left'), courseLeft(course.end));
      tile.title = `Fertig ${new Date(course.end).toLocaleString('de-DE', { weekday: 'long', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} Uhr`;
    });
  }
  const courseCss = document.createElement('style');
  courseCss.textContent = `
    #departments .vehicle.rh-course-row { display:block; cursor:pointer; }
    #departments .vehicle.rh-course-row > :not(.rh-course) { display:none !important; }
    #departments .rh-course { width:100%; box-sizing:border-box; padding:7px 10px 8px; border-radius:10px; background:rgba(255,255,255,.07); color:#fff; }
    #departments .rh-course:hover { background:rgba(255,255,255,.13); }
    #departments .rh-course-name { font-size:13px; font-weight:700; line-height:1.25; overflow-wrap:anywhere; }
    #departments .rh-course-foot { display:flex; align-items:center; gap:6px; margin-top:4px; color:#3ddc63; }
    #departments .rh-course-foot svg { flex:none; width:14px !important; height:14px !important; margin:0; fill:none !important; }
    #departments .rh-course-left { font-size:15px; font-variant-numeric:tabular-nums; white-space:nowrap; }
    #departments .rh-course-pupils { margin-left:auto; font-size:11.5px; color:#b1b1b1; white-space:nowrap; }`;
  document.head.appendChild(courseCss);
  setInterval(renderCourses, 1000);
  document.getElementById('departments')?.addEventListener('click', () => setTimeout(renderCourses, 50));

  function stwSettingsHtml() {
    const own = Object.keys(settings.stwTypes || {}).length;
    return `
      <div class="rh-cc-row"><div class="rh-cc-lbl"><b>Bundesland</b><small>Vorauswahl der Stichwörter</small></div>
        <select class="rh-stw-land" data-stw-land>${Object.entries(STW_PRESETS).map(([k, p]) =>
          `<option value="${k}"${k === settings.stwLand ? ' selected' : ''}>${p.name}</option>`).join('')}</select></div>
      <div class="rh-cc-row rh-stw-row"><div class="rh-cc-lbl"><b>Stichwörter anpassen</b>
        <small>Leeres Feld = Vorgabe. Einzelne Einsatzarten änderst du per Klick auf das Stichwort in der Liste.</small></div>
        <div class="rh-stw-grid">${STW_KINDS.map(([k, label]) => `<label><span>${label}</span>
          <input type="text" maxlength="${STW_MAX}" data-stw-key="${k}" value="${esc(settings.stwCodes?.[settings.stwLand]?.[k] ?? '')}"
            placeholder="${esc(stwPreset().codes[k])}"></label>`).join('')}</div>
        <div class="rh-cc-btns"><button type="button" class="rh-upd-btn rh-upd-check" data-stw-reset>Zurück zur Vorgabe${own ? ` (auch ${own} einzelne)` : ''}</button></div></div>`;
  }
  const stwSetCss = document.createElement('style');
  stwSetCss.textContent = `
    #rh-cc .rh-stw-land, #rh-cc .rh-stw-grid input { background:#21242b; color:#fff; border:2px solid #707070; border-radius:100px; padding:3px 10px; font-size:12px; }
    #rh-cc .rh-stw-row { flex-wrap:wrap; }
    #rh-cc .rh-stw-grid { flex-basis:100%; display:grid; grid-template-columns:repeat(auto-fill, minmax(150px, 1fr)); gap:6px 10px; }
    #rh-cc .rh-stw-grid label { display:flex; flex-direction:column; gap:2px; margin:0; font-size:11px; font-weight:400; color:#b1b1b1; }
    #rh-cc .rh-stw-grid input { width:100%; box-sizing:border-box; }`;
  document.head.appendChild(stwSetCss);
  function stwChanged() {
    saveSettings();
    stwRefresh();
  }
  document.addEventListener('change', e => {
    if (e.target.matches?.('[data-stw-land]')) {
      settings.stwLand = e.target.value;
      stwChanged();
      renderCenter();
    } else if (e.target.matches?.('[data-stw-key]')) {
      const land = { ...settings.stwCodes?.[settings.stwLand] }, v = e.target.value.trim();
      if (v) land[e.target.dataset.stwKey] = v; else delete land[e.target.dataset.stwKey];
      settings.stwCodes = { ...settings.stwCodes, [settings.stwLand]: land };
      stwChanged();
    }
  }, true);
  document.addEventListener('click', e => {
    if (!e.target.closest?.('[data-stw-reset]')) return;
    settings.stwCodes = { ...settings.stwCodes, [settings.stwLand]: {} };
    settings.stwTypes = {};
    stwChanged();
    renderCenter();
  }, true);
  stwRefresh = () => decorateMissions();
  window.addEventListener('storage', e => { if (e.key === SETTINGS_KEY) decorateMissions(); });

  // Alle Seiten des Kontrollzentrums – die Reiterleiste nutzt diese Liste.
  // Als Funktion, weil die Symbole erst weiter unten definiert sind.
  const ccPages = () => [
    ['modules',  'Module',        'Funktionen an- und ausschalten', GRID_ICON],
    ['stats',    'Statistik',     'Verdienst und Einsätze',         STATS_ICON],
    ['fleet',    'Fuhrpark',      'Deine Fahrzeuge im Überblick',   FLEET_ICON],
    ['variants', 'Varianten',     'Was schafft dein Fuhrpark?',     VARIANT_ICON],
    ['realbau',  'Realbau',       'Wachen nach Vorbild planen',     REALBAU_ICON],
    ['planner',  'Freischalt-Planer', 'Was als Nächstes kaufen?',   PLANNER_ICON],
    ['settings', 'Einstellungen', 'Werte, Sicherung, Zurücksetzen', SETTINGS_ICON],
  ];

  navBtn.addEventListener('click', e => {
    e.stopPropagation();
    document.getElementById('rh-cc') ? closeCenter() : openCenter(settings.ccPage);
  });

  // =====================================================================
  // Update-Hinweis: prüft auf GitHub, ob es eine neuere Version gibt
  // =====================================================================
  const UPDATE_URL = 'https://raw.githubusercontent.com/ShadowZyroX7/Resi-Helfer/main/resi-helfer.user.js';
  const UPDATE_KEY = 'resiHelfer.update';
  const UPDATE_EVERY = 10 * 60000; // so oft wird von selbst nachgesehen
  let latestVersion = null, updateChecked = 0;
  let updateState = ''; // nach Klick auf "Auf Update prüfen": busy | ok | error
  let updateStateTimer = null;

  const isNewer = (a, b) => { // ist Version a neuer als b?
    const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const d = (pa[i] || 0) - (pb[i] || 0);
      if (d) return d > 0;
    }
    return false;
  };
  const updateAvailable = () => !!latestVersion && isNewer(latestVersion, VERSION);

  // fragt immer GitHub; der gespeicherte Stand dient nur als Ersatz, wenn das nicht klappt
  async function checkForUpdate() {
    let ok = true;
    try {
      // bewusst OHNE Zeitstempel: GitHub hält die Datei bis zu 5 Minuten im Zwischenspeicher. Tampermonkey lädt beim
      // Installieren denselben Link – mit Zeitstempel sähen wir eine neue Version, die sich noch gar nicht installieren lässt.
      const text = await fetch(UPDATE_URL, { cache: 'no-store' })
        .then(r => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status))));
      latestVersion = text.match(/@version\s+([\d.]+)/)?.[1] || null;
      updateChecked = Date.now();
      localStorage.setItem(UPDATE_KEY, JSON.stringify({ checked: updateChecked, latest: latestVersion }));
    } catch (e) {
      ok = false;
      const cached = readJSON(UPDATE_KEY, null);
      if (cached) { latestVersion = cached.latest; updateChecked = cached.checked; }
      console.warn('[ReSi-Helfer] Update-Prüfung fehlgeschlagen', e);
    }
    navBtn.classList.toggle('rh-upd', updateAvailable());
    navBtn.title = updateAvailable() ? `ReSi-Helfer – Update auf v${latestVersion} verfügbar` : 'ReSi-Helfer';
    if (document.getElementById('rh-cc')) renderCenter();
    return ok;
  }
  // Tampermonkey erkennt den .user.js-Link und zeigt seine Installationsseite
  const installUpdate = () => window.open(UPDATE_URL, '_blank', 'noopener');

  // Knopf im Fensterkopf: sofort nachsehen und das Ergebnis kurz anzeigen
  async function checkNow() {
    if (updateState === 'busy') return;
    clearTimeout(updateStateTimer);
    updateState = 'busy';
    renderCenter();
    updateState = await checkForUpdate() ? 'ok' : 'error';
    renderCenter();
    updateStateTimer = setTimeout(() => { updateState = ''; renderCenter(); }, 5000);
  }

  // von selbst: beim Laden, in Abständen und wenn man nach einer Pause in den Tab zurückkommt
  checkForUpdate();
  setInterval(checkForUpdate, UPDATE_EVERY);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && Date.now() - updateChecked > 5 * 60000) checkForUpdate();
  });

  // Hotkeys an ein offenes Einsatzfenster weiterreichen, solange der Fokus noch in der Leitstelle liegt
  document.addEventListener('keydown', e => {
    if (!settings.hotkeys || e.repeat) return;
    if (document.getElementById('rh-cc') || document.getElementById('rh-note-pop')) return;
    const combo = comboFromEvent(e);
    if (!combo) return;
    const frame = [...document.querySelectorAll('iframe')]
      .find(f => /\/mission(New)?\/\d+/.test(f.src) && f.offsetParent !== null);
    try {
      if (frame?.contentWindow?.__rhHotkey?.(combo, isTypingEl(e.target))) e.preventDefault();
    } catch (err) { /* Fenster noch nicht bereit */ }
  });


  // =====================================================================
  // Zähler an den Reitern "Einsätze" / "Freigaben"
  // =====================================================================
  const tbCss = document.createElement('style');
  tbCss.textContent = `
    /* als Bläschen oben rechts im Reiter – nimmt keinen Platz weg, damit die Spalte nicht breiter wird */
    #missions .tab.rh-tab-count { position:relative; }
    .rh-tb { position:absolute; top:-3px; right:0; pointer-events:none;
      display:inline-flex; align-items:center; gap:2px; padding:1px; border-radius:999px; box-shadow:0 0 0 2px #282c35;
      background:#3c414b; font-size:10px; font-weight:700; line-height:14px; color:#ced4da;
      font-variant-numeric:tabular-nums; letter-spacing:0; }
    .rh-tb > span { min-width:9px; padding:0 5px; border-radius:999px; text-align:center; }
    .rh-tb .rh-tb-new { background:#DB1111; color:#fff; }
    .rh-tb .rh-tb-own { background:#28a745; color:#fff; }

    .rh-pers { display:inline-flex; align-items:center; gap:3px; margin-right:7px; padding:0 7px; border-radius:999px;
      background:rgba(0,0,0,.28); color:#fff; font-size:11px; font-weight:700; line-height:17px; vertical-align:middle;
      font-variant-numeric:tabular-nums; cursor:default; }
    .rh-pers small { font-weight:500; opacity:.75; font-size:10.5px; }
    .rh-pers.rh-bad { background:#fff; color:#c92a2a; }
  `;
  document.head.appendChild(tbCss);

  function setTabBadge(tab, html) {
    const t = document.querySelector(`#missions .tab[tab="${tab}"]`);
    if (!t) return;
    let b = t.querySelector('.rh-tb');
    t.classList.toggle('rh-tab-count', !!html);
    if (!html) { b?.remove(); return; }
    if (!b) { b = document.createElement('span'); b.className = 'rh-tb'; t.appendChild(b); }
    if (b.innerHTML !== html) b.innerHTML = html;
  }

  function renderTabCounters() {
    if (!settings.tabCounters) { setTabBadge('ownMissions', ''); setTabBadge('sharedMissions', ''); return; }
    const all = Object.values(window.ControlCenter?.missions || {});
    const own = all.filter(m => !m.isShared);
    const shared = all.filter(m => m.isShared);
    const ownNew = own.filter(m => m.status === 1).length;
    const sharedMine = shared.filter(m => m.ownParticipation).length;
    setTabBadge('ownMissions',
      (ownNew ? `<span class="rh-tb-new" title="Noch nicht alarmiert">${ownNew}</span>` : '') +
      `<span title="Eigene Einsätze gesamt">${own.length}</span>`);
    setTabBadge('sharedMissions',
      (sharedMine ? `<span class="rh-tb-own" title="Freigaben mit deinen Fahrzeugen">${sharedMine}</span>` : '') +
      `<span title="Freigegebene Einsätze gesamt">${shared.length}</span>`);
  }
  setInterval(renderTabCounters, 1000);
  renderTabCounters();

  // =====================================================================
  // Personal pro Wache (Kärtchen in der Wachen-Überschrift)
  // =====================================================================
  const PERS_ICON = `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/>
    <path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6"/></svg>`;
  let buildingInfo = new Map();

  async function loadBuildings() {
    if (!settings.personnel) return;
    try {
      const list = await fetch('/api/userBuildings').then(r => r.json());
      buildingInfo = new Map(list.map(b => [String(b.userBuildingID), b]));
      decoratePersonnel();
    } catch (e) { console.warn('[ReSi-Helfer] userBuildings fehlgeschlagen', e); }
  }

  // Gebäude ohne eigenes Personal: Feuerwehrschule, Krankenhaus, Polizeischule, Leitstelle, Rettungsdienstschule
  const NO_STAFF_TYPES = new Set([2, 4, 7, 8, 9]);
  function decoratePersonnel() {
    departments.querySelectorAll('.card[userdepartmentid]').forEach(card => {
      const tools = card.querySelector('.card-headline .card-tools');
      let chip = card.querySelector('.rh-pers');
      const b = buildingInfo.get(card.getAttribute('userdepartmentid'));
      if (!settings.personnel || !b || !tools || NO_STAFF_TYPES.has(b.buildingType)) { chip?.remove(); return; }
      if (!chip) {
        chip = document.createElement('span');
        chip.className = 'rh-pers';
        tools.insertBefore(chip, tools.firstChild);
      }
      const have = b.personalCount, need = b.maxNeededPersonalCount, diff = have - need;
      const html = `${PERS_ICON}${have}<small>/${need}</small>`;
      if (chip.innerHTML !== html) chip.innerHTML = html;
      chip.classList.toggle('rh-bad', diff < 0);
      chip.title = `Personal: ${have} von ${need} benötigt · ${diff >= 0 ? diff + ' frei' : -diff + ' fehlen'}` +
        (b.isHiring ? ' · Werbung läuft' : ' · keine Werbung');
    });
  }
  observe(departments.querySelector('.panel-body'), decoratePersonnel);
  setInterval(loadBuildings, 60000);
  loadBuildings();

  // =====================================================================
  // Tagesleiste in der Kopfzeile
  // =====================================================================
  const DAILY_KEY = 'resiHelfer.daily';
  const todayStr = () => new Date().toLocaleDateString('sv'); // JJJJ-MM-TT
  let daily = JSON.parse(localStorage.getItem(DAILY_KEY) || 'null');
  const rollDay = () => { if (!daily || daily.date !== todayStr()) daily = { date: todayStr(), earned: 0, finished: 0 }; };
  rollDay();
  const saveDaily = () => localStorage.setItem(DAILY_KEY, JSON.stringify(daily));

  // Aufbau wie die Kopfzeile des Spiels: "58.500 Münzen [Symbol] | 40 Marken [Symbol]"
  const hsCss = document.createElement('style');
  hsCss.textContent = `
    #rh-hs { font:inherit; color:inherit; }
    #rh-hs .rh-hs-i { white-space:nowrap; cursor:default; }
    #rh-hs .rh-hs-ico { position:relative; display:inline-block; }
    #rh-hs .rh-hs-badge { position:absolute; top:-6px; right:-9px; background:#ff0000; color:#fff; border-radius:20px;
      padding:.9px 4.5px; font-size:9px; line-height:1.25; font-weight:400; }
    @media (max-width: 1300px) { #rh-hs .rh-hs-l { display:none; } }
  `;
  document.head.appendChild(hsCss);

  const hs = document.createElement('span');
  hs.id = 'rh-hs';
  const coinBox = document.querySelector('header .muenzen_marken');
  coinBox?.insertBefore(hs, coinBox.firstChild);

  const coinsEl = document.querySelector('header .muenzen');
  const parseCoins = () => +((coinsEl?.textContent || '').replace(/\D/g, '')) || 0;
  let lastCoins = parseCoins();
  observe(coinsEl, () => {
    rollDay();
    const now = parseCoins();
    if (now > lastCoins) { daily.earned += now - lastCoins; saveDaily(); } // Ausgaben (Käufe) zählen nicht
    lastCoins = now;
    renderHeaderStats();
  }, { characterData: true });

  // abgeschlossene eigene Einsätze zählen
  const ownSeen = new Set();
  try {
    window.socket?.on('finishMission', d => {
      const id = String(d && typeof d === 'object' ? (d.userMissionID ?? d.missionID ?? d.id) : d);
      if (!ownSeen.has(id)) return;
      rollDay();
      daily.finished++;
      saveDaily();
      renderHeaderStats();
    });
  } catch (e) { console.warn('[ReSi-Helfer] finishMission nicht abonnierbar', e); }

  function renderHeaderStats() {
    hs.style.display = settings.headerStats ? '' : 'none';
    if (!settings.headerStats) return;
    rollDay();
    const own = document.querySelectorAll('#missions-container-own .mission-list-mission[usermissionid]');
    own.forEach(m => ownSeen.add(m.getAttribute('usermissionid')));
    const fresh = Object.values(window.ControlCenter?.missions || {}).filter(m => !m.isShared && m.status === 1).length;
    let free = 0, total = 0;
    departments.querySelectorAll('.vehicle[uservehicleid]').forEach(v => {
      total++;
      const s = vehicleStatus(v);
      if (s === 1 || s === 2) free++;
    });
    const html =
      `<span class="rh-hs-i" title="Eigene Einsätze${fresh ? ` – davon ${fresh} noch nicht alarmiert` : ''}">` +
        `${own.length} <span class="rh-hs-l">Einsätze</span> <span class="rh-hs-ico">${faIcon('bell')}` +
        `${fresh ? `<span class="rh-hs-badge">${fresh}</span>` : ''}</span></span> | ` +
      `<span class="rh-hs-i" title="Freie Fahrzeuge (Status 1 und 2) von allen">` +
        `${free}/${total} <span class="rh-hs-l">frei</span> ${faIcon('truck')}</span> | ` +
      `<span class="rh-hs-i" title="Heute verdient (ohne Ausgaben)">` +
        `+${daily.earned.toLocaleString('de-DE')} <span class="rh-hs-l">heute</span> ${faIcon('coins')}</span> | ` +
      `<span class="rh-hs-i" title="Heute abgeschlossene eigene Einsätze">` +
        `${daily.finished} <span class="rh-hs-l">erledigt</span> ${faIcon('check')}</span> | `;
    if (hs.dataset.html !== html) { hs.dataset.html = html; hs.innerHTML = html; renderFa(hs); }
  }
  setInterval(renderHeaderStats, 1500);

  // =====================================================================
  // Fahrzeug-Auslastung: alle 5 s den Status jedes Fahrzeugs ablesen und pro Tag aufsummieren.
  // Erfasst nur, solange die Leitstelle offen ist.
  // =====================================================================
  const UTIL_KEY = 'resiHelfer.util'; // { 'JJJJ-MM-TT': { _seen: ms, [fahrzeugId]: { n: name, t: typ, a: alarme, b: einsatzMs } } }
  const BUSY = new Set([3, 4, 7, 8]); // Anfahrt, am Einsatzort, Patient/Transport, am Zielort
  let util = readJSON(UTIL_KEY, {});
  let utilLast = Date.now();
  const utilPrev = new Map();
  function utilTick() {
    const now = Date.now();
    const dt = Math.min(now - utilLast, 120000); // lange Pausen (PC im Ruhezustand) nicht mitzählen
    utilLast = now;
    if (!settings.vehicleUtil) return;
    const d = (util[todayStr()] ||= { _seen: 0 });
    d._seen += dt;
    departments.querySelectorAll('.vehicle[uservehicleid]').forEach(v => {
      const id = v.getAttribute('uservehicleid');
      const s = vehicleStatus(v);
      const spans = v.querySelectorAll('.vehicle-name span');
      const e = (d[id] ||= { n: '', t: '', a: 0, b: 0 });
      e.n = spans[0]?.textContent.trim() || e.n;
      e.t = (spans[1]?.textContent.trim() || e.t).replace(/^\(|\)$/g, '');
      if (BUSY.has(s)) e.b += dt;
      const prev = utilPrev.get(id);
      if (s === 3 && prev !== undefined && !BUSY.has(prev) && prev !== 5) e.a++; // neu alarmiert
      utilPrev.set(id, s);
    });
    // nur gut ein Jahr aufheben
    const keys = Object.keys(util).sort();
    while (keys.length > 400) delete util[keys.shift()];
    localStorage.setItem(UTIL_KEY, JSON.stringify(util));
  }
  setInterval(utilTick, 5000);

  // ETA in der Wachenliste: an jedem fahrenden eigenen Fahrzeug die Restfahrzeit (S3 Anfahrt, S7 Transport, Rückfahrt)
  {
    const st = document.createElement('style');
    st.textContent = `
      #departments .vehicle > a { display:flex; align-items:center; }
      #departments .rh-eta { margin-left:auto; padding:0 7px; border-radius:100px; background:rgba(255,255,255,.1); color:#ddd;
        font:700 10.5px/17px Arial, sans-serif; white-space:nowrap; font-variant-numeric:tabular-nums; }
      #departments .rh-eta.rh-eta-go { background:#FFB300; color:#21242b; }
      #departments .rh-eta.rh-eta-tr { background:#DB115C; color:#fff; }
    `;
    document.head.appendChild(st);
  }
  function renderEtas() {
    const on = settings.eta;
    departments.querySelectorAll('.vehicle[uservehicleid]').forEach(v => {
      const ms = on ? etaMs(v.getAttribute('uservehicleid')) : null;
      let chip = v.querySelector('.rh-eta');
      if (ms === null) { chip?.remove(); return; }
      if (!chip) {
        chip = document.createElement('span');
        chip.className = 'rh-eta';
        (v.querySelector('a') || v).appendChild(chip);
      }
      const s = vehicleStatus(v);
      chip.classList.toggle('rh-eta-go', s === 3);
      chip.classList.toggle('rh-eta-tr', s === 7);
      setText(chip, fmtEta(ms));
      chip.title = (s === 3 ? 'Ankunft am Einsatzort' : s === 7 ? 'Ankunft am Ziel' : 'Ankunft an der Wache') + ` ca. ${etaClock(ms)} Uhr`;
    });
  }
  setInterval(renderEtas, 1000);

  // =====================================================================
  // Kilometerstand: Das Spiel schickt bei jeder Fahrt die ganze Route an die Leitstelle (drawVehicle).
  // Das Skript misst sie und zählt die Kilometer je Fahrzeug zusammen – solange die Leitstelle offen ist.
  // =====================================================================
  const KM_KEY = 'resiHelfer.km'; // { _since: ms, [fahrzeugId]: { km, end: [lat, lng], eta: ms } }
  const havKm = (a, b) => airKm({ lat: +a[0], lng: +a[1] }, { lat: +b[0], lng: +b[1] });
  const pathKm = p => { let d = 0; for (let i = 1; i < p.length; i++) d += havKm(p[i - 1], p[i]); return d; };
  // laufende Fahrten (nur im Speicher): wie viel der Route ist nach der verstrichenen Zeit noch zu fahren?
  const kmLive = new Map();
  function kmLeft(vid) {
    const L = kmLive.get(vid);
    if (!L) return 0;
    let t = Date.now() - L.t0, left = 0;
    for (let i = 1; i < L.path.length; i++) {
      const seg = havKm(L.path[i - 1], L.path[i]), dur = +L.path[i - 1][2] || 0;
      if (t >= dur) { t -= dur; continue; }
      left += dur ? seg * (1 - t / dur) : seg;
      t = 0;
    }
    return left;
  }
  function kmRecord(obj) {
    const vid = String(obj?.userVehicleID || '');
    const path = obj?.path;
    if (!vid || !Array.isArray(path) || path.length < 2) return;
    const store = readJSON(KM_KEY, {});
    store._since ||= Date.now();
    const e = (store[vid] ||= { km: 0 });
    const end = path[path.length - 1];
    const eta = Date.now() + path.reduce((t, p) => t + (+p[2] || 0), 0);
    // dieselbe Fahrt noch einmal (z. B. nach F5 oder Statuswechsel unterwegs)? Dann nicht doppelt zählen
    const same = e.end && Math.abs(e.end[0] - end[0]) < 1e-6 && Math.abs(e.end[1] - end[1]) < 1e-6 && Math.abs((e.eta || 0) - eta) < 30000;
    if (!same) {
      let add = pathKm(path);
      // fährt das Fahrzeug noch und bekommt ein neues Ziel: den nicht mehr gefahrenen Rest der alten Route abziehen
      add -= kmLeft(vid);
      e.km = Math.round((e.km + Math.max(0, add)) * 100) / 100;
    }
    kmLive.set(vid, { path, t0: Date.now() });
    e.end = [end[0], end[1]];
    e.eta = eta;
    localStorage.setItem(KM_KEY, JSON.stringify(store));
  }
  // dieselben Routen-Meldungen, mit denen der Server die Fahrzeuge auf die Karte schickt (inkl. Trägerfahrzeug)
  function kmOnPath(obj) {
    try {
      if (!settings.fleetKm || !obj) return;
      kmRecord(obj);
      if (obj.carrier) kmRecord(obj.carrier);
    } catch (err) { console.warn('[ReSi-Helfer] Kilometer', err); }
  }
  try {
    window.socket?.on('vehiclePath', kmOnPath);
    window.socket?.on('vehiclePathGrouped', list => (list || []).forEach(kmOnPath));
  } catch (e) { /* ohne Socket keine Erfassung */ }


  // =====================================================================
  // Weiteralarmierung: vorgemerkte Fahrzeuge fahren nach ihrem Einsatz (Status 1/2) zum neuen Einsatz.
  // Vorgemerkt wird im Einsatzfenster, ausgelöst hier in der Leitstelle.
  // =====================================================================
  const fuMissionExists = id => !!window.ControlCenter?.missions?.[id];
  // Eintrag "abholen" – erst aus dem Speicher löschen, dann alarmieren (so alarmiert bei zwei offenen Tabs nur einer)
  function fuClaim(vid) {
    const q = readJSON(FU_KEY, {});
    const e = q[vid];
    if (!e) return null;
    delete q[vid];
    localStorage.setItem(FU_KEY, JSON.stringify(q));
    return e;
  }
  function fuNotify(title, message, ok) {
    try { if (typeof systemMessage === 'function') return systemMessage({ title, message, type: ok ? 'success' : 'danger', timeout: '4000' }); }
    catch (e) { /* Ersatz unten */ }
    console.log('[ReSi-Helfer]', title, message);
  }
  function fuTrigger(vid, fms) {
    if (!settings.followup || (fms !== 1 && fms !== 2)) return;
    const q = readJSON(FU_KEY, {});
    if (!q[vid]) return;
    const e = fuClaim(vid);
    if (!e) return;
    if (!fuMissionExists(e.to)) return; // Einsatz inzwischen erledigt – Vormerkung verfällt
    try {
      callApi('api/alarming', { userMissionID: e.to, userVehicleIDs: JSON.stringify([+vid]) },
        () => fuNotify('Weiteralarmiert', `${e.name} fährt jetzt zu „${window.ControlCenter.missions[e.to]?.missionName || 'Einsatz'}“.`, true),
        false,
        () => fuNotify('Weiteralarmierung fehlgeschlagen', `${e.name} konnte nicht alarmiert werden.`, false));
    } catch (err) { console.warn('[ReSi-Helfer] Weiteralarmierung', err); }
  }
  try {
    const onFms = o => fuTrigger(String(o?.userVehicleID), +o?.userVehicleFMS);
    window.socket?.on('vehicleFMS', onFms);
    window.socket?.on('vehicleFMSGrouped', onFms);
  } catch (e) { /* dann nur die Abfrage unten */ }
  // Sicherheitsnetz: alle 4 s die Wachenliste prüfen, falls ein Statuswechsel verpasst wurde; erledigte Ziele aufräumen
  setInterval(() => {
    const q = readJSON(FU_KEY, {});
    const ids = Object.keys(q);
    if (!ids.length) return;
    let changed = false;
    ids.forEach(vid => {
      if (window.ControlCenter?.missions && !fuMissionExists(q[vid].to)) { delete q[vid]; changed = true; return; }
      const el = departments.querySelector(`.vehicle[uservehicleid="${vid}"]`);
      const s = el ? vehicleStatus(el) : null;
      if (s === 1 || s === 2) setTimeout(() => fuTrigger(vid, s), 0);
    });
    if (changed) localStorage.setItem(FU_KEY, JSON.stringify(q));
  }, 4000);

  // Statistik-Karte: Auslastung im gewählten Zeitraum
  function utilCard(per) {
    if (!settings.vehicleUtil) return '';
    const days = Object.entries(util).filter(([k]) => { const t = new Date(k + 'T12:00:00').getTime(); return t >= per.start && t < per.end; });
    const seen = days.reduce((t, [, d]) => t + (d._seen || 0), 0);
    const veh = {};
    days.forEach(([, d]) => Object.entries(d).forEach(([id, e]) => {
      if (id === '_seen') return;
      const x = (veh[id] ||= { n: e.n, t: e.t, a: 0, b: 0 });
      x.n = e.n || x.n; x.t = e.t || x.t; x.a += e.a; x.b += e.b;
    }));
    const rows = Object.values(veh).sort((a, b) => b.b - a.b || callCmp(a.n, b.n));
    const hm = ms => { const m = Math.round(ms / 60000); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} h`; };
    return `
      <div class="rh-st-card">
        <h4>Fahrzeug-Auslastung <small class="rh-st-sub">${seen ? `erfasst: ${hm(seen)} Leitstelle offen` : 'wird erfasst, solange die Leitstelle offen ist'}</small></h4>
        ${rows.length ? `
          <div class="rh-ut-row rh-ut-th"><span>Fahrzeug</span><span>Alarme</span><span>Im Einsatz</span><span>Anteil</span></div>
          ${rows.map(r => {
            const pct = seen ? Math.min(100, Math.round(r.b / seen * 100)) : 0;
            return `<div class="rh-ut-row">
              <span class="rh-st-name" title="${esc(r.n)}"><b>${esc(r.n)}</b> <small>${esc(r.t)}</small></span>
              <span>${r.a}</span><span>${hm(r.b)}</span>
              <span class="rh-ut-pct"><i style="width:${pct}%"></i><em>${pct} %</em></span>
            </div>`;
          }).join('')}` : '<div class="rh-st-empty">Noch keine Daten für diesen Zeitraum.</div>'}
      </div>`;
  }
  renderHeaderStats();

  // Grenzdaten der entfernten Kartenfunktion (bis 0.10.0) aus dem Browser-Speicher löschen
  try { window.caches?.delete('resi-helfer-geo'); } catch (e) { /* egal */ }

  // =====================================================================
  // Kontrollzentrum: Module + Einstellungen (großes Fenster)
  // =====================================================================
  const MOD_ICONS = {
    stichwort:     '<path d="M3 12V4h8l10 10-8 8z"/><path d="M7.5 8.5h.01"/>',
    statusbar:     '<path d="M4 20V11M10 20V5M16 20v-6M2 20h20"/>',
    mapFilter:     '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    schoolTimes:   '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 3 9 3 12 0v-5M22 9v6"/>',
    countdown:     '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>',
    missionInfo:   '<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.5c-.5-1-1.4-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1.1 0-2-.5-2.5-1.5M12 6.5V8M12 16v1.5"/>',
    buildingNotes: '<path d="M4 4h11l5 5v11H4z"/><path d="M15 4v5h5M8 13h8M8 17h5"/>',
    vehicleUtil:   '<circle cx="12" cy="12" r="9"/><path d="M12 12l4-4M12 3v2M21 12h-2"/>',
    headerStats:   '<path d="M3 17l5-5 4 4 8-8"/><path d="M15 8h5v5"/>',
    sounds:        '<path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
    s5Sound:       '<rect x="7" y="7" width="10" height="14" rx="2"/><path d="M10 7V3M10 11h4M10 15h4"/>',
    callSound:     '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    callDesktop:   '<path d="M6 16v-5a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    missionBox:    '<path d="M10 6h10M10 12h10M10 18h10"/><path d="M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5L7.5 11M3.5 18l1.5 1.5L7.5 17"/>',
    listBar:       '<path d="M3 5h18l-7 8v6l-4-2v-4z"/>',
    missionSortBar:'<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/>',
    variantCheck:  '<path d="M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1"/>',
    sharedMine:    '<path d="M3 16V8h11v8M14 11h4l3 3v2h-7"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M5 5h4"/>',
    tabCounters:   '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M3 11h18M9 7V4h6v3"/>',
    personnelMulti:'<rect x="3" y="4" width="6" height="6" rx="1"/><path d="M4.5 7l1 1 2-2"/><rect x="3" y="14" width="6" height="6" rx="1"/><path d="M4.5 17l1 1 2-2M12 7h9M12 17h9"/>',
    fleetKm:       '<path d="M3 12a9 9 0 1 1 18 0"/><path d="M12 12l4-3"/><path d="M5 16h14"/>',
    eta:           '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
    followup:      '<path d="M4 12h11"/><path d="M11 6l6 6-6 6"/><path d="M20 5v14"/>',
    buyAssist:     '<path d="M3 4h2l2.5 11h11L21 7H6.2"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/><path d="M12 8v4M10 10h4"/>',
    planner:       '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.8-1.2"/>',
    speedBar:      '<path d="M4 6l8 6-8 6zM13 6l8 6-8 6z"/>',
    plannedInShop: '<path d="M3 21V9l9-6 9 6v12"/><path d="M12 10v6M9 13h6"/>',
    realbauDept:   '<path d="M3 21V9l9-6 9 6v12"/><path d="M9 21v-6h6v6"/>',
    personnel:     '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6"/>',
    hotkeys:       '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
    shareTip:      '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/>',
    naBadge:       '<circle cx="12" cy="7" r="3.5"/><path d="M5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M12 15v4M10 17h4"/>',
    gear:          '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
    missionNewFocus:'<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M8 10v4"/>',
  };
  const modIcon = k => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MOD_ICONS[k] || MOD_ICONS.missionBox}</svg>`;

  const ccCss = document.createElement('style');
  ccCss.textContent = `
    /* ---- Fenster im Spielraster, gebaut wie die Fenster des Spiels ---- */
    #mainarea #rh-cc { grid-area:1 / 2 / 4 / 5; z-index:50; }
    #mainarea.rh-cc-wide #rh-cc { grid-area:1 / 1 / 4 / 5; }
    #mainarea.rh-cc-beside #rh-cc { grid-area:1 / 1 / 4 / 4; }
    #mainarea.rh-cc-open > :is(#calls, #chat, #missions, #radio, #iframe) { display:none !important; }
    #mainarea.rh-cc-open:not(.rh-cc-beside) > #departments { display:none !important; }
    #rh-cc { display:flex; flex-direction:column; min-width:0; min-height:0; box-sizing:border-box; overflow:hidden; padding:10px;
      background:#282c35; color:#fff; border-radius:15px; box-shadow:0 3px 3px rgba(0,0,0,.13), 0 3px 9px 1px rgba(0,0,0,.23);
      font:13px "Segoe UI", sans-serif; text-align:left; }
    #rh-cc.rh-float { position:fixed; inset:55px 6px 6px; z-index:100001; }
    #rh-cc h2, #rh-cc h3, #rh-cc h4, #rh-cc p { text-align:left; }
    #rh-cc .rh-cc-head { display:flex; align-items:flex-start; gap:12px; background:#21242b; border-radius:15px; padding:10px 12px 10px 14px; margin-bottom:10px; }
    #rh-cc .rh-cc-titles { flex:1; min-width:0; }
    #rh-cc .rh-cc-head h2 { margin:0; font-size:25px; font-weight:600; line-height:1.3; }
    #rh-cc .rh-cc-head p { margin:1px 0 0; font-size:15px; font-weight:200; }
    #rh-cc .rh-cc-actions { display:flex; align-items:center; gap:4px; }
    #rh-cc .rh-cc-iconbtn { width:32px; height:32px; display:grid; place-items:center; border:0; border-radius:50%; background:transparent; color:#fff; padding:0; cursor:pointer; }
    #rh-cc .rh-cc-iconbtn:hover { background:rgba(255,255,255,.1); }
    #rh-cc.rh-float .rh-cc-size { display:none; }
    @media (max-width: 768px) { /* Handy: ein einziges Feld, wie die Ansichten des Spiels */
      #mainarea[id] #rh-cc { grid-area:1 / 1 / 2 / 2; }
      #mainarea[id].rh-cc-open > #departments { display:none !important; }
      #rh-cc .rh-cc-size { display:none; }
    }
    #rh-cc .rh-cc-side { display:flex; flex:none; background:#DB1111; border-radius:15px 15px 0 0; overflow:hidden; container-type:inline-size; }
    #rh-cc .rh-cc-nav { flex:1 1 auto; min-width:0; height:40px; display:flex; align-items:center; justify-content:center; gap:7px; border:0;
      border-bottom:2px solid transparent; background:transparent; color:#fff; font:600 13px "Segoe UI", sans-serif; cursor:pointer; padding:0 4px; }
    #rh-cc .rh-cc-nav span { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    #rh-cc .rh-cc-nav svg { flex:none; width:16px; height:16px; }
    #rh-cc .rh-cc-nav:hover { background:rgba(0,0,0,.14); }
    #rh-cc .rh-cc-nav.rh-act { border-bottom-color:#fff; background:rgba(0,0,0,.2); }
    #rh-cc .rh-cc-nav:focus-visible { outline:2px solid #fff; outline-offset:-3px; }
    @container (max-width: 760px) { #rh-cc .rh-cc-nav span { display:none; } #rh-cc .rh-cc-nav svg { width:19px; height:19px; } }
    #rh-cc .rh-cc-body { flex:1 1 auto; min-height:0; overflow-y:auto; overscroll-behavior:contain; padding:14px 6px 8px 2px; container-type:inline-size; }
    #rh-cc .rh-pin { flex:none; display:inline-grid; place-items:center; width:24px; height:24px; padding:0; border:0; border-radius:50%; background:transparent; color:inherit; cursor:pointer; }
    #rh-cc .rh-pin svg { width:15px; height:15px; }
    #rh-cc .rh-pin:hover { background:rgba(255,255,255,.18); }

    /* ---- Bausteine der Seiten ---- */
    #rh-cc .rh-cc-tools { display:flex; gap:8px; align-items:center; margin-bottom:16px; flex-wrap:wrap; }
    #rh-cc .rh-cc-search { flex:1; min-width:180px; background:#21242b; border:2px solid transparent; border-radius:100px; padding:6px 16px; color:#fff; font:inherit; outline:none; }
    #rh-cc .rh-cc-search:focus { border-color:#28a745; }
    #rh-cc .rh-cc-chip, #rh-cc .rh-btn { cursor:pointer; border:3px solid #707070; background:transparent; color:#b1b1b1; border-radius:100px;
      font:700 12px Arial, sans-serif; padding:4px 14px; user-select:none; transition:.2s; }
    #rh-cc .rh-btn:hover, #rh-cc .rh-cc-chip:hover { border-color:#b1b1b1; color:#fff; }
    #rh-cc .rh-cc-chip.rh-act { border-color:#28a745; background:#28a745; color:#fff; }
    #rh-cc .rh-btn.rh-danger { border-color:#DB1111; color:#ff6b6b; }
    #rh-cc .rh-btn.rh-danger:hover { background:#DB1111; color:#fff; }
    #rh-cc .rh-btn[disabled] { opacity:.5; cursor:default; }

    #rh-cc .rh-cc-group { margin:4px 0 10px; font-size:22px; font-weight:400; }
    #rh-cc .rh-cc-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(190px,1fr)); gap:12px; margin-bottom:22px; }
    /* Module als Karten wie im Gebäude-Shop: oben Symbol, unten ein Balken */
    #rh-cc .rh-cc-card { display:flex; flex-direction:column; overflow:hidden; border-radius:15px; background:#21242b; text-align:center; cursor:pointer;
      user-select:none; box-shadow:0 3px 6px rgba(0,0,0,.25); transition:transform .15s; position:relative; }
    #rh-cc .rh-cc-card:hover { transform:translateY(-2px); }
    #rh-cc .rh-cc-gear { position:absolute; top:8px; right:8px; width:28px; height:28px; display:grid; place-items:center; padding:0; border:0;
      border-radius:50%; background:transparent; color:#8b919c; cursor:pointer; }
    #rh-cc .rh-cc-gear:hover { background:rgba(255,255,255,.1); color:#fff; }
    #rh-cc .rh-cc-card.rh-part .rh-cc-ico { background:#28a745; color:#fff; }
    #rh-cc .rh-cc-card.rh-part .rh-cc-state { background:#1f6f34; color:#fff; }
    #rh-cc .rh-cc-card-top { display:grid; place-items:center; padding:14px 0 6px; }
    #rh-cc .rh-cc-card-top .rh-sw { display:none; }
    #rh-cc .rh-cc-ico { width:44px; height:44px; border-radius:50%; display:grid; place-items:center; background:#3c414b; color:#b1b1b1; transition:.2s; }
    #rh-cc .rh-on .rh-cc-ico { background:#28a745; color:#fff; }
    #rh-cc .rh-cc-card h4 { margin:2px 10px 0; font-size:14px; font-weight:700; text-align:center; }
    #rh-cc .rh-cc-card p { margin:2px 12px 12px; color:#b1b1b1; font-size:12px; line-height:1.4; text-align:center; }
    #rh-cc .rh-cc-state { margin-top:auto; padding:5px; background:#3c414b; color:#ced4da; font-size:12.5px; font-weight:600; }
    #rh-cc .rh-on .rh-cc-state { background:#28a745; color:#fff; }

    #rh-cc .rh-sw { flex:none; width:34px; height:19px; border-radius:999px; background:#3c414b; position:relative; transition:background .15s; }
    #rh-cc .rh-sw::after { content:''; position:absolute; top:2px; left:2px; width:15px; height:15px; border-radius:50%; background:#fff; transition:left .15s; }
    #rh-cc .rh-on > .rh-sw { background:#28a745; }
    #rh-cc .rh-on > .rh-sw::after { left:17px; }

    #rh-cc .rh-cc-sec { margin-bottom:18px; }
    #rh-cc .rh-cc-sec h3 { margin:0; padding:7px 14px; border-radius:15px 15px 0 0; background:#DB1111; color:#fff; font-size:15px; font-weight:600;
      display:flex; align-items:center; gap:8px; }
    #rh-cc .rh-cc-rows { border-radius:0 0 15px 15px; overflow:hidden; }
    #rh-cc .rh-cc-row { display:flex; align-items:center; gap:16px; padding:11px 16px; background:#21242b; }
    #rh-cc .rh-cc-row + .rh-cc-row { border-top:1px solid rgba(255,255,255,.06); }
    #rh-cc .rh-cc-row .rh-cc-lbl { flex:1; min-width:0; }
    #rh-cc .rh-cc-row .rh-cc-lbl b { display:block; font-weight:600; }
    #rh-cc .rh-cc-row .rh-cc-lbl small { color:#b1b1b1; font-size:11.5px; }
    #rh-cc .rh-cc-row.rh-toggle { cursor:pointer; user-select:none; }
    #rh-cc .rh-cc-row.rh-rec { box-shadow:inset 3px 0 0 #28a745; }
    #rh-cc .rh-cc-row input[type=range] { width:180px; accent-color:#28a745; }
    #rh-cc .rh-num { display:inline-flex; align-items:center; gap:2px; background:#282c35; border-radius:100px; padding:3px; }
    #rh-cc .rh-num input[type=number] { width:46px; padding:4px 2px; background:transparent; border:0; text-align:right; color:#fff;
      font:700 13px "Segoe UI", sans-serif; -moz-appearance:textfield; appearance:textfield; }
    #rh-cc .rh-num input::-webkit-outer-spin-button, #rh-cc .rh-num input::-webkit-inner-spin-button { -webkit-appearance:none; margin:0; }
    #rh-cc .rh-num-unit { min-width:26px; color:#b1b1b1; font-size:11.5px; font-weight:700; }
    #rh-cc .rh-num-btn { width:26px; height:26px; border-radius:100px; border:2px solid #b1b1b1; background:transparent; color:#b1b1b1;
      font:700 15px/1 Arial, sans-serif; cursor:pointer; padding:0; display:grid; place-items:center; }
    #rh-cc .rh-num-btn:hover { border-color:#28a745; color:#28a745; }
    #rh-cc .rh-cc-btns { display:flex; gap:6px; flex-wrap:wrap; }
    #rh-cc .rh-cc-empty { color:#b1b1b1; padding:30px 0; text-align:center; }
    #rh-cc .rh-combo { white-space:nowrap; font-size:12px; color:#ced4da; }
    #rh-cc .rh-combo em { font-style:normal; color:#28a745; }
    #rh-cc kbd { display:inline-block; min-width:18px; padding:1px 6px; border-radius:5px; background:#282c35; border:1px solid rgba(255,255,255,.18);
      border-bottom-width:2px; color:#fff; font:600 11.5px/17px inherit; text-align:center; }

    /* ---- Statistik ---- */
    #rh-cc .rh-st-top { display:flex; gap:10px; align-items:center; flex-wrap:wrap; margin-bottom:16px; }
    #rh-cc .rh-st-tabs { display:flex; gap:6px; flex-wrap:wrap; }
    #rh-cc .rh-st-period { margin-left:auto; display:flex; align-items:center; gap:10px; font-size:14px; }
    #rh-cc .rh-st-arrow { width:28px; height:28px; border-radius:100px; border:2px solid #b1b1b1; background:transparent; color:#b1b1b1;
      font:700 16px/1 Arial, sans-serif; cursor:pointer; display:grid; place-items:center; padding:0; }
    #rh-cc .rh-st-arrow:hover:not([disabled]) { border-color:#fff; color:#fff; }
    #rh-cc .rh-st-arrow[disabled] { opacity:.3; cursor:default; }
    #rh-cc .rh-st-kpis { display:grid; grid-template-columns:repeat(auto-fit,minmax(175px,1fr)); gap:12px; margin-bottom:14px; }
    #rh-cc .rh-st-kpi { background:#21242b; border-radius:12.5px; padding:12px 14px; }
    #rh-cc .rh-st-kpi small { color:#b1b1b1; font-size:12px; }
    #rh-cc .rh-st-kpi b { display:block; margin:2px 0 3px; font-size:23px; font-weight:700; font-variant-numeric:tabular-nums; }
    #rh-cc .rh-st-kpi em { font-style:normal; font-size:11.5px; color:#b1b1b1; }
    #rh-cc .rh-pos { color:#28a745; } #rh-cc .rh-neg { color:#ff4d4d; }
    #rh-cc .rh-st-card { background:#21242b; border-radius:12.5px; padding:12px 14px; margin-bottom:14px; min-width:0; }
    #rh-cc .rh-st-card h4 { margin:0 0 10px; font-size:13px; font-weight:700; color:#fff; }
    #rh-cc .rh-st-chart { display:flex; align-items:stretch; gap:3px; height:160px; }
    #rh-cc .rh-st-bar { flex:1; min-width:0; display:flex; flex-direction:column; justify-content:flex-end; align-items:center; cursor:default; }
    #rh-cc .rh-st-bar i { display:block; width:100%; max-width:36px; background:#28a745; border-radius:4px 4px 0 0; transition:height .25s; }
    #rh-cc .rh-st-bar.rh-zero i { background:#3c414b; }
    #rh-cc .rh-st-bar.rh-now i { background:#3ddc63; box-shadow:0 0 0 2px rgba(61,220,99,.25); }
    #rh-cc .rh-st-bar:hover i { filter:brightness(1.2); }
    #rh-cc .rh-st-bar span { margin-top:5px; font-size:10.5px; color:#b1b1b1; white-space:nowrap; }
    #rh-cc .rh-st-cols { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
    @container (max-width: 640px) { #rh-cc .rh-st-cols { grid-template-columns:1fr; } }
    #rh-cc .rh-st-li { display:flex; align-items:center; gap:10px; padding:6px 0; font-size:12.5px; }
    #rh-cc .rh-st-li + .rh-st-li { border-top:1px solid rgba(255,255,255,.06); }
    #rh-cc .rh-st-name { flex:1; min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    #rh-cc .rh-st-n { color:#b1b1b1; font-variant-numeric:tabular-nums; }
    #rh-cc .rh-st-li b { min-width:70px; text-align:right; font-variant-numeric:tabular-nums; }
    #rh-cc .rh-st-empty { color:#b1b1b1; font-size:12px; padding:6px 0; }
    #rh-cc .rh-st-loading { background:#21242b; border-radius:12.5px; padding:40px 20px; text-align:center; color:#fff; }
    #rh-cc .rh-st-loading small { color:#b1b1b1; }
    #rh-cc .rh-st-foot { display:flex; align-items:center; gap:12px; justify-content:space-between; font-size:11.5px; color:#b1b1b1; }
    #rh-cc .rh-st-sub { font-weight:400; color:#b1b1b1; font-size:11.5px; margin-left:6px; }
    #rh-cc .rh-st-chart-sm { height:110px; }
    #rh-cc .rh-ut-row { display:grid; grid-template-columns:minmax(0,1fr) 60px 80px 140px; align-items:center; gap:10px; padding:6px 0; font-size:12.5px; }
    #rh-cc .rh-ut-row + .rh-ut-row { border-top:1px solid rgba(255,255,255,.06); }
    #rh-cc .rh-ut-th { color:#b1b1b1; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:.04em; }
    #rh-cc .rh-ut-row small { color:#b1b1b1; }
    #rh-cc .rh-ut-pct { position:relative; height:16px; border-radius:100px; background:#282c35; overflow:hidden; }
    #rh-cc .rh-ut-pct i { position:absolute; inset:0 auto 0 0; background:#28a745; border-radius:100px; }
    #rh-cc .rh-ut-pct em { position:relative; display:block; text-align:center; font:700 10.5px/16px Arial, sans-serif; font-style:normal; color:#fff; }

    /* ---- Realbau ---- */
    #rh-cc .rh-rb-st { background:#21242b; border-radius:12.5px; margin-bottom:12px; overflow:hidden; }
    #rh-cc .rh-rb-head { display:flex; align-items:center; gap:12px; padding:8px 14px; background:var(--org, #DB1111); cursor:pointer; user-select:none; }
    #rh-cc .rh-rb-cc { margin-bottom:8px; }
    #rh-cc .rh-rb-cchead { display:flex; align-items:center; gap:10px; padding:9px 14px; border-radius:15px; background:#636e72; cursor:pointer; user-select:none; }
    #rh-cc .rh-rb-cchead b { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:14px; }
    #rh-cc .rh-rb-cchead .rh-caret { display:inline-block; transition:transform .15s; }
    #rh-cc .rh-rb-cc:not(.rh-open) > .rh-rb-cchead .rh-caret { transform:rotate(-90deg); }
    #rh-cc .rh-rb-cchead .rh-rb-prog { margin-left:auto; font-size:12px; white-space:nowrap; }
    #rh-cc .rh-rb-ccbody { margin:8px 0 0 10px; padding-left:10px; border-left:3px solid #636e72; }
    #rh-cc .rh-rb-free { margin:14px 0 8px; color:#b1b1b1; font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:.04em; }
    #rh-cc .rh-rb-head b { font-size:14px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    #rh-cc .rh-rb-prog { margin-left:auto; font-weight:700; font-variant-numeric:tabular-nums; white-space:nowrap; }
    #rh-cc .rh-rb-bar { width:110px; height:6px; border-radius:3px; background:rgba(0,0,0,.3); overflow:hidden; flex:none; }
    #rh-cc .rh-rb-bar i { display:block; height:100%; background:#fff; }
    #rh-cc .rh-rb-headcost { font-size:11.5px; background:rgba(0,0,0,.25); border-radius:100px; padding:1px 8px; white-space:nowrap; }
    #rh-cc .rh-rb-head .rh-caret { color:#fff; transition:transform .15s; transform:rotate(-90deg); }
    #rh-cc .rh-rb-st.rh-open .rh-caret { transform:none; }
    #rh-cc .rh-rb-body { padding:6px 14px 12px; }
    #rh-cc .rh-rb-row { display:grid; grid-template-columns:minmax(0,1fr) 70px 64px 110px 80px; align-items:center; gap:10px; padding:6px 0; font-size:12.5px; }
    #rh-cc .rh-rb-row + .rh-rb-row { border-top:1px solid rgba(255,255,255,.06); }
    #rh-cc .rh-rb-th { color:#b1b1b1; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:.04em; }
    #rh-cc .rh-rb-name { min-width:0; }
    #rh-cc .rh-rb-name b { display:block; }
    #rh-cc .rh-rb-name small { display:block; color:#b1b1b1; font-size:11px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    #rh-cc .rh-rb-count { font-variant-numeric:tabular-nums; font-weight:700; text-align:center; }
    #rh-cc .rh-rb-step { display:flex; gap:4px; }
    #rh-cc .rh-rb-step button { width:26px; height:26px; border-radius:100px; border:2px solid #b1b1b1; background:transparent; color:#b1b1b1;
      font:700 14px/1 Arial, sans-serif; cursor:pointer; padding:0; }
    #rh-cc .rh-rb-step button:hover:not([disabled]) { border-color:#fff; color:#fff; }
    #rh-cc .rh-rb-step button[disabled] { opacity:.3; cursor:default; }
    #rh-cc .rh-rb-chip { display:inline-block; padding:1px 9px; border-radius:100px; font-size:11.5px; font-weight:700; white-space:nowrap; }
    #rh-cc .rh-rb-green { background:#28a745; color:#fff; }
    #rh-cc .rh-rb-red { background:#DB1111; color:#fff; }
    #rh-cc .rh-rb-gray { background:#3c414b; color:#ddd; }
    #rh-cc .rh-rb-cost { text-align:right; color:#ff4d4d; font-variant-numeric:tabular-nums; }
    #rh-cc .rh-rb-add { display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-top:10px; padding-top:10px; border-top:1px solid rgba(255,255,255,.08); }
    #rh-cc .rh-rb-add select { flex:1 1 220px; min-width:0; background:#282c35; color:#fff; border:2px solid #b1b1b1; border-radius:100px;
      padding:4px 12px; font:700 12px Arial, sans-serif; outline:none; }
    #rh-cc .rh-rb-calls { display:flex; flex-wrap:wrap; gap:6px; padding:0 0 8px; }
    #rh-cc .rh-rb-call { display:inline-flex; align-items:center; gap:6px; flex:0 1 230px; min-width:0; background:#282c35;
      border-radius:100px; padding:2px 4px 2px 10px; }
    #rh-cc .rh-rb-call span { font-size:11px; font-weight:700; color:#b1b1b1; min-width:10px; }
    #rh-cc .rh-rb-call.rh-here span { color:#28a745; }
    #rh-cc .rh-rb-call input { flex:1; min-width:0; background:transparent; border:0; outline:none; color:#fff; font:12px "Segoe UI", sans-serif; padding:3px 6px; }
    #rh-cc .rh-rb-call input::placeholder { color:#6c757d; }
    #rh-cc .rh-rb-call:focus-within { box-shadow:0 0 0 2px #28a745; }
    #rh-cc .rh-rb-toolbar { display:flex; justify-content:flex-end; margin:-2px 0 12px; }
    #rh-cc .rh-rb-form { display:flex; flex-wrap:wrap; align-items:center; gap:8px; background:#21242b; border-radius:12.5px;
      padding:12px 14px; margin-bottom:12px; box-shadow:inset 3px 0 0 #28a745; }
    #rh-cc .rh-rb-form b { flex:1 1 100%; }
    #rh-cc .rh-rb-form input, #rh-cc .rh-rb-form select { flex:1 1 200px; min-width:0; background:#282c35; color:#fff; border:2px solid #b1b1b1;
      border-radius:100px; padding:4px 12px; font:12.5px "Segoe UI", sans-serif; outline:none; }
    #rh-cc .rh-rb-form input:focus, #rh-cc .rh-rb-form select:focus { border-color:#28a745; }
    #rh-cc .rh-btn.rh-pos-btn { border-color:#28a745; color:#28a745; }
    #rh-cc .rh-btn.rh-pos-btn:hover { background:#28a745; color:#fff; }
    #rh-cc .rh-rb-newst .rh-rb-head { background:#3c414b; }
    #rh-cc .rh-rb-tag { font-size:11px; font-weight:700; background:rgba(255,255,255,.12); border-radius:100px; padding:1px 8px; white-space:nowrap; }
    #rh-cc .rh-rb-costs { font-size:12px; color:#b1b1b1; padding:4px 0 8px; }
    #rh-cc .rh-rb-costs b { color:#fff; }
    #rh-cc .rh-rb-note { font-size:12px; color:#b1b1b1; padding:2px 0 6px; }
    #rh-cc .rh-rb-add select[data-rb-link] { flex:0 1 200px; }
  `;
  document.head.appendChild(ccCss);

  const SETTINGS_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
  const REALBAU_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21V9l9-6 9 6v12"/><path d="M9 21v-6h6v6"/></svg>';
  const STATS_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V12M10 20V6M16 20v-9M22 20H2"/></svg>';
  const FLEET_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 16V7h13v9M14 10h4l4 4v2h-8"/><circle cx="6" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/></svg>';
  const VARIANT_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1"/></svg>';
  const PLANNER_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.8-1.2"/></svg>';
  const GRID_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>';
  const secIcon = k => `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${MOD_ICONS[k]}</svg>`;

  // =====================================================================
  // KONTROLLZENTRUM: Fuhrpark – Fahrzeuge nach Typ oder Wache, mit ungefährem Kilometerstand
  // =====================================================================
  let flData = null, flLoading = null, flLoaded = 0, flGroup = 'type', flSort = 'km';
  const flOpen = new Set();
  const FL_COL = { 1: '#2196F3', 2: '#28a745', 3: '#FFB300', 4: '#DB1111', 5: '#b02ad1', 6: '#5a5a5a', 7: '#DB115C', 8: '#7A11DB' };
  {
    const st = document.createElement('style');
    st.textContent = `
      #rh-cc .rh-fl-tools { display:flex; gap:6px; flex-wrap:wrap; align-items:center; margin-bottom:14px; }
      #rh-cc .rh-fl-tools .rh-fl-sp { flex:1; }
      #rh-cc .rh-fl-grp { background:#21242b; border-radius:12.5px; margin-bottom:8px; overflow:hidden; }
      #rh-cc .rh-fl-head { display:flex; align-items:center; gap:10px; padding:10px 14px; cursor:pointer; user-select:none; }
      #rh-cc .rh-fl-head:hover { background:rgba(255,255,255,.03); }
      #rh-cc .rh-fl-caret { color:#b1b1b1; transition:transform .15s; width:12px; }
      #rh-cc .rh-fl-grp:not(.rh-open) .rh-fl-caret { transform:rotate(-90deg); }
      #rh-cc .rh-fl-title { flex:1; min-width:0; font-weight:700; font-size:13.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      #rh-cc .rh-fl-title small { font-weight:400; color:#b1b1b1; margin-left:6px; }
      #rh-cc .rh-fl-cnt { min-width:30px; text-align:center; padding:1px 9px; border-radius:100px; background:#DB1111; color:#fff; font-weight:700; font-size:12px; }
      #rh-cc .rh-fl-sum { min-width:90px; text-align:right; color:#b1b1b1; font-size:12px; font-variant-numeric:tabular-nums; }
      #rh-cc .rh-fl-body { display:none; padding:0 14px 8px; }
      #rh-cc .rh-fl-grp.rh-open .rh-fl-body { display:block; }
      #rh-cc .rh-fl-row { display:grid; grid-template-columns:22px minmax(0,1.4fr) minmax(0,1fr) 150px 80px; align-items:center; gap:10px;
        padding:6px 0; font-size:12.5px; border-top:1px solid rgba(255,255,255,.06); }
      #rh-cc .rh-fl-st { display:inline-grid; place-items:center; width:20px; height:20px; border-radius:5px; color:#fff; font:700 11px Arial, sans-serif; }
      #rh-cc .rh-fl-name { font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      #rh-cc .rh-fl-sub { color:#b1b1b1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      #rh-cc .rh-fl-bar { height:6px; border-radius:100px; background:#282c35; overflow:hidden; }
      #rh-cc .rh-fl-bar i { display:block; height:100%; background:#28a745; border-radius:100px; }
      #rh-cc .rh-fl-km { text-align:right; font-weight:700; font-variant-numeric:tabular-nums; }
      #rh-cc .rh-fl-km.rh-zero { color:#6c757d; font-weight:400; }
      @container (max-width: 560px) { #rh-cc .rh-fl-row { grid-template-columns:22px minmax(0,1fr) 70px; } #rh-cc .rh-fl-row .rh-fl-sub, #rh-cc .rh-fl-row .rh-fl-bar { display:none; } }
    `;
    document.head.appendChild(st);
  }
  function loadFleet() {
    if (flLoading) return flLoading;
    flLoading = Promise.all([
      fetch('/api/userVehicles').then(r => r.json()),
      fetch('/api/userBuildings').then(r => r.json()),
    ]).then(([vs, bs]) => {
      const bName = new Map(bs.map(b => [String(b.userBuildingID), b.userBuildingName]));
      // Typ-Kürzel aus der Wachenliste der Leitstelle, z. B. "(LF 20/16)"
      const typeOf = new Map();
      departments.querySelectorAll('.vehicle[uservehicleid]').forEach(v => {
        const t = v.querySelectorAll('.vehicle-name span')[1]?.textContent.trim().replace(/^\(|\)$/g, '');
        if (t) typeOf.set(v.getAttribute('uservehicleid'), t);
      });
      flData = vs.map(v => ({
        id: String(v.userVehicleID), name: v.userVehicleName, fms: v.fms, typeId: v.vehicleID,
        type: typeOf.get(String(v.userVehicleID)) || `Typ ${v.vehicleID}`,
        station: bName.get(String(v.userBuildingID)) || 'Unbekannte Wache',
      }));
      flLoaded = Date.now();
    }).catch(e => { console.warn('[ReSi-Helfer] Fuhrpark', e); flData = flData || []; })
      .finally(() => { flLoading = null; if (ccPage === 'fleet' && document.getElementById('rh-cc')) renderCenter(); });
    return flLoading;
  }
  function renderFleet(body, h2, p) {
    h2.textContent = 'Fuhrpark';
    p.textContent = 'Deine Fahrzeuge nach Typ oder Wache – mit ungefährem Kilometerstand.';
    if (!flLoading && Date.now() - flLoaded > 30000) loadFleet();
    if (!flData) { body.innerHTML = '<div class="rh-st-loading">Lade Fahrzeuge …</div>'; return; }
    const km = readJSON(KM_KEY, {});
    const kmOf = id => +km[id]?.km || 0;
    const nf0 = n => Math.round(n).toLocaleString('de-DE');
    const list = flData.map(v => ({ ...v, km: kmOf(v.id) }));
    const totalKm = list.reduce((t, v) => t + v.km, 0);
    const maxKm = Math.max(1, ...list.map(v => v.km));
    const types = new Set(list.map(v => v.type));
    const top = list.slice().sort((a, b) => b.km - a.km)[0];
    const since = km._since ? new Date(km._since).toLocaleDateString('de-DE') : '';

    const key = v => flGroup === 'type' ? v.type : v.station;
    const groups = new Map();
    list.forEach(v => { const k = key(v); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(v); });
    const sorted = [...groups].sort((a, b) => b[1].length - a[1].length || callCmp(a[0], b[0]));
    const sortRows = rows => rows.slice().sort(flSort === 'km' ? (a, b) => b.km - a.km || callCmp(a.name, b.name) : (a, b) => callCmp(a.name, b.name));
    const chip = (attr, val, cur, label) => `<span class="rh-cc-chip${cur === val ? ' rh-act' : ''}" ${attr}="${val}">${label}</span>`;

    body.innerHTML = `
      <div class="rh-st-kpis">
        <div class="rh-st-kpi"><small>Fahrzeuge</small><b>${list.length}</b><em>in ${new Set(list.map(v => v.station)).size} Wachen</em></div>
        <div class="rh-st-kpi"><small>Fahrzeugtypen</small><b>${types.size}</b><em>verschiedene Typen</em></div>
        <div class="rh-st-kpi"><small>Gefahren gesamt</small><b>${nf0(totalKm)} km</b><em>${since ? `seit ${since}` : 'Erfassung startet mit der nächsten Fahrt'}</em></div>
        <div class="rh-st-kpi"><small>Meiste Kilometer</small><b>${top && top.km ? nf0(top.km) + ' km' : '–'}</b><em>${top && top.km ? esc(top.name) : 'noch keine Fahrt erfasst'}</em></div>
      </div>
      <div class="rh-fl-tools">
        ${chip('data-fl-group', 'type', flGroup, 'Nach Typ')}${chip('data-fl-group', 'station', flGroup, 'Nach Wache')}
        <span class="rh-fl-sp"></span>
        ${chip('data-fl-sort', 'km', flSort, 'Sortiert nach km')}${chip('data-fl-sort', 'name', flSort, 'Sortiert nach Name')}
        <button class="rh-btn" data-fl-all>${sorted.every(([k]) => flOpen.has(flGroup + '|' + k)) ? 'Alle zuklappen' : 'Alle aufklappen'}</button>
      </div>
      ${sorted.map(([k, rows]) => {
        const sum = rows.reduce((t, v) => t + v.km, 0);
        const open = flOpen.has(flGroup + '|' + k);
        const sub = flGroup === 'type' ? `${new Set(rows.map(v => v.station)).size} ${new Set(rows.map(v => v.station)).size === 1 ? 'Wache' : 'Wachen'}`
          : [...new Set(rows.map(v => v.type))].length + ' Typen';
        return `
        <div class="rh-fl-grp${open ? ' rh-open' : ''}">
          <div class="rh-fl-head" data-fl-toggle="${esc(k)}">
            <span class="rh-fl-caret">▾</span>
            <span class="rh-fl-title">${esc(k)}<small>${sub}</small></span>
            <span class="rh-fl-sum">${nf0(sum)} km</span>
            <span class="rh-fl-cnt" title="Anzahl Fahrzeuge">${rows.length}</span>
          </div>
          <div class="rh-fl-body">${sortRows(rows).map(v => `
            <div class="rh-fl-row">
              <span class="rh-fl-st" style="background:${FL_COL[v.fms] || '#5a5a5a'}" title="Status ${v.fms}">${v.fms}</span>
              <span class="rh-fl-name" title="${esc(v.name)}">${esc(v.name)}</span>
              <span class="rh-fl-sub">${esc(flGroup === 'type' ? v.station : v.type)}</span>
              <span class="rh-fl-bar" title="${nf0(v.km)} km"><i style="width:${Math.round(v.km / maxKm * 100)}%"></i></span>
              <span class="rh-fl-km${v.km ? '' : ' rh-zero'}">${v.km >= 10 ? nf0(v.km) : v.km.toLocaleString('de-DE', { maximumFractionDigits: 1 })} km</span>
            </div>`).join('')}
          </div>
        </div>`;
      }).join('') || '<div class="rh-st-empty">Keine Fahrzeuge gefunden.</div>'}
      <div class="rh-st-foot"><span>Kilometer ungefähr: gemessen an den Fahrtrouten, die das Spiel auf der Karte abfährt – nur solange die Leitstelle offen ist${settings.fleetKm ? '' : ' (Erfassung ist ausgeschaltet)'}.</span>
        <button class="rh-btn" data-fl-reload>Aktualisieren</button></div>`;
  }
  function onFleetClick(e) {
    const t = e.target.closest('[data-fl-toggle],[data-fl-group],[data-fl-sort],[data-fl-all],[data-fl-reload]');
    if (!t) return false;
    if (t.dataset.flToggle !== undefined) {
      const k = flGroup + '|' + t.dataset.flToggle;
      if (flOpen.has(k)) flOpen.delete(k); else flOpen.add(k);
    } else if (t.dataset.flGroup) flGroup = t.dataset.flGroup;
    else if (t.dataset.flSort) flSort = t.dataset.flSort;
    else if (t.hasAttribute('data-fl-all')) {
      const keys = [...new Set((flData || []).map(v => flGroup === 'type' ? v.type : v.station))].map(k => flGroup + '|' + k);
      const allOpen = keys.every(k => flOpen.has(k));
      keys.forEach(k => allOpen ? flOpen.delete(k) : flOpen.add(k));
    } else if (t.hasAttribute('data-fl-reload')) { flLoaded = 0; loadFleet(); }
    renderCenter();
    return true;
  }

  // =====================================================================
  // Varianten-Checker: welche großen Varianten schafft der Fuhrpark?
  // Daten: "BRV Verdienst-Helfer" (Einsatz Checker) des Bayerischen ReSi Verbunds, Stand 22.01.2026,
  // übernommen mit Einverständnis. Je Zeile: Name,Verdienst,Anzahlen in der Reihenfolge von BRV_COLS
  // =====================================================================
  const BRV_COLS = ['lf','tlf_ab_tank','dlk_tmf','tmf','elw1_kdow_mzf','elw1','elw2_ab_el','rw_rw-k_ab_rüst','rw_hlf_ab_rüst','sw_ab_schlauch',
    'gw_a_ab_a_gw_as_ab_as','gw_dekon_ab_dekon','gw_g_ab_g','gw_öl_gw_g_ab_öl_ab_g','gw_mess_gw_as_ab_as','gw_h','h*lf_mtw','gw_tier_mtw','kran','fwk',
    'lpol','bpol','pol_all','pol_dhufuekw'];
  const BRV_DATA = `
Feuer in Hotel (Vollbrand leerstehendes Hotel),92.500,28,5,6,1,12,4,1,1,,3,2,,,,2,,,,,1,4,,8
Brennende Lagerhalle (droht überzugreifen),88.500,34,6,7,,14,4,1,1,,5,2,,,,2,,,,,,4,,10
Waldbrand (15 ha),88.300,26,6,1,,8,2,1,1,,3,1,,,,1,,,,1,,4,,8
Feuer in Werft (große Werfthalle),84.100,28,6,4,1,12,4,1,2,,4,1,1,1,,3,,,,,,4,,10
Brand in Fabrikhalle (Kunststofffabrik),83.000,28,5,4,1,12,4,1,2,,5,2,1,1,,4,,,,,,4,,8
Brand in Fabrikhalle (Metallverarbeitung),78.800,30,6,5,,13,4,1,,,4,2,2,2,,4,,,,,,4,,8
Brand in Getreidetrockner (Trockner + Siloturm),73.900,22,5,4,1,9,2,1,,,2,1,,1,,2,,,,,,4
Brand in Schreinerei (Vollbrand + Lagerhalle),69.300,22,5,4,,8,2,1,,,2,1,,,,2,,,,,,4
Brand in Hochsilo,65.500,10,4,,,4,1,1,,,,1,,1,,1,,,,,,4
Moorbrand (8 ha),64.600,20,6,,,8,2,1,,,3,,,,,,,,,,,6
Brand in Sägewerk (groß),62.100,22,6,4,,8,2,1,1,,2,1,,,,2,,,,,,6
Brennende Mühle (Ölmühle),55.300,24,8,4,,10,3,1,1,2,5,2,,,,2,,,,,,4,,8
Brand in Fabrikhalle (Galvanikanlage),52.800,18,4,4,,8,2,1,,,2,1,1,2,,2,,,,,,4
Brand in Gasflaschenlager,50.100,24,6,4,,8,2,1,1,,3,1,,,,2,,,,,,6
Brennender Gefahrgut-LKW (Tanklaster BAB),46.600,18,5,,,6,2,1,2,,1,1,1,1,,2,,,,,,6
Brand auf Schrottplatz (groß),45.600,20,4,4,1,8,2,1,,,2,1,,,,3,,,,,,8
Brand auf Bauernhof (im Ortskern),45.600,32,4,2,,8,2,1,,,4,2,,,,,,,,,,8
Feuer in Busdepot (Vollbrand),44.100,24,4,3,,9,3,1,,1,2,2,,,,2,,,,,,4
Brand in Reifenlager (20.000 Reifen in Vollbrand),38.800,18,4,4,,8,2,1,,,2,1,,,,2,,,,,,4
Brand in Schreinerei (Vollbrand),36.000,16,4,3,,6,2,1,1,,2,1,,,,1,,,,,,4
Brennende Lagerhalle (groß),34.900,14,3,4,,6,1,1,,,2,1,1,1,,2,,,,,,6
Brand auf Bauernhof (groß),34.400,18,3,3,,6,2,1,,,1,1,,,,1,,,1,,,6
Tankwagen verliert Flüssigkeit (Salpetersäure),34.400,12,2,,,5,1,1,2,,1,2,1,2,,2,,,,,,4
Brennender Gefahrgut-LKW (Gasflaschen BAB),32.800,18,8,,,6,2,1,1,2,1,1,,1,,1,,,,,,6
Brand auf Burg (groß),32.300,17,3,3,,6,2,1,,,2,1,,,,,,,,,,4
Brand in Rechenzentrum,32.100,17,6,4,,7,2,1,,,1,1,,,,,,,,,,4
Brand in Spänebunker (Verpuffung),32.100,14,2,1,,5,1,1,1,,1,1,,,,,,,,,,4
Brand in Rathaus (groß),31.300,18,3,4,,6,2,1,,,1,1,,,,1,,,,,,4
Brand in Bäckerei (industrielle Großbäckerei),30.400,16,2,3,,6,2,1,2,,3,1,,,,1,,,,,,6
Brand in Kieswerk (groß),30.100,18,5,4,,6,1,1,,,2,1,,,,1,,,,,,4
Glasschmelzwannendurchbruch,29.100,14,5,,,6,2,1,1,,2,2
Brand in Autowerkstatt (groß),28.800,16,3,3,,6,2,1,1,,2,1,,,,2,,,,,,4
Feldbrand (20 ha),28.500,15,5,,,6,,1,,,4,,,,,,,,,,,6
Tankstellenbrand (Vollbrand),28.500,14,4,4,,6,,1,1,,1,1,1,1,,1,,,,,,4
Brand in Biogasanlage (groß),28.500,14,3,3,,5,1,1,1,,2,1,,,,1,,,,,,4
Brand mehrer Fahrzeuge (LKW auf BAB),28.300,18,5,,,7,2,1,,,1,1,,,1,,,,,,,4,6
Brand in Postzentrum (groß),28.100,12,2,3,,5,1,1,1,,1,1,,,,1,,,,,,6
Feuer in Autohaus (groß),28.000,17,3,3,,6,1,1,,,,1,1,1,,1,,,,,,4
Brand in Baumarkt (groß),27.700,12,2,3,,5,,1,,1,1,1,,,,1,,,,,,4
Feuer in Schwimmbad (Vollbrand),27.200,12,2,3,,6,1,1,1,,2,1,1,1,,2,,,,,,6
Brand in Möbelhaus (groß),27.000,14,2,4,,4,1,1,2,,1,2,,,,1,,,,,,6
Brand in Brauerei,26.200,16,3,3,,6,,1,,,1,1,,1,,1,,,,,,4
Brand in Teppichgeschäft (groß),25.200,12,3,3,,5,1,1,,,1,1,,1,,1,,,,,,4
Gefahrgut-LKW verunglückt (Ameisensäure),25.200,12,,,,4,1,1,1,,,2,1,2,,2,,,,,,5
Brennender Lokschuppen (groß),24.900,10,2,2,,4,1,1,,1,2,1,,,,1,,,,,,,2,4
Brand in Pelletlager (groß),24.600,12,2,2,,4,,1,1,,1,1,,,,1,,,,,,2
Waldbrand (6 ha),24.300,15,4,,,5,,1,1,,2,,,,,,,,,,,4
Feuer in Messehalle (groß),24.200,12,,4,,5,,1,,,1,1,,,,1,,,,,,6
Brand in Chemiewerk,24.000,16,3,2,,6,,1,,2,,1,1,1,,1,,,,,,4
Brennender Güterzug (Autotransporter),23.900,14,5,,,5,,1,,,2,1,,,,1,,,,1,,,4
Brennender LKW (Autotransporter),23.600,16,6,,,5,2,1,1,,,1,,,1,,,,,1,,4
Feuer auf Campingplatz (groß),23.200,14,3,,,5,1,1,,,2,1,,,,,,,,,,4
Brand in Fabrikhalle (Vollbrand),23.000,12,2,3,,5,,1,,1,1,1,,1,,1,,,,,,4
Dachstuhlbrand (4x Reihenhaus),22.000,16,2,4,,6,2,1,,,1,1,,,,,,,,,,4
Feuer in Museum (Vollbrand Gebäudeteil),21.900,14,2,3,,5,,1,,,1,1,,,,,,,,,,5
Dachstuhlbrand (Einfamilienhaus mit Holzfasedämmung),21.500,12,1,3,,4,,1,,,,1,,,,,,,,,,2
Brand in Kindergarten (groß),21.500,14,3,4,,5,1,1,,,,1,,,,1,,,,,,6
Brennende Garagenreihe (groß),21.100,12,3,3,,4,1,1,,2,1,1,,,,1,,,,,,4
Brand in Stahlwerk,21.000,20,5,2,,6,,1,1,,1,1,,,,1,,,,,,4
entgleister Güterzug (ABC),20.800,8,2,,,4,1,1,1,,,1,1,1,,1,,,,,1,,2,4
Brand in Konzerthalle (groß),20.400,12,,3,,5,1,1,,,1,1,,,,1,,,,,,4
Brennender Güterzug (ABC),20.000,11,3,,,4,,1,,1,1,1,1,1,,1,,,,,,,3,6
Feuer in Supermarkt (Vollbrand),19.300,12,3,2,,4,1,1,1,,1,1,,,,1,,,,,,4
Brand in Getreidetrockner,19.000,8,2,2,,4,1,1,,1,1,1,,,,1,,,,,,2
Feuer in Kloster,18.200,14,5,2,,4,1,1,,,,1,,,,,,,,,,4
Brand in Spänebunker,18.100,8,1,1,,3,1,,,,,1,,,,,,,,,,2
Gefahrgut-LKW verunglückt (liegt auf PKW),18.000,8,,,,3,1,,1,3,,1,1,1,,1,,,,,1,4
Feuer in Vereinsheim (Golfplatz),18.000,12,2,2,,4,1,1,,,1,1,,,,,,,,,,2
Feuer auf Mülldeponie (Müllbunker),17.500,9,3,2,,4,1,1,,,1,1,,,,,,,,,,2
Brand in Holzspanplattenlager,17.000,10,3,3,,4,1,1,,,1,1,,,,,,,,,,4
Feuer in Containerkomplex (20 Container),16.400,12,,3,,4,1,1,,,,1,,,,1,,,,,,4
Feuer in Waschanlage (Vollbrand),16.300,12,3,3,,5,,1,,,1,1,,,,1,,,,,,3
Brand in Reifenlager,16.300,10,2,2,,4,1,1,,1,1,1,,,,1,,,,,,2
Gefahrgut-LKW verunglückt (Gasflaschen-LKW),15.900,10,2,,,4,1,1,1,,,,,1,,1,,,,,,4
Brand in Parkhaus (Großbrand 2 Etagen),15.600,10,,3,,4,1,1,,,1,1,,,,1,,,,,,4
Feuer in Druckerei (Vollbrand),14.700,14,3,,,4,1,1,,,1,1,,,,1,,,,,,4
Brand in Sägewerk (mittel),14.600,10,2,2,,4,1,1,,,1,1,,,,,,,,,,4
Brand auf Bauernhof (Scheune),14.600,12,3,3,,5,1,1,,,1,1,,,,,,,1,,,2
Feuer in Universität (Chemie),13.700,9,1,2,,4,,1,,1,,1,1,1,,1,,,,,,5
Brand in Zementwerk (groß) ,13.200,9,2,2,,4,1,1,,1,1,1,,,,1,,,,,,3
Brand in Labor (groß),13.000,8,2,2,,4,,1,1,,,1,1,1,,1,,,,,,4
Brand auf Bauernhof (Maschinenhalle),12.600,9,3,2,,4,1,1,,,1,1,,,,,,,,,,3
Säureaustritt (Phosporsäuretank),12.400,8,,,,3,1,,1,,,1,1,1,,1,,,,,,4
Brennende Baumaschine (Mobilkran auf BAB),12.200,9,3,,,3,1,,,1,1,,,,,,,,,,,4
Brand in Kirche (Kirchenschiff + Turm),12.200,10,,3,1,4,1,1,,,,1,,,,,,,,,,4
Brand in Kirche (Kirchenschiff),11.500,10,,2,,4,1,1,,,,1,,,,,,,,,,4
VU mit LKW (von Brücke gestürzt),11.000,8,,1,,3,1,,1,3,,,,,1,,,,,,1,4
Brennende Lagerhalle (mittel),10.500,8,2,2,,3,1,,,1,,1,,,,,,,,,,2
Tankstellenbrand (LKW brennt in Tankstelle),10.400,8,2,2,,3,1,,,1,,1,,,,1,,,,,,3
VU an Bahnübergang (LKW),10.200,5,,,,2,,,1,2,,,,,,,,,,,,2,2
Vermisste Person (Quadfahrer im Wald),10.100,1,,,,1,,,,1,,,,,,,,4,,,,6,,,2
Brennende Mühle (Getreidemühle),10.100,8,2,3,,3,1,,,,,1,,,,,,,,,,2
Feuer in Werft (kleine Werfthalle),9.900,8,,2,,3,1,,,1,,1,,,,,,,,,,3
VU mit LKW (3 LKW auf BAB),9.700,8,,,,3,1,,2,3,,,,,1,,,,,,,4
Gefahrgutaustritt aus Kesselwagen (im Bhf.),9.600,7,,,,3,1,,1,,,1,1,1,,1,,,,,,,2
Notlage an Seilbahn (groß),9.600,8,,4,,4,,,,2,,,,,,,2,,,,,5
Tankwagen verliert Flüssigkeit (Xylol),9.400,6,,,,3,1,,1,,,1,1,1,,1,,,,,,4
Chlorgasaustritt,9.400,6,,,,3,1,,,1,,1,1,1,,1,,,,,,2
Feuer in Bahnhof (groß),9.100,6,1,2,,2,,,,1,,,,,,,,,,,,,4
Feuer in Schule (Chemiesaal),9.000,7,,1,,3,1,,,1,,1,1,1,,1,,,,,,2
Brennender Gefahrgut-LKW (klein),9.000,6,,,,3,1,,,1,,1,1,,,1,,,,,,1
Brand mehrerer Fahrzeuge (LKW),8.800,7,2,1,,3,,,,,1,,,,,,,,,,,2
Brennende Garage (Übergreifen auf Holzhaus),8.800,8,1,2,,3,1,,,,,1,,,,,,,,,,3
Brand in Einfamilienhaus,8.700,9,,2,,3,1,,,,,1,,,,,,,,,,3
Brand in Rathaus (Dachstuhl),8.600,9,,2,,3,1,,,,,1,,,,,,,,,,4
Flüssigkeitsaustritt aus LKW (groß),8.500,6,1,,,3,,,1,,,1,1,1,,1,,,,,,2
Vermisste Person (Radfahrer im Wald),8.400,1,,,,1,,,,,,,,,,,,4,,,,6,,,2
Brand in Baumarkt (mittel),8.300,7,1,2,,3,,,,,,1,,,,,,,,,,4
Kellerbrand (Mehrfamilienhaus),8.200,8,,2,,3,1,,,,,1,,,,,,,,,,3
Brand in Biogasanlage (klein),8.100,6,1,1,,3,,,,,1,,,,,1,,,,,,2
Feuer in Hotel (Zimmer im 8. OG),8.000,9,,2,,3,1,,,,,1,,,,,,,,,,4
Balkonbrand (Hochhaus),8.000,9,,2,,3,1,,,,,1,,,,,,,,,,4
Brand in Pelletlager (mittel),8.000,6,2,,,2,,,,,,,,,,,,,,,,1
Gefahrgut-LKW verunglückt (klein mit FwK),7.900,6,,,,3,1,,1,,,1,1,1,,1,,,,,1,4
Vermisste Person (Demente Person im Wald),7.800,,,,,1,,,,,,,,,,,,4,,,,6,,,2
Feuer in Busdepot (8 Busse im Freien),7.800,8,2,1,,3,1,,,,,,,,,,,,,,,3
Feuer in Museum (Ausstellungsraum in Vollbrand),7.800,7,,2,,3,,,,,,1,,,,,,,,,,4
Ammoniakaustritt (Industrie/Eishalle),7.700,6,,,,3,1,,1,,,1,1,1,,1,,,,,,4
Gasaustritt (Nitrosegase Bauernhof),7.700,6,,,,3,,,,1,,1,1,1,,1,,,,,,2
Unfall mit Zyankali,7.200,5,,,,2,,,,,,1,1,1,,1,,,,,,2
umgestürzte Baumaschine (Baukran),7.200,6,,,,2,,,1,2,,,,,1,,,,,,,4
VU mit LKW (LKW auf PKW),7.200,5,,,,2,,,1,2,,,,,,,,,,,1,3
Wohnungsbrand (Hochhaus),7.100,7,,2,,3,1,,,,,1,,,,,,,,,,4
VU mit Landmaschine (ABC),7.100,5,,,,2,,,1,2,,1,1,1,,1,,,,,,2
umgestürzte Baumaschine (Betonpumpe),7.000,6,,,,3,,,1,2,,,,,1,,1,,,,,2
Brand in Turnhalle (groß),6.800,8,,2,,3,1,,,,,1,,,,,,,,,,2
Feuer auf Mülldeponie (Verwerterhalle),6.700,6,1,2,,2,,,,,,,,,,,,,,,,2
Feuer in Schwimmbad (Sauna),6.400,8,,2,,3,1,,,,,1,,,,,,,,,,4
VU mit LKW (LKW frontal gegen LKW),6.200,6,,,,2,,,1,2,,,,,1,,,,,,,4
`.trim().split('\n').map(line => {
    const [name, coins, ...n] = line.split(',');
    return { name: name.trim(), coins: +coins.replace('.', ''), need: BRV_COLS.map((c, i) => [c, +n[i] || 0]).filter(x => x[1]) };
  });

  // Alle Fahrzeugtypen, die eine Kategorie erfüllen (über die Rollen, z. B. "lf" -> auch HLF)
  function categoryIds(cats, key) {
    const seen = new Set(), todo = [key];
    while (todo.length) { const c = todo.pop(); if (!seen.has(c)) { seen.add(c); todo.push(...(cats[c]?.roles || [])); } }
    return new Set([...seen].flatMap(c => cats[c]?.ids || []));
  }

  // Größtmögliche Zuordnung Fahrzeuge -> Anforderungen (jedes Fahrzeug zählt nur einmal).
  // Abrollbehälter zählen nur so weit, wie Wechsellader vorhanden sind.
  function variantMissing(need, counts, cats) {
    const idsOf = key => categoryIds(cats, key);
    const abIds = idsOf('abs');
    const carriers = [...idsOf('wlf_fw')].reduce((s, id) => s + (counts[id] || 0), 0);
    const cap = {}; // Restkapazitäten: cap[von][nach]
    const edge = (a, b, c) => { (cap[a] ||= {})[b] = c; (cap[b] ||= {})[a] ||= 0; };
    edge('S', 'AB', carriers);
    for (const [id, n] of Object.entries(counts)) edge(abIds.has(+id) ? 'AB' : 'S', 'v' + id, n);
    need.forEach(([cat, n], i) => {
      edge('r' + i, 'T', n);
      for (const id of idsOf(cat)) if (counts[id]) edge('v' + id, 'r' + i, n);
    });
    for (;;) { // erweiternde Wege suchen
      const prev = { S: null }, queue = ['S'];
      while (queue.length && !('T' in prev)) {
        const a = queue.shift();
        for (const b in cap[a] || {}) if (cap[a][b] > 0 && !(b in prev)) { prev[b] = a; queue.push(b); }
      }
      if (!('T' in prev)) break;
      let f = Infinity;
      for (let b = 'T'; prev[b]; b = prev[b]) f = Math.min(f, cap[prev[b]][b]);
      for (let b = 'T'; prev[b]; b = prev[b]) { cap[prev[b]][b] -= f; cap[b][prev[b]] += f; }
    }
    return need.map(([cat], i) => [cat, cap['r' + i].T]).filter(x => x[1] > 0);
  }

  let vcData = null, vcLoading = null, vcError = '', vcFilter = 'all';
  function loadVariantData() {
    if (vcLoading) return;
    vcError = '';
    vcLoading = Promise.all([
      fetch('/api/userVehicles').then(r => r.json()),
      typeof vehicleCategories !== 'undefined' ? vehicleCategories : fetch('/api/vehicleCategories').then(r => r.json()),
    ]).then(([list, cats]) => {
      const counts = {};
      list.forEach(v => { counts[v.vehicleID] = (counts[v.vehicleID] || 0) + 1; });
      vcData = { counts, cats };
    }).catch(e => { vcError = 'Der Fuhrpark konnte nicht geladen werden.'; console.warn('[ReSi-Helfer]', e); })
      .finally(() => { vcLoading = null; if (ccPage === 'variants' && document.getElementById('rh-cc')) renderCenter(); });
  }

  function variantPageHtml() {
    if (!vcData) return `<div class="rh-st-loading">${vcError || 'Lade Fuhrpark …'}</div>`;
    const { counts, cats } = vcData;
    const label = c => cats[c]?.readableShortName || c;
    // Fuhrpark nach Bereichen, je Bereich alphabetisch
    const owned = Object.entries(cats)
      .map(([key, c]) => ({ key, c, n: (c.ids || []).reduce((sum, id) => sum + (counts[id] || 0), 0) }))
      .filter(x => x.n)
      .sort((a, b) => String(a.c.readableShortName).localeCompare(String(b.c.readableShortName), 'de', { numeric: true }));
    const groupOf = x => x.key.startsWith('ab_') ? 'Abrollbehälter'
      : x.c.organisationID === 2 ? 'Rettungsdienst' : x.c.organisationID === 3 ? 'Polizei' : 'Feuerwehr';
    const inventory = ['Feuerwehr', 'Abrollbehälter', 'Rettungsdienst', 'Polizei'].map(g => {
      const list = owned.filter(x => groupOf(x) === g);
      if (!list.length) return '';
      return `<div class="rh-vc-group"><h4>${g}<small>${list.reduce((sum, x) => sum + x.n, 0)}</small></h4><div class="rh-vc-grid">
        ${list.map(x => `<div class="rh-vc-veh" title="${x.c.name || ''}"><span>${x.c.readableShortName}</span><b>${x.n}</b></div>`).join('')}
      </div></div>`;
    }).join('');
    const rows = BRV_DATA.map(v => ({ ...v, missing: variantMissing(v.need, counts, cats) }));
    const done = rows.filter(r => !r.missing.length).length;
    const shown = rows.filter(r => vcFilter === 'all' || (vcFilter === 'ok') === !r.missing.length);
    return `
      <div class="rh-cc-tools">
        ${[['all', `Alle (${rows.length})`], ['ok', `Machbar (${done})`], ['no', `Fehlt noch (${rows.length - done})`]]
          .map(([k, l]) => `<span class="rh-cc-chip${vcFilter === k ? ' rh-act' : ''}" data-vf="${k}">${l}</span>`).join('')}
        <button class="rh-btn" data-vreload>Fuhrpark neu laden</button>
      </div>
      <div class="rh-vc-inv">${inventory}</div>
      <p class="rh-vc-note">RTW und NEF werden nicht geprüft (empfohlen: je 5). Daten: BRV Verdienst-Helfer, Stand 22.01.2026.</p>
      ${shown.map(r => `
        <div class="rh-vc-row ${r.missing.length ? 'rh-vc-no' : 'rh-vc-ok'}">
          <b>${r.coins.toLocaleString('de-DE')}</b>
          <div><span>${r.name}</span><small>${r.missing.length ? 'Fehlt: ' + r.missing.map(([c, n]) => `${n}× ${label(c)}`).join(', ') : '✓ machbar'}</small></div>
        </div>`).join('')}`;
  }

  const variantCss = document.createElement('style');
  variantCss.textContent = `
    .rh-vc-inv { margin:10px 0; }
    .rh-vc-group h4 { display:flex; justify-content:space-between; margin:10px 0 5px; padding-bottom:3px; border-bottom:1px solid rgba(255,255,255,.12); color:#fff; font-size:12px; }
    .rh-vc-group h4 small { color:#adb5bd; }
    .rh-vc-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(125px, 1fr)); gap:4px; }
    .rh-vc-veh { display:flex; justify-content:space-between; gap:6px; background:#3c414b; color:#dee2e6; border-radius:6px; padding:4px 9px; font-size:12px; }
    .rh-vc-note { color:#b1b1b1; font-size:11px; }
    .rh-vc-row { display:flex; gap:10px; padding:6px 10px; margin-bottom:4px; border-radius:8px; border-left:4px solid #28a745; background:rgba(255,255,255,.04); color:#dee2e6; }
    .rh-vc-row.rh-vc-no { border-left-color:#a83232; }
    .rh-vc-row > b { min-width:60px; text-align:right; color:#ffd43b; }
    .rh-vc-row small { display:block; color:#adb5bd; }
  `;
  document.head.appendChild(variantCss);

  let ccPage = 'modules', ccQuery = '', ccFilter = 'all', ccRecording = null;

  // Das Kontrollzentrum ist ein Fenster im Spielraster – wie die Fenster des Spiels, kein Popup darüber.
  // Die verdeckten Felder werden nur per Klasse ausgeblendet: Das Spiel setzt deren display selbst,
  // und ein offenes Spiel-Fenster kommt so beim Schließen unverändert wieder.
  const CC_CLASSES = ['rh-cc-open', 'rh-cc-wide', 'rh-cc-beside'];
  let ccRestoreMap = false;
  const gameMapFull = () => { try { return !!ControlCenter.mapFullscreen; } catch (e) { return false; } };
  const gameFrameOpen = () => !!document.getElementById('iframe')?.getAttribute('src');

  function closeCenter() {
    const cc = document.getElementById('rh-cc');
    if (!cc) return;
    cc.remove();
    document.getElementById('mainarea')?.classList.remove(...CC_CLASSES);
    navBtn.classList.remove('rh-open');
    if (ccRestoreMap && gameMapFull() && !gameFrameOpen()) window.toggleMap?.(true);
    ccRestoreMap = false;
  }

  // Platz im Raster: neben der Karte, über die ganze Breite, oder neben den Wachen, wenn ein Spiel-Fenster die Karte verdeckt
  function placeCenter() {
    const cc = document.getElementById('rh-cc');
    if (!cc || cc.classList.contains('rh-float')) return;
    const area = document.getElementById('mainarea'), map = document.getElementById('map');
    area.classList.remove(...CC_CLASSES);
    const beside = !settings.ccWide && !!map && getComputedStyle(map).display === 'none';
    area.classList.add('rh-cc-open');
    if (settings.ccWide) area.classList.add('rh-cc-wide');
    if (beside) area.classList.add('rh-cc-beside');
    const size = cc.querySelector('.rh-cc-size');
    size.title = settings.ccWide ? 'Karte wieder zeigen' : 'Volle Breite';
    size.setAttribute('aria-label', size.title);
    size.innerHTML = ccSvg(settings.ccWide ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5');
  }

  const ccSvg = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

  function openCenter(page) {
    ccPage = page || 'modules';
    if (document.getElementById('rh-cc')) return renderCenter();
    const area = document.getElementById('mainarea');
    const inGrid = !!area && getComputedStyle(area).display === 'grid';
    if (gameMapFull() && !gameFrameOpen()) { window.toggleMap?.(false); ccRestoreMap = true; }
    const cc = document.createElement('div');
    cc.id = 'rh-cc';
    cc.className = inGrid ? '' : 'rh-float'; // schmale Ansicht ohne Raster
    cc.setAttribute('role', 'region');
    cc.setAttribute('aria-label', 'ReSi-Helfer');
    cc.innerHTML = `
      <div class="rh-cc-head">
        <div class="rh-cc-titles"><h2></h2><p></p></div>
        <div class="rh-cc-actions">
          <span class="rh-cc-updbox"></span>
          <button type="button" class="rh-cc-iconbtn rh-cc-size"></button>
          <button type="button" class="rh-cc-iconbtn rh-cc-close" title="Schließen (Esc)" aria-label="Schließen">${ccSvg('M6 6l12 12M18 6L6 18')}</button>
        </div>
      </div>
      <nav class="rh-cc-side">
        ${ccPages().map(([key, name, desc, icon]) => `<button type="button" class="rh-cc-nav" data-page="${key}" title="${name} – ${desc}">${icon}<span>${
          key === 'planner' ? 'Planer' : name}</span></button>`).join('')}
      </nav>
      <div class="rh-cc-body"></div>`;
    (inGrid ? area : document.body).appendChild(cc);
    navBtn.classList.add('rh-open');

    cc.querySelector('.rh-cc-close').onclick = closeCenter;
    cc.querySelector('.rh-cc-size').onclick = () => { settings.ccWide = !settings.ccWide; saveSettings(); placeCenter(); };
    cc.querySelector('.rh-cc-head').addEventListener('click', e => {
      if (e.target.closest('[data-update]')) installUpdate();
      else if (e.target.closest('[data-check]')) checkNow();
    });
    cc.querySelector('.rh-cc-side').addEventListener('click', e => {
      const p = e.target.closest('[data-page]')?.dataset.page;
      if (p) { ccPage = p; renderCenter(); }
    });
    cc.querySelector('.rh-cc-body').addEventListener('click', onCenterClick);
    cc.querySelector('.rh-cc-body').addEventListener('input', onCenterInput);
    cc.querySelector('.rh-cc-body').addEventListener('change', onCenterChange);
    placeCenter();
    renderCenter();
  }

  // Öffnet oder schließt das Spiel ein eigenes Fenster (Wache, Einsatz …), macht unseres Platz
  for (const name of ['openFrame', 'closeFrame']) {
    const original = window[name];
    if (typeof original === 'function') window[name] = function (...args) { closeCenter(); return original.apply(this, args); };
  }
  document.addEventListener('click', e => { if (e.target.closest?.('.mobile-nav-tab')) closeCenter(); }, true);
  // Esc schließt nur unser Fenster: Das Spiel schließt seine Fenster erst beim Loslassen der Taste
  let escWasOurs = false;
  window.addEventListener('keydown', e => { if (e.key === 'Escape') escWasOurs = !!document.getElementById('rh-cc'); }, true);
  window.addEventListener('keyup', e => { if (e.key === 'Escape' && escWasOurs) { escWasOurs = false; e.stopPropagation(); } }, true);

  // Wache auf der Karte zeigen (das Fenster bleibt daneben offen)
  const mapPin = loc => loc && isFinite(loc.lat) && isFinite(loc.lng)
    ? `<button type="button" class="rh-pin" data-map="${+loc.lat},${+loc.lng}" title="Auf der Karte zeigen" aria-label="Auf der Karte zeigen">${
      ccSvg('M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11zM12 8v4M10 10h4')}</button>` : '';
  function showOnMap(value) {
    const [lat, lng] = value.split(',').map(Number);
    const map = document.getElementById('map');
    if (settings.ccWide) { settings.ccWide = false; saveSettings(); }
    if (window.matchMedia('(max-width: 768px)').matches) { // Handy: zur Karten-Ansicht wechseln
      closeCenter();
      document.querySelector('.mobile-nav-tab[tab="map"]')?.click();
      try { setTimeout(() => { mymap.invalidateSize(); mymap.setView([lat, lng], 15); }, 150); } catch (e) { /* keine Karte */ }
      return;
    }
    if (map && getComputedStyle(map).display === 'none' && gameFrameOpen()) {
      // Ein Spiel-Fenster verdeckt die Karte: erst dieses schließen, unseres bleibt
      const page = ccPage;
      window.closeFrame?.();
      openCenter(page);
    }
    placeCenter();
    try { setTimeout(() => { mymap.invalidateSize(); mymap.setView([lat, lng], 15); }, 50); } catch (e) { /* keine Karte */ }
  }

  function renderCenter() {
    const cc = document.getElementById('rh-cc');
    if (!cc) return;
    const UPDATE_TEXT = { busy: 'Prüfe …', ok: '✓ Aktuell', error: 'Prüfung fehlgeschlagen' };
    const updHtml = updateAvailable()
      ? `<button type="button" class="rh-upd-btn rh-upd-new" data-update title="Öffnet die Tampermonkey-Installation – danach das Spiel neu laden">↑ Update auf v${latestVersion}</button>`
      : `<button type="button" class="rh-upd-btn rh-upd-check${updateState ? ' rh-upd-' + updateState : ''}" data-check title="Installiert ist v${VERSION} – jetzt auf GitHub nachsehen">${
          UPDATE_TEXT[updateState] || '⟳ Auf Update prüfen'}</button>`;
    const updBox = cc.querySelector('.rh-cc-updbox');
    if (updBox.innerHTML !== updHtml) updBox.innerHTML = updHtml;
    const [h2, p] = [cc.querySelector('.rh-cc-head h2'), cc.querySelector('.rh-cc-head p')];
    const body = cc.querySelector('.rh-cc-body');
    let scroll = body.scrollTop;

    const variantNav = cc.querySelector('[data-page="variants"]');
    if (variantNav) variantNav.style.display = settings.variantCheck ? '' : 'none';
    if (ccPage === 'variants' && !settings.variantCheck) ccPage = 'modules';
    const plannerNav = cc.querySelector('[data-page="planner"]');
    if (plannerNav) plannerNav.style.display = settings.planner ? '' : 'none';
    if (ccPage === 'planner' && !settings.planner) ccPage = 'modules';
    cc.querySelectorAll('.rh-cc-nav').forEach(n => {
      n.classList.toggle('rh-act', n.dataset.page === ccPage);
      n.setAttribute('aria-current', n.dataset.page === ccPage ? 'page' : 'false');
    });
    if (body.dataset.page !== ccPage) { // neue Seite beginnt oben und ohne Reste der alten
      body.dataset.page = ccPage;
      body.innerHTML = '';
      scroll = 0;
    }
    if (settings.ccPage !== ccPage) { settings.ccPage = ccPage; saveSettings(); }

    if (ccPage === 'variants') {
      h2.textContent = 'Varianten-Checker';
      p.textContent = 'Welche großen Einsatzvarianten schafft dein Fuhrpark – und was fehlt noch?';
      if (!vcData && !vcError) loadVariantData();
      body.innerHTML = variantPageHtml();
    } else if (ccPage === 'modules') {
      h2.textContent = 'Module';
      p.textContent = 'Schalte einzelne Funktionen an oder aus – Änderungen gelten sofort.';
      // Suchfeld nur einmal aufbauen, damit der Fokus beim Tippen bleibt
      if (!body.querySelector('.rh-cc-search')) {
        body.innerHTML = `
          <div class="rh-cc-tools">
            <input class="rh-cc-search" type="search" placeholder="Module durchsuchen …">
            <span class="rh-cc-chip" data-filter="all">Alle</span>
            <span class="rh-cc-chip" data-filter="on">Aktiv</span>
            <span class="rh-cc-chip" data-filter="off">Inaktiv</span>
          </div>
          <div class="rh-cc-list"></div>`;
        body.querySelector('.rh-cc-search').value = ccQuery;
      }
      body.querySelectorAll('.rh-cc-chip').forEach(c => c.classList.toggle('rh-act', c.dataset.filter === ccFilter));
      const q = ccQuery.trim().toLowerCase();
      const found = m => !q || [m.name, m.desc, ...m.keys.flatMap(k => [...FEATURES[k], OLD_BY_KEY[k] || ''])].join(' ').toLowerCase().includes(q);
      const passes = m => ccFilter === 'all' || (ccFilter === 'on' ? moduleState(m) > 0 : moduleState(m) < m.keys.length);
      const card = m => {
        const on = moduleState(m), n = m.keys.length;
        return `
          <div class="rh-cc-card${on === n ? ' rh-on' : on ? ' rh-part' : ''}" data-mod="${m.keys.join(' ')}"${
            n > 1 ? ` title="Enthält: ${m.keys.map(k => FEATURES[k][0]).join(', ')}"` : ''}>
            ${m.options ? `<button type="button" class="rh-cc-gear" data-goto-set="${m.options}" title="Einstellungen dazu" aria-label="Einstellungen zu ${m.name}">${
              secIcon('gear')}</button>` : ''}
            <div class="rh-cc-card-top"><div class="rh-cc-ico">${modIcon(m.keys[0])}</div></div>
            <div><h4>${m.name}</h4><p>${m.desc}</p></div>
            <span class="rh-cc-state">${on === n ? 'Aktiv' : on ? `${on} von ${n} aktiv` : 'Aus'}</span>
          </div>`;
      };
      body.querySelector('.rh-cc-list').innerHTML = Object.entries(GROUPS).map(([key, title]) => {
        const items = MODULES.filter(m => m.group === key && found(m) && passes(m));
        return items.length ? `<div class="rh-cc-group">${title}</div><div class="rh-cc-grid">${items.map(card).join('')}</div>` : '';
      }).join('') || '<div class="rh-cc-empty">Kein Modul gefunden.</div>';
    } else if (ccPage === 'stats') {
      renderStats(body, h2, p);
    } else if (ccPage === 'realbau') {
      renderRealbau(body, h2, p);
    } else if (ccPage === 'planner') {
      renderPlanner(body, h2, p);
    } else if (ccPage === 'fleet') {
      renderFleet(body, h2, p);
    } else {
      h2.textContent = 'Einstellungen';
      p.textContent = 'Feineinstellungen – gruppiert wie die Module.';
      const sw = (k, label = FEATURES[k][0], hint = FEATURES[k][1]) => `
        <div class="rh-cc-row rh-toggle${settings[k] ? ' rh-on' : ''}" data-k="${k}">
          <div class="rh-cc-lbl"><b>${label}</b><small>${hint}</small></div><span class="rh-sw"></span></div>`;
      const sec = (id, title, icon, rows) => `
        <div class="rh-cc-sec" data-sec="${id}"><h3>${secIcon(icon)} ${title}</h3><div class="rh-cc-rows">${rows}</div></div>`;
      // Zahlenfeld mit eigenen − / + Knöpfen statt der kleinen Browser-Pfeile
      const num = (k, min, max, step, unit) => `
        <div class="rh-num">
          <button type="button" class="rh-num-btn" data-num="-" title="weniger">−</button>
          <input type="number" min="${min}" max="${max}" step="${step}" data-set="${k}" value="${settings[k]}">
          <span class="rh-num-unit">${unit}</span>
          <button type="button" class="rh-num-btn" data-num="+" title="mehr">+</button>
        </div>`;
      const chips = [['list', GROUPS.list], ['mission', GROUPS.mission], ['keys', 'Tastenkürzel'], ['stations', GROUPS.stations],
        ['plan', GROUPS.plan], ['stats', GROUPS.stats], ['alerts', GROUPS.alerts], ['data', 'Daten & Updates']];
      body.innerHTML = `
        <div class="rh-cc-tools">${chips.map(([id, t]) => `<button type="button" class="rh-cc-chip" data-goto-set="${id}">${t}</button>`).join('')}</div>
        ${sec('list', GROUPS.list, 'missionSortBar', `
          ${sw('missionInfo')}
          ${sw('countdown')}
          ${sw('stichwort')}
          ${stwSettingsHtml()}
          <div class="rh-cc-row"><div class="rh-cc-lbl"><b>Countdown hervorheben</b><small>Restzeit wird grün, wenn weniger als so viele Sekunden übrig sind</small></div>
            ${num('countdownSoon', 0, 600, 5, 's')}</div>
          <div class="rh-cc-row"><div class="rh-cc-lbl"><b>Freigabe gilt als versorgt ab</b>
            <small>So viele <u>eigene</u> Fahrzeuge bei einer Verbandsfreigabe – dann wird sie grün markiert und rutscht in der Liste nach unten</small></div>
            ${num('sharedEnough', 1, 50, 1, 'Fzg.')}</div>
        `)}
        ${sec('mission', GROUPS.mission, 'missionBox', `
          <div class="rh-cc-row"><div class="rh-cc-lbl"><b>Freigabe lohnt sich ab</b>
            <small>Hinweis im Einsatz-Check, gemessen an der vollen Vergütung (0 = aus)</small></div>
            ${num('shareThreshold', 0, 200000, 500, 'Münzen')}</div>
          ${sw('listOnlyNeeded', 'Nur benötigte Fahrzeuge', 'Fahrzeugfilter: „Nur benötigte“ ist voreingestellt')}
          <div class="rh-cc-row"><div class="rh-cc-lbl"><b>Umkreis der Fahrzeugliste</b><small>Fahrzeuge weiter weg ausblenden (0 = alle zeigen)</small></div>
            ${num('listMaxKm', 0, 30, 1, 'km')}</div>
        `)}
        ${sec('keys', 'Tastenkürzel', 'hotkeys', `
          ${sw('hotkeys', 'Tastenkürzel aktiv', 'Kürzel ohne Strg/Alt wirken nicht, während du in ein Textfeld tippst')}
          ${sw('missionNewFocus')}
          ${KEY_ACTIONS.map(([a, label, where]) => `
            <div class="rh-cc-row${ccRecording === a ? ' rh-rec' : ''}">
              <div class="rh-cc-lbl"><b>${label}</b><small>${where}</small></div>
              <span class="rh-combo">${ccRecording === a ? '<em>Taste drücken … (Esc abbrechen, Entf leeren)</em>' : prettyCombo(settings.keys[a])}</span>
              <button class="rh-btn" data-act="rec" data-key="${a}">${ccRecording === a ? 'Abbrechen' : 'Ändern'}</button>
            </div>`).join('')}
          <div class="rh-cc-row"><div class="rh-cc-lbl"><b>Standardbelegung</b>
            <small>Enter / ⇧+Enter / Alt+Enter / F / ⇧+F / A / D im Einsatz · Strg+Enter / Strg+⇧+Enter beim Anlegen</small></div>
            <button class="rh-btn" data-act="keysDefault">Wiederherstellen</button></div>
        `)}
        ${sec('stations', GROUPS.stations, 'statusbar', `
          ${sw('statusShowAll', 'Alle Status in der Statusleiste', 'Auch leere Status 5–8 anzeigen')}
          ${sw('mapFilter')}
          ${sw('schoolTimes')}
          ${sw('personnel')}
          ${sw('personnelMulti')}
        `)}
        ${sec('plan', GROUPS.plan, 'planner', `
          ${sw('realbauDept')}
          ${sw('buyAssist')}
          ${sw('plannedInShop')}
        `)}
        ${sec('stats', GROUPS.stats, 'headerStats', `
          ${sw('vehicleUtil', undefined, 'Für die Statistik. Solange ausgeschaltet, wird nichts erfasst.')}
          ${sw('fleetKm', undefined, 'Für den Fuhrpark. Solange ausgeschaltet, werden keine Kilometer gezählt.')}
          <div class="rh-cc-row"><div class="rh-cc-lbl"><b>Heute: +${daily.earned.toLocaleString('de-DE')} Münzen · ${daily.finished} Einsätze</b>
            <small>Zählt ab Mitternacht neu. Ausgaben werden nicht abgezogen.</small></div>
            <button class="rh-btn" data-act="resetDay">Zurücksetzen</button></div>
        `)}
        ${sec('alerts', GROUPS.alerts, 'sounds', `
          ${sw('sounds', 'Töne', 'Hauptschalter für alle Töne – darunter einzeln wählbar')}
          ${sw('s5Sound', 'Sprechwunsch-Ton', 'Wenn ein Fahrzeug Status 5 meldet')}
          ${sw('callSound', 'Anruf-Ton', 'Bei jedem neuen Notruf')}
          <div class="rh-cc-row"><div class="rh-cc-lbl"><b>Lautstärke</b><small>Gilt für alle Töne</small></div>
            <input type="range" min="0" max="1" step="0.05" data-set="volume" value="${settings.volume}"></div>
          <div class="rh-cc-row"><div class="rh-cc-lbl"><b>Probehören</b><small>Browser spielen Töne erst nach einem Klick auf die Seite</small></div>
            <div class="rh-cc-btns"><button class="rh-btn" data-test="s5">▶ Sprechwunsch</button><button class="rh-btn" data-test="call">▶ Anruf</button></div></div>
          ${sw('callDesktop')}
        `)}
        ${sec('data', 'Daten & Updates', 'buildingNotes', `
          <div class="rh-cc-row"><div class="rh-cc-lbl"><b>Version ${VERSION}${updateAvailable() ? ` – <span style="color:#28a745">v${latestVersion} verfügbar</span>` : latestVersion ? ' – aktuell' : ''}</b>
            <small>${updateChecked ? `Zuletzt geprüft um ${new Date(updateChecked).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} · ` : ''}Zum Prüfen: Knopf oben im Fenster</small></div>
          </div>
          <div class="rh-cc-row"><div class="rh-cc-lbl"><b>Sichern &amp; wiederherstellen</b>
            <small>Einstellungen, Notizen, Realbau, gelernte Varianten, Auslastung und Kilometer als Datei speichern oder laden</small></div>
            <div class="rh-cc-btns"><button class="rh-btn" data-act="export">Exportieren</button>
              <button class="rh-btn" data-act="import">Importieren</button></div></div>
          <div class="rh-cc-row"><div class="rh-cc-lbl"><b>Alles zurücksetzen</b><small>Löscht Einstellungen, Notizen, Realbau, Varianten, Auslastung, Kilometer und Tageszähler</small></div>
            <button class="rh-btn rh-danger" data-act="reset">Zurücksetzen</button></div>
        `)}`;
    }
    body.scrollTop = scroll;
  }

  // =====================================================================
  // Statistik aus dem Münzverlauf des Spiels (transactions/muenzen)
  // =====================================================================
  const TX_KEY = 'resiHelfer.tx';
  let tx = JSON.parse(localStorage.getItem(TX_KEY) || 'null') || { rows: [] }; // rows: [zeit, wert, text], neueste zuerst
  let txLoading = null, txProgress = '', txError = '', txLastAttempt = 0;
  let statRange = 'week', statShift = 0;
  const nf = n => Number(n).toLocaleString('de-DE');

  // "19:27 24.11.26" -> Zeitstempel
  const parseTxTime = s => {
    const m = s.match(/(\d{1,2}):(\d{2})\s+(\d{1,2})\.(\d{1,2})\.(\d{2,4})/);
    if (!m) return NaN;
    const y = +m[5] < 100 ? 2000 + +m[5] : +m[5];
    return new Date(y, m[4] - 1, m[3], m[1], m[2]).getTime();
  };
  const parseTxValue = s => +s.replace(/[^\d-]/g, '') || 0; // "-20.000" -> -20000

  async function fetchTxPage(page) {
    const html = await fetch('transactions/muenzen/' + page).then(r => r.text());
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const rows = [...doc.querySelectorAll('tr')].map(r => [...r.cells]).filter(c => c.length >= 4)
      .map(c => [parseTxTime(c[3].textContent), parseTxValue(c[1].textContent), c[2].textContent.replace(/\s+/g, ' ').trim()])
      .filter(r => !isNaN(r[0]));
    const pages = Math.max(page, ...[...doc.querySelectorAll('a[href*="transactions/muenzen/"]')]
      .map(a => +(a.getAttribute('href').match(/muenzen\/(\d+)/)?.[1] || 0)));
    return { rows, pages };
  }

  const renderCenterIfStats = () => { if (ccPage === 'stats' && document.getElementById('rh-cc')) renderCenter(); };

  // Lädt nur neue Seiten nach – bekannte Einträge bleiben im Browser gespeichert
  function loadTx() {
    if (txLoading) return txLoading;
    txError = '';
    txLastAttempt = Date.now();
    txLoading = (async () => {
      const newest = tx.rows[0]?.[0] ?? -Infinity;
      const fresh = [];
      let page = 1, pages = 1;
      while (page <= pages) {
        txProgress = `Lade Münzverlauf … Seite ${page}${pages > 1 ? ` von ${pages}` : ''}`;
        renderCenterIfStats();
        const res = await fetchTxPage(page);
        pages = res.pages;
        if (!res.rows.length) break;
        fresh.push(...res.rows.filter(r => r[0] >= newest));
        if (res.rows[res.rows.length - 1][0] < newest) break; // ab hier kennen wir alles schon
        page++;
        await new Promise(r => setTimeout(r, 120)); // Server schonen
      }
      tx.rows = [...fresh, ...tx.rows.filter(r => r[0] < newest)];
      tx.updated = Date.now();
      localStorage.setItem(TX_KEY, JSON.stringify(tx));
    })()
      .catch(e => { txError = 'Der Münzverlauf konnte nicht geladen werden.'; console.warn('[ReSi-Helfer]', e); })
      .finally(() => { txLoading = null; txProgress = ''; renderCenterIfStats(); });
    return txLoading;
  }

  // ---------- Varianten: Betrag beendeter Einsätze aus dem Münzverlauf lernen ----------
  let variantBusy = false;
  async function learnVariants() {
    if (variantBusy || !window.ControlCenter?.missions) return;
    const live = window.ControlCenter.missions;
    let pending = readJSON(VARP_KEY, {});
    const ids = Object.keys(pending);
    if (!ids.length || !Object.keys(live).length) return;
    ids.forEach(id => {
      if (live[id]) { if (live[id].finishTime) pending[id].finish = live[id].finishTime; delete pending[id].gone; }
      else pending[id].gone ||= Date.now();
    });
    localStorage.setItem(VARP_KEY, JSON.stringify(pending));
    const done = ids.filter(id => pending[id].gone);
    if (!done.length) return;
    variantBusy = true;
    try {
      await loadTx();
      pending = readJSON(VARP_KEY, {});
      for (const id of done) {
        const p = pending[id];
        if (!p?.gone) continue;
        const end = Date.parse(p.finish) || p.gone;
        const hits = tx.rows.filter(r => r[2].match(MISSION_RE)?.[1] === p.name && Math.abs(r[0] - end) <= 180000);
        // nur lernen, wenn die Buchung eindeutig ist
        if (hits.length === 1) variantStore(p, hits[0][1]);
        if (hits.length || Date.now() - p.gone > 600000) delete pending[id];
      }
      localStorage.setItem(VARP_KEY, JSON.stringify(pending));
    } finally { variantBusy = false; }
  }
  setInterval(learnVariants, 30000);

  // ---------- Zeiträume ----------
  const DAY = 86400000;
  const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const MON = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const MON_LONG = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const dmy = d => `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.`;
  function isoWeek(d) {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
    return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / DAY + 1) / 7);
  }

  // liefert Start/Ende, Beschriftung und die Balken (Stunden, Tage oder Monate)
  function statPeriod(range, shift) {
    const now = new Date(), y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
    const buckets = [];
    let start, end, label, unit;
    if (range === 'day') {
      start = new Date(y, m, d + shift); end = new Date(y, m, d + shift + 1);
      label = shift === 0 ? 'Heute' : shift === -1 ? 'Gestern' : `${WD[(start.getDay() + 6) % 7]}, ${dmy(start)}${start.getFullYear()}`;
      unit = 'Stunde';
      for (let h = 0; h < 24; h++) buckets.push({ s: +start + h * 3600000, e: +start + (h + 1) * 3600000, l: String(h) });
    } else if (range === 'week') {
      const dow = (now.getDay() + 6) % 7;
      start = new Date(y, m, d - dow + 7 * shift); end = new Date(y, m, d - dow + 7 * shift + 7);
      label = `KW ${isoWeek(start)} · ${dmy(start)} – ${dmy(new Date(+end - 1))}`;
      unit = 'Tag';
      for (let i = 0; i < 7; i++) { const s = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i); buckets.push({ s: +s, e: +new Date(s.getFullYear(), s.getMonth(), s.getDate() + 1), l: WD[i] }); }
    } else if (range === 'month') {
      start = new Date(y, m + shift, 1); end = new Date(y, m + shift + 1, 1);
      label = `${MON_LONG[start.getMonth()]} ${start.getFullYear()}`;
      unit = 'Tag';
      for (let s = new Date(start); s < end; s = new Date(s.getFullYear(), s.getMonth(), s.getDate() + 1))
        buckets.push({ s: +s, e: +new Date(s.getFullYear(), s.getMonth(), s.getDate() + 1), l: String(s.getDate()) });
    } else if (range === 'year') {
      start = new Date(y + shift, 0, 1); end = new Date(y + shift + 1, 0, 1);
      label = String(start.getFullYear());
      unit = 'Monat';
      for (let i = 0; i < 12; i++) buckets.push({ s: +new Date(start.getFullYear(), i, 1), e: +new Date(start.getFullYear(), i + 1, 1), l: MON[i] });
    } else { // gesamt
      const first = tx.rows.length ? new Date(tx.rows[tx.rows.length - 1][0]) : now;
      start = new Date(first.getFullYear(), first.getMonth(), 1); end = new Date(y, m + 1, 1);
      label = `Seit ${dmy(first)}${first.getFullYear()}`;
      unit = 'Monat';
      for (let s = new Date(start); s < end; s = new Date(s.getFullYear(), s.getMonth() + 1, 1))
        buckets.push({ s: +s, e: +new Date(s.getFullYear(), s.getMonth() + 1, 1), l: `${MON[s.getMonth()]} ${String(s.getFullYear()).slice(2)}` });
    }
    return { start: +start, end: +end, label, unit, buckets };
  }

  const MISSION_RE = /^Einsatz (.+?) erfolgreich abgeschlossen/;
  function expenseGroup(text) {
    if (/^Fahrzeug/i.test(text)) return 'Fahrzeuge';
    if (/^Gebäude|Ausbau|Erweiterung/i.test(text)) return 'Gebäude & Ausbauten';
    if (/Stellplatz/i.test(text)) return 'Stellplätze';
    if (/Lehrgang|Ausbildung/i.test(text)) return 'Lehrgänge';
    if (/Personal|Werb/i.test(text)) return 'Personal';
    return 'Sonstiges';
  }

  function renderStats(body, h2, p) {
    h2.textContent = 'Statistik';
    p.textContent = 'Deine Einnahmen und Einsätze – direkt aus dem Münzverlauf des Spiels.';

    // automatisch aktualisieren (höchstens einmal pro Minute)
    if (!txLoading && Date.now() - txLastAttempt > 60000) loadTx();

    const RANGES = [['day', 'Tag'], ['week', 'Woche'], ['month', 'Monat'], ['year', 'Jahr'], ['all', 'Gesamt']];
    const per = statPeriod(statRange, statShift);
    const rows = tx.rows.filter(r => r[0] >= per.start && r[0] < per.end);
    const income = rows.filter(r => r[1] > 0), expenses = rows.filter(r => r[1] < 0);
    const missions = income.filter(r => MISSION_RE.test(r[2]));
    const earned = income.reduce((s, r) => s + r[1], 0);
    const spent = Math.abs(expenses.reduce((s, r) => s + r[1], 0)); // abs: sonst "-0" ohne Ausgaben
    const missionSum = missions.reduce((s, r) => s + r[1], 0);

    const bars = per.buckets.map(b => {
      const inB = income.filter(r => r[0] >= b.s && r[0] < b.e);
      return { ...b, v: inB.reduce((s, r) => s + r[1], 0), n: inB.filter(r => MISSION_RE.test(r[2])).length };
    });
    const max = Math.max(1, ...bars.map(b => b.v));
    const best = bars.reduce((a, b) => (b.v > a.v ? b : a), { v: 0 });
    const step = bars.length > 16 ? Math.ceil(bars.length / 12) : 1;
    const nowTs = Date.now();

    const types = {};
    missions.forEach(r => { const n = r[2].match(MISSION_RE)[1]; (types[n] ||= { n: 0, v: 0 }); types[n].n++; types[n].v += r[1]; });
    const topTypes = Object.entries(types).sort((a, b) => b[1].n - a[1].n || b[1].v - a[1].v).slice(0, 6);
    const groups = {};
    expenses.forEach(r => { const g = expenseGroup(r[2]); (groups[g] ||= { n: 0, v: 0 }); groups[g].n++; groups[g].v -= r[1]; });
    const topGroups = Object.entries(groups).sort((a, b) => b[1].v - a[1].v);

    // Einsätze nach Uhrzeit (Zeitpunkt des Abschlusses laut Münzverlauf)
    const hours = Array(24).fill(0);
    missions.forEach(r => { hours[new Date(r[0]).getHours()]++; });
    const hMax = Math.max(1, ...hours);
    const peak = hours.indexOf(Math.max(...hours));
    const nowHour = statRange === 'day' && statShift === 0 ? new Date().getHours() : -1;
    const hoursCard = `
      <div class="rh-st-card">
        <h4>Einsätze nach Uhrzeit <small class="rh-st-sub">abgeschlossen${missions.length ? ` · am meisten ${peak}–${peak + 1} Uhr` : ''}</small></h4>
        <div class="rh-st-chart rh-st-chart-sm">
          ${hours.map((n, h) => `
            <div class="rh-st-bar${n ? '' : ' rh-zero'}${h === nowHour ? ' rh-now' : ''}" title="${h}–${h + 1} Uhr: ${n} ${n === 1 ? 'Einsatz' : 'Einsätze'}">
              <i style="height:${Math.max(2, (n / hMax) * 100)}%"></i>
              <span>${h % 3 === 0 ? h : '&nbsp;'}</span>
            </div>`).join('')}
        </div>
      </div>`;

    const first = tx.rows.length ? new Date(tx.rows[tx.rows.length - 1][0]) : null;
    const status = txProgress || txError || (tx.updated
      ? `Stand ${new Date(tx.updated).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} · ${nf(tx.rows.length)} Buchungen${first ? ` seit ${dmy(first)}${first.getFullYear()}` : ''}`
      : 'Noch nicht geladen');

    const list = (items, empty, cls) => items.length ? items.map(([name, d]) => `
        <div class="rh-st-li"><span class="rh-st-name" title="${esc(name)}">${esc(name)}</span>
          <span class="rh-st-n">${d.n}×</span><b class="${cls}">${cls === 'rh-neg' ? '−' : '+'}${nf(d.v)}</b></div>`).join('')
      : `<div class="rh-st-empty">${empty}</div>`;

    body.innerHTML = `
      <div class="rh-st-top">
        <div class="rh-st-tabs">${RANGES.map(([k, l]) => `<span class="rh-cc-chip${statRange === k ? ' rh-act' : ''}" data-range="${k}">${l}</span>`).join('')}</div>
        <div class="rh-st-period">
          ${statRange !== 'all' ? `<button class="rh-st-arrow" data-shift="-1" title="Zurück">‹</button>` : ''}
          <b>${per.label}</b>
          ${statRange !== 'all' ? `<button class="rh-st-arrow" data-shift="1" title="Weiter" ${statShift >= 0 ? 'disabled' : ''}>›</button>` : ''}
        </div>
      </div>

      ${!tx.rows.length && txLoading ? `<div class="rh-st-loading">${txProgress || 'Lade Münzverlauf …'}<br><small>Beim ersten Mal wird der gesamte Verlauf geladen, danach nur noch Neues.</small></div>` : `
      <div class="rh-st-kpis">
        <div class="rh-st-kpi"><small>Verdient</small><b class="rh-pos">+${nf(earned)}</b><em>davon Einsätze: ${nf(missionSum)}</em></div>
        <div class="rh-st-kpi"><small>Ausgegeben</small><b class="${spent ? 'rh-neg' : ''}">${spent ? '−' : ''}${nf(spent)}</b><em>Bilanz: <span class="${earned - spent >= 0 ? 'rh-pos' : 'rh-neg'}">${earned - spent >= 0 ? '+' : '−'}${nf(Math.abs(earned - spent))}</span></em></div>
        <div class="rh-st-kpi"><small>Einsätze abgeschlossen</small><b>${nf(missions.length)}</b><em>${best.v ? `Bester ${per.unit}: ${best.l} (+${nf(best.v)})` : '&nbsp;'}</em></div>
        <div class="rh-st-kpi"><small>Ø pro Einsatz</small><b>${missions.length ? nf(Math.round(missionSum / missions.length)) : '–'}</b><em>Münzen</em></div>
      </div>

      <div class="rh-st-card">
        <h4>Verdienst pro ${per.unit}</h4>
        <div class="rh-st-chart">
          ${bars.map((b, i) => `
            <div class="rh-st-bar${b.v ? '' : ' rh-zero'}${nowTs >= b.s && nowTs < b.e ? ' rh-now' : ''}" title="${b.l}: +${nf(b.v)} Münzen · ${b.n} Einsätze">
              <i style="height:${Math.max(2, (b.v / max) * 100)}%"></i>
              <span>${i % step === 0 ? b.l : '&nbsp;'}</span>
            </div>`).join('')}
        </div>
      </div>

      ${hoursCard}

      <div class="rh-st-cols">
        <div class="rh-st-card"><h4>Häufigste Einsätze</h4>${list(topTypes, 'Keine Einsätze in diesem Zeitraum', 'rh-pos')}</div>
        <div class="rh-st-card"><h4>Ausgaben</h4>${list(topGroups, 'Keine Ausgaben in diesem Zeitraum', 'rh-neg')}</div>
      </div>

      ${utilCard(per)}`}

      <div class="rh-st-foot"><span>${status}</span>
        <button class="rh-btn" data-act="txReload" ${txLoading ? 'disabled' : ''}>${txLoading ? 'Lädt …' : 'Aktualisieren'}</button></div>`;
  }

  // =====================================================================
  // Realbau: Soll/Ist-Abgleich pro Wache
  // =====================================================================
  let realbau = readJSON(RB_KEY, {});
  delete realbau.undefined; // Rest eines früheren Fehlers
  let rbNames = readJSON(RBN_KEY, {});
  let rbOrder = readJSON(RBO_KEY, {});
  let rbPlanned = readJSON(RBP_KEY, []);
  const saveRealbau = () => {
    localStorage.setItem(RB_KEY, JSON.stringify(realbau));
    localStorage.setItem(RBN_KEY, JSON.stringify(rbNames));
    localStorage.setItem(RBO_KEY, JSON.stringify(rbOrder));
    localStorage.setItem(RBP_KEY, JSON.stringify(rbPlanned));
  };
  // Typ ans Ende der Reihenfolge setzen (neu aufgenommen) bzw. entfernen (Soll auf 0)
  const orderAdd = (b, v) => { const o = (rbOrder[b] ||= []); if (!o.includes(String(v))) o.push(String(v)); };
  const orderDel = (b, v) => { if (rbOrder[b]) rbOrder[b] = rbOrder[b].filter(x => x !== String(v)); };
  let rbBuildings = null, rbVehicles = null, rbLoading = null, rbError = '', rbLoaded = 0;
  const rbCatalog = {};      // Gebäudetyp -> [{ id, name, task, coins }]
  const rbOpen = new Set();  // aufgeklappte Wachen
  let rbAutoOpened = false;  // wurde schon einmal automatisch aufgeklappt?
  let rbTypes = new Map();   // Gebäudetyp -> { buildingName, defaultMuenzen, maxLevel, buildingCategory }
  let rbForm = false;        // Formular "Wache vormerken" offen?

  // Fahrzeugkatalog aus dem Shop der Wache (nur lesen), je Gebäudetyp einen Tag zwischengespeichert
  const loadShop = (building, force) => shopCatalog(building.userBuildingID, building.buildingType, force);

  function loadRealbau(force) {
    if (rbLoading) return rbLoading;
    rbError = '';
    rbLoading = (async () => {
      const [buildings, vehicles, types] = await Promise.all([
        fetch('/api/userBuildings').then(r => r.json()),
        fetch('/api/userVehicles').then(r => r.json()),
        fetch('/api/buildings').then(r => r.json()).catch(() => []),
      ]);
      rbBuildings = buildings;
      rbVehicles = vehicles;
      rbTypes = new Map(types.map(t => [t.buildingID, t]));
      try {
        const prices = await buildingShopPrices();
        rbTypes.forEach((t, id) => { if (prices[id]) t.shopMuenzen = prices[id]; });
      } catch (e) { /* dann Grundpreis */ }
      localStorage.setItem('resiHelfer.buildingNames',
        JSON.stringify(Object.fromEntries([...rbTypes].map(([id, t]) => [id, t.buildingName]))));
      const learned = readJSON(SLOT_KEY, {});
      for (const b of buildings) {
        if (learned[b.buildingType] && !force) continue;
        if (rbTypes.get(b.buildingType)?.buildingCategory !== 'department') continue;
        try {
          const doc = new DOMParser().parseFromString(await fetch('department/' + b.userBuildingID).then(r => r.text()), 'text/html');
          learnSlotBase(b.buildingType, b.level, readCapacity(doc.body));
          learned[b.buildingType] = true;
        } catch (e) { /* dann Erfahrungswert */ }
      }
      for (const b of buildings) {
        if (rbCatalog[b.buildingType] && !force) continue;
        try { rbCatalog[b.buildingType] = await loadShop(b, force); } catch (e) { rbCatalog[b.buildingType] = []; }
      }
      // vorgemerkte Wachen eines Typs, den du (noch) nicht besitzt: Katalog aus dem Zwischenspeicher, falls vorhanden
      for (const p of rbPlanned) rbCatalog[p.buildingType] ||= readJSON('resiHelfer.shop.' + p.buildingType, null)?.list || [];
      rbLoaded = Date.now();
    })()
      .catch(e => { rbError = 'Wachen und Fahrzeuge konnten nicht geladen werden.'; console.warn('[ReSi-Helfer]', e); })
      .finally(() => { rbLoading = null; if ((ccPage === 'realbau' || ccPage === 'planner') && document.getElementById('rh-cc')) renderCenter(); });
    return rbLoading;
  }

  // Ist-Bestand einer Wache: Fahrzeugtyp -> Anzahl
  function rbIst(buildingId) {
    const m = new Map();
    (rbVehicles || []).forEach(v => { if (String(v.userBuildingID) === String(buildingId)) m.set(v.vehicleID, (m.get(v.vehicleID) || 0) + 1); });
    return m;
  }
  // Auswertung einer Wache (gebaut oder vorgemerkt)
  function rbStation(b) {
    const isNew = !!b.planned;
    const cat = rbCatalog[b.buildingType] || [];
    const byId = new Map(cat.map(v => [v.id, v]));
    const soll = realbau[b.userBuildingID] || {};
    const ist = isNew ? new Map() : rbIst(b.userBuildingID);
    const names = rbNames[b.userBuildingID] || {};
    // Funkrufnamen der vorhandenen Fahrzeuge dieser Wache – vorgemerkte Namen, die es schon gibt, gelten als erledigt
    const stationVehicles = isNew ? [] : (rbVehicles || []).filter(v => String(v.userBuildingID) === String(b.userBuildingID));
    const existing = new Set(stationVehicles.map(v => normCall(v.userVehicleName)));
    const ids = [...new Set([...Object.keys(soll).map(Number), ...ist.keys()])];
    const rows = sortRealbauRows(ids.map(id => {
      const s = +soll[id] || 0, i = ist.get(id) || 0, v = byId.get(id) || { id, name: `Typ ${id}`, task: '', coins: 0 };
      const calls = Array.from({ length: s }, (_, k) => {
        const n = (names[id] || [])[k] || '';
        return { n, here: !!n && existing.has(normCall(n)) };
      });
      const sortName = rowSortName((names[id] || []).slice(0, s),
        stationVehicles.filter(x => x.vehicleID === id).map(x => x.userVehicleName));
      return { ...v, id, s, i, calls, sortName, missing: Math.max(0, s - i), extra: s ? Math.max(0, i - s) : 0 };
    }), rbOrder[b.userBuildingID]);
    const sollSum = rows.reduce((t, r) => t + r.s, 0);
    const done = rows.reduce((t, r) => t + Math.min(r.s, r.i), 0);
    const missingSum = rows.reduce((t, r) => t + r.missing, 0);
    const vehCost = rows.reduce((t, r) => t + r.missing * r.coins, 0);
    // Ausbau: alle Fahrzeuge nach dem Kauf brauchen einen Stellplatz (neue Wachen starten auf Stufe 1)
    const type = rbTypes.get(+b.buildingType);
    const exp = expansion(isNew ? 1 : b.level, stationVehicles.length + missingSum, type?.maxLevel, slotBase(b.buildingType));
    const buildCost = isNew ? (type?.shopMuenzen || type?.defaultMuenzen || 0) : 0;
    return {
      cat, rows, sollSum, done, isNew, type, exp, vehCost, buildCost,
      cost: vehCost + exp.cost + buildCost, planned: sollSum > 0,
    };
  }

  // vorgemerkte Wachen als "Gebäude" darstellen, damit sie wie echte Wachen behandelt werden
  const plannedAsBuildings = () => rbPlanned.map(p => ({
    userBuildingID: p.id, userBuildingName: p.name, buildingType: +p.buildingType, level: 1, planned: true, note: p.note || '',
    assignedControlCenterID: p.cc || null,
  }));

  const ORG_COLORS = { 1: '#DB1111', 2: '#F36F22', 3: '#2980b9', 4: '#636e72' }; // wie die Wachenliste des Spiels

  // ---------- Leitstellen: dieselbe Unterordnung wie im Spiel ----------
  const CC_TYPE = 8; // Gebäudetyp "Leitstelle"
  const controlCenters = () => (rbBuildings || []).filter(b => b.buildingType === CC_TYPE)
    .sort((a, b) => a.userBuildingName.localeCompare(b.userBuildingName, 'de'));
  // übergeordnete Leitstelle eines Gebäudes (nur wenn es sie noch gibt)
  const parentCc = (b, ccs) => ccs.find(c => c.userBuildingID === +b.assignedControlCenterID && c.userBuildingID !== b.userBuildingID);

  // Baut aus den Wachen den Baum: Leitstelle > untergeordnete Leitstellen > Wachen; ohne Leitstelle steht unten
  function stationTree(stations, stationHtml) {
    const ccs = controlCenters(), seen = new Set();
    const collapsed = new Set(settings.rbCollapsed);
    const under = id => stations.filter(s => parentCc(s.b, ccs)?.userBuildingID === id);
    const subs = id => ccs.filter(c => parentCc(c, ccs)?.userBuildingID === id);
    // alle Wachen unterhalb einer Leitstelle, auch die der Unter-Leitstellen (für die Summen im Kopf)
    const below = (id, path = new Set()) => path.has(id) ? [] :
      under(id).concat(...subs(id).map(c => below(c.userBuildingID, new Set(path).add(id))));
    const node = c => {
      const id = c.userBuildingID;
      if (seen.has(id)) return ''; // Schutz gegen Zuordnungen im Kreis
      seen.add(id);
      const all = below(id);
      const open = !collapsed.has(String(id));
      const soll = all.reduce((t, s) => t + s.r.sollSum, 0);
      const done = all.reduce((t, s) => t + s.r.done, 0);
      const cost = all.reduce((t, s) => t + (s.r.planned || s.r.isNew ? s.r.cost : 0), 0);
      const inner = subs(id).map(node).join('') + under(id).map(stationHtml).join('');
      return `
        <div class="rh-rb-cc${open ? ' rh-open' : ''}">
          <div class="rh-rb-cchead" data-rb-toggle="cc:${id}" title="${open ? 'Zuklappen' : 'Aufklappen'}">
            <span class="rh-caret">▾</span>
            <b>${esc(c.userBuildingName)}</b>
            ${mapPin(c.location)}
            <span class="rh-rb-prog">${all.length} ${all.length === 1 ? 'Wache' : 'Wachen'}${soll ? ` · ${done} / ${soll}` : ''}</span>
            ${cost ? `<span class="rh-rb-headcost">${nf(cost)} Münzen</span>` : ''}
          </div>
          ${open ? `<div class="rh-rb-ccbody">${inner || '<div class="rh-st-empty">Keine Wachen mit Fahrzeugen zugeordnet.</div>'}</div>` : ''}
        </div>`;
    };
    const roots = ccs.filter(c => !parentCc(c, ccs));
    const html = roots.map(node).join('');
    const free = stations.filter(s => !parentCc(s.b, ccs));
    return html + (html && free.length ? '<div class="rh-rb-free">Ohne Leitstelle</div>' : '') + free.map(stationHtml).join('');
  }

  // Alle Leitstellen über einem Gebäude aufklappen (beim Sprung direkt zu einer Wache)
  function expandParents(buildingId) {
    const ccs = controlCenters();
    let b = [...(rbBuildings || []), ...plannedAsBuildings()].find(x => String(x.userBuildingID) === String(buildingId));
    const open = new Set();
    while (b && (b = parentCc(b, ccs)) && !open.has(String(b.userBuildingID))) open.add(String(b.userBuildingID));
    if (settings.rbCollapsed.some(id => open.has(id))) { settings.rbCollapsed = settings.rbCollapsed.filter(id => !open.has(id)); saveSettings(); }
  }

  function renderRealbau(body, h2, p) {
    h2.textContent = 'Realbau';
    p.textContent = 'Soll/Ist pro Wache: Trag ein, welche echten Fahrzeuge an der Wache stehen – das Skript zeigt, was noch fehlt und was es kostet.';
    if (!rbLoading && Date.now() - rbLoaded > 60000) loadRealbau();
    if (!rbBuildings) {
      body.innerHTML = `<div class="rh-st-loading">${rbError || 'Lade Wachen, Fahrzeuge und Fahrzeugkatalog …'}</div>`;
      return;
    }
    const stations = [
      ...rbBuildings.filter(b => (rbCatalog[b.buildingType] || []).length), // nur Gebäude mit Fahrzeugen
      ...plannedAsBuildings(),
    ].map(b => ({ b, r: rbStation(b) }));
    // nur beim ersten Anzeigen alle aufklappen (bei wenigen Wachen) – danach entscheidet allein der Nutzer
    if (!rbAutoOpened) {
      rbAutoOpened = true;
      if (stations.length <= 3 && !rbOpen.size) stations.forEach(s => rbOpen.add(String(s.b.userBuildingID)));
    }

    const withSoll = stations.filter(s => s.r.planned || s.r.isNew);
    const sollAll = withSoll.reduce((t, s) => t + s.r.sollSum, 0);
    const doneAll = withSoll.reduce((t, s) => t + s.r.done, 0);
    const costAll = withSoll.reduce((t, s) => t + s.r.cost, 0);
    const expAll = withSoll.reduce((t, s) => t + s.r.exp.cost, 0);
    const buildAll = withSoll.reduce((t, s) => t + s.r.buildCost, 0);
    const complete = withSoll.filter(s => !s.r.isNew && s.r.done >= s.r.sollSum).length;
    const newCount = stations.filter(s => s.r.isNew).length;
    const deptTypes = [...rbTypes.values()].filter(t => t.buildingCategory === 'department');

    const rowHtml = (b, r) => {
      let state;
      if (!r.s) state = `<span class="rh-rb-chip rh-rb-gray" title="Steht im Spiel, ist aber nicht im Soll">nicht im Soll</span>`;
      else if (r.missing) state = `<span class="rh-rb-chip rh-rb-red">fehlt ${r.missing}</span>`;
      else state = `<span class="rh-rb-chip rh-rb-green">✓${r.extra ? ` +${r.extra}` : ''}</span>`;
      return `
        <div class="rh-rb-row">
          <div class="rh-rb-name"><b>${esc(r.name)}</b><small>${esc(r.task)}</small></div>
          <div class="rh-rb-count" title="Ist / Soll">${r.i} / ${r.s}</div>
          <div class="rh-rb-step">
            <button data-rb-act="dec" data-b="${b.userBuildingID}" data-v="${r.id}" title="Soll verringern" ${r.s ? '' : 'disabled'}>−</button>
            <button data-rb-act="inc" data-b="${b.userBuildingID}" data-v="${r.id}" title="Soll erhöhen">+</button>
          </div>
          <div class="rh-rb-state">${state}</div>
          <div class="rh-rb-cost">${r.missing && r.coins ? `${nf(r.missing * r.coins)}` : ''}</div>
        </div>
        ${r.s ? `
        <div class="rh-rb-calls" title="Funkrufnamen vormerken (optional). ✓ = an dieser Wache gibt es schon ein Fahrzeug mit diesem Namen">
          ${r.calls.map((c, k) => `
            <label class="rh-rb-call${c.here ? ' rh-here' : ''}">
              <span>${c.here ? '✓' : k + 1}</span>
              <input type="text" value="${esc(c.n)}" placeholder="Funkrufname ${k + 1}"
                data-rbn-b="${b.userBuildingID}" data-rbn-v="${r.id}" data-rbn-i="${k}">
            </label>`).join('')}
        </div>` : ''}`;
    };

    // Kostenzeile: Fahrzeuge · Ausbau · Neubau = Summe
    const costLine = r => {
      const parts = [];
      if (r.vehCost) parts.push(`Fahrzeuge <b>${nf(r.vehCost)}</b>`);
      if (r.exp.cost) parts.push(`Ausbau ${r.exp.slots} ${r.exp.slots === 1 ? 'Stellplatz' : 'Stellplätze'} <b>${nf(r.exp.cost)}</b>`);
      if (r.buildCost) parts.push(`Neubau ${esc(r.type?.buildingName || 'Wache')} <b>${nf(r.buildCost)}</b>`);
      const warn = r.exp.blocked ? ` · <span class="rh-neg">⚠ ${r.exp.blocked} Fahrzeug(e) passen selbst auf Höchststufe nicht</span>` : '';
      return parts.length ? `<div class="rh-rb-costs">${parts.join(' · ')}${parts.length > 1 ? ` = <b>${nf(r.cost)}</b> Münzen` : ' Münzen'}${warn}</div>` : '';
    };

    const form = rbForm ? `
      <div class="rh-rb-form">
        <b>Neue Wache vormerken</b>
        <input type="text" id="rh-rbp-name" placeholder="Name, z. B. FF Oerlenbach" maxlength="80">
        <select id="rh-rbp-type">${deptTypes.map(t => `<option value="${t.buildingID}">${esc(t.buildingName)} (${nf(t.shopMuenzen || t.defaultMuenzen)})</option>`).join('')}</select>
        <select id="rh-rbp-cc" title="Leitstelle, der die Wache untergeordnet wird"><option value="">Ohne Leitstelle</option>${
          controlCenters().map(c => `<option value="${c.userBuildingID}">${esc(c.userBuildingName)}</option>`).join('')}</select>
        <input type="text" id="rh-rbp-note" placeholder="Notiz / Adresse (optional)" maxlength="200">
        <div class="rh-cc-btns">
          <button class="rh-btn rh-pos-btn" data-rb-act="planSave">Vormerken</button>
          <button class="rh-btn" data-rb-act="planForm">Abbrechen</button>
        </div>
      </div>` : '';

    body.innerHTML = `
      <div class="rh-st-kpis">
        <div class="rh-st-kpi"><small>Fahrzeuge laut Soll</small><b>${doneAll} / ${sollAll}</b><em>${sollAll ? Math.round(doneAll / sollAll * 100) + ' % erreicht' : 'Noch kein Soll eingetragen'}</em></div>
        <div class="rh-st-kpi"><small>Fehlen noch</small><b class="${sollAll - doneAll ? 'rh-neg' : 'rh-pos'}">${sollAll - doneAll}</b><em>Fahrzeuge</em></div>
        <div class="rh-st-kpi"><small>Kosten für den Rest</small><b>${nf(costAll)}</b><em>${expAll || buildAll ? `inkl. Ausbau ${nf(expAll)}${buildAll ? ` · Neubau ${nf(buildAll)}` : ''}` : 'Münzen (Shop-Preise)'}</em></div>
        <div class="rh-st-kpi"><small>Wachen komplett</small><b>${complete} / ${withSoll.length - newCount}</b><em>${newCount ? `+ ${newCount} vorgemerkt` : stations.length - withSoll.length ? `${stations.length - withSoll.length} ohne Soll` : '&nbsp;'}</em></div>
      </div>
      <div class="rh-rb-toolbar">
        <button class="rh-btn" data-rb-act="planForm">${rbForm ? '× Abbrechen' : '+ Wache vormerken'}</button>
      </div>
      ${form}
      ${stationTree(stations, ({ b, r }) => {
        const open = rbOpen.has(String(b.userBuildingID));
        const pct = r.sollSum ? Math.round(r.done / r.sollSum * 100) : 0;
        const options = r.cat.slice().sort((x, y) => x.name.localeCompare(y.name, 'de'))
          .map(v => `<option value="${v.id}">${esc(v.name)}${v.task ? ' – ' + esc(v.task) : ''}${v.coins ? ` (${nf(v.coins)})` : ''}</option>`).join('');
        const sameType = rbBuildings.filter(x => x.buildingType === b.buildingType);
        return `
        <div class="rh-rb-st${open ? ' rh-open' : ''}${r.isNew ? ' rh-rb-newst' : ''}">
          <div class="rh-rb-head" data-rb-toggle="${b.userBuildingID}" style="--org:${ORG_COLORS[r.type?.organisationID] || '#DB1111'}">
            <b>${esc(b.userBuildingName)}</b>
            ${mapPin(b.location)}
            ${r.isNew ? `<span class="rh-rb-tag" title="Noch nicht gebaut">vorgemerkt · ${esc(r.type?.buildingName || '')}</span>` : ''}
            <span class="rh-rb-prog">${r.planned ? `${r.done} / ${r.sollSum}` : 'kein Soll'}</span>
            <span class="rh-rb-bar"><i style="width:${pct}%"></i></span>
            ${r.cost ? `<span class="rh-rb-headcost">${nf(r.cost)} Münzen</span>` : ''}
            <span class="rh-caret">▾</span>
          </div>
          ${open ? `
          <div class="rh-rb-body">
            ${r.isNew && b.note ? `<div class="rh-rb-note">📍 ${esc(b.note)}</div>` : ''}
            ${costLine(r)}
            ${r.rows.length ? `
              <div class="rh-rb-row rh-rb-th"><div>Fahrzeug</div><div>Ist / Soll</div><div>Soll</div><div>Status</div><div>Kosten</div></div>
              ${r.rows.map(row => rowHtml(b, row)).join('')}` : `<div class="rh-st-empty">${r.cat.length ? 'Noch keine Fahrzeuge – füg unten welche hinzu.'
                : `Die Fahrzeugliste für „${esc(r.type?.buildingName || 'diesen Typ')}“ ist erst verfügbar, wenn du eine solche Wache besitzt.`}</div>`}
            <div class="rh-rb-add">
              ${r.cat.length ? `<select data-rb-sel="${b.userBuildingID}">${options}</select>
                <button class="rh-btn" data-rb-act="add" data-b="${b.userBuildingID}">+ Ins Soll</button>` : ''}
              ${r.isNew ? `
                <button class="rh-btn" data-rb-act="planRename" data-b="${b.userBuildingID}">Umbenennen / Notiz</button>
                <select data-rbp-cc="${b.userBuildingID}" title="Leitstelle zuordnen"><option value="">Ohne Leitstelle</option>${controlCenters().map(c =>
                  `<option value="${c.userBuildingID}"${c.userBuildingID === +b.assignedControlCenterID ? ' selected' : ''}>${esc(c.userBuildingName)}</option>`).join('')}</select>
                ${sameType.length ? `<select data-rb-link="${b.userBuildingID}" title="Wurde die Wache gebaut? Dann hier die echte Wache wählen">
                    ${sameType.map(x => `<option value="${x.userBuildingID}">${esc(x.userBuildingName)}</option>`).join('')}</select>
                  <button class="rh-btn" data-rb-act="planLink" data-b="${b.userBuildingID}" title="Soll und Funkrufnamen auf die gebaute Wache übertragen">Ist gebaut → übernehmen</button>` : ''}
                <button class="rh-btn rh-danger" data-rb-act="planDel" data-b="${b.userBuildingID}">Vormerkung löschen</button>`
              : `<button class="rh-btn" data-rb-act="fromIst" data-b="${b.userBuildingID}" title="Setzt das Soll auf den aktuellen Bestand im Spiel">Ist übernehmen</button>
                ${r.planned ? `<button class="rh-btn rh-danger" data-rb-act="clear" data-b="${b.userBuildingID}">Soll leeren</button>` : ''}`}
            </div>
          </div>` : ''}
        </div>`;
      }) || '<div class="rh-st-empty">Keine Wachen mit Fahrzeugen gefunden.</div>'}
      <div class="rh-st-foot"><span>${rbError || `Stand ${new Date(rbLoaded).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} · Fahrzeugpreise aus dem Shop · Ausbau geschätzt (Start-Stellplätze je Wachentyp, Stufe 1–3: 5.000, 4–6: 10.000 … je Stellplatz)`}</span>
        <button class="rh-btn" data-rb-act="reload" ${rbLoading ? 'disabled' : ''}>${rbLoading ? 'Lädt …' : 'Aktualisieren'}</button></div>`;
    if (rbForm) document.getElementById('rh-rbp-name')?.focus();
  }

  // Aus dem Wachenfenster aufrufbar: Kontrollzentrum › Realbau mit dieser Wache öffnen
  window.__rhOpenRealbau = buildingId => {
    rbOpen.clear();
    rbOpen.add(String(buildingId));
    rbAutoOpened = true;
    expandParents(buildingId);
    openCenter('realbau');
  };
  // Wurde das Soll in einem anderen Fenster geändert, neu einlesen
  window.addEventListener('storage', e => {
    if (e.key === RB_KEY) realbau = readJSON(RB_KEY, {});
    if (e.key === RBN_KEY) rbNames = readJSON(RBN_KEY, {});
    if (e.key === RBO_KEY) rbOrder = readJSON(RBO_KEY, {});
    if (e.key === RBP_KEY) rbPlanned = readJSON(RBP_KEY, []);
  });

  // Soll, Funkrufnamen und Reihenfolge einer Wache (auch vorgemerkt) entfernen
  const dropStationData = id => { delete realbau[id]; delete rbNames[id]; delete rbOrder[id]; };

  function onRealbauClick(el) {
    const tog = el.dataset.rbToggle;
    if (tog?.startsWith('cc:')) {
      const id = tog.slice(3);
      settings.rbCollapsed = settings.rbCollapsed.includes(id) ? settings.rbCollapsed.filter(x => x !== id) : [...settings.rbCollapsed, id];
      saveSettings();
      return renderCenter();
    }
    if (tog) { rbOpen.has(tog) ? rbOpen.delete(tog) : rbOpen.add(tog); return renderCenter(); }
    const act = el.dataset.rbAct, b = el.dataset.b, v = el.dataset.v;
    const q = sel => document.querySelector('#rh-cc ' + sel);

    // ---- vorgemerkte Wachen ----
    if (act === 'planForm') { rbForm = !rbForm; return renderCenter(); }
    if (act === 'planSave') {
      const name = q('#rh-rbp-name')?.value.trim();
      if (!name) { q('#rh-rbp-name')?.focus(); return; }
      const id = 'p' + Date.now().toString(36);
      rbPlanned.push({ id, name, buildingType: +q('#rh-rbp-type')?.value || 1, note: q('#rh-rbp-note')?.value.trim() || '', cc: +q('#rh-rbp-cc')?.value || null });
      rbForm = false;
      rbOpen.add(id);
      rbCatalog[rbPlanned[rbPlanned.length - 1].buildingType] ||= readJSON('resiHelfer.shop.' + rbPlanned[rbPlanned.length - 1].buildingType, null)?.list || [];
      saveRealbau();
      return renderCenter();
    }
    if (act === 'planRename') {
      const p = rbPlanned.find(x => x.id === b);
      if (!p) return;
      const name = prompt('Name der vorgemerkten Wache:', p.name);
      if (name === null) return;
      const note = prompt('Notiz / Adresse (optional):', p.note || '');
      if (name.trim()) p.name = name.trim();
      if (note !== null) p.note = note.trim();
      saveRealbau();
      return renderCenter();
    }
    if (act === 'planDel') {
      const p = rbPlanned.find(x => x.id === b);
      if (!p || !confirm(`Vorgemerkte Wache „${p.name}“ samt Soll löschen?`)) return;
      rbPlanned = rbPlanned.filter(x => x.id !== b);
      dropStationData(b);
      rbOpen.delete(b);
      saveRealbau();
      return renderCenter();
    }
    if (act === 'planLink') {
      const target = q(`[data-rb-link="${b}"]`)?.value;
      const p = rbPlanned.find(x => x.id === b);
      const real = rbBuildings.find(x => String(x.userBuildingID) === String(target));
      if (!p || !real) return;
      if (realbau[target] && Object.keys(realbau[target]).length
        && !confirm(`„${real.userBuildingName}“ hat schon ein Soll. Durch das Soll von „${p.name}“ ersetzen?`)) return;
      realbau[target] = realbau[b] || {};
      rbNames[target] = rbNames[b] || {};
      rbOrder[target] = rbOrder[b] || [];
      dropStationData(b);
      rbPlanned = rbPlanned.filter(x => x.id !== b);
      rbOpen.delete(b);
      rbOpen.add(String(target));
      saveRealbau();
      return renderCenter();
    }

    if (act === 'reload') { loadRealbau(true); return renderCenter(); }

    // ---- Soll bearbeiten ----
    const soll = (realbau[b] ||= {});
    if (act === 'inc') { if (!soll[v]) orderAdd(b, v); soll[v] = (+soll[v] || 0) + 1; }
    else if (act === 'dec') { soll[v] = Math.max(0, (+soll[v] || 0) - 1); if (!soll[v]) { delete soll[v]; orderDel(b, v); } }
    else if (act === 'add') {
      const id = q(`[data-rb-sel="${b}"]`)?.value;
      if (id) { if (!soll[id]) orderAdd(b, id); soll[id] = (+soll[id] || 0) + 1; }
    } else if (act === 'fromIst') {
      if (Object.keys(soll).length && !confirm('Das bisherige Soll dieser Wache durch den aktuellen Bestand ersetzen?')) return;
      realbau[b] = Object.fromEntries(rbIst(b));
      // Funkrufnamen der vorhandenen Fahrzeuge gleich mit übernehmen
      const byType = {};
      (rbVehicles || []).filter(x => String(x.userBuildingID) === String(b))
        .forEach(x => (byType[x.vehicleID] ||= []).push(x.userVehicleName));
      rbNames[b] = byType;
      rbOrder[b] = Object.keys(realbau[b]);
    } else if (act === 'clear') {
      if (!confirm('Soll dieser Wache wirklich leeren?')) return;
      dropStationData(b);
    }
    if (realbau[b] && !Object.keys(realbau[b]).length) delete realbau[b];
    saveRealbau();
    renderCenter();
  }

  // =====================================================================
  // Freischalt-Planer: Welche Einsätze schafft der Fuhrpark – und welcher Kauf aus dem Realbau bringt den nächsten?
  // =====================================================================
  let fpCats = null, fpTypes = null, fpLoading = null, fpError = '', fpMemo = null;
  let fpTab = 'missions', fpFilter = 'plan', fpSort = 'cheap', fpQuery = '', fpEvents = false, fpLimit = 40;

  function loadPlanner() {
    if (fpLoading) return;
    fpError = '';
    fpLoading = Promise.all([
      typeof vehicleCategories !== 'undefined' ? vehicleCategories : fetch('/api/vehicleCategories').then(r => r.json()),
      fetch('/api/missions').then(r => r.json()),
    ]).then(([cats, types]) => {
      if (cats?.status === 'error' || types?.status === 'error') throw new Error('keine Berechtigung');
      fpCats = cats;
      fpTypes = Object.values(types);
      fpMemo = null;
    }).catch(e => { fpError = 'Die Einsatzdaten konnten nicht geladen werden.'; console.warn('[ReSi-Helfer]', e); })
      .finally(() => { fpLoading = null; if (ccPage === 'planner' && document.getElementById('rh-cc')) renderCenter(); });
  }

  // Rechnet für eine Liste von Zielen [{ name, coins, need: [[kategorie, anzahl]] }], was zum Freischalten fehlt
  function fpAnalyse(targets) {
    const cats = fpCats;
    const idCache = {};
    const idsOf = key => (idCache[key] ||= categoryIds(cats, key));
    const owned = {};
    rbVehicles.forEach(v => { owned[v.vehicleID] = (owned[v.vehicleID] || 0) + 1; });

    // alle Wachen, gebaut und vorgemerkt, samt dem, was laut Soll noch fehlt
    const stations = [...rbBuildings.filter(b => (rbCatalog[b.buildingType] || []).length), ...plannedAsBuildings()].map(b => {
      const r = rbStation(b);
      const type = rbTypes.get(+b.buildingType);
      return {
        id: String(b.userBuildingID), loc: b.location, name: b.userBuildingName, isNew: r.isNew, level: b.level, cat: r.cat, rows: r.rows,
        have: r.isNew ? 0 : rbVehicles.filter(v => String(v.userBuildingID) === String(b.userBuildingID)).length,
        maxLevel: type?.maxLevel, base: slotBase(b.buildingType), build: r.buildCost,
      };
    });
    // jedes einzelne noch nicht gekaufte Fahrzeug aus dem Soll
    const pool = stations.flatMap(st => st.rows.flatMap(row =>
      Array.from({ length: row.missing }, () => ({ st, type: row.id, name: row.name, price: row.coins }))));

    const slotCost = (st, k) => expansion(st.level, st.have + k, st.maxLevel, st.base).cost - expansion(st.level, st.have, st.maxLevel, st.base).cost;
    // Zusatzkosten genau dieser Käufe: Fahrzeuge, fehlende Stellplätze und ggf. der Neubau – je Wache
    // base: was an diesen Wachen ohnehin schon gekauft wird – Stellplätze und Neubau zählen dann nur einmal
    const costOf = (units, base = []) => {
      const per = new Map();
      units.forEach(u => (per.get(u.st) || per.set(u.st, []).get(u.st)).push(u));
      const groups = [...per].map(([st, list]) => {
        const before = base.filter(u => u.st === st).length, after = before + list.length;
        const exp = expansion(st.level, st.have + after, st.maxLevel, st.base);
        const slots = slotCost(st, after) - slotCost(st, before);
        return { st, list, blocked: exp.blocked, slots, cost: list.reduce((t, u) => t + u.price, 0) + slots + (before ? 0 : st.build) };
      });
      return { groups, cost: groups.reduce((t, g) => t + g.cost, 0), blocked: groups.some(g => g.blocked) };
    };
    const unitRank = u => (u.st.isNew ? 2 : slotCost(u.st, 1) ? 1 : 0);
    const better = (a, b) => unitRank(a) - unitRank(b) || (a.price + slotCost(a.st, 1)) - (b.price + slotCost(b.st, 1));

    const countsWith = units => { const c = { ...owned }; units.forEach(u => { c[u.type] = (c[u.type] || 0) + 1; }); return c; };
    const lack = (need, units) => variantMissing(need, countsWith(units), cats);

    // kleinste Auswahl aus den geplanten Käufen, die den Einsatz möglich macht (Überflüssiges und Teures zuerst streichen)
    function fromPlan(need) {
      const total = need.reduce((t, [, n]) => t + n, 0);
      const useful = new Set([...need.flatMap(([c]) => [...idsOf(c)]), ...idsOf('wlf_fw')]);
      const taken = {};
      let units = pool.filter(u => useful.has(u.type)).sort(better).filter(u => (taken[u.type] = (taken[u.type] || 0) + 1) <= total);
      const missing = lack(need, units);
      for (const u of [...units].reverse()) {
        const rest = units.filter(x => x !== u);
        const after = lack(need, rest);
        if (JSON.stringify(after) === JSON.stringify(missing)) units = rest;
      }
      return { units, missing };
    }

    // Was im Soll nicht steht: die günstigste Kombination aus Fahrzeug und Wache vorschlagen
    function suggest(need, planned) {
      const extra = [];
      const cheapest = ids => {
        let best = null;
        for (const st of stations) {
          const k = planned.filter(u => u.st === st).length + extra.filter(u => u.st === st).length;
          if (expansion(st.level, st.have + k + 1, st.maxLevel, st.base).blocked) continue;
          for (const v of st.cat) {
            if (!ids.has(v.id)) continue;
            const cost = v.coins + slotCost(st, k + 1) - slotCost(st, k) + (k ? 0 : st.build);
            if (!best || cost < best.cost) best = { st, type: v.id, name: v.name, price: v.coins, cost };
          }
        }
        return best;
      };
      const sum = list => list.reduce((t, [, n]) => t + n, 0);
      let missing = lack(need, planned);
      const impossible = [];
      for (let i = 0; i < 80 && missing.length; i++) {
        const open = missing.find(([c]) => !impossible.includes(c));
        if (!open) break;
        const unit = cheapest(idsOf(open[0]));
        if (!unit) { impossible.push(open[0]); continue; }
        const mark = extra.length;
        extra.push(unit);
        let next = lack(need, [...planned, ...extra]);
        if (sum(next) >= sum(missing)) { // Abrollbehälter ohne freies Wechselladerfahrzeug
          const carrier = cheapest(idsOf('wlf_fw'));
          if (carrier) { extra.push(carrier); next = lack(need, [...planned, ...extra]); }
          if (sum(next) >= sum(missing)) { extra.length = mark; impossible.push(open[0]); continue; } // bringt nichts
        }
        missing = next;
      }
      return { units: extra, impossible: missing.map(([c]) => c) };
    }

    const results = targets.map(t => {
      const unknown = t.need.filter(([c]) => !cats[c]).map(([c]) => c);
      if (unknown.length) return { ...t, state: 'unknown', unknown, missing: [], plan: costOf([]), extra: costOf([]), cost: 0, stuck: true };
      const missing = lack(t.need, []);
      if (!missing.length) return { ...t, state: 'ok', missing, plan: costOf([]), extra: costOf([]), cost: 0 };
      const p = fromPlan(t.need);
      if (!p.missing.length) {
        const plan = costOf(p.units);
        return { ...t, state: 'plan', missing, units: p.units, plan, extra: costOf([]), cost: plan.cost, stuck: plan.blocked };
      }
      const s = suggest(t.need, p.units);
      const all = costOf([...p.units, ...s.units]);
      return { ...t, state: 'open', missing, plan: costOf(p.units), extra: costOf(s.units, p.units), impossible: s.impossible, cost: all.cost,
        stuck: s.impossible.length > 0 || all.blocked }; // selbst mit Zukäufen nicht machbar
    });

    // Nächste beste Schritte: Kaufpakete aus dem Realbau, gemessen an dem, was sie zusammen freischalten
    const ready = results.filter(r => r.state === 'plan');
    const bundles = new Map();
    ready.forEach(r => {
      const key = r.units.map(u => u.st.id + ':' + u.type).sort().join('|');
      if (!bundles.has(key)) bundles.set(key, r.units);
    });
    const steps = [...bundles.values()]
      .map(units => ({ units, ...costOf(units) }))
      .filter(s => !s.blocked)
      .sort((a, b) => a.cost - b.cost)
      .slice(0, 60)
      .map(s => {
        const unlocks = ready.filter(r => !lack(r.need, s.units).length);
        const value = unlocks.reduce((t, r) => t + r.coins, 0);
        return { ...s, unlocks, value, score: value / Math.max(1, s.cost) };
      })
      .sort((a, b) => b.score - a.score || a.cost - b.cost);
    // Pakete, die dieselben Einsätze freischalten, nur einmal (das günstigste) zeigen
    const seen = new Set();
    const best = steps.filter(s => {
      const key = s.unlocks.map(r => r.key).join();
      return !seen.has(key) && seen.add(key);
    }).slice(0, 3);
    return { results, steps: best };
  }

  // einmal je Datenstand rechnen, nicht bei jedem Neuzeichnen
  function fpData() {
    const stamp = [fpTab, fpEvents, rbLoaded, JSON.stringify(realbau), JSON.stringify(rbPlanned)].join('§');
    if (fpMemo?.stamp === stamp) return fpMemo;
    const targets = fpTab === 'variants'
      ? BRV_DATA.map((v, i) => ({ key: 'v' + i, name: v.name, coins: v.coins, need: v.need }))
      : fpTypes.filter(t => Object.keys(t.neededVehicles || {}).length && (fpEvents || t.event === undefined))
        .map((t, i) => ({ key: 'm' + i, name: t.name, coins: +(t.credits || t.maxCredits) || 0, max: +t.maxCredits || 0, need: Object.entries(t.neededVehicles), event: t.event !== undefined }));
    return (fpMemo = { stamp, ...fpAnalyse(targets) });
  }

  const fpCatName = c => esc(fpCats?.[c]?.readableShortName || fpCats?.[c]?.name || c);

  // ---------- Darstellung ----------
  const fpOpen = new Set(); // aufgeklappte Einsätze
  const FP_ICON = {
    reload: '<path d="M20 11a8 8 0 1 0-.6 4M20 4v7h-7"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    chevron: '<path d="M6 9l6 6 6-6"/>',
  };
  const fpIcon = k => `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${FP_ICON[k]}</svg>`;

  // Käufe nach Wache: eine Zeile je Wache mit Fahrzeugen und Zusatzkosten
  function fpBuys(cost) {
    return cost.groups.map(g => {
      const by = new Map();
      g.list.forEach(u => by.set(u.type, { name: u.name, n: (by.get(u.type)?.n || 0) + 1 }));
      const notes = [g.st.isNew ? 'Wache noch bauen' : '', g.slots ? `inkl. Ausbau ${nf(g.slots)}` : ''].filter(Boolean).join(' · ');
      return `<div class="rh-fp-buy">
        <div class="rh-fp-items">${[...by.values()].map(x => `<span><em>${x.n}×</em>${esc(x.name)}</span>`).join('')}</div>
        <b class="rh-fp-price">${nf(g.cost)}</b>
        <div class="rh-fp-where"><button type="button" data-fp-station="${esc(g.st.id)}" title="Wache im Realbau öffnen">${esc(g.st.name)} ›</button>
          ${mapPin(g.st.loc)}
          ${notes ? `<small>${notes}</small>` : ''}${g.blocked ? '<small class="rh-neg">kein Stellplatz frei</small>' : ''}</div>
      </div>`;
    }).join('');
  }

  const fpUnlockNames = (list, n) => `${list.slice(0, n).map(r => r.name).join(', ')}${list.length > n ? ` und ${list.length - n} weitere` : ''}`;

  // die Empfehlung groß, zwei Alternativen kleiner darunter
  function fpStepsHtml(steps) {
    if (!steps.length) return '';
    const card = (s, first) => `
      <div class="rh-fp-step${first ? ' rh-first' : ''}${s.groups.length === 1 ? ' rh-single' : ''}">
        <div class="rh-fp-step-head">
          <span class="rh-fp-badge">+${s.unlocks.length} ${s.unlocks.length === 1 ? 'Einsatz' : 'Einsätze'}</span>
          ${first ? '<span class="rh-fp-kicker">Empfehlung</span>' : ''}
          <span class="rh-fp-total"><b>${nf(s.cost)}</b> Münzen</span>
        </div>
        ${fpBuys(s)}
        <div class="rh-fp-unlocks" title="${esc(s.unlocks.map(r => r.name).join(', '))}">${esc(fpUnlockNames(s.unlocks, first ? 4 : 2))}</div>
      </div>`;
    return `
      <h4 class="rh-fp-h">Nächster Schritt<small>bester Verdienst pro investierter Münze</small></h4>
      ${card(steps[0], true)}
      ${steps.length > 1 ? `<div class="rh-fp-alts">${steps.slice(1).map(s => card(s)).join('')}</div>` : ''}`;
  }

  function fpRowHtml(r) {
    const open = fpOpen.has(r.key);
    const short = new Map(r.missing);
    const sub = r.state === 'ok' ? 'Alles vorhanden'
      : r.state === 'unknown' ? 'Nicht prüfbar'
      : `Fehlt: ${r.missing.map(([c, n]) => `${n}× ${fpCatName(c)}`).join(', ')}`;
    return `
      <div class="rh-fp-row rh-fp-${r.state}${open ? ' rh-open' : ''}">
        <button type="button" class="rh-fp-top" data-fp-toggle="${r.key}" aria-expanded="${open}">
          <i class="rh-fp-dot"></i>
          <span class="rh-fp-title"><b>${esc(r.name)}${r.event ? '<span class="rh-fp-tag">Event</span>' : ''}</b><small>${sub}</small></span>
          <span class="rh-fp-money rh-fp-gain"><b>${nf(r.coins)}</b><small>${r.max > r.coins ? `bis ${nf(r.max)}` : 'Verdienst'}</small></span>
          <span class="rh-fp-money">${r.state === 'plan' || r.state === 'open' ? `<b>${r.cost && !r.stuck ? nf(r.cost) : '–'}</b><small>Kosten</small>` : ''}</span>
          <span class="rh-fp-chev">${fpIcon('chevron')}</span>
        </button>
        ${open ? `<div class="rh-fp-detail">
          <div class="rh-fp-label">Benötigt</div>
          <div class="rh-fp-needs">${r.need.map(([c, n]) => `<span class="${short.has(c) ? 'rh-miss' : ''}"
            title="${short.has(c) ? `Es fehlen noch ${short.get(c)}` : 'Vorhanden'}">${n}× ${fpCatName(c)}</span>`).join('')}</div>
          ${r.plan.groups.length ? `<div class="rh-fp-label">Laut Realbau kaufen</div>${fpBuys(r.plan)}` : ''}
          ${r.extra.groups.length ? `<div class="rh-fp-label">Noch nicht geplant – Vorschlag</div>${fpBuys(r.extra)}
            <button type="button" class="rh-fp-add" data-fp-add="${r.key}">+ Vorschlag ins Soll übernehmen</button>` : ''}
          ${r.impossible?.length ? `<div class="rh-fp-warn">Keine deiner Wachen kann das aufnehmen: ${r.impossible.map(fpCatName).join(', ')}</div>` : ''}
          ${r.unknown ? `<div class="rh-fp-warn">Unbekannte Fahrzeugart: ${r.unknown.map(esc).join(', ')}</div>` : ''}
        </div>` : ''}
      </div>`;
  }

  function fpListHtml(data) {
    const q = fpQuery.trim().toLowerCase();
    const shown = data.results
      .filter(r => (fpFilter === 'all' || r.state === fpFilter) && (!q || r.name.toLowerCase().includes(q)))
      .sort((a, b) => (fpSort === 'coins' ? b.coins - a.coins : !!a.stuck - !!b.stuck || a.cost - b.cost || b.coins - a.coins) || a.name.localeCompare(b.name, 'de'));
    if (!shown.length) return `<div class="rh-fp-empty">${q ? 'Kein Einsatz mit diesem Namen in dieser Ansicht.'
      : fpFilter === 'plan' ? 'Im Realbau ist gerade nichts eingetragen, das allein einen neuen Einsatz freischaltet.' : 'Nichts in dieser Ansicht.'}</div>`;
    return shown.slice(0, fpLimit).map(fpRowHtml).join('')
      + (shown.length > fpLimit ? `<button type="button" class="rh-fp-more" data-fp-more>Weitere anzeigen (${shown.length - fpLimit})</button>` : '');
  }

  function renderPlanner(body, h2, p) {
    h2.textContent = 'Freischalt-Planer';
    p.textContent = 'Was schaltet dein Realbau als Nächstes frei – und an welcher Wache?';
    if (!rbLoading && !rbError && Date.now() - rbLoaded > 60000) loadRealbau();
    if (!fpCats && !fpError) loadPlanner();
    if (!rbBuildings || !fpCats) {
      const error = fpError || (!rbLoading && rbError);
      body.innerHTML = `<div class="rh-st-loading">${error
        ? `${error}<br><br><button type="button" class="rh-btn" data-fp-reload>Erneut versuchen</button>`
        : 'Lade Wachen, Fahrzeuge und Einsätze …'}</div>`;
      return;
    }
    const data = fpData();
    const count = state => data.results.filter(r => r.state === state).length;
    const total = data.results.length;
    const seg = (attr, value, current, label) => `<button type="button" class="${current === value ? 'rh-act' : ''}" ${attr}="${value}" aria-pressed="${current === value}">${label}</button>`;
    const tile = (state, label, hint) => `
      <button type="button" class="rh-fp-tile rh-fp-${state}${fpFilter === state ? ' rh-act' : ''}" data-fp-filter="${state}" aria-pressed="${fpFilter === state}">
        <b>${count(state)}</b><span>${label}</span><small>${hint}</small></button>`;
    const noPlan = !Object.keys(realbau).length;
    body.innerHTML = `
      <div class="rh-fp-bar">
        <div class="rh-fp-seg">${seg('data-fp-tab', 'missions', fpTab, 'Einsätze')}${seg('data-fp-tab', 'variants', fpTab, 'Große Varianten')}</div>
        ${fpTab === 'missions' ? `<button type="button" class="rh-fp-switch${fpEvents ? ' rh-on' : ''}" data-fp-events role="switch" aria-checked="${fpEvents}"><i></i>Event-Einsätze</button>` : ''}
        <button type="button" class="rh-fp-icon" data-fp-reload title="Wachen und Fahrzeuge neu laden" aria-label="Aktualisieren" ${rbLoading ? 'disabled' : ''}>${fpIcon('reload')}</button>
      </div>
      <div class="rh-fp-tiles">
        ${tile('ok', 'Machbar', 'schon heute')}
        ${tile('plan', 'Erreichbar', 'mit deinem Realbau')}
        ${tile('open', 'Nicht geplant', 'auch nicht im Soll')}
      </div>
      <div class="rh-fp-meter" title="${count('ok')} von ${total} machbar">${['ok', 'plan', 'open'].map(k =>
        `<i class="rh-fp-${k}" style="width:${total ? count(k) / total * 100 : 0}%"></i>`).join('')}</div>
      ${noPlan ? `<div class="rh-fp-hint">Du hast noch kein Soll eingetragen. Trag im <button type="button" data-fp-realbau>Realbau</button> ein, welche Fahrzeuge an deine Wachen sollen.</div>` : ''}
      ${fpStepsHtml(data.steps)}
      <div class="rh-fp-bar rh-fp-listbar">
        <label class="rh-fp-searchbox">${fpIcon('search')}<input class="rh-fp-search" type="search" placeholder="Einsatz suchen …" value="${esc(fpQuery)}"></label>
        <div class="rh-fp-seg">${seg('data-fp-sort', 'cheap', fpSort, 'Günstigste')}${seg('data-fp-sort', 'coins', fpSort, 'Verdienst')}</div>
        <div class="rh-fp-seg">${seg('data-fp-filter', 'all', fpFilter, `Alle ${total}`)}</div>
      </div>
      <div class="rh-fp-list">${fpListHtml(data)}</div>
      <p class="rh-fp-note">„Machbar“ heißt: Dein Fuhrpark deckt die benötigten Fahrzeuge ab. RTW und NEF für Patienten sowie Personal werden nicht geprüft.
        Ausbaukosten sind geschätzt.${count('unknown') ? ` ${count('unknown')} Einsätze sind nicht prüfbar (unbekannte Fahrzeugart).` : ''}${fpTab === 'variants' ? ' Varianten: BRV Verdienst-Helfer, Stand 22.01.2026.' : ''}</p>`;
  }

  function onPlannerClick(e) {
    const el = e.target.closest('button');
    if (!el || el.disabled) return;
    const d = el.dataset;
    if (d.fpToggle) { fpOpen.has(d.fpToggle) ? fpOpen.delete(d.fpToggle) : fpOpen.add(d.fpToggle); return renderCenter(); }
    if (d.fpTab) { fpTab = d.fpTab; fpLimit = 40; fpOpen.clear(); return renderCenter(); }
    if (d.fpFilter) { fpFilter = d.fpFilter; fpLimit = 40; return renderCenter(); }
    if (d.fpSort) { fpSort = d.fpSort; return renderCenter(); }
    if ('fpEvents' in d) { fpEvents = !fpEvents; fpOpen.clear(); return renderCenter(); }
    if ('fpMore' in d) { fpLimit += 40; return renderCenter(); }
    if ('fpRealbau' in d) { ccPage = 'realbau'; return renderCenter(); }
    if (d.fpStation) return window.__rhOpenRealbau(d.fpStation);
    if ('fpReload' in d) { fpError = ''; rbError = ''; loadPlanner(); loadRealbau(true); return renderCenter(); }
    if (d.fpAdd) {
      // Soll so anheben, dass genau die vorgeschlagenen Fahrzeuge zusätzlich fehlen
      const result = fpData().results.find(r => r.key === d.fpAdd);
      for (const { st, list } of result?.extra.groups || []) {
        const soll = (realbau[st.id] ||= {}), ist = st.isNew ? new Map() : rbIst(st.id);
        const add = new Map();
        list.forEach(u => add.set(u.type, (add.get(u.type) || 0) + 1));
        for (const [v, n] of add) {
          if (!soll[v]) orderAdd(st.id, v);
          soll[v] = Math.max(+soll[v] || 0, ist.get(v) || 0) + n;
        }
      }
      saveRealbau();
      return renderCenter();
    }
  }

  const fpCss = document.createElement('style');
  fpCss.textContent = `
    #rh-cc .rh-cc-body button[class^="rh-fp"], #rh-cc .rh-fp-seg button, #rh-cc .rh-fp-where button { font-family:"Segoe UI", sans-serif; cursor:pointer; }
    #rh-cc .rh-fp-bar { display:flex; flex-wrap:wrap; align-items:center; gap:10px; margin-bottom:14px; }
    #rh-cc .rh-fp-seg { display:flex; gap:2px; padding:3px; background:#21242b; border-radius:100px; }
    #rh-cc .rh-fp-seg button { border:0; background:transparent; color:#adb5bd; border-radius:100px; padding:5px 14px; font-size:12px; font-weight:700; }
    #rh-cc .rh-fp-seg button:hover { color:#fff; }
    #rh-cc .rh-fp-seg button.rh-act { background:#3c414b; color:#fff; }
    #rh-cc .rh-fp-switch { display:flex; align-items:center; gap:8px; border:0; background:transparent; color:#adb5bd; padding:0 4px; font-size:12px; }
    #rh-cc .rh-fp-switch i { width:28px; height:16px; border-radius:100px; background:#3c414b; position:relative; transition:background .15s; }
    #rh-cc .rh-fp-switch i::after { content:''; position:absolute; top:2px; left:2px; width:12px; height:12px; border-radius:50%; background:#fff; transition:transform .15s; }
    #rh-cc .rh-fp-switch.rh-on { color:#fff; }
    #rh-cc .rh-fp-switch.rh-on i { background:#28a745; }
    #rh-cc .rh-fp-switch.rh-on i::after { transform:translateX(12px); }
    #rh-cc .rh-fp-icon { margin-left:auto; width:30px; height:30px; display:grid; place-items:center; border:0; border-radius:50%; background:#21242b; color:#adb5bd; padding:0; }
    #rh-cc .rh-fp-icon:hover { color:#fff; }
    #rh-cc .rh-fp-icon:disabled { opacity:.5; cursor:wait; }

    #rh-cc .rh-fp-ok { --fp:#3ddc63; }
    #rh-cc .rh-fp-plan { --fp:#FFB300; }
    #rh-cc .rh-fp-open { --fp:#ff5c5c; }
    #rh-cc .rh-fp-unknown { --fp:#868e96; }
    #rh-cc .rh-fp-tiles { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:10px; }
    #rh-cc .rh-fp-tile { display:grid; grid-template-columns:auto minmax(0,1fr); align-items:center; column-gap:12px; text-align:left; background:#21242b; color:#fff;
      border:1px solid transparent; border-radius:14px; padding:12px 14px; transition:border-color .15s, background .15s; }
    #rh-cc .rh-fp-tile:hover { background:#262a32; }
    #rh-cc .rh-fp-tile.rh-act { border-color:var(--fp); background:#262a32; }
    #rh-cc .rh-fp-tile b { grid-row:span 2; font-size:28px; line-height:1; color:var(--fp); font-variant-numeric:tabular-nums; }
    #rh-cc .rh-fp-tile span { font-size:13px; font-weight:700; }
    #rh-cc .rh-fp-tile small { font-size:11px; color:#8d96a0; }
    #rh-cc .rh-fp-meter { display:flex; gap:2px; height:4px; margin:10px 2px 18px; border-radius:100px; overflow:hidden; }
    #rh-cc .rh-fp-meter i { background:var(--fp); }
    #rh-cc .rh-fp-hint { background:#21242b; border-radius:12px; padding:10px 14px; margin-bottom:18px; color:#ced4da; }
    #rh-cc .rh-fp-hint button { background:none; border:0; padding:0; color:#3ddc63; font:inherit; font-weight:700; text-decoration:underline; }

    #rh-cc .rh-fp-h { margin:0 0 8px; font-size:14px; }
    #rh-cc .rh-fp-h small { margin-left:8px; font-size:11.5px; font-weight:400; color:#8d96a0; }
    #rh-cc .rh-fp-step { display:flex; flex-direction:column; gap:10px; background:#21242b; border-radius:14px; padding:12px 14px; min-width:0; }
    #rh-cc .rh-fp-step.rh-first { background:linear-gradient(135deg, rgba(40,167,69,.22), #21242b 60%); box-shadow:inset 0 0 0 1px rgba(61,220,99,.45); padding:14px 16px; }
    #rh-cc .rh-fp-step-head { display:flex; align-items:center; gap:10px; }
    #rh-cc .rh-fp-badge { background:rgba(61,220,99,.16); color:#3ddc63; border-radius:100px; padding:2px 10px; font-size:12px; font-weight:700; white-space:nowrap; }
    #rh-cc .rh-fp-first .rh-fp-badge, #rh-cc .rh-first .rh-fp-badge { background:#28a745; color:#fff; font-size:13px; }
    #rh-cc .rh-fp-kicker { font-size:11px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:#8d96a0; }
    #rh-cc .rh-fp-total { margin-left:auto; font-size:11.5px; color:#8d96a0; white-space:nowrap; }
    #rh-cc .rh-fp-total b { font-size:16px; color:#fff; font-variant-numeric:tabular-nums; margin-right:2px; }
    #rh-cc .rh-first .rh-fp-total b { font-size:21px; }
    #rh-cc .rh-fp-unlocks { margin-top:auto; font-size:11.5px; color:#8d96a0; line-height:1.45; }
    #rh-cc .rh-fp-alts { display:grid; grid-template-columns:repeat(auto-fit, minmax(250px, 1fr)); gap:10px; margin-top:10px; }
    #rh-cc .rh-fp-step.rh-single .rh-fp-price { display:none; }

    #rh-cc .rh-fp-buy { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:4px 12px; }
    #rh-cc .rh-fp-items { display:flex; flex-wrap:wrap; gap:4px 14px; font-size:13px; font-weight:700; }
    #rh-cc .rh-fp-items em { font-style:normal; color:#8d96a0; margin-right:5px; }
    #rh-cc .rh-fp-price { font-variant-numeric:tabular-nums; text-align:right; }
    #rh-cc .rh-fp-where { grid-column:1 / -1; display:flex; flex-wrap:wrap; align-items:center; gap:4px 10px; }
    #rh-cc .rh-fp-where button { border:0; background:transparent; color:#74b9ff; padding:0; font-size:12px; text-align:left; }
    #rh-cc .rh-fp-where button:hover { text-decoration:underline; }
    #rh-cc .rh-fp-where small { font-size:11px; color:#8d96a0; }

    #rh-cc .rh-fp-listbar { margin:22px 0 10px; }
    #rh-cc .rh-fp-searchbox { flex:1 1 180px; display:flex; align-items:center; gap:8px; background:#21242b; color:#8d96a0; border:1px solid transparent; border-radius:100px; padding:0 14px; height:32px; }
    #rh-cc .rh-fp-searchbox:focus-within { border-color:#28a745; }
    #rh-cc .rh-fp-search { flex:1; min-width:0; background:transparent; border:0; outline:none; color:#fff; font:13px "Segoe UI", sans-serif; }
    #rh-cc .rh-fp-list { background:#21242b; border-radius:14px; overflow:hidden; }
    #rh-cc .rh-fp-row + .rh-fp-row { border-top:1px solid rgba(255,255,255,.06); }
    #rh-cc .rh-fp-row.rh-open { background:#262a32; }
    #rh-cc .rh-fp-top { display:grid; grid-template-columns:8px minmax(0,1fr) 78px 78px 15px; align-items:center; gap:14px; width:100%;
      border:0; background:transparent; color:#fff; text-align:left; padding:10px 14px; }
    #rh-cc .rh-fp-top:hover { background:rgba(255,255,255,.035); }
    #rh-cc .rh-fp-top:focus-visible { outline:2px solid #28a745; outline-offset:-2px; }
    #rh-cc .rh-fp-dot { width:8px; height:8px; border-radius:50%; background:var(--fp); }
    #rh-cc .rh-fp-title { min-width:0; }
    #rh-cc .rh-fp-title b, #rh-cc .rh-fp-title small { display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    #rh-cc .rh-fp-title b { font-size:13px; }
    #rh-cc .rh-fp-title small, #rh-cc .rh-fp-money small { font-size:11px; font-weight:400; color:#8d96a0; }
    #rh-cc .rh-fp-money { text-align:right; font-variant-numeric:tabular-nums; }
    #rh-cc .rh-fp-money b, #rh-cc .rh-fp-money small { display:block; white-space:nowrap; }
    #rh-cc .rh-fp-gain b { color:#ffd43b; }
    #rh-cc .rh-fp-chev { display:flex; color:#8d96a0; transition:transform .15s; }
    #rh-cc .rh-open .rh-fp-chev { transform:rotate(180deg); }
    #rh-cc .rh-fp-detail { padding:0 14px 14px 36px; }
    #rh-cc .rh-fp-label { margin:10px 0 6px; font-size:10.5px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:#8d96a0; }
    #rh-cc .rh-fp-detail .rh-fp-buy { background:#282c35; border-radius:10px; padding:8px 12px; margin-top:4px; }
    #rh-cc .rh-fp-needs { display:flex; flex-wrap:wrap; gap:4px; }
    #rh-cc .rh-fp-needs span { font-size:11.5px; padding:1px 9px; border-radius:100px; background:#3c414b; color:#adb5bd; }
    #rh-cc .rh-fp-needs span.rh-miss { background:rgba(255,92,92,.2); color:#ff9b9b; font-weight:700; }
    #rh-cc .rh-fp-add { margin-top:10px; border:0; background:#28a745; color:#fff; border-radius:100px; padding:5px 14px; font-size:12px; font-weight:700; }
    #rh-cc .rh-fp-add:hover { background:#31bd50; }
    #rh-cc .rh-fp-warn { margin-top:10px; font-size:12px; color:#ff9b9b; }
    #rh-cc .rh-fp-tag { margin-left:8px; font-size:10px; font-weight:400; color:#8d96a0; border:1px solid rgba(255,255,255,.18); border-radius:100px; padding:0 7px; }
    #rh-cc .rh-fp-empty { padding:22px 14px; text-align:center; color:#8d96a0; }
    #rh-cc .rh-fp-more { display:block; width:100%; border:0; border-top:1px solid rgba(255,255,255,.06); background:transparent; color:#adb5bd; padding:10px; font-size:12px; font-weight:700; }
    #rh-cc .rh-fp-more:hover { color:#fff; background:rgba(255,255,255,.035); }
    #rh-cc .rh-fp-note { color:#6c757d; font-size:11px; margin-top:12px; }
    @container (max-width: 560px) {
      #rh-cc .rh-fp-tiles { grid-template-columns:1fr; }
      #rh-cc .rh-fp-top { grid-template-columns:8px minmax(0,1fr) 70px 15px; }
      #rh-cc .rh-fp-top .rh-fp-gain { display:none; }
    }
  `;
  document.head.appendChild(fpCss);

  function afterChange() {
    saveSettings();
    applySettings();
    renderCenter();
  }

  function gotoSettings(id) {
    ccPage = 'settings';
    renderCenter();
    const body = document.querySelector('#rh-cc .rh-cc-body');
    const target = body?.querySelector(`[data-sec="${id}"]`);
    if (target) body.scrollTop += target.getBoundingClientRect().top - body.getBoundingClientRect().top - 8;
  }

  async function onCenterClick(e) {
    const pin = e.target.closest('[data-map]');
    if (pin) return showOnMap(pin.dataset.map);
    if (ccPage === 'fleet' && onFleetClick(e)) return;
    if (ccPage === 'planner') return onPlannerClick(e);
    const vf = e.target.closest('[data-vf]');
    if (vf) { vcFilter = vf.dataset.vf; return renderCenter(); }
    if (e.target.closest('[data-vreload]')) { vcData = null; vcError = ''; return renderCenter(); }
    const jump = e.target.closest('[data-goto-set]');
    if (jump) return gotoSettings(jump.dataset.gotoSet);
    const numBtn = e.target.closest('[data-num]');
    if (numBtn) {
      const input = numBtn.parentElement.querySelector('input[type="number"]');
      const step = +input.step || 1, min = +input.min, max = +input.max;
      const v = Math.min(max, Math.max(min, (+input.value || 0) + (numBtn.dataset.num === '+' ? step : -step)));
      if (v !== +input.value) { input.value = v; input.dispatchEvent(new Event('change', { bubbles: true })); }
      return;
    }
    const rbEl = e.target.closest('[data-rb-act],[data-rb-toggle]');
    if (rbEl) { if (!rbEl.disabled) onRealbauClick(rbEl); return; }
    const range = e.target.closest('[data-range]');
    if (range) { statRange = range.dataset.range; statShift = 0; return renderCenter(); }
    const shift = e.target.closest('[data-shift]');
    if (shift) { if (!shift.disabled) statShift = Math.min(0, statShift + +shift.dataset.shift); return renderCenter(); }
    if (e.target.closest('[data-act="txReload"]')) { loadTx(); return; }
    const chip = e.target.closest('[data-filter]');
    if (chip) { ccFilter = chip.dataset.filter; return renderCenter(); }
    const test = e.target.closest('[data-test]')?.dataset.test;
    if (test === 's5') return beep(SOUND_S5);
    if (test === 'call') return beep(SOUND_CALL);

    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'rec') {
      const k = e.target.closest('[data-key]').dataset.key;
      ccRecording = ccRecording === k ? null : k;
      return renderCenter();
    }
    if (act === 'keysDefault') { settings.keys = Object.assign({}, DEFAULTS.keys); ccRecording = null; return afterChange(); }
    if (act === 'resetDay') { daily = { date: todayStr(), earned: 0, finished: 0 }; saveDaily(); renderHeaderStats(); return renderCenter(); }
    if (act === 'export') {
      const data = { app: 'resi-helfer', version: VERSION, settings, notes, realbau, realbauNames: rbNames, realbauOrder: rbOrder, realbauPlanned: rbPlanned,
        variants: readJSON(VAR_KEY, {}), util: readJSON(UTIL_KEY, {}), km: readJSON(KM_KEY, {}), exported: new Date().toISOString() };
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      a.download = `resi-helfer-sicherung-${todayStr()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      return;
    }
    if (act === 'import') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'application/json,.json';
      input.onchange = async () => {
        try {
          const data = JSON.parse(await input.files[0].text());
          if (data.app !== 'resi-helfer') throw new Error('Keine ReSi-Helfer-Sicherung');
          localStorage.setItem(SETTINGS_KEY, JSON.stringify(Object.assign({}, DEFAULTS, data.settings || {})));
          localStorage.setItem(NOTES_KEY, JSON.stringify(data.notes || {}));
          if (data.realbau) localStorage.setItem(RB_KEY, JSON.stringify(data.realbau));
          if (data.realbauNames) localStorage.setItem(RBN_KEY, JSON.stringify(data.realbauNames));
          if (data.realbauOrder) localStorage.setItem(RBO_KEY, JSON.stringify(data.realbauOrder));
          if (data.realbauPlanned) localStorage.setItem(RBP_KEY, JSON.stringify(data.realbauPlanned));
          // ältere Sicherungen enthalten diese Teile nicht – dann bleibt der jetzige Stand
          if (data.variants) localStorage.setItem(VAR_KEY, JSON.stringify(data.variants));
          if (data.util) localStorage.setItem(UTIL_KEY, JSON.stringify(data.util));
          if (data.km) localStorage.setItem(KM_KEY, JSON.stringify(data.km));
          location.reload();
        } catch (err) { alert('Import fehlgeschlagen: ' + err.message); }
      };
      input.click();
      return;
    }
    if (act === 'reset') {
      if (!confirm('Wirklich ALLE ReSi-Helfer-Daten löschen? Einstellungen, Notizen, Realbau (auch vorgemerkte Wachen), gelernte Varianten, Auslastung, Kilometer und Tageszähler sind dann weg.')) return;
      [SPEED_KEY, SETTINGS_KEY, NOTES_KEY, DAILY_KEY, TX_KEY, RB_KEY, RBN_KEY, RBO_KEY, RBP_KEY, UTIL_KEY, SLOT_KEY, FU_KEY, KM_KEY, VAR_KEY, VARP_KEY].forEach(k => localStorage.removeItem(k));
      location.reload();
      return;
    }

    const toggle = e.target.closest('.rh-cc-card[data-mod], .rh-cc-row.rh-toggle[data-k]');
    if (!toggle) return;
    const keys = (toggle.dataset.mod || toggle.dataset.k).split(' ');
    const value = !keys.every(k => settings[k]); // alles an → alles aus, sonst alles an
    keys.forEach(k => { settings[k] = value; });
    if (keys.includes('callDesktop') && settings.callDesktop && 'Notification' in window && Notification.permission !== 'granted') {
      if (await Notification.requestPermission() !== 'granted') settings.callDesktop = false;
    }
    afterChange();
  }

  function onCenterInput(e) {
    if (e.target.classList.contains('rh-fp-search')) { // nur die Liste neu zeichnen, damit der Fokus bleibt
      fpQuery = e.target.value;
      fpLimit = 40;
      const list = document.querySelector('#rh-cc .rh-fp-list');
      if (list) list.innerHTML = fpListHtml(fpData());
      return;
    }
    if (e.target.classList.contains('rh-cc-search')) { ccQuery = e.target.value; return renderCenter(); }
    if (e.target.dataset.set === 'volume') { settings.volume = +e.target.value; saveSettings(); }
  }

  function onCenterChange(e) {
    const moved = e.target.dataset.rbpCc; // vorgemerkte Wache einer Leitstelle zuordnen
    if (moved !== undefined) {
      const entry = rbPlanned.find(x => x.id === moved);
      if (entry) { entry.cc = +e.target.value || null; saveRealbau(); expandParents(moved); renderCenter(); }
      return;
    }
    // Funkrufname im Realbau geändert
    const nb = e.target.dataset.rbnB;
    if (nb !== undefined) {
      const v = e.target.dataset.rbnV, i = +e.target.dataset.rbnI;
      const list = ((rbNames[nb] ||= {})[v] ||= []);
      list[i] = e.target.value.trim();
      while (list.length && !list[list.length - 1]) list.pop();
      if (!list.length) delete rbNames[nb][v];
      saveRealbau();
      // erst neu zeichnen, wenn der Fokus gewandert ist, und ihn dann im nächsten Feld wiederherstellen
      return setTimeout(() => {
        const next = document.activeElement?.dataset;
        const sel = next?.rbnB !== undefined && `#rh-cc [data-rbn-b="${next.rbnB}"][data-rbn-v="${next.rbnV}"][data-rbn-i="${next.rbnI}"]`;
        renderCenter();
        if (sel) document.querySelector(sel)?.focus();
      }, 0);
    }
    const k = e.target.dataset.set;
    if (!k || k === 'volume') return;
    const v = Math.max(+e.target.min || 0, Math.min(+e.target.max || 9999, +e.target.value || 0));
    e.target.value = v;
    settings[k] = v;
    afterChange();
  }

  // Tastenkürzel aufnehmen (läuft vor allen anderen Tasten-Handlern)
  document.addEventListener('keydown', e => {
    if (!ccRecording || !document.getElementById('rh-cc')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.key === 'Escape') { ccRecording = null; return renderCenter(); }
    if (e.key === 'Delete' || e.key === 'Backspace') { settings.keys[ccRecording] = ''; ccRecording = null; return afterChange(); }
    const combo = comboFromEvent(e);
    if (!combo) return; // nur Strg/Shift/Alt gedrückt – auf die eigentliche Taste warten
    for (const k of Object.keys(settings.keys)) if (settings.keys[k] === combo) settings.keys[k] = ''; // doppelte Belegung lösen
    settings.keys[ccRecording] = combo;
    ccRecording = null;
    afterChange();
  }, true);

  document.addEventListener('keydown', e => { if (e.key === 'Escape') { ccRecording = null; closeCenter(); } });


  // =====================================================================
  // EINSATZFENSTER: Box "benötigte Fahrzeuge" + Fahrzeuglisten-Filter
  // =====================================================================
  function runMissionFrame() {
    const missionTypeId = document.querySelector('.detail-title[missionid]').getAttribute('missionid');
    let stwType = null;
    stwRefresh = () => renderStichwort(document.querySelector('.detail-title[missionid]'), stwType);
    fetch('/api/missions').then(r => r.json()).then(types => {
      stwType = Object.values(types).find(t => String(t.id) === missionTypeId) || null;
      stwRefresh();
    }).catch(e => console.warn('[ReSi-Helfer] Stichwort: Einsatztypen nicht geladen', e));
    window.addEventListener('storage', e => { if (e.key === SETTINGS_KEY) setTimeout(stwRefresh); });
    const missionId = location.pathname.match(/\/mission\/(\d+)/)[1];

    const style = document.createElement('style');
    style.textContent = `
      /* ===== Einsatz-Check ===== */
      #rh-mbox { --ok:#28a745; --warn:#fab005; --sel:#28a745; --bad:#DB1111; --line:rgba(255,255,255,.14); --state:#868e96;
        margin:0 0 12px; background:linear-gradient(180deg,#21242b,#21242b); border:1px solid var(--line);
        border-left:4px solid var(--state); border-radius:8px; color:#fff; font-size:13px; line-height:1.35; }
      #rh-mbox[data-state="bad"]  { --state:var(--bad); }
      #rh-mbox[data-state="warn"] { --state:var(--warn); }
      #rh-mbox[data-state="ok"]   { --state:var(--ok); }

      #rh-mbox .rh-top { display:flex; align-items:center; gap:10px; padding:8px 12px; cursor:pointer; user-select:none; }
      #rh-mbox .rh-title { flex:1; min-width:0; font-weight:600; font-size:14px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      #rh-mbox .rh-id { font-size:11px; color:#adb5bd; background:rgba(255,255,255,.08); border-radius:999px; padding:1px 8px; font-variant-numeric:tabular-nums; }
      #rh-mbox .rh-state { font-size:11px; font-weight:700; letter-spacing:.05em; text-transform:uppercase; color:var(--state); white-space:nowrap; }
      #rh-mbox .rh-caret { color:#868e96; transition:transform .15s; }
      #rh-mbox.rh-collapsed .rh-caret { transform:rotate(-90deg); }
      #rh-mbox.rh-collapsed .rh-body { display:none; }
      #rh-mbox .rh-body { padding:0 12px 10px; }

      #rh-mbox .rh-meter { display:flex; height:6px; background:rgba(255,255,255,.08); border-radius:3px; overflow:hidden; }
      #rh-mbox .rh-meter i { display:block; height:100%; }
      #rh-mbox .rh-meter-label { display:flex; justify-content:space-between; margin:4px 0 8px; font-size:11px; color:#adb5bd; }

      #rh-mbox .rh-reqs { display:flex; flex-wrap:wrap; gap:5px; }
      #rh-mbox .rh-req { display:inline-flex; align-items:center; gap:6px; background:rgba(255,255,255,.07); border-radius:6px;
        padding:4px 8px; cursor:default; }
      #rh-mbox .rh-req.rh-open { box-shadow:inset 0 0 0 1px rgba(250,82,82,.55); }
      #rh-mbox .rh-qty { font-size:11px; color:#adb5bd; font-variant-numeric:tabular-nums; }
      #rh-mbox .rh-name { font-size:12.5px; font-weight:700; color:#fff; white-space:nowrap; }
      #rh-mbox .rh-pips { display:flex; gap:3px; align-items:center; }
      #rh-mbox .rh-pip { width:9px; height:9px; border-radius:50%; box-sizing:border-box; }
      #rh-mbox .rh-count { font-size:11px; color:#adb5bd; font-variant-numeric:tabular-nums; margin-left:2px; }
      .rh-p-onscene { background:var(--ok); } .rh-p-enroute { background:var(--warn); }
      .rh-p-selected { background:var(--sel); } .rh-p-missing { border:2px solid var(--bad); }

      #rh-mbox .rh-note { display:flex; gap:6px; margin-top:8px; padding:6px 8px; border-radius:6px; font-size:12px;
        background:rgba(250,82,82,.12); color:#ffb3b3; }
      #rh-mbox .rh-stats { display:flex; flex-wrap:wrap; gap:6px 16px; margin-top:8px; padding-top:8px;
        border-top:1px dashed var(--line); font-size:12px; color:#adb5bd; }
      #rh-mbox .rh-stats b { color:#fff; font-weight:600; font-variant-numeric:tabular-nums; }
      #rh-mbox .rh-foot { margin-top:6px; font-size:11px; color:#7d858f; }

      /* ===== Filter über der Fahrzeugliste ===== */
      #rh-listbar { display:flex; gap:6px; align-items:center; margin:4px 0 8px; flex-wrap:wrap; }
      #rh-listbar .rh-tgl { cursor:pointer; user-select:none; display:inline-flex; align-items:center; gap:6px;
        border:1px solid rgba(255,255,255,.14); border-radius:6px; padding:3px 10px; font-size:12px; background:#21242b; color:#ced4da; }
      #rh-listbar .rh-tgl::before { content:''; width:10px; height:10px; border-radius:3px; border:1.5px solid #6c757d; box-sizing:border-box; }
      #rh-listbar .rh-tgl.rh-on { border-color:#28a745; color:#fff; background:rgba(40,167,69,.12); }
      #rh-listbar .rh-tgl.rh-on::before { background:#28a745; border-color:#28a745; }
      #rh-listbar .rh-info { font-size:12px; color:#868e96; }
      #rh-listbar .rh-dist { display:inline-flex; align-items:center; gap:7px; border:1px solid rgba(255,255,255,.14); border-radius:6px;
        padding:2px 10px; font-size:12px; background:#21242b; color:#ced4da; }
      #rh-listbar .rh-dist.rh-on { border-color:#28a745; background:rgba(40,167,69,.12); color:#fff; }
      #rh-listbar .rh-dist input { width:90px; margin:0; accent-color:#28a745; }
      #rh-listbar .rh-dist b { min-width:46px; font-weight:600; font-variant-numeric:tabular-nums; }
      #rh-listbar .rh-keys { margin-left:auto; font-size:11px; color:#7d858f; white-space:nowrap; }
      #rh-listbar kbd { display:inline-block; min-width:16px; padding:0 4px; border-radius:4px; background:rgba(255,255,255,.07); border:1px solid rgba(255,255,255,.14);
        border-bottom-width:2px; color:#dee2e6; font:600 10.5px/15px inherit; text-align:center; }

      .rh-flash { animation:rh-flash .35s ease-out; }
      @keyframes rh-flash { from { box-shadow:0 0 0 3px #28a745; } }
      .mission-vehicle.rh-hidden { display:none !important; }

      /* ---- Rettungssimulator-Design ---- */
      #rh-mbox { --ok:#28a745; --warn:#FFB300; --sel:#2196F3; --bad:#DB1111; background:#21242b; border:0; border-radius:15px;
        overflow:hidden; box-shadow:0 3px 3px rgba(0,0,0,.13); font-family:"Segoe UI", sans-serif; }
      #rh-mbox .rh-top { background:#DB1111; padding:6px 12px; }
      #rh-mbox .rh-id { background:rgba(0,0,0,.25); color:#fff; }
      #rh-mbox .rh-state { padding:0 9px; border-radius:100px; background:rgba(0,0,0,.3); color:#fff; letter-spacing:.03em; }
      #rh-mbox[data-state="ok"] .rh-state { background:#28a745; }
      #rh-mbox[data-state="warn"] .rh-state { background:#FFB300; color:#21242b; }
      #rh-mbox .rh-caret { color:#fff; }
      #rh-mbox .rh-body { padding:10px 12px 12px; }
      #rh-mbox .rh-meter { background:#282c35; }
      #rh-mbox .rh-req { background:#282c35; border-radius:100px; }
      #rh-mbox .rh-req.rh-open { box-shadow:inset 0 0 0 2px #DB1111; }
      #rh-mbox .rh-note { background:rgba(219,17,17,.15); color:#ff8a8a; border-radius:12.5px; }
      #rh-mbox .rh-stats { border-top:1px solid rgba(255,255,255,.08); }
      #rh-listbar .rh-tgl, #rh-listbar .rh-dist { border:2px solid #b1b1b1; background:transparent; color:#b1b1b1; border-radius:100px; font:700 12px Arial, sans-serif; padding:3px 12px; }
      #rh-listbar .rh-tgl::before { border-color:#b1b1b1; border-radius:100px; }
      #rh-listbar .rh-tgl.rh-on, #rh-listbar .rh-dist.rh-on { border-color:#28a745; color:#28a745; background:transparent; }
      #rh-listbar .rh-tgl.rh-on::before { background:#28a745; border-color:#28a745; }
      #rh-listbar .rh-dist input { accent-color:#28a745; }
      #rh-listbar kbd { background:#21242b; border-color:rgba(255,255,255,.18); }
    `;
    document.head.appendChild(style);

    // ---------- Daten laden ----------
    let categories = null, missionType = null, ownVehicles = new Map();

    async function loadCategories() {
      try { if (typeof vehicleCategories !== 'undefined') return vehicleCategories; } catch (e) { /* nicht vorhanden */ }
      return fetch('/api/vehicleCategories').then(r => r.json());
    }
    async function loadMissionType() {
      const key = 'resiHelfer.missionType.' + missionTypeId;
      const cached = sessionStorage.getItem(key);
      if (cached) return JSON.parse(cached);
      const data = await fetch('/api/missions/' + missionTypeId).then(r => r.json());
      sessionStorage.setItem(key, JSON.stringify(data));
      return data;
    }
    let lastVehicleFetch = 0, vehicleFetchTimer = null;
    function refreshOwnVehicles() {
      // höchstens alle 2 Sekunden beim Server nachfragen
      clearTimeout(vehicleFetchTimer);
      const wait = Math.max(0, 2000 - (Date.now() - lastVehicleFetch));
      vehicleFetchTimer = setTimeout(async () => {
        lastVehicleFetch = Date.now();
        try {
          const list = await fetch('/api/userVehicles').then(r => r.json());
          ownVehicles = new Map(list.map(v => [String(v.userVehicleID), v]));
          update();
          try { renderFollowup(); } catch (e) { /* Karte noch nicht da */ }
        } catch (e) { console.warn('[ReSi-Helfer] userVehicles fehlgeschlagen', e); }
      }, wait);
    }

    // Welche Kategorien erfüllen eine Anforderung? (z. B. "lf" -> lf, tlf, hlf, lgf)
    const expandCache = {};
    function expand(cat) {
      if (expandCache[cat]) return expandCache[cat];
      const out = new Set(), todo = [cat];
      while (todo.length) {
        const c = todo.pop();
        if (out.has(c)) continue;
        out.add(c);
        (categories?.[c]?.roles || []).forEach(r => todo.push(r));
      }
      return (expandCache[cat] = out);
    }
    // Kategorien eines Fahrzeugs über seine Typ-ID
    const typeCatCache = {};
    function catsOfType(vehicleID) {
      if (typeCatCache[vehicleID]) return typeCatCache[vehicleID];
      const cats = Object.entries(categories || {}).filter(([, c]) => (c.ids || []).includes(vehicleID)).map(([k]) => k);
      return (typeCatCache[vehicleID] = cats);
    }
    function catsOfVehicle(userVehicleID, fallbackCat) {
      const v = ownVehicles.get(String(userVehicleID));
      const cats = v ? catsOfType(v.vehicleID) : [];
      return cats.length ? cats : (fallbackCat ? [fallbackCat] : []);
    }
    const fits = (vehicleCats, req) => { const ok = expand(req); return vehicleCats.some(c => ok.has(c)); };
    const catName = c => categories?.[c]?.name || categories?.[c]?.readableShortName || c;

    // ---------- Berechnung ----------
    function computeCoverage() {
      const assigned = []; // {id, cats, state}
      // eigene Fahrzeuge, die diesem Einsatz zugeordnet sind
      for (const [id, v] of ownVehicles) {
        if (String(v.userMissionID) !== missionId) continue;
        const state = v.fms === 4 ? 'onscene' : v.fms === 3 ? 'enroute' : 'onscene'; // 7/8 = Transport, zählt als dagewesen
        assigned.push({ id, cats: catsOfType(v.vehicleID), state });
      }
      // aktuell ausgewählte Fahrzeuge (noch nicht alarmiert)
      const seen = new Set(assigned.map(a => a.id));
      document.querySelectorAll('#mission-vehicle-group-by-vehicle .mission-vehicle.mission-vehicle-selected').forEach(el => {
        const id = el.getAttribute('uservehicleid');
        if (seen.has(id)) return;
        seen.add(id);
        assigned.push({ id, cats: catsOfVehicle(id, el.getAttribute('vehiclecategory')), state: 'selected' });
      });

      const prio = { onscene: 0, enroute: 1, selected: 2 };
      assigned.sort((a, b) => prio[a.state] - prio[b.state]);

      // spezifische Anforderungen zuerst bedienen (weniger passende Kategorien)
      const reqs = Object.entries(missionType?.neededVehicles || {})
        .map(([cat, count]) => ({ cat, count, onscene: 0, enroute: 0, selected: 0, missing: 0 }))
        .sort((a, b) => expand(a.cat).size - expand(b.cat).size);
      const used = new Set();
      for (const r of reqs) {
        for (let i = 0; i < r.count; i++) {
          const v = assigned.find(a => !used.has(a.id) && fits(a.cats, r.cat));
          if (v) { used.add(v.id); r[v.state]++; } else r.missing++;
        }
      }
      // ursprüngliche Reihenfolge der API für die Anzeige
      const order = Object.keys(missionType?.neededVehicles || {});
      reqs.sort((a, b) => order.indexOf(a.cat) - order.indexOf(b.cat));
      return reqs;
    }

    // ---------- Box ----------
    const box = document.createElement('div');
    box.id = 'rh-mbox';
    // rechte Spalte, über "Fahrzeuge auf Anfahrt"; sonst oben über dem Hinweis des Spiels
    const rightColumn = document.querySelector('.alarmed-vehicles');
    if (rightColumn) rightColumn.insertBefore(box, rightColumn.firstChild);
    else {
      const anchor = document.querySelector('.missing-vehicles');
      anchor?.parentNode.insertBefore(box, anchor);
    }

    const fmt = n => Number(n).toLocaleString('de-DE');

    // Text aus dem eigenen Hinweis des Spiels ("Es fehlen noch: ..."), falls sichtbar
    function gameMissingText() {
      const el = document.querySelector('.missing-vehicles');
      if (!el || el.style.display === 'none') return '';
      const parts = ['missingVehicles', 'missingQualifications']
        .map(id => document.getElementById(id)?.textContent.trim()).filter(Boolean);
      return parts.join(' · ').replace(/^Es fehlen noch:\s*/i, 'es fehlen noch ');
    }

    // Merkt sich die Lagemeldung eigener Einsätze und gibt den Freigabe-Hinweis zurück
    function variantHint(gameMissing) {
      let live = null;
      try { live = window.top.ControlCenter?.missions?.[missionId] || null; } catch (e) { /* eigener Tab */ }
      const type = String(missionType.id);
      const sig = [...ownVehicles.values()].filter(v => String(v.userMissionID) === missionId && v.fms === 4)
        .map(v => v.vehicleID).sort((a, b) => a - b).join(',');
      const now = gameMissing && sig ? { m: gameMissing, s: sig } : null;
      if (now && live && !live.isShared) variantObserve(missionId, type, live.missionName, live.finishTime, now.m, now.s);

      const limit = +settings.shareThreshold || 0;
      if (!limit) return '';
      const obs = [...(readJSON(VARP_KEY, {})[missionId]?.obs || []), ...(now ? [now] : [])];
      const found = variantLookup(type, obs);
      const min = missionType.credits, max = missionType.maxCredits || min;
      const verdict = v => v >= limit ? 'Freigabe lohnt sich' : 'unter deiner Schwelle';
      if (found.coins.length) {
        const [best, ...rest] = found.coins;
        return `${found.exact ? 'Vermutlich' : 'Möglich'} <b>${fmt(best)} Münzen</b> · ${verdict(best)}` +
          (rest.length ? ` (auch schon ${rest.map(fmt).join(', ')})` : '');
      }
      if (min >= limit) return '<b>Freigabe lohnt sich</b> · schon die Mindestvergütung reicht';
      if (max < limit) return `<b>Unter deiner Schwelle</b> · höchstens ${fmt(max)} Münzen`;
      return `Variante noch unbekannt · ${fmt(min)} – ${fmt(max)} Münzen`;
    }

    function renderBox(reqs) {
      if (!settings.missionBox || !missionType) { box.style.display = 'none'; return; }
      box.style.display = '';
      box.classList.toggle('rh-collapsed', !!settings.missionBoxCollapsed);

      const missingCount = reqs.reduce((s, r) => s + r.missing, 0);
      const pendingSel = reqs.some(r => r.selected > 0);
      // Meldung des Spiels nach der Lagemeldung (berücksichtigt Variationen) hat Vorrang
      const gameMissing = gameMissingText();
      const hint = variantHint(gameMissing);

      let state, stateText;
      if (gameMissing || missingCount) { state = 'bad'; stateText = 'Unvollständig'; }
      else if (pendingSel) { state = 'warn'; stateText = 'Noch alarmieren'; }
      else { state = 'ok'; stateText = 'Abgedeckt'; }
      box.dataset.state = state;

      // Fortschrittsbalken über alle benötigten Einheiten
      const total = reqs.reduce((s, r) => s + r.count, 0) || 1;
      const sum = k => reqs.reduce((s, r) => s + r[k], 0);
      const seg = (k, color) => sum(k) ? `<i style="width:${(sum(k) / total) * 100}%;background:var(${color})"></i>` : '';
      const covered = total - missingCount;

      const LABEL = { onscene: 'vor Ort', enroute: 'auf Anfahrt', selected: 'ausgewählt', missing: 'fehlt' };
      const pips = r => {
        if (r.count > 8) {
          return `<span class="rh-count">${r.onscene + r.enroute + r.selected}/${r.count}</span>`;
        }
        const list = [];
        ['onscene', 'enroute', 'selected', 'missing'].forEach(k => { for (let i = 0; i < r[k]; i++) list.push(k); });
        return list.map(k => `<span class="rh-pip rh-p-${k}" title="${LABEL[k]}"></span>`).join('');
      };
      const abbr = c => categories?.[c]?.readableShortName || c.toUpperCase();
      const range = (a, b) => b > a ? `${fmt(a)} – ${fmt(b)}` : fmt(a);

      const mins = Math.max(1, Math.round((missionType.duration || 0) / 60));
      box.innerHTML = `
        <div class="rh-top" title="Ein-/ausklappen">
          <span class="rh-title">${esc(missionType.name)}</span>
          <span class="rh-id">#${missionType.id}</span>
          <span class="rh-state">${stateText}</span>
          <span class="rh-caret">▾</span>
        </div>
        <div class="rh-body">
          <div class="rh-meter">${seg('onscene', '--ok')}${seg('enroute', '--warn')}${seg('selected', '--sel')}</div>
          <div class="rh-meter-label"><span>Mindestanforderung</span><span>${covered} / ${reqs.length ? total : 0} abgedeckt</span></div>
          <div class="rh-reqs">
            ${reqs.map(r => `
              <div class="rh-req${r.missing ? ' rh-open' : ''}" title="${r.count}× ${catName(r.cat)}">
                <span class="rh-qty">${r.count}×</span>
                <span class="rh-name">${abbr(r.cat)}</span>
                <span class="rh-pips">${pips(r)}</span>
              </div>`).join('') || '<div class="rh-req"><span class="rh-name">Keine Angaben zum Einsatz</span></div>'}
          </div>
          ${gameMissing ? `<div class="rh-note"><span>⚠</span><span>Lagemeldung: ${esc(gameMissing)}</span></div>` : ''}
          ${hint ? `<div class="rh-note"><span>◉</span><span>${hint}</span></div>` : ''}
          <div class="rh-stats">
            <span>Vergütung <b>${range(missionType.credits, missionType.maxCredits)}</b></span>
            <span>Verband <b>${range(Math.round(missionType.credits * 0.8), Math.round(missionType.maxCredits * 0.8))}</b></span>
            <span>Dauer <b>~${mins} Min</b></span>
          </div>
          <div class="rh-foot">Variationen können mehr Fahrzeuge erfordern – die Lagemeldung zählt.</div>
        </div>`;
    }
    box.addEventListener('click', e => {
      if (!e.target.closest('.rh-top')) return;
      settings.missionBoxCollapsed = !settings.missionBoxCollapsed;
      saveSettings();
      update();
    });

    // ---------- Fahrzeugliste filtern ----------
    const listContainer = document.querySelector('.mission-vehicles-group-container');
    const listbar = document.createElement('div');
    listbar.id = 'rh-listbar';
    listContainer?.parentNode.insertBefore(listbar, listContainer);

    // Aufbau einmalig, danach nur Zustände aktualisieren (sonst bricht das Ziehen am Regler ab)
    listbar.innerHTML = `
      <span class="rh-tgl" data-k="listOnlyNeeded" title="Nur Fahrzeuge zeigen, die eine noch fehlende Anforderung erfüllen">Nur benötigte</span>
      <label class="rh-dist" title="Nur Fahrzeuge in diesem Umkreis zeigen (ganz links = alle)">Umkreis
        <input type="range" min="0" max="30" step="1"><b></b></label>
      <span class="rh-info"></span>
      <span class="rh-keys" title="Einsatz-Hotkeys – belegen unter Kontrollzentrum › Einstellungen"></span>`;
    const distInput = listbar.querySelector('.rh-dist input');
    const distLabel = listbar.querySelector('.rh-dist b');

    function renderListbar(hiddenCount) {
      listbar.style.display = settings.listBar ? '' : 'none';
      listbar.querySelectorAll('.rh-tgl').forEach(t => t.classList.toggle('rh-on', !!settings[t.dataset.k]));
      const km = +settings.listMaxKm || 0;
      if (document.activeElement !== distInput) distInput.value = km;
      distLabel.textContent = km ? `≤ ${km} km` : 'alle';
      listbar.querySelector('.rh-dist').classList.toggle('rh-on', km > 0);
      listbar.querySelector('.rh-info').textContent = hiddenCount ? `${hiddenCount} ausgeblendet` : '';
      const keysEl = listbar.querySelector('.rh-keys');
      keysEl.style.display = settings.hotkeys ? '' : 'none';
      const k = settings.keys;
      const parts = [['alarm', 'Alarm'], ['alarmClose', '+ Schließen'], ['share', 'Freigeben']]
        .filter(([a]) => k[a]).map(([a, l]) => `${prettyCombo(k[a])} ${l}`);
      if (k.alarmNext) parts.push(`${prettyCombo(k.alarmNext)} Alarm + nächster`);
      const nav = [k.prevMission, k.nextMission].filter(Boolean).map(prettyCombo).join(' / ');
      if (nav) parts.push(`${nav} Einsatz wechseln`);
      const legend = parts.join(' · ');
      if (keysEl.innerHTML !== legend) keysEl.innerHTML = legend;
    }
    listbar.addEventListener('click', e => {
      const k = e.target.closest('.rh-tgl')?.dataset.k;
      if (!k) return;
      settings[k] = !settings[k];
      saveSettings();
      update();
    });
    distInput.addEventListener('input', () => {
      settings.listMaxKm = +distInput.value;
      saveSettings();
      update();
    });
    const vehicleKm = el => parseFloat((el.querySelector('.vehicle-distance')?.textContent || '').replace('~', '').replace(',', '.'));

    // "1x Löschfahrzeug, 2x RTW" aus der Spielmeldung -> Kategorie-Schlüssel
    function gameMissingCats() {
      const el = document.querySelector('.missing-vehicles');
      if (!el || el.style.display === 'none') return [];
      const txt = document.getElementById('missingVehicles')?.textContent || '';
      const norm = s => s.toLowerCase().replace(/\s+/g, ' ').trim();
      return [...txt.matchAll(/\d+\s*x\s*([^,]+)/gi)].map(m => norm(m[1])).map(name =>
        Object.keys(categories).find(k => norm(categories[k].name || '') === name || norm(categories[k].readableShortName || '') === name)
      ).filter(Boolean);
    }

    function filterList(reqs) {
      const stillMissing = [...reqs.filter(r => r.missing > 0).map(r => r.cat), ...gameMissingCats()];
      let hidden = 0;
      const counted = new Set();
      document.querySelectorAll('.mission-vehicles-group-container .mission-vehicle[uservehicleid]').forEach(el => {
        const id = el.getAttribute('uservehicleid');
        const status = +(el.querySelector('.vehicle-status')?.className.match(/\bs(\d+)\b/)?.[1] || 0);
        let hide = false;
        if (settings.listBar && !el.classList.contains('mission-vehicle-selected')) { // ausgewählte nie ausblenden
          const km = vehicleKm(el);
          if (settings.listMaxKm > 0 && km > settings.listMaxKm) hide = true;
          if (settings.listOnlyNeeded) {
            const cats = catsOfVehicle(id, el.getAttribute('vehiclecategory'));
            if (!stillMissing.some(req => fits(cats, req))) hide = true;
          }
        }
        el.classList.toggle('rh-hidden', hide);
        if (hide && !counted.has(id)) { counted.add(id); hidden++; }
      });
      renderListbar(hidden);
    }

    // ---------- Aktualisieren ----------
    function update() {
      if (!categories) return;
      const reqs = computeCoverage();
      renderBox(reqs);
      filterList(reqs);
    }

    let pending = false;
    const schedule = () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; update(); });
    };
    // Auswahl / Status in der Liste
    document.querySelectorAll('#mission-vehicle-group-by-vehicle, #mission-vehicle-group-by-building').forEach(el =>
      new MutationObserver(schedule).observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }));
    // Fahrzeuge auf Anfahrt / vor Ort -> Serverdaten neu holen
    const alarmed = document.querySelector('.alarmed-vehicles');
    // Unsere eigenen Elemente dort (Weiteralarmierung, ETA-Zeilen) zählen nicht: sonst löst jedes Neuzeichnen das nächste aus
    const OWN = '#rh-mbox, .rh-fu, .rh-eta-line';
    const isOwn = n => n.nodeType === 1 && n.matches(OWN);
    const fromGame = r => !r.target.closest?.(OWN) && [...r.addedNodes, ...r.removedNodes].some(n => !isOwn(n));
    if (alarmed) new MutationObserver(records => { if (records.some(fromGame)) refreshOwnVehicles(); })
      .observe(alarmed, { subtree: true, childList: true });
    // Hinweis des Spiels zu fehlenden Fahrzeugen
    const gameHint = document.querySelector('.missing-vehicles');
    if (gameHint) new MutationObserver(schedule).observe(gameHint, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['style'] });

    // ---------- Hotkeys (frei belegbar, nur Alarmieren/Freigeben) ----------
    const MISSION_BUTTONS = {
      alarm: '.alarming-submit',
      alarmClose: '.alarming-submit-close',
      share: '.alarming-submit-share',
      shareClose: '.alarming-submit-share-close',
    };
    // Zum vorherigen/nächsten Einsatz in der Einsatzliste der Leitstelle springen (am Ende geht es von vorn los)
    // Nachbar-Einsatz in der Liste der Leitstelle finden (am Ende geht es von vorn los).
    // undefined = keine Leitstelle (eigener Tab), null = kein anderer Einsatz da
    function neighborMission(step) {
      let top;
      try { top = window.top.document; } catch (e) { return undefined; } // Einsatz in eigenem Tab geöffnet
      if (window.top === window) return undefined;
      const own = [...top.querySelectorAll('#missions-container-own .mission-list-mission[usermissionid]')];
      const shared = [...top.querySelectorAll('#missions-container-shared .mission-list-mission[usermissionid]')];
      const idOf = el => el.getAttribute('usermissionid');
      // in der Liste bleiben, in der der aktuelle Einsatz steht (eigene Einsätze oder Freigaben)
      const list = shared.some(el => idOf(el) === missionId) ? shared : own;
      if (!list.length) return null;
      const i = list.findIndex(el => idOf(el) === missionId);
      const next = i < 0 ? list[step > 0 ? 0 : list.length - 1] : list[(i + step + list.length) % list.length];
      return idOf(next) === missionId ? null : idOf(next); // nur ein Einsatz in der Liste -> null
    }
    // Einsatz genauso öffnen, als hätte man in der Liste darauf geklickt
    function openMission(id) {
      let top;
      try { top = window.top.document; } catch (e) { top = null; }
      const el = top?.querySelector(`.mission-list-mission[usermissionid="${id}"]`);
      const opener = el?.querySelector('.mission-list-content.frame-opener, .frame-opener');
      if (opener) opener.click(); else location.href = 'mission/' + id;
      el?.scrollIntoView({ block: 'nearest' });
    }
    function gotoMission(step) {
      const id = neighborMission(step);
      if (id === undefined) return false;
      if (id) openMission(id);
      return true;
    }

    // Alarmieren und danach zum nächsten Einsatz – erst springen, wenn das Spiel die Alarmierung bestätigt hat
    let alarmNextBusy = false;
    async function alarmAndNext() {
      if (alarmNextBusy) return true;
      const target = neighborMission(1); // vorher merken: die Liste kann sich durch die Alarmierung umsortieren
      if (target === undefined) return false;
      const btn = document.querySelector('.alarming-submit');
      const selected = () => document.querySelectorAll('.mission-vehicle-selected').length;
      const failedShown = () => { const f = document.getElementById('failedAlarming'); return !!f && !f.classList.contains('hidden') && getComputedStyle(f).display !== 'none'; };
      if (btn && !btn.classList.contains('button-disabled') && selected()) {
        alarmNextBusy = true;
        btn.click();
        btn.classList.remove('rh-flash'); void btn.offsetWidth; btn.classList.add('rh-flash');
        const t0 = Date.now();
        while (Date.now() - t0 < 10000 && selected() && !failedShown()) await new Promise(r => setTimeout(r, 100));
        alarmNextBusy = false;
        if (selected() || failedShown()) return true; // nicht (vollständig) alarmiert -> stehen bleiben, damit man es sieht
      }
      if (target) openMission(target);
      return true;
    }

    // ---------- Weiteralarmierung: Fahrzeuge anderer Einsätze für diesen Einsatz vormerken ----------
    const fuCard = document.createElement('div');
    fuCard.className = 'card rh-fu';
    const fuSel = new Set();
    let fuPick = false;
    const FU_BUSY = new Set([3, 4, 7, 8]);
    const FMS_COL = { 1: '#2196F3', 2: '#28a745', 3: '#FFB300', 4: '#DB1111', 6: '#5a5a5a', 7: '#DB115C', 8: '#7A11DB' };
    // Fahrzeugtyp wie in der Wachenliste der Leitstelle ("LF 20"), sonst die Kategorie
    function fuType(v) {
      if (!v) return '';
      let t = '';
      try {
        t = window.top.document.querySelector(`#departments .vehicle[uservehicleid="${v.userVehicleID}"] .vehicle-name span:nth-of-type(2)`)
          ?.textContent.trim().replace(/^\(|\)$/g, '') || '';
      } catch (e) { /* Einsatz in eigenem Tab */ }
      return t || categories?.[catsOfType(v.vehicleID)[0]]?.readableShortName || '';
    }
    // Entfernung zu diesem Einsatz: vom Fahrzeug auf der Karte, sonst von seinem jetzigen Einsatzort
    function fuKm(v) {
      try {
        const missions = window.top.ControlCenter?.missions, here = missions?.[missionId], there = missions?.[v?.userMissionID];
        const at = window.top.vehicles?.[v?.userVehicleID]?.getLatLng?.() || there;
        const km = airKm({ lat: +at.lat, lng: +at.lng }, { lat: +here.lat, lng: +here.lng }) * 1.4; // wie das Spiel: 1,4 × Luftlinie
        return isFinite(km) ? km : null;
      } catch (e) { return null; }
    }
    const fuKmText = km => km === null ? '' : `~${km.toLocaleString('de-DE', { maximumFractionDigits: km < 10 ? 1 : 0 })} km`;
    const fuInfo = (v, name) => `<span class="rh-fu-name">${esc(name)}</span>
      <span class="rh-fu-type">${fuType(v) ? `(${esc(fuType(v))})` : ''}</span><span class="rh-fu-km">${v ? fuKmText(fuKm(v)) : ''}</span>`;
    const fuPill = s => `<span class="rh-fu-st" style="background:${FMS_COL[s] || '#5a5a5a'}">${s}</span>`;
    {
      const st = document.createElement('style');
      st.textContent = `
        .rh-fu { margin-bottom:12px; }
        .rh-fu .card-headline { display:flex; align-items:center; gap:8px; }
        .rh-fu .rh-fu-cnt { margin-left:auto; font-size:11px; padding:0 8px; border-radius:100px; background:rgba(255,255,255,.18); }
        .rh-fu .rh-fu-row { display:flex; align-items:center; gap:8px; padding:5px 2px; font-size:12.5px; }
        .rh-fu .rh-fu-row + .rh-fu-row { border-top:1px solid rgba(255,255,255,.07); }
        .rh-fu .rh-fu-st { flex:none; display:inline-grid; place-items:center; width:20px; height:20px; border-radius:100px; color:#fff;
          font:700 11px Arial, sans-serif; }
        .rh-fu .rh-fu-name { font-weight:700; white-space:nowrap; }
        .rh-fu .rh-fu-type { flex:1; min-width:0; color:#b1b1b1; font-size:11.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .rh-fu .rh-fu-km { flex:none; font-size:11.5px; font-variant-numeric:tabular-nums; white-space:nowrap; }
        .rh-fu .rh-fu-x { flex:none; width:22px; height:22px; padding:0; border:0; border-radius:100px; background:transparent; color:#b1b1b1;
          cursor:pointer; font:700 13px/1 Arial, sans-serif; }
        .rh-fu .rh-fu-x:hover { color:#fff; background:rgba(219,17,17,.6); }
        .rh-fu .rh-fu-pick { cursor:pointer; border-radius:6px; padding-left:6px; padding-right:6px; }
        .rh-fu .rh-fu-pick:hover { background:rgba(255,255,255,.06); }
        .rh-fu .rh-fu-pick.rh-on { background:rgba(40,167,69,.22); box-shadow:inset 3px 0 0 #28a745; }
        .rh-fu .rh-fu-empty { color:#b1b1b1; font-size:12px; padding:2px 0 4px; }
        .rh-fu .rh-fu-acts { display:flex; gap:6px; flex-wrap:wrap; margin-top:8px; }
        .rh-fu .rh-fu-list { max-height:240px; overflow:auto; margin-top:6px; }
        .rh-fu .rh-fu-sub { margin-top:8px; font-size:11px; font-weight:700; letter-spacing:.04em; text-transform:uppercase; color:#b1b1b1; }
      `;
      document.head.appendChild(st);
    }
    {
      const col = document.querySelector('.alarmed-vehicles');
      const after = col?.querySelector('.card.onscene') || col?.querySelector('.card.enroute');
      if (after) after.after(fuCard); else col?.appendChild(fuCard);
    }
    let fuHtml = '';
    function renderFollowup() {
      if (!settings.followup || !fuCard.isConnected) { fuCard.style.display = 'none'; return; }
      fuCard.style.display = '';
      const q = readJSON(FU_KEY, {});
      const mine = Object.entries(q).filter(([, e]) => String(e.to) === missionId);
      const queuedAnywhere = new Set(Object.keys(q));
      const cands = [...ownVehicles.values()]
        .filter(v => FU_BUSY.has(v.fms) && v.userMissionID && String(v.userMissionID) !== missionId && !queuedAnywhere.has(String(v.userVehicleID)))
        .sort((a, b) => (fuKm(a) ?? Infinity) - (fuKm(b) ?? Infinity) || callCmp(a.userVehicleName, b.userVehicleName)); // nächste zuerst
      [...fuSel].forEach(id => { if (!cands.some(v => String(v.userVehicleID) === id)) fuSel.delete(id); });
      const html = `
        <div class="card-headline card-headline-danger"><span>Weiteralarmierung</span>${mine.length ? `<span class="rh-fu-cnt">${mine.length}</span>` : ''}</div>
        <div class="card-body">
          ${mine.length ? mine.map(([vid, e]) => {
            const v = ownVehicles.get(String(vid));
            return `<div class="rh-fu-row" title="fährt danach hierher">${fuPill(v?.fms ?? '?')}${fuInfo(v, e.name)}
              <button type="button" class="rh-fu-x" data-fu-del="${vid}" title="Weiteralarmierung abbrechen">✕</button></div>`;
          }).join('') : '<div class="rh-fu-empty">Kein Fahrzeug vorgemerkt. Vorgemerkte Fahrzeuge fahren nach ihrem Einsatz (Status 1/2) automatisch hierher.</div>'}
          ${fuPick ? `
            <div class="rh-fu-sub">Fahrzeuge an anderen Einsätzen</div>
            <div class="rh-fu-list">${cands.map(v => `
              <div class="rh-fu-row rh-fu-pick${fuSel.has(String(v.userVehicleID)) ? ' rh-on' : ''}" data-fu-pick="${v.userVehicleID}">
                ${fuPill(v.fms)}${fuInfo(v, v.userVehicleName)}
              </div>`).join('') || '<div class="rh-fu-empty">Gerade ist kein eigenes Fahrzeug an einem anderen Einsatz gebunden.</div>'}</div>
            <div class="rh-fu-acts">
              <button type="button" class="button button-round button-success button-xs${fuSel.size ? '' : ' button-disabled'}" data-fu="save">Vormerken${fuSel.size ? ` (${fuSel.size})` : ''}</button>
              <button type="button" class="button button-round button-xs" data-fu="close">Schließen</button>
            </div>` : `
            <div class="rh-fu-acts"><button type="button" class="button button-round button-success button-xs" data-fu="open">+ Fahrzeug vormerken</button></div>`}
        </div>`;
      if (html === fuHtml) return; // nichts Neues: Karte stehen lassen, damit Scrollen und Klicken nicht gestört werden
      fuHtml = html;
      const listTop = fuCard.querySelector('.rh-fu-list')?.scrollTop || 0;
      fuCard.innerHTML = html;
      const list = fuCard.querySelector('.rh-fu-list');
      if (list) list.scrollTop = listTop;
    }
    fuCard.addEventListener('click', e => {
      const del = e.target.closest('[data-fu-del]');
      if (del) {
        const q = readJSON(FU_KEY, {});
        delete q[del.dataset.fuDel];
        localStorage.setItem(FU_KEY, JSON.stringify(q));
        renderFollowup();
        return;
      }
      const pick = e.target.closest('[data-fu-pick]');
      if (pick) {
        const id = pick.dataset.fuPick;
        if (fuSel.has(id)) fuSel.delete(id); else fuSel.add(id);
        renderFollowup();
        return;
      }
      const act = e.target.closest('[data-fu]')?.dataset.fu;
      if (act === 'open') { fuPick = true; refreshOwnVehicles(); renderFollowup(); }
      else if (act === 'close') { fuPick = false; fuSel.clear(); renderFollowup(); }
      else if (act === 'save' && fuSel.size) {
        const q = readJSON(FU_KEY, {});
        fuSel.forEach(id => {
          const v = ownVehicles.get(id);
          if (v) q[id] = { to: +missionId, from: v.userMissionID, name: v.userVehicleName, at: Date.now() };
        });
        localStorage.setItem(FU_KEY, JSON.stringify(q));
        fuSel.clear();
        fuPick = false;
        renderFollowup();
      }
    });
    window.addEventListener('storage', e => { if (e.key === FU_KEY) renderFollowup(); });
    // Solange ausgewählt wird oder etwas vorgemerkt ist: Status der Fahrzeuge aktuell halten
    setInterval(() => {
      if (settings.followup && (fuPick || Object.values(readJSON(FU_KEY, {})).some(e => String(e.to) === missionId))) refreshOwnVehicles();
    }, 5000);

    // ---------- Notarzt-Anzeige neben "Patienten vor Ort" ----------
    {
      const list = document.getElementById('missionPatients');
      const tab = document.querySelector('a.tab[for="patients"]');
      if (list && tab) {
        const st = document.createElement('style');
        st.textContent = `
          .rh-na { display:inline-flex; align-items:center; margin-left:6px; padding:1px 9px; border-radius:100px; background:#DB1111; color:#fff;
            font:700 12px "Segoe UI", sans-serif; vertical-align:middle; white-space:nowrap; }
          .rh-na.rh-ok { background:#28a745; }
          .rh-na.rh-none { background:#5a5f69; }`;
        document.head.appendChild(st);
        const badge = document.createElement('span');
        badge.className = 'rh-na';
        tab.appendChild(badge);
        const renderNa = () => {
          // erledigte Patienten blendet das Spiel einzeln aus (der ganze Reiter ist meist ohnehin verborgen)
          const boxes = [...list.querySelectorAll('[userpatientid]')].filter(b => b.style.display !== 'none');
          const icons = boxes.map(b => b.querySelector('.na-icon')).filter(Boolean);
          const missing = icons.filter(i => !i.classList.contains('text-success')).length;
          const doctors = n => n === 1 ? '1 Notarzt' : `${n} Notärzte`;
          const text = !icons.length ? 'Kein Notarzt nötig'
            : !missing ? `✓ ${doctors(icons.length)} vor Ort`
            : missing < icons.length ? `noch ${doctors(missing)} nötig` : `${doctors(missing)} nötig`;
          badge.style.display = settings.naBadge && boxes.length ? '' : 'none';
          badge.classList.toggle('rh-none', !icons.length);
          badge.classList.toggle('rh-ok', !!icons.length && !missing);
          if (badge.textContent !== text) badge.textContent = text;
        };
        // ohne "style": das Spiel animiert dort laufend den Behandlungsfortschritt
        new MutationObserver(renderNa).observe(list, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
        renderNa();
      }
    }

    // ---------- ETA bei den Fahrzeugen auf Anfahrt: eine schmale Zeile unter dem Funkrufnamen ----------
    {
      const st = document.createElement('style');
      st.textContent = `
        .rh-eta-line { display:flex; align-items:center; gap:6px; margin-top:3px; font:12px/1.2 "Segoe UI", sans-serif;
          color:#FFB300; white-space:nowrap; font-variant-numeric:tabular-nums; }
        .rh-eta-line b { font-weight:700; }
        .rh-eta-line small { color:#b1b1b1; font-size:11px; }
      `;
      document.head.appendChild(st);
    }
    function renderMissionEtas() {
      document.querySelectorAll('.card.enroute tr[uservehicleid]').forEach(tr => {
        const vid = tr.getAttribute('uservehicleid');
        const ms = settings.eta ? etaMs(vid) : null;
        const cell = tr.querySelector('a[href^="vehicle/"]')?.closest('td') || tr.children[1];
        let line = cell?.querySelector('.rh-eta-line');
        if (ms === null || !cell) { line?.remove(); return; }
        if (!line) {
          line = document.createElement('div');
          line.className = 'rh-eta-line';
          line.title = 'Voraussichtliche Ankunft am Einsatzort';
          line.innerHTML = '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/></svg><b></b><small></small>';
          cell.appendChild(line);
        }
        line.querySelector('b').textContent = fmtEta(ms);
        line.querySelector('small').textContent = '· an ' + etaClock(ms) + ' Uhr';
      });
    }
    setInterval(renderMissionEtas, 1000);

    // gibt true zurück, wenn das Kürzel zu einer Aktion gehört
    function handleCombo(combo, typing) {
      if (!settings.hotkeys || !combo) return false;
      if (typing && needsFreeFocus(combo)) return false;
      if (settings.keys.prevMission === combo) return gotoMission(-1);
      if (settings.keys.nextMission === combo) return gotoMission(1);
      if (settings.keys.alarmNext === combo) { alarmAndNext(); return true; }
      const action = Object.keys(MISSION_BUTTONS).find(a => settings.keys[a] === combo);
      if (!action) return false;
      const btn = document.querySelector(MISSION_BUTTONS[action]);
      if (!btn) return false;
      if (!btn.classList.contains('button-disabled')) {
        btn.click();
        btn.classList.remove('rh-flash'); void btn.offsetWidth; btn.classList.add('rh-flash');
      }
      return true;
    }
    document.addEventListener('keydown', e => {
      if (e.repeat) return;
      if (handleCombo(comboFromEvent(e), isTypingEl(e.target))) e.preventDefault();
    });
    // damit die Leitstelle Tasten weiterreichen kann, solange der Fokus noch dort liegt
    window.__rhHotkey = handleCombo;

    // Änderungen aus dem Kontrollzentrum der Leitstelle sofort übernehmen
    window.addEventListener('storage', e => { if (e.key === SETTINGS_KEY) update(); });

    Promise.all([loadCategories(), loadMissionType()]).then(([c, m]) => {
      categories = c;
      missionType = m;
      update();
      refreshOwnVehicles();
    }).catch(e => console.warn('[ReSi-Helfer] Einsatzdaten konnten nicht geladen werden', e));
  }

  // =====================================================================
  // EINSATZ ANLEGEN: Hotkeys + Cursor direkt ins Einsatzstichwort
  // =====================================================================
  function runMissionNewFrame() {
    // Cursor sofort ins Feld "Einsatzstichwort" setzen, damit man direkt lostippen kann
    if (settings.missionNewFocus) {
      const focusKeyword = () => {
        const input = document.getElementById('newMissionNameInput');
        if (!input || document.activeElement === input) return;
        input.focus({ preventScroll: true });
        input.setSelectionRange?.(input.value.length, input.value.length);
      };
      focusKeyword();
      setTimeout(focusKeyword, 150); // das Fenster blendet sich erst noch ein
    }

    const FORM_BUTTONS = { create: '#missionNewSave', createOpen: '#missionNewOpen' };
    function handleCombo(combo, typing) {
      if (!settings.hotkeys || !combo) return false;
      const action = Object.keys(FORM_BUTTONS).find(a => settings.keys[a] === combo);
      if (!action || (typing && needsFreeFocus(combo))) return false;
      const btn = document.querySelector(FORM_BUTTONS[action]);
      if (btn && !btn.disabled) btn.click();
      return true;
    }
    // Capture-Phase, damit das Spiel Enter nicht vorher für die Vorschlagsliste verbraucht
    document.addEventListener('keydown', e => {
      if (e.repeat) return;
      if (handleCombo(comboFromEvent(e), isTypingEl(e.target))) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    window.__rhHotkey = handleCombo;
  }

  // =====================================================================
  // FAHRZEUG-SHOP: Kauf-Assistent – was laut Realbau-Soll fehlt, und welcher Funkrufname als Nächstes dran ist
  // =====================================================================
  function runVehicleShopFrame() {
    if (!settings.buyAssist) return;
    const header = document.querySelector('.detail-header');
    const buildingId = document.querySelector('.detail-title[userdepartmentid]')?.getAttribute('userdepartmentid')
      || location.pathname.match(/vehicleShop\/(\d+)/)?.[1];
    if (!header || !buildingId) return;

    const style = document.createElement('style');
    style.textContent = `
      .rh-ka-sum { margin:10px 0 14px; }
      .rh-ka-sum .card-headline { display:flex; align-items:center; gap:8px; }
      .rh-ka-sum .rh-ka-total { margin-left:auto; font-weight:400; font-size:12.5px; opacity:.9; }
      .rh-ka-chips { display:flex; flex-wrap:wrap; gap:6px; }
      .rh-ka-chip { display:inline-flex; align-items:center; gap:6px; padding:3px 10px; border-radius:100px; border:2px solid #DB1111;
        background:transparent; color:#fff; font:700 12px Arial, sans-serif; cursor:pointer; }
      .rh-ka-chip:hover { background:rgba(219,17,17,.18); }
      .rh-ka-chip small { font-weight:400; color:#b1b1b1; }
      .rh-ka-done { color:#28a745; font-size:12.5px; font-weight:700; }
      .rh-ka-hint { color:#b1b1b1; font-size:12px; margin-top:8px; }
      .rh-ka-hint a { color:#fff; cursor:pointer; text-decoration:underline; }
      .element-card.rh-ka-miss { box-shadow:0 0 0 2px #DB1111; }
      .element-card.rh-ka-ok { box-shadow:0 0 0 2px #28a745; }
      .element-card.rh-ka-flash { animation:rh-ka-flash 1.2s ease 2; }
      @keyframes rh-ka-flash { 50% { box-shadow:0 0 0 5px #DB1111; } }
      .rh-ka { margin-top:8px; padding:6px 8px; border-radius:6px; background:#21242b; font-size:12px; line-height:1.5; }
      .rh-ka-row { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
      .rh-ka-badge { padding:0 8px; border-radius:100px; font-weight:700; font-size:11px; color:#fff; }
      .rh-ka-badge.rh-miss { background:#DB1111; }
      .rh-ka-badge.rh-ok { background:#28a745; }
      .rh-ka-call { font-weight:700; }
      .rh-ka-copy { display:inline-flex; align-items:center; justify-content:center; width:22px; height:22px; padding:0; border:0;
        border-radius:100px; background:transparent; color:#b1b1b1; cursor:pointer; font-size:11px; }
      .rh-ka-copy:hover { color:#fff; background:rgba(255,255,255,.1); }
      .rh-ka-copy.rh-done { color:#28a745; font-weight:700; }
      .rh-ka-copy svg { width:11px; height:11px; }
    `;
    document.head.appendChild(style);

    const sum = document.createElement('div');
    sum.className = 'card rh-ka-sum';
    header.after(sum);
    const nf = n => Number(n).toLocaleString('de-DE');
    let vehicles = [];

    const copyBtn = text => `<button type="button" class="rh-ka-copy" data-copy="${esc(text)}" title="Funkrufnamen kopieren">${faIcon('copy')}</button>`;

    function render() {
      const soll = readJSON(RB_KEY, {})[buildingId] || {};
      const names = readJSON(RBN_KEY, {})[buildingId] || {};
      const ist = new Map();
      vehicles.forEach(v => ist.set(v.vehicleID, (ist.get(v.vehicleID) || 0) + 1));
      const existing = new Set(vehicles.map(v => normCall(v.userVehicleName)));
      const missing = [];
      document.querySelectorAll('.element-card[vehicleid]').forEach(card => {
        const id = +card.getAttribute('vehicleid');
        const s = +soll[id] || 0, i = ist.get(id) || 0, miss = Math.max(0, s - i);
        card.classList.toggle('rh-ka-miss', miss > 0);
        card.classList.toggle('rh-ka-ok', s > 0 && !miss);
        let box = card.querySelector('.rh-ka');
        if (!s) { box?.remove(); return; }
        if (!box) {
          box = document.createElement('div');
          box.className = 'rh-ka';
          card.querySelector('.element-card-description')?.appendChild(box);
        }
        // noch nicht vergebene Funkrufnamen in der geplanten Reihenfolge
        const open = (names[id] || []).slice(0, s).filter(n => n && !existing.has(normCall(n)));
        const name = card.querySelector('.element-card-description-name')?.textContent.trim() || `Typ ${id}`;
        const price = +(card.querySelector('[currency="muenzen"]')?.getAttribute('amount') || '').replace(/\D/g, '') || 0;
        if (miss) missing.push({ id, name, miss, price, next: open[0] || '' });
        box.innerHTML = `
          <div class="rh-ka-row">
            <span class="rh-ka-badge ${miss ? 'rh-miss' : 'rh-ok'}">${miss ? `fehlt ${miss}` : 'vollständig'}</span>
            <span>Soll ${s} · vorhanden ${i}</span>
          </div>
          ${miss && open.length ? `<div class="rh-ka-row">Nächster Funkrufname: <span class="rh-ka-call">${esc(open[0])}</span>${copyBtn(open[0])}
            ${miss > 1 && open.length > 1 ? `<small style="color:#b1b1b1">danach ${open.slice(1, miss).map(esc).join(', ')}</small>` : ''}</div>` : ''}`;
        renderFa(box);
      });
      const total = missing.reduce((t, m) => t + m.miss * m.price, 0);
      const hasSoll = Object.values(soll).some(n => +n > 0);
      sum.innerHTML = `
        <div class="card-headline card-headline-danger">
          <span>Kauf-Assistent · Realbau</span>
          ${missing.length ? `<span class="rh-ka-total">${missing.reduce((t, m) => t + m.miss, 0)} fehlen · ${nf(total)} Münzen</span>` : ''}
        </div>
        <div class="card-body">
          ${!hasSoll ? `<div class="rh-ka-hint">Für diese Wache ist noch kein Soll eingetragen. <a data-rh-open>Im Realbau eintragen</a></div>`
            : missing.length ? `<div class="rh-ka-chips">${missing.map(m => `
                <button type="button" class="rh-ka-chip" data-goto="${m.id}" title="Zum Fahrzeug springen">${m.miss}× ${esc(m.name)}${m.next ? ` <small>${esc(m.next)}</small>` : ''}</button>`).join('')}</div>
              <div class="rh-ka-hint">Klick springt zum Fahrzeug. Nach dem Kauf den Funkrufnamen per ${faIcon('copy')} kopieren und beim Fahrzeug eintragen.</div>`
            : '<div class="rh-ka-done">✓ Alles laut Soll vorhanden.</div>'}
        </div>`;
      renderFa(sum);
    }

    async function load() {
      try {
        vehicles = (await fetch('/api/userVehicles').then(r => r.json())).filter(v => String(v.userBuildingID) === String(buildingId));
      } catch (e) { /* dann ohne Ist */ }
      render();
    }

    document.addEventListener('click', async e => {
      const copy = e.target.closest('.rh-ka-copy');
      if (copy) {
        e.stopPropagation();
        const ok = await copyToClipboard(copy.dataset.copy);
        copy.innerHTML = ok ? '✓' : '✗';
        copy.classList.toggle('rh-done', ok);
        setTimeout(() => { copy.innerHTML = faIcon('copy'); copy.classList.remove('rh-done'); renderFa(copy); }, 1400);
        return;
      }
      const go = e.target.closest('.rh-ka-chip');
      if (go) {
        const card = document.querySelector(`.element-card[vehicleid="${go.dataset.goto}"]`);
        card?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        card?.classList.remove('rh-ka-flash'); void card?.offsetWidth; card?.classList.add('rh-ka-flash');
        return;
      }
      if (e.target.closest('[data-rh-open]')) { try { window.top.__rhOpenRealbau?.(buildingId); } catch (err) { /* eigener Tab */ } return; }
      // nach einem Kauf den Bestand neu laden
      if (e.target.closest('.vehicle-buy')) [2500, 6000].forEach(t => setTimeout(load, t));
    }, true);
    window.addEventListener('storage', e => { if (e.key === RB_KEY || e.key === RBN_KEY) render(); });
    load();
  }

  // =====================================================================
  // GEBÄUDE-KAUF: vorgemerkte Wachen anzeigen (Gebäude-Shop und "Neue Wache"-Fenster)
  // =====================================================================
  function runBuildingShopFrame() {
    if (!settings.plannedInShop) return;
    const header = document.querySelector('.detail-header');
    if (!header) return;
    // im "Neue Wache"-Fenster ist der Gebäudetyp in der Adresse: departmentNew/1
    const typeHere = +(location.pathname.match(/departmentNew\/(\d+)/)?.[1] || 0);
    const nameInput = document.getElementById('newDepartmentName');
    const searchInput = document.getElementById('locationSearchInput');
    const searchBtn = document.getElementById('locationSearchBtn');

    const style = document.createElement('style');
    style.textContent = `
      .rh-plw { margin:10px 0 14px; }
      .rh-plw .card-headline { display:flex; align-items:center; gap:8px; cursor:pointer; user-select:none; }
      .rh-plw .rh-plw-caret { margin-left:auto; transition:transform .15s; }
      .rh-plw.rh-collapsed .rh-plw-caret { transform:rotate(-90deg); }
      .rh-plw.rh-collapsed .card-body { display:none; }
      .rh-plw .rh-plw-item { padding:8px 0; }
      .rh-plw .rh-plw-item + .rh-plw-item { border-top:1px solid rgba(255,255,255,.08); }
      .rh-plw .rh-plw-item.rh-other { opacity:.55; }
      .rh-plw .rh-plw-line { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
      .rh-plw .rh-plw-name { font-weight:700; font-size:14px; }
      .rh-plw .rh-plw-type { font-size:11px; padding:0 8px; border-radius:100px; background:#3c414b; color:#ddd; }
      .rh-plw .rh-plw-addr { color:#b1b1b1; font-size:12.5px; margin-top:3px; }
      .rh-plw .rh-plw-copy { display:inline-flex; align-items:center; justify-content:center; width:22px; height:22px; padding:0;
        border:0; border-radius:100px; background:transparent; color:#b1b1b1; cursor:pointer; font-size:11px; }
      .rh-plw .rh-plw-copy:hover { color:#fff; background:rgba(255,255,255,.1); }
      .rh-plw .rh-plw-copy.rh-done { color:#28a745; font-weight:700; }
      .rh-plw .rh-plw-copy svg { width:11px; height:11px; }
      .rh-plw .rh-plw-acts { display:flex; gap:6px; flex-wrap:wrap; margin-top:6px; }
      .rh-plw .rh-plw-empty { color:#b1b1b1; font-size:12.5px; }
    `;
    document.head.appendChild(style);

    const card = document.createElement('div');
    card.className = 'card rh-plw';
    header.after(card);

    const copyBtn = (text, what) => text
      ? `<button type="button" class="rh-plw-copy" data-copy="${esc(text)}" title="${what} kopieren">${faIcon('copy')}</button>` : '';

    function render() {
      const planned = readJSON(RBP_KEY, []);
      let types = {};
      try { types = readJSON('resiHelfer.buildingNames', {}); } catch (e) { /* egal */ }
      // passende Typen zuerst, die anderen ausgegraut darunter
      const list = planned.slice().sort((a, b) => ((+b.buildingType === typeHere) - (+a.buildingType === typeHere)) || callCmp(a.name, b.name));
      const matching = list.filter(p => +p.buildingType === typeHere).length;
      card.style.display = planned.length ? '' : 'none';
      card.innerHTML = `
        <div class="card-headline card-headline-danger">
          <span>Vorgemerkte Wachen (${typeHere ? `${matching} passend · ` : ''}${planned.length})</span>
          <span class="rh-plw-caret">▾</span>
        </div>
        <div class="card-body">
          ${list.map(p => {
            const other = typeHere && +p.buildingType !== typeHere;
            return `
            <div class="rh-plw-item${other ? ' rh-other' : ''}">
              <div class="rh-plw-line">
                <span class="rh-plw-name">${esc(p.name)}</span>${copyBtn(p.name, 'Namen')}
                ${types[p.buildingType] ? `<span class="rh-plw-type">${esc(types[p.buildingType])}</span>` : ''}
              </div>
              ${p.note ? `<div class="rh-plw-line rh-plw-addr">📍 ${esc(p.note)}${copyBtn(p.note, 'Adresse')}</div>` : ''}
              ${nameInput && !other ? `<div class="rh-plw-acts">
                <button type="button" class="button button-round button-success button-xs" data-fill-name="${esc(p.name)}">Name eintragen</button>
                ${p.note && searchInput ? `<button type="button" class="button button-round button-success button-xs" data-fill-addr="${esc(p.note)}">Adresse suchen</button>` : ''}
              </div>` : ''}
            </div>`;
          }).join('') || '<div class="rh-plw-empty">Keine vorgemerkten Wachen.</div>'}
          ${typeHere && !matching && planned.length ? '<div class="rh-plw-empty">Für diesen Gebäudetyp ist keine Wache vorgemerkt.</div>' : ''}
        </div>`;
      card.classList.toggle('rh-collapsed', localStorage.getItem('resiHelfer.plannedShopOpen') === '0');
      renderFa(card);
    }

    card.addEventListener('click', async e => {
      const copy = e.target.closest('[data-copy]');
      if (copy) {
        const ok = await copyToClipboard(copy.dataset.copy);
        copy.innerHTML = ok ? '✓' : '✗';
        copy.classList.toggle('rh-done', ok);
        setTimeout(() => { copy.innerHTML = faIcon('copy'); copy.classList.remove('rh-done'); renderFa(copy); }, 1400);
        return;
      }
      const fillName = e.target.closest('[data-fill-name]');
      if (fillName && nameInput) {
        nameInput.value = fillName.dataset.fillName;
        nameInput.dispatchEvent(new Event('input', { bubbles: true }));
        nameInput.dispatchEvent(new Event('change', { bubbles: true }));
        nameInput.focus();
        return;
      }
      const fillAddr = e.target.closest('[data-fill-addr]');
      if (fillAddr && searchInput) {
        searchInput.value = fillAddr.dataset.fillAddr;
        searchInput.dispatchEvent(new Event('input', { bubbles: true }));
        searchInput.dispatchEvent(new Event('keyup', { bubbles: true }));
        searchBtn?.classList.remove('button-disabled');
        searchBtn?.click(); // Ortssuche des Spiels: setzt die Markierung auf der Karte
        return;
      }
      if (e.target.closest('.card-headline')) {
        localStorage.setItem('resiHelfer.plannedShopOpen', card.classList.contains('rh-collapsed') ? '1' : '0');
        render();
      }
    });
    window.addEventListener('storage', e => { if (e.key === RBP_KEY) render(); });
    render();
  }

  // =====================================================================
  // WACHENFENSTER: Realbau-Karte (Soll/Ist + vorgemerkte Funkrufnamen) im Reiter "Fahrzeuge"
  // =====================================================================
  async function runRealbauDept() {
    if (!settings.realbauDept) return;
    const tab = document.getElementById('tab_department_vehicles');
    if (!tab) return;
    let buildingId;
    try { buildingId = String(USER_BUILDING_ID); } catch (e) { buildingId = location.pathname.match(/department\/(\d+)/)?.[1]; }
    if (!buildingId) return;

    const style = document.createElement('style');
    style.textContent = `
      .rh-rbd .card-headline { display:flex; align-items:center; gap:10px; cursor:pointer; user-select:none; }
      .rh-rbd .rh-rbd-caret { transition:transform .15s; }
      .rh-rbd.rh-collapsed .rh-rbd-caret { transform:rotate(-90deg); }
      .rh-rbd.rh-collapsed .card-body { display:none; }
      .rh-rbd.rh-collapsed .card-headline { border-radius:15px; }
      .rh-rbd .rh-rbd-prog { margin-left:auto; font-weight:700; }
      .rh-rbd .rh-rbd-bar { width:110px; height:6px; border-radius:3px; background:rgba(0,0,0,.3); overflow:hidden; }
      .rh-rbd .rh-rbd-bar i { display:block; height:100%; background:#fff; }
      .rh-rbd .rh-rbd-sum { margin:0 0 8px; color:#b1b1b1; font-size:13px; }
      .rh-rbd .rh-rbd-chip { display:inline-block; padding:1px 9px; border-radius:100px; font-size:11.5px; font-weight:700; white-space:nowrap; color:#fff; }
      .rh-rbd .rh-green { background:#28a745; } .rh-rbd .rh-red { background:#DB1111; } .rh-rbd .rh-gray { background:#3c414b; color:#ddd; }
      .rh-rbd .rh-rbd-calls { display:flex; flex-wrap:wrap; gap:4px; margin-top:3px; }
      .rh-rbd .rh-rbd-call { font-size:11px; padding:0 8px; border-radius:100px; background:#3c414b; color:#ddd; white-space:nowrap; }
      .rh-rbd .rh-rbd-call.rh-here { background:rgba(40,167,69,.25); color:#7ee29a; }
      .rh-rbd .rh-rbd-call { display:inline-flex; align-items:center; gap:4px; }
      .rh-rbd .rh-rbd-copy { display:inline-flex; align-items:center; justify-content:center; width:18px; height:18px; margin-right:-5px;
        padding:0; border:0; border-radius:100px; background:transparent; color:inherit; opacity:.65; cursor:pointer; font-size:10px; }
      .rh-rbd .rh-rbd-copy:hover { opacity:1; background:rgba(255,255,255,.12); }
      .rh-rbd .rh-rbd-copy.rh-done { opacity:1; color:#28a745; font-weight:700; }
      .rh-rbd .rh-rbd-copy svg { width:10px; height:10px; }
      .rh-rbd .rh-rbd-cost { text-align:right; color:#ff4d4d; white-space:nowrap; }
      .rh-rbd .rh-rbd-foot { display:flex; justify-content:flex-end; margin-top:10px; }
    `;
    document.head.appendChild(style);

    const card = document.createElement('div');
    card.className = 'card rh-rbd';
    card.innerHTML = `<div class="card-headline card-headline-danger"><span>Realbau – Soll/Ist</span></div><div class="card-body">Lade …</div>`;
    tab.appendChild(card);
    const body = card.querySelector('.card-body');
    const head = card.querySelector('.card-headline');

    let catalog = [], vehicles = [], building = null, bType = null;
    try {
      const [buildings, vs] = await Promise.all([
        fetch('/api/userBuildings').then(r => r.json()),
        fetch('/api/userVehicles').then(r => r.json()),
      ]);
      const b = buildings.find(x => String(x.userBuildingID) === buildingId);
      building = b;
      vehicles = vs.filter(v => String(v.userBuildingID) === buildingId);
      catalog = b ? await shopCatalog(buildingId, b.buildingType) : [];
      bType = b ? (await fetch('/api/buildings').then(r => r.json()).catch(() => [])).find(t => t.buildingID === b.buildingType) : null;
    } catch (e) {
      body.textContent = 'Realbau-Daten konnten nicht geladen werden.';
      return;
    }
    const byId = new Map(catalog.map(v => [v.id, v]));
    const nf = n => Number(n).toLocaleString('de-DE');
    const openEditor = () => { try { window.top.__rhOpenRealbau?.(buildingId); } catch (e) { /* eigener Tab */ } };

    function render() {
      const soll = readJSON(RB_KEY, {})[buildingId] || {};
      const names = readJSON(RBN_KEY, {})[buildingId] || {};
      const ist = new Map();
      vehicles.forEach(v => ist.set(v.vehicleID, (ist.get(v.vehicleID) || 0) + 1));
      const existing = new Set(vehicles.map(v => normCall(v.userVehicleName)));
      const ids = [...new Set([...Object.keys(soll).map(Number), ...ist.keys()])];
      const rows = sortRealbauRows(ids.map(id => {
        const s = +soll[id] || 0, i = ist.get(id) || 0, v = byId.get(id) || { name: `Typ ${id}`, task: '', coins: 0 };
        const calls = ((names[id] || []).slice(0, s)).filter(Boolean).map(n => ({ n, here: existing.has(normCall(n)) }));
        const sortName = rowSortName((names[id] || []).slice(0, s), vehicles.filter(x => x.vehicleID === id).map(x => x.userVehicleName));
        return { ...v, id, s, i, calls, sortName, missing: Math.max(0, s - i) };
      }), readJSON(RBO_KEY, {})[buildingId]);
      const sollSum = rows.reduce((t, r) => t + r.s, 0);
      const done = rows.reduce((t, r) => t + Math.min(r.s, r.i), 0);
      const cost = rows.reduce((t, r) => t + r.missing * r.coins, 0);
      const missingSum = rows.reduce((t, r) => t + r.missing, 0);
      const cap = readCapacity(document.body);
      if (building) learnSlotBase(building.buildingType, building.level, cap);
      const exp = expansion(building?.level || 1, vehicles.length + missingSum, bType?.maxLevel, slotBase(building?.buildingType));

      head.innerHTML = `<span>Realbau – Soll/Ist</span>${sollSum ? `<span class="rh-rbd-prog">${done} / ${sollSum}</span>
        <span class="rh-rbd-bar"><i style="width:${Math.round(done / sollSum * 100)}%"></i></span>` : '<span class="rh-rbd-prog"></span>'}
        <span class="rh-rbd-caret" title="Ein-/ausklappen">▾</span>`;

      if (!sollSum) {
        body.innerHTML = `<div class="rh-rbd-sum">Für diese Wache ist noch kein Soll hinterlegt.</div>
          <div class="rh-rbd-foot"><button class="button button-round button-success button-xs" data-rbd="edit">Soll festlegen</button></div>`;
        return;
      }
      const missingList = rows.filter(r => r.missing).map(r => `${r.missing > 1 ? r.missing + '× ' : ''}${esc(r.name)}`);
      body.innerHTML = `
        <div class="rh-rbd-sum">${missingList.length
          ? `Es fehlen noch: <b>${missingList.join(', ')}</b>${cost || exp.cost ? ` · ca. <b>${nf(cost + exp.cost)}</b> Münzen` : ''}${exp.cost
            ? ` <span style="opacity:.75">(Fahrzeuge ${nf(cost)} + Ausbau ${exp.slots} ${exp.slots === 1 ? 'Stellplatz' : 'Stellplätze'} ${nf(exp.cost)})</span>` : ''}${exp.blocked
            ? ` · <span style="color:#ff4d4d">⚠ ${exp.blocked} Fahrzeug(e) passen selbst auf Höchststufe nicht</span>` : ''}`
          : '<b style="color:#28a745">Alle geplanten Fahrzeuge sind vorhanden ✓</b>'}</div>
        <table class="table-space striped">
          <thead><tr><th>Fahrzeug</th><th>Ist / Soll</th><th>Status</th><th>Kosten</th></tr></thead>
          <tbody>${rows.map(r => `
            <tr>
              <td><b>${esc(r.name)}</b>${r.task ? ` <span style="opacity:.6;font-size:.85em">${esc(r.task)}</span>` : ''}
                ${r.calls.length ? `<div class="rh-rbd-calls">${r.calls.map(c =>
                  `<span class="rh-rbd-call${c.here ? ' rh-here' : ''}" title="${c.here ? 'Ein Fahrzeug mit diesem Funkrufnamen steht schon an der Wache' : 'Vorgemerkter Funkrufname'}">${c.here ? '✓ ' : ''}${esc(c.n)}<button type="button" class="rh-rbd-copy" data-copy="${esc(c.n)}" title="Funkrufnamen kopieren">${faIcon('copy')}</button></span>`).join('')}</div>` : ''}</td>
              <td><b>${r.i} / ${r.s}</b></td>
              <td>${!r.s ? '<span class="rh-rbd-chip rh-gray">nicht im Soll</span>'
                : r.missing ? `<span class="rh-rbd-chip rh-red">fehlt ${r.missing}</span>` : '<span class="rh-rbd-chip rh-green">✓</span>'}</td>
              <td class="rh-rbd-cost">${r.missing && r.coins ? nf(r.missing * r.coins) : ''}</td>
            </tr>`).join('')}</tbody>
        </table>
        <div class="rh-rbd-foot"><button class="button button-round button-success button-xs" data-rbd="edit">Soll bearbeiten</button></div>`;
      renderFa(body); // Kopier-Symbole aus der Font-Awesome-Bibliothek des Spiels
    }

    // Ein-/Ausklappen über die Kopfzeile – Zustand je Wache merken ({ wachenId: true } = zugeklappt)
    const CLOSED_KEY = 'resiHelfer.realbauDeptClosed';
    localStorage.removeItem('resiHelfer.realbauDeptOpen'); // alter Schalter galt für alle Wachen gleichzeitig
    const applyOpen = () => card.classList.toggle('rh-collapsed', !!readJSON(CLOSED_KEY, {})[buildingId]);
    head.addEventListener('click', () => {
      const closed = readJSON(CLOSED_KEY, {});
      if (card.classList.contains('rh-collapsed')) delete closed[buildingId]; else closed[buildingId] = true;
      localStorage.setItem(CLOSED_KEY, JSON.stringify(closed));
      applyOpen();
    });
    applyOpen();
    card.addEventListener('click', async e => {
      const copy = e.target.closest('[data-copy]');
      if (copy) {
        e.stopPropagation();
        const ok = await copyToClipboard(copy.dataset.copy);
        copy.innerHTML = ok ? '✓' : '✗';
        copy.classList.toggle('rh-done', ok);
        copy.title = ok ? 'Kopiert!' : 'Kopieren nicht möglich';
        setTimeout(() => {
          copy.innerHTML = faIcon('copy');
          copy.classList.remove('rh-done');
          copy.title = 'Funkrufnamen kopieren';
          renderFa(copy);
        }, 1400);
        return;
      }
      if (e.target.closest('[data-rbd="edit"]')) openEditor();
    });
    // Änderungen im Kontrollzentrum sofort übernehmen
    window.addEventListener('storage', e => { if (e.key === RB_KEY || e.key === RBN_KEY) render(); });
    render();
  }

  // =====================================================================
  // WACHENFENSTER: Mehrfachauswahl beim Personal
  // (Fahrzeug zuweisen / Lehrgänge vormerken für mehrere Personen auf einmal)
  // =====================================================================
  function runPersonnelMulti() {
    if (!settings.personnelMulti) return;
    const table = document.getElementById('personal');
    if (!table) return;
    const rows = () => [...table.querySelectorAll('tbody tr[userpersonalid]')];
    const idOf = tr => tr.getAttribute('userpersonalid');
    const courses = (() => { try { return typeof COURSES !== 'undefined' ? COURSES : []; } catch (e) { return []; } })();
    const vehicles = () => { try { return typeof USER_DEPARTMENT_VEHICLES !== 'undefined' ? USER_DEPARTMENT_VEHICLES : []; } catch (e) { return []; } };
    const selected = new Set();
    let lastIndex = -1, busy = false;

    const style = document.createElement('style');
    style.textContent = `
      #rh-pm-bar { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin:0 0 10px; padding:8px 10px;
        background:#21242b; border-radius:12.5px; font-size:12.5px; }
      #rh-pm-bar .rh-pm-count { font-weight:700; min-width:90px; }
      #rh-pm-bar select, #rh-pm-bar button { border:2px solid #b1b1b1; background:transparent; color:#b1b1b1; border-radius:100px;
        font:700 12px Arial, sans-serif; padding:3px 12px; cursor:pointer; }
      #rh-pm-bar select { background:#282c35; color:#fff; max-width:240px; }
      #rh-pm-bar button:hover:not([disabled]) { border-color:#fff; color:#fff; }
      #rh-pm-bar button.rh-pm-go { border-color:#28a745; color:#28a745; }
      #rh-pm-bar button.rh-pm-go:hover:not([disabled]) { background:#28a745; color:#fff; }
      #rh-pm-bar button[disabled] { opacity:.35; cursor:default; }
      #rh-pm-bar .rh-pm-progress { margin-left:auto; color:#b1b1b1; }
      #personal .rh-pm-box, #personal .rh-pm-all { width:15px; height:15px; margin:0 8px 0 0; vertical-align:middle;
        accent-color:#28a745; cursor:pointer; }
      #personal tr.rh-pm-sel td { background:rgba(40,167,69,.14) !important; }
      #personal tr > :first-child { white-space:nowrap; }
    `;
    document.head.appendChild(style);

    // Kästchen in die erste Zelle setzen – keine neue Spalte, sonst stimmen die Spalten-Nummern des Spiels nicht mehr
    const thFirst = table.querySelector('thead tr th');
    thFirst?.insertAdjacentHTML('afterbegin', '<input type="checkbox" class="rh-pm-all" title="Alle auswählen">');
    function addBoxes() {
      rows().forEach(tr => {
        if (tr.querySelector('.rh-pm-box') || !tr.cells[0]) return;
        tr.cells[0].insertAdjacentHTML('afterbegin', '<input type="checkbox" class="rh-pm-box" title="Auswählen (Shift = Bereich)">');
      });
    }
    addBoxes();
    new MutationObserver(addBoxes).observe(table.querySelector('tbody') || table, { childList: true });

    const bar = document.createElement('div');
    bar.id = 'rh-pm-bar';
    bar.innerHTML = `
      <span class="rh-pm-count"></span>
      <select class="rh-pm-pick" title="Personen nach Merkmal auswählen">
        <option value="">Auswählen …</option>
        <option value="all">Alle</option>
        <option value="none">Keine</option>
        <option value="noveh">Ohne zugeordnetes Fahrzeug</option>
        <option value="veh">Mit zugeordnetem Fahrzeug</option>
        ${courses.map(c => `<option value="nocourse:${c.id}">Ohne Lehrgang „${c.name}“</option>`).join('')}
      </select>
      <button class="rh-pm-go" data-pm="assign">Fahrzeug zuweisen</button>
      <button class="rh-pm-go" data-pm="courses">Lehrgänge vormerken</button>
      <span class="rh-pm-progress"></span>`;
    table.parentNode.insertBefore(bar, table);

    function sync() {
      const valid = new Set(rows().map(idOf));
      [...selected].forEach(id => { if (!valid.has(id)) selected.delete(id); });
      rows().forEach(tr => {
        const on = selected.has(idOf(tr));
        tr.classList.toggle('rh-pm-sel', on);
        const box = tr.querySelector('.rh-pm-box');
        if (box) box.checked = on;
      });
      const all = table.querySelector('.rh-pm-all');
      if (all) { all.checked = selected.size > 0 && selected.size === rows().length; all.indeterminate = selected.size > 0 && !all.checked; }
      bar.querySelector('.rh-pm-count').textContent = `${selected.size} ausgewählt`;
      bar.querySelectorAll('[data-pm]').forEach(b => { b.disabled = busy || !selected.size; });
    }

    table.addEventListener('mousedown', e => { if (e.shiftKey && e.target.closest('.rh-pm-box')) e.preventDefault(); });
    table.addEventListener('click', e => {
      const all = e.target.closest('.rh-pm-all');
      if (all) { rows().forEach(tr => all.checked ? selected.add(idOf(tr)) : selected.delete(idOf(tr))); return sync(); }
      const box = e.target.closest('.rh-pm-box');
      if (!box) return;
      const list = rows(), tr = box.closest('tr'), i = list.indexOf(tr);
      if (e.shiftKey && lastIndex >= 0) { // Bereich von der letzten Auswahl bis hier
        const [a, b] = [Math.min(lastIndex, i), Math.max(lastIndex, i)];
        list.slice(a, b + 1).forEach(r => box.checked ? selected.add(idOf(r)) : selected.delete(idOf(r)));
      } else box.checked ? selected.add(idOf(tr)) : selected.delete(idOf(tr));
      lastIndex = i;
      sync();
    });

    const hasVehicle = tr => !!tr.querySelector('.editAssignedVehicle')?.getAttribute('assigneduservehicleid');
    bar.querySelector('.rh-pm-pick').addEventListener('change', e => {
      const v = e.target.value;
      e.target.value = '';
      if (!v) return;
      if (v === 'none') selected.clear();
      else rows().forEach(tr => {
        let take = v === 'all';
        if (v === 'noveh') take = !hasVehicle(tr);
        if (v === 'veh') take = hasVehicle(tr);
        if (v.startsWith('nocourse:')) take = !tr.querySelector(`[solvedcourseid="${v.slice(9)}"]`);
        if (take) selected.add(idOf(tr));
      });
      sync();
    });

    // Aufruf der Spiel-Schnittstelle als Promise (mit Zeitlimit, falls keine Antwort kommt)
    const api = data => new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Zeitüberschreitung')), 15000);
      try {
        callApi('api/userPersonal', data, r => { clearTimeout(timer); resolve(r); }, false, err => { clearTimeout(timer); reject(err); });
      } catch (err) { clearTimeout(timer); reject(err); }
    });

    async function runBatch(ids, makeData, label) {
      busy = true; sync();
      const progress = bar.querySelector('.rh-pm-progress');
      let ok = 0, failed = 0;
      for (const [n, id] of ids.entries()) {
        progress.textContent = `${label} … ${n + 1} / ${ids.length}`;
        try { await api(makeData(id)); ok++; } catch (e) { failed++; console.warn('[ReSi-Helfer] Personal', id, e); }
        await new Promise(r => setTimeout(r, 150)); // Server schonen
      }
      progress.textContent = `${ok} erledigt${failed ? `, ${failed} fehlgeschlagen` : ''} – lade neu …`;
      setTimeout(() => location.reload(), failed ? 2500 : 900);
    }

    // Eingaben im Spiel-Fenster lesen (das Fenster liegt bei geöffnetem Wachenfenster in der Leitstelle)
    const modalDoc = () => (window.top === window ? document : window.parent.document);

    bar.addEventListener('click', e => {
      const act = e.target.closest('[data-pm]')?.dataset.pm;
      if (!act || busy || !selected.size) return;
      const ids = [...selected];
      const n = ids.length;

      if (act === 'assign') {
        const vs = vehicles();
        const html = `<div style="text-align:left" id="rh-pm-vehs">
          <div><input type="radio" name="rh-pm-veh" id="rh-pm-veh-null" value="null" checked>
            <label for="rh-pm-veh-null">Kein Fahrzeug (Zuordnung aufheben)</label></div>
          ${vs.map(v => `<div><input type="radio" name="rh-pm-veh" id="rh-pm-veh-${v.userVehicleID}" value="${v.userVehicleID}">
            <label for="rh-pm-veh-${v.userVehicleID}">${esc(v.name)} (${esc(v.typ)}) – ${v.assignedPersonal.length}/${v.maxPersonal}</label></div>`).join('')}
        </div>`;
        let box = null; // Inhalt des Spiel-Fensters merken: beim Speichern ist er schon entfernt
        modal(`Fahrzeug zuweisen – ${n} ${n === 1 ? 'Person' : 'Personen'}`, html, 'Zuweisen', 'Abbrechen', () => {
          const val = box?.querySelector('[name="rh-pm-veh"]:checked')?.value || 'null';
          if (val !== 'null') {
            const v = vs.find(x => String(x.userVehicleID) === val);
            const already = v ? v.assignedPersonal.filter(p => ids.includes(String(p))).length : 0;
            const free = v ? v.maxPersonal - v.assignedPersonal.length + already : n;
            if (v && n > free && !confirm(`${v.name} hat nur noch ${Math.max(0, free)} freie Plätze, du hast ${n} Personen ausgewählt. Trotzdem zuweisen?`)) return;
          }
          runBatch(ids, id => ({ action: 'assignVehicle', userPersonalID: +id, userVehicleID: val }), 'Weise zu');
        });
        box = modalDoc().getElementById('rh-pm-vehs');
      }

      if (act === 'courses') {
        const html = `<div style="text-align:left" id="rh-pm-courses">
          ${courses.map(c => `<div><input type="checkbox" id="rh-pm-c-${c.id}" value="${c.id}">
            <label for="rh-pm-c-${c.id}">${c.name} (${c.duration} Tage)</label></div>`).join('')}
          <hr style="opacity:.2">
          <div><input type="radio" name="rh-pm-mode" id="rh-pm-mode-add" value="add" checked><label for="rh-pm-mode-add">Zu bereits vorgemerkten hinzufügen</label></div>
          <div><input type="radio" name="rh-pm-mode" id="rh-pm-mode-set" value="set"><label for="rh-pm-mode-set">Vormerkungen ersetzen</label></div>
          <div><input type="radio" name="rh-pm-mode" id="rh-pm-mode-del" value="del"><label for="rh-pm-mode-del">Diese Vormerkungen entfernen</label></div>
          <small style="opacity:.7">Bereits abgeschlossene Lehrgänge werden automatisch ausgelassen.</small>
        </div>`;
        let box = null; // Inhalt des Spiel-Fensters merken: beim Speichern ist er schon entfernt
        modal(`Lehrgänge vormerken – ${n} ${n === 1 ? 'Person' : 'Personen'}`, html, 'Speichern', 'Abbrechen', () => {
          const chosen = [...(box?.querySelectorAll('input[type="checkbox"]:checked') || [])].map(x => x.value);
          const mode = box?.querySelector('[name="rh-pm-mode"]:checked')?.value || 'add';
          if (!chosen.length && mode !== 'set') return; // nichts angehakt
          runBatch(ids, id => {
            const tr = table.querySelector(`tr[userpersonalid="${id}"]`);
            const planned = [...tr.querySelectorAll('[plannedcourseid]')].map(x => x.getAttribute('plannedcourseid'));
            const solved = new Set([...tr.querySelectorAll('[solvedcourseid]')].map(x => x.getAttribute('solvedcourseid')));
            let next = mode === 'set' ? chosen : mode === 'del' ? planned.filter(c => !chosen.includes(c)) : [...new Set([...planned, ...chosen])];
            next = next.filter(c => !solved.has(c));
            return { action: 'planCourse', userPersonalID: id, courseIDs: JSON.stringify(next) };
          }, 'Speichere Lehrgänge');
        });
        box = modalDoc().getElementById('rh-pm-courses');
      }
    });

    sync();
  }

  // =====================================================================
  // WACHENFENSTER: freies Personal neben "Personal x / y"
  // =====================================================================
  function runDepartmentFrame() {
    runPersonnelMulti();
    runRealbauDept();
    if (!settings.personnel) return;
    const count = document.getElementById('countUserPersonals');
    const holder = count.parentElement;
    const style = document.createElement('style');
    style.textContent = `
      .rh-pfree { display:inline-block; margin-left:8px; padding:0 8px; border-radius:999px; font-size:11.5px; font-weight:700;
        line-height:18px; background:rgba(64,192,87,.18); color:#69db7c; vertical-align:middle; }
      .rh-pfree.rh-bad { background:rgba(250,82,82,.18); color:#ff8787; }
    `;
    document.head.appendChild(style);
    const chip = document.createElement('span');
    chip.className = 'rh-pfree';
    holder.appendChild(chip);

    const render = () => {
      const have = +count.textContent.replace(/\D/g, '');
      // Text neben der Zahl: " / 40"
      const rest = [...holder.childNodes].filter(n => n.nodeType === Node.TEXT_NODE).map(n => n.textContent).join('');
      const needStr = (rest.split('/')[1] || '').replace(/\D/g, '');
      if (!needStr) return;
      const need = +needStr, diff = have - need;
      const text = diff >= 0 ? `+${diff} frei` : `${-diff} fehlen`;
      if (chip.textContent !== text) chip.textContent = text;
      chip.classList.toggle('rh-bad', diff < 0);
      chip.title = `${have} Personal vorhanden, ${need} benötigt, um alle Fahrzeuge zu besetzen`;
    };
    observe(count, render, { characterData: true });
    render();
  }
})();
