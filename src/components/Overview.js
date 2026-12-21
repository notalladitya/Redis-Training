import React from 'react';
import {phases} from '../course';
import {Meter, TopicLink, useProgress} from './Tracking';

export default function Overview() {
  const {progress} = useProgress();
  return phases.map(phase => (
    <section key={phase.id}>
      <h2>{phase.title}</h2>
      <p><Meter id={phase.id} /></p>
      {phase.topics.map(topic => (
        <p key={topic.id}>
          <strong><TopicLink id={topic.id} /></strong>
          {progress.items[topic.id]?.done && ' ✓ Complete'}
          <br />
          <Meter id={topic.id} />
        </p>
      ))}
    </section>
  ));
}
