// Exportiert alle Daten als .xlsx (SheetJS wird bei Bedarf geladen).
// exportToExcel(await acc.loadAllData(), await acc.getMyProfile(), "meine-daten.xlsx")
function loadXlsx() {
  if (window.XLSX) return Promise.resolve();
  return new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
    s.onload = ok; s.onerror = () => no(new Error("Excel-Bibliothek konnte nicht geladen werden (online?)"));
    document.head.appendChild(s);
  });
}
const cell = v => (v !== null && typeof v === "object") ? JSON.stringify(v) : v;
function toSheet(v) {
  if (Array.isArray(v) && v.length && v.every(x => x && typeof x === "object" && !Array.isArray(x))) {
    return XLSX.utils.json_to_sheet(v.map(r => Object.fromEntries(Object.entries(r).map(([k, x]) => [k, cell(x)]))));
  }
  if (Array.isArray(v)) return XLSX.utils.aoa_to_sheet([["Wert"], ...v.map(x => [cell(x)])]);
  if (v && typeof v === "object") return XLSX.utils.aoa_to_sheet([["Schlüssel", "Wert"], ...Object.entries(v).map(([k, x]) => [k, cell(x)])]);
  return XLSX.utils.aoa_to_sheet([["Wert"], [v]]);
}
export async function exportToExcel(dataByKey, profile, filename = "meine-daten.xlsx") {
  await loadXlsx();
  const wb = XLSX.utils.book_new(), used = new Set();
  const add = (name, ws) => {
    let n = name.replace(/[\\\/?*\[\]:]/g, "_").slice(0, 28) || "Daten", i = 1, t = n;
    while (used.has(t)) t = n + "_" + (++i);
    used.add(t); XLSX.utils.book_append_sheet(wb, ws, t);
  };
  if (profile) add("Profil", toSheet({ ...profile, createdAt: profile.createdAt?.toDate?.().toISOString() }));
  for (const [k, v] of Object.entries(dataByKey)) add(k, toSheet(v));
  XLSX.writeFile(wb, filename);
}
