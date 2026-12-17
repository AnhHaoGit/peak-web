// Shared page scroll lock: sheets can overlap (one closing while the next
// opens), so count holders instead of saving/restoring the old value.
let holders = 0;

export function lockScroll() {
  holders++;
  document.body.style.overflow = "hidden";
  let released = false;
  return () => {
    if (released) return;
    released = true;
    holders = Math.max(0, holders - 1);
    if (holders === 0) document.body.style.overflow = "";
  };
}
