// css.js: brings in the school's own styles the first time they are needed.
let sheet = null;
export function styles() {
  if (sheet) return sheet;
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = new URL('../../css/school.css', import.meta.url);
  document.head.append(l);
  return (sheet = new Promise((r) => { l.onload = l.onerror = r; }));
}
