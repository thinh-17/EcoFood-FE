/** Long record ids are unreadable in a table; the tail is the part that differs. */
export function shortId(id) {
  if (!id) return "—";
  return id.length > 12 ? `…${id.slice(-8)}` : id;
}
