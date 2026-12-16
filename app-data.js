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
  { id: 'tum', country: 'DE', city: 'München', region: 'Bayern', lat: 48.15, lon: 11.57, qs: 25, name: 'Technische Universität München', short: 'TUM', color: '#0065BD', logo: 'logo-tum.png',
    programs: ['maschinenbau','elektrotechnik','informatik','wirtschaftsinformatik','bauingenieurwesen','architektur','physik','mathematik','chemie','biologie','wirtschaftsingenieurwesen','bwl','medizin','lehramt','sport','sonstiges'] },
  { id: 'lmu', country: 'DE', city: 'München', region: 'Bayern', lat: 48.15, lon: 11.58, qs: 61, name: 'Ludwig-Maximilians-Universität München', short: 'LMU', color: '#00883A', logo: 'logo-lmu.png',
    programs: ['medizin','jura','bwl','vwl','psychologie','politikwissenschaft','soziologie','informatik','physik','mathematik','chemie','biologie','lehramt','sonstiges'] },
  { id: 'mannheim', country: 'DE', city: 'Mannheim', region: 'Baden-Württemberg', lat: 49.49, lon: 8.46, qs: 425, qsTie: true, name: 'Universität Mannheim', short: 'Mannheim', color: '#002A5C', logo: 'logo-mannheim.png',
    programs: ['bwl','vwl','wirtschaftsinformatik','informatik','mathematik','psychologie','jura','politikwissenschaft','soziologie','lehramt','sonstiges'] },
  { id: 'kit', country: 'DE', city: 'Karlsruhe', region: 'Baden-Württemberg', lat: 49.01, lon: 8.40, qs: 110, name: 'Karlsruher Institut für Technologie (KIT)', short: 'KIT', color: '#009682', logo: 'logo-kit.png',
    programs: ['maschinenbau','elektrotechnik','informatik','wirtschaftsinformatik','bauingenieurwesen','architektur','physik','mathematik','chemie','biologie','wirtschaftsingenieurwesen','lehramt','sonstiges'] },
  { id: 'darmstadt', country: 'DE', city: 'Darmstadt', region: 'Hessen', lat: 49.87, lon: 8.65, qs: 250, name: 'Technische Universität Darmstadt', short: 'TU Darmstadt', color: '#5A6068', logo: 'logo-darmstadt.png',
    programs: ['maschinenbau','elektrotechnik','informatik','wirtschaftsinformatik','bauingenieurwesen','architektur','physik','mathematik','chemie','biologie','wirtschaftsingenieurwesen','lehramt','sonstiges'] }
  ,{ id: 'eth', country: 'CH', name: 'ETH Zürich', short: 'ETH Zürich', color: '#1F407A', logo: 'logo-eth.png', city: 'Zürich', region: 'Zürich', lat: 47.376, lon: 8.548, qs: 8, qsTie: true,
    programs: ['maschinenbau','elektrotechnik','informatik','bauingenieurwesen','architektur','physik','mathematik','chemie','biologie','medizin','sonstiges'] },
  { id: 'uva', country: 'NL', name: 'Universiteit van Amsterdam (UvA)', short: 'UvA', color: '#000000', logo: 'logo-uva.png', city: 'Amsterdam', region: 'Nordholland', lat: 52.37, lon: 4.90, qs: 60,
    programs: ['bwl','vwl','informatik','psychologie','politikwissenschaft','soziologie','jura','physik','mathematik','chemie','biologie','medizin','sonstiges'] }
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


// Länder (Code = uni.country). Für die Karte muss der Umriss des Landes in map-data.js vorkommen (siehe tools/README-map.md).
window.COUNTRIES = {
  DE: { name: 'Deutschland', en: 'Germany', flag: '🇩🇪' },
  CH: { name: 'Schweiz', en: 'Switzerland', flag: '🇨🇭' },
  NL: { name: 'Niederlande', en: 'Netherlands', flag: '🇳🇱' },
  AT: { name: 'Österreich', en: 'Austria', flag: '🇦🇹' },
  US: { name: 'USA', en: 'United States', flag: '🇺🇸' },
  GB: { name: 'Vereinigtes Königreich', en: 'United Kingdom', flag: '🇬🇧' }
};
