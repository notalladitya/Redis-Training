export const progressKey = "redis-guide:progress:v1";
export const empty = () => ({ version: 1, course: "redis-guide", items: {}, log: [] });

export function timestamp(date) {
  const offset = -date.getTimezoneOffset();
  const pad = n => String(Math.abs(n)).padStart(2, "0");
  const clock = new Date(date.getTime() + offset * 60000).toISOString().slice(0, -1);
  return clock + (offset < 0 ? "-" : "+") + pad(Math.trunc(offset / 60)) + ":" + pad(offset % 60);
}

export function merge(current, data) {
  const valid = (id, entry) => typeof id === "string" && /^r\d+\.\d+(?:\.[a-z0-9-]+)*$/.test(id)
    && typeof entry?.done === "boolean" && typeof entry.at === "string"
    && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(entry.at)
    && Number.isFinite(Date.parse(entry.at));
  if (data?.version !== 1 || data.course !== "redis-guide" || !data.items
      || typeof data.items !== "object" || Array.isArray(data.items) || !Array.isArray(data.log)
      || !Object.entries(data.items).every(([id, state]) => valid(id, state))
      || !data.log.every(event => valid(event?.id, event))) {
    throw new Error("Invalid Redis Guide progress file");
  }
  const merged = empty();
  merged.items = { ...current.items };
  for (const [id, { done, at }] of Object.entries(data.items)) {
    const old = current.items[id];
    if (!old || Date.parse(at) > Date.parse(old.at)) merged.items[id] = { done, at };
  }
  const events = new Map();
  for (const { id, done, at } of current.log.concat(data.log)) {
    events.set(`${id}|${done}|${at}`, { id, done, at });
  }
  merged.log = [...events.values()].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  return merged;
}
