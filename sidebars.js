const phases = require('./content/phases');

module.exports = {
  course: [
    'index',
    ...phases.map(phase => ({
      type: 'category',
      label: phase.title,
      collapsed: false,
      items: phase.topics.map(topic => ({
        type: 'doc',
        id: `phase-${phase.id.slice(1)}/${topic.id.replace('.', '-')}`,
        customProps: {topicId: topic.id},
      })),
    })),
  ],
};
