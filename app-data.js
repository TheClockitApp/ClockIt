/* ==========================================================================
   Clock it – Stammdaten (hier erweitern, kein weiterer Code nötig)
   --------------------------------------------------------------------------
   NEUE UNI HINZUFÜGEN:
   1. Logo als Datei in logos/ ablegen (z. B. logos/rwth.svg oder .png)
   2. Unten in UNIVERSITIES einen Eintrag ergänzen (id, name, short, color, logo, programs)
   3. Neue Studiengänge in PROGRAMS ergänzen (id, name, emoji, preset) und die id
      in der programs-Liste der Uni eintragen.
   4. In sw.js die neue Logo-Datei in CORE aufnehmen und CACHE-Version erhöhen.
   ========================================================================== */

// Studiengänge: emoji = Symbol, preset = Kurs-Vorlage (maschinenbau | medizin | jura | info_bwl | custom)
window.PROGRAMS = {
  maschinenbau:            { name: 'Maschinenbau',             emoji: '⚙️', preset: 'maschinenbau' },
  elektrotechnik:          { name: 'Elektrotechnik',           emoji: '⚡', preset: 'custom' },
  informatik:              { name: 'Informatik',               emoji: '💻', preset: 'info_bwl' },
  wirtschaftsinformatik:   { name: 'Wirtschaftsinformatik',    emoji: '🖥️', preset: 'info_bwl' },
  bauingenieurwesen:       { name: 'Bauingenieurwesen',        emoji: '🏗️', preset: 'custom' },
  architektur:             { name: 'Architektur',              emoji: '🏛️', preset: 'custom' },
  physik:                  { name: 'Physik',                   emoji: '⚛️', preset: 'custom' },
  mathematik:              { name: 'Mathematik',               emoji: '➗', preset: 'custom' },
  chemie:                  { name: 'Chemie',                   emoji: '🧪', preset: 'custom' },
  biologie:                { name: 'Biologie',                 emoji: '🧬', preset: 'custom' },
  wirtschaftsingenieurwesen:{ name: 'Wirtschaftsingenieurwesen', emoji: '📊', preset: 'custom' },
  bwl:                     { name: 'BWL',                      emoji: '💼', preset: 'info_bwl' },
  vwl:                     { name: 'VWL',                      emoji: '📈', preset: 'info_bwl' },
  medizin:                 { name: 'Medizin',                  emoji: '🩺', preset: 'medizin' },
  jura:                    { name: 'Jura',                     emoji: '⚖️', preset: 'jura' },
  psychologie:             { name: 'Psychologie',              emoji: '🧠', preset: 'custom' },
  politikwissenschaft:     { name: 'Politikwissenschaft',      emoji: '🗳️', preset: 'custom' },
  soziologie:              { name: 'Soziologie',               emoji: '👥', preset: 'custom' },
  lehramt:                 { name: 'Lehramt',                  emoji: '🍎', preset: 'custom' },
  sport:                   { name: 'Sportwissenschaft',        emoji: '🏃', preset: 'custom' },
  sonstiges:               { name: 'Sonstiges',                emoji: '✨', preset: 'custom' }
};

// Universitäten (color = Hintergrundfarbe in der Rangliste)
window.UNIVERSITIES = [
  { id: 'tum', city: 'München', region: 'Bayern', lat: 48.15, lon: 11.57, qs: 25, name: 'Technische Universität München', short: 'TUM', color: '#0065BD', logo: 'logos/tum.svg',
    programs: ['maschinenbau','elektrotechnik','informatik','wirtschaftsinformatik','bauingenieurwesen','architektur','physik','mathematik','chemie','biologie','wirtschaftsingenieurwesen','bwl','medizin','lehramt','sport','sonstiges'] },
  { id: 'lmu', city: 'München', region: 'Bayern', lat: 48.15, lon: 11.58, qs: 61, name: 'Ludwig-Maximilians-Universität München', short: 'LMU', color: '#00883A', logo: 'logos/lmu.svg',
    programs: ['medizin','jura','bwl','vwl','psychologie','politikwissenschaft','soziologie','informatik','physik','mathematik','chemie','biologie','lehramt','sonstiges'] },
  { id: 'mannheim', city: 'Mannheim', region: 'Baden-Württemberg', lat: 49.49, lon: 8.46, qs: 425, qsTie: true, name: 'Universität Mannheim', short: 'Mannheim', color: '#002A5C', logo: 'logos/mannheim.svg',
    programs: ['bwl','vwl','wirtschaftsinformatik','informatik','mathematik','psychologie','jura','politikwissenschaft','soziologie','lehramt','sonstiges'] },
  { id: 'kit', city: 'Karlsruhe', region: 'Baden-Württemberg', lat: 49.01, lon: 8.40, qs: 110, name: 'Karlsruher Institut für Technologie (KIT)', short: 'KIT', color: '#009682', logo: 'logos/kit.svg',
    programs: ['maschinenbau','elektrotechnik','informatik','wirtschaftsinformatik','bauingenieurwesen','architektur','physik','mathematik','chemie','biologie','wirtschaftsingenieurwesen','lehramt','sonstiges'] },
  { id: 'darmstadt', city: 'Darmstadt', region: 'Hessen', lat: 49.87, lon: 8.65, qs: 250, name: 'Technische Universität Darmstadt', short: 'TU Darmstadt', color: '#5A6068', logo: 'logos/darmstadt.svg',
    programs: ['maschinenbau','elektrotechnik','informatik','wirtschaftsinformatik','bauingenieurwesen','architektur','physik','mathematik','chemie','biologie','wirtschaftsingenieurwesen','lehramt','sonstiges'] }
];

// Abschlüsse
window.DEGREES = [
  { id: 'abitur', label: 'Abitur' }, { id: 'fachabi', label: 'Fachhochschulreife' },
  { id: 'bsc', label: 'B.Sc.' }, { id: 'msc', label: 'M.Sc.' },
  { id: 'ba', label: 'B.A.' },  { id: 'ma', label: 'M.A.' },
  { id: 'beng', label: 'B.Eng.' }, { id: 'meng', label: 'M.Eng.' },
  { id: 'bed', label: 'B.Ed.' }, { id: 'med', label: 'M.Ed.' },
  { id: 'llb', label: 'LL.B.' }, { id: 'llm', label: 'LL.M.' },
  { id: 'mba', label: 'MBA' }, { id: 'stex', label: 'Staatsexamen' },
  { id: 'dipl', label: 'Diplom' }, { id: 'magister', label: 'Magister' },
  { id: 'phd', label: 'Promotion' }, { id: 'ausbildung', label: 'Ausbildung' },
  { id: 'other', label: 'Anderer Abschluss (selbst eintragen)' }
];

// Achievements (kommen noch): { id, name, emoji, desc, check: (ctx) => boolean }
window.ACHIEVEMENTS = [];

// QS-Ranking: QS World University Rankings 2027 (veröffentlicht Juni 2026). Pro Uni im Feld qs pflegen.
window.QS_NOTE = 'QS World University Rankings 2027 (veröffentlicht Juni 2026). Karte schematisch.';

// Grober Umriss Deutschlands [lon, lat] für die Karte
window.GERMANY_OUTLINE = [[6.9,53.5],[7.2,53.25],[8.0,53.7],[8.7,53.9],[8.6,54.9],[9.4,54.85],[9.9,54.8],[10.2,54.4],[11.1,54.4],[10.9,53.95],[11.5,54.0],[12.1,54.2],[13.0,54.4],[13.6,54.6],[13.8,54.0],[14.2,53.9],[14.3,53.3],[14.6,52.8],[14.7,52.1],[14.9,51.6],[15.0,51.0],[14.3,50.9],[13.5,50.7],[12.9,50.4],[12.2,50.3],[12.5,49.7],[13.4,48.95],[13.8,48.6],[13.0,47.95],[13.1,47.6],[12.2,47.65],[11.0,47.4],[10.45,47.55],[9.9,47.55],[9.55,47.55],[9.2,47.65],[7.6,47.6],[7.6,48.0],[7.8,48.6],[8.2,49.0],[7.0,49.1],[6.4,49.45],[6.5,49.8],[6.1,50.1],[6.2,50.5],[6.05,50.9],[6.1,51.2],[5.95,51.8],[6.7,51.9],[7.05,52.4],[7.2,52.9]];
