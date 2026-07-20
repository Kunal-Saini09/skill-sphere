// Moves the item at `index` up or down within `list` and re-numbers the
// `order` field on every item so the sequence is explicit before saving.
export function moveItem(list, index, direction) {
  const target = index + direction;
  if (target < 0 || target >= list.length) return list;

  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next.map((item, i) => ({ ...item, order: i }));
}

export function withOrder(list) {
  return list.map((item, i) => ({ ...item, order: i }));
}

// Client-only temporary id for list items created before they're saved.
export function tempId() {
  return `tmp_${Math.random().toString(36).slice(2, 10)}`;
}
