/**
 * Makes the hub's cards symmetrical, however many fit on one line.
 *
 * The cards wrap (flex-wrap), so how many sit on a line depends on the screen. We read the real
 * layout, group the cards by line, and put `data-big` on the middle card(s) of each line:
 *   3 on a line → the middle one      4 on a line → the middle two
 *   5 → the middle one                6 → the middle two …  (odd = 1, even = 2)
 * A line with only one or two cards gets none: a pair is already symmetrical, a lone card is centred.
 *
 * It only sets an attribute (no React state), so it never causes a re-render. CSS does the scaling.
 *
 * @param {HTMLElement} list  the <ul> whose children are the <li> wrappers of the cards
 */
export function markFeaturedRows(list) {
  const items = Array.from(list.children);
  const rows = [];
  for (const li of items) {
    const top = li.offsetTop; // unaffected by transforms/scale, so the entrance animation does not matter
    const row = rows.find((r) => Math.abs(r.top - top) < 4);
    if (row) row.items.push(li);
    else rows.push({ top, items: [li] });
  }
  for (const { items: row } of rows) {
    const n = row.length;
    const big = new Set();
    if (n >= 3) {
      if (n % 2) big.add((n - 1) / 2);
      else {
        big.add(n / 2 - 1);
        big.add(n / 2);
      }
    }
    row.forEach((li, i) => li.toggleAttribute("data-big", big.has(i)));
  }
}
