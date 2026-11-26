// Petits utilitaires de dates et de texte (dates locales au format AAAA-MM-JJ)
export const pad = n => String(n).padStart(2, "0");
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseIso = s => { const [a, m, j] = s.split("-").map(Number); return new Date(a, m - 1, j); };
export const aujourdHui = () => iso(new Date());
export const ajouterJours = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const decaler = (s, n) => iso(ajouterJours(parseIso(s), n));
export const diffJours = (a, b) => {
  const A = parseIso(a), B = parseIso(b);
  return Math.round((Date.UTC(B.getFullYear(), B.getMonth(), B.getDate()) - Date.UTC(A.getFullYear(), A.getMonth(), A.getDate())) / 86400000);
};
export const fmtLong = s => parseIso(s).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
export const fmtCourt = s => parseIso(s).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
export const fmtComplet = s => parseIso(s).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
export const hFmt = h => Math.floor(h) + " h" + (h % 1 ? " 30" : "");
export const mmss = s => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
export const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const moyenne = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
export const virgule = (n, d = 1) => n.toLocaleString("fr-FR", { maximumFractionDigits: d, minimumFractionDigits: 0 });
