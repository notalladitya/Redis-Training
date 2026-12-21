import React from 'react';
import {phases} from '../course';
import {CompleteMark, ProgressSummary, ProgressTrack, TopicLink} from './Tracking';

export default function Overview() {
  return phases.map(phase => (
    <section key={phase.id} className="progress-phase">
      <div className="progress-row">
        <h2>{phase.title}</h2>
        <ProgressSummary id={phase.id} />
      </div>
      <ProgressTrack id={phase.id} name={phase.title} size="lg" />
      <ul className="progress-list">
        {phase.topics.map(topic => (
          <li key={topic.id}>
            <div className="progress-row">
              <span className="progress-topic">
                <TopicLink id={topic.id} /> <CompleteMark id={topic.id} />
              </span>
              <ProgressSummary id={topic.id} />
            </div>
            <ProgressTrack id={topic.id} name={topic.title} size="sm" />
          </li>
        ))}
      </ul>
    </section>
  ));
}
