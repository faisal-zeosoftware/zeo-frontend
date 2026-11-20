/**
 * v1.79.2 – the older "Bulk upload" buttons (departments, designations, categories) open the list Import of the same screen:
 * the template of the list, Test (green, or red with each line and the rows to fix), large files in the background, one Undo.
 * Returns false when the screen's list cannot be imported – the old upload window opens then, as before.
 */
export function openListImport(done: (ok: boolean) => void): void {
  const menu = document.querySelector('[data-menu="import"]') as HTMLElement | null;
  if (!menu) { done(false); return; }
  menu.click();
  let tries = 0;
  const look = () => {
    const up = document.querySelector('[data-i="upload"]') as HTMLElement | null;
    if (up) { up.click(); done(true); return; }
    if (document.querySelector('[data-zl-noimport]') || ++tries > 20) { menu.click(); done(false); return; }
    setTimeout(look, 150);
  };
  setTimeout(look, 150);
}
