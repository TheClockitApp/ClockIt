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
  { id: 'tum', name: 'Technische Universität München', short: 'TUM', color: '#0065BD', logo: 'logos/tum.svg',
    programs: ['maschinenbau','elektrotechnik','informatik','wirtschaftsinformatik','bauingenieurwesen','architektur','physik','mathematik','chemie','biologie','wirtschaftsingenieurwesen','bwl','medizin','lehramt','sport','sonstiges'] },
  { id: 'lmu', name: 'Ludwig-Maximilians-Universität München', short: 'LMU', color: '#00883A', logo: 'logos/lmu.svg',
    programs: ['medizin','jura','bwl','vwl','psychologie','politikwissenschaft','soziologie','informatik','physik','mathematik','chemie','biologie','lehramt','sonstiges'] },
  { id: 'mannheim', name: 'Universität Mannheim', short: 'Mannheim', color: '#002A5C', logo: 'logos/mannheim.svg',
    programs: ['bwl','vwl','wirtschaftsinformatik','informatik','mathematik','psychologie','jura','politikwissenschaft','soziologie','lehramt','sonstiges'] },
  { id: 'kit', name: 'Karlsruher Institut für Technologie (KIT)', short: 'KIT', color: '#009682', logo: 'logos/kit.svg',
    programs: ['maschinenbau','elektrotechnik','informatik','wirtschaftsinformatik','bauingenieurwesen','architektur','physik','mathematik','chemie','biologie','wirtschaftsingenieurwesen','lehramt','sonstiges'] },
  { id: 'darmstadt', name: 'Technische Universität Darmstadt', short: 'TU Darmstadt', color: '#5A6068', logo: 'logos/darmstadt.svg',
    programs: ['maschinenbau','elektrotechnik','informatik','wirtschaftsinformatik','bauingenieurwesen','architektur','physik','mathematik','chemie','biologie','wirtschaftsingenieurwesen','lehramt','sonstiges'] }
];

// Abschlüsse
window.DEGREES = [
  { id: 'bsc', label: 'B.Sc.' }, { id: 'msc', label: 'M.Sc.' },
  { id: 'ba', label: 'B.A.' },  { id: 'ma', label: 'M.A.' },
  { id: 'beng', label: 'B.Eng.' }, { id: 'meng', label: 'M.Eng.' },
  { id: 'stex', label: 'Staatsexamen' }, { id: 'dipl', label: 'Diplom' },
  { id: 'phd', label: 'Promotion' }, { id: 'other', label: 'Sonstiger Abschluss' }
];

// Achievements (kommen noch): { id, name, emoji, desc, check: (ctx) => boolean }
window.ACHIEVEMENTS = [];
