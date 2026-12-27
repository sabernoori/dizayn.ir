export function projectOrder(settings) {
  const ranks = new Map((settings?.sequence || []).map((id, i) => [id, i]));
  const automatic = settings?.priorityMode !== "manual";
  const published = row => row.liveProject?.firstPublishedAt ?? row.firstPublishedAt ?? 0;
  return (a, b) =>
    (automatic ? published(b) - published(a) : 0) ||
    (ranks.get(a.id) ?? Infinity) - (ranks.get(b.id) ?? Infinity) ||
    (a.order || 0) - (b.order || 0);
}
