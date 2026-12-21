import React, {useRef, useState} from 'react';
import {TopicLink, useProgress} from './Tracking';

function download(progress) {
  const file = new Blob([JSON.stringify(progress, null, 2)], {type: 'application/json'});
  const anchor = document.createElement('a');
  anchor.download = 'progress.json';
  anchor.href = URL.createObjectURL(file);
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(anchor.href), 10000);
}

function duration(start, end) {
  const seconds = Math.floor((Date.parse(end) - Date.parse(start)) / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(n => String(n).padStart(2, '0')).join(':');
}

function Activity({ticks, showDate = false}) {
  const groups = new Map();
  for (const event of ticks) {
    const id = event.id.split('.').slice(0, 2).join('.');
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(event.at);
  }
  const time = at => (
    <time dateTime={at} title={at}>{showDate && at.slice(0, 10) + ' '}{at.slice(11, 19)}</time>
  );
  return (
    <ul>{Array.from(groups, ([id, times]) => (
      <li key={id}>
        <TopicLink id={id} /> · {times.length} {times.length === 1 ? 'tick' : 'ticks'}
        <br />First {time(times[0])} · Last {time(times.at(-1))}
        <br />Duration {duration(times[0], times.at(-1))}
      </li>
    ))}</ul>
  );
}

function Timeline({log}) {
  const ticks = log.filter(event => event.done).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  if (!ticks.length) return <p>Tick a study item to record your first session.</p>;
  const days = new Map();
  for (const tick of ticks) {
    const day = tick.at.slice(0, 10);
    if (!days.has(day)) days.set(day, []);
    days.get(day).push(tick);
  }
  return (
    <>
      <p>Duration shows the time between the first and last tick, including breaks.</p>
      {days.size > 1 && <><h3>All days</h3><Activity ticks={ticks} showDate /></>}
      {[...days.keys()].sort().reverse().map(day => (
        <section key={day}><h3>{day}</h3><Activity ticks={days.get(day)} /></section>
      ))}
    </>
  );
}

export default function Progress() {
  const {progress, ready, importFile} = useProgress();
  const input = useRef(null);
  const [status, setStatus] = useState('');

  async function readFile(event) {
    const [file] = event.target.files;
    if (!file) return;
    event.target.value = '';
    try {
      importFile(JSON.parse(await file.text()));
      setStatus('Progress imported.');
    } catch {
      setStatus('Import failed. Select a Redis Guide progress file.');
    }
  }

  return (
    <>
      <p>This browser stores your progress. Export <code>progress.json</code> to keep a backup or move to another browser.
        Import keeps the latest state of each item and combines both histories.</p>
      <button className="button button--primary" disabled={!ready} onClick={() => download(progress)}>Export</button>{' '}
      <button className="button button--secondary" disabled={!ready} onClick={() => input.current.click()}>Import</button>
      <input hidden type="file" ref={input} accept=".json,application/json" onChange={readFile} />
      <p role="status">{status}</p>
      <h2>Timeline</h2>
      <Timeline log={progress.log} />
    </>
  );
}
