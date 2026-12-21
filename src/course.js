import phases from '@site/content/phases';

export {phases};
export const topics = new Map();
const groups = new Map();

// Only the study items contribute to a percentage. Topic completion is manual.
// Not-recommended links keep their checkbox but do not count toward the percentage.
for (const phase of phases) {
  for (const topic of phase.topics) {
    topics.set(topic.id, topic);
    groups.set(topic.id, [
      ...topic.subtopics,
      ...Object.entries(topic.links).filter(([level]) => level !== 'notRecommended').flatMap(([, rows]) => rows),
      ...topic.blogs,
      ...topic.concerns.flatMap(c => [...c.practices, ...c.links]),
      ...topic.questions.flatMap(q => [q, {id: q.id + '.ans'}]),
      ...topic.explainers, ...topic.practice,
    ].map(item => item.id));
  }
  groups.set(phase.id, phase.topics.flatMap(t => groups.get(t.id)));
}

export function percentage(id, items) {
  const ids = groups.get(id);
  const count = ids.filter(key => items[key]?.done).length;
  return ids.length ? Math.floor(100 * count / ids.length) : 0;
}
