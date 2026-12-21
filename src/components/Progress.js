import React, {useRef, useState} from 'react';
import {phases} from '../course';
import {TopicLink, useProgress} from './Tracking';

function download(progress) {
  const file = new Blob([JSON.stringify(progress, null, 2)], {type: 'application/json'});
  const anchor = document.createElement('a');
  anchor.download = 'progress.json';
  anchor.href = URL.createObjectURL(file);
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(anchor.href), 10000);
}

const minute = 60000;
const hour = 60 * minute;
const day = 24 * hour;

// A readable time span: "under 1 min", "45 min", "2 h 5 min", "1 day 1 h".
export function span(start, end) {
  const ms = Math.max(0, Date.parse(end) - Date.parse(start));
  if (ms < minute) return 'under 1 min';
  const days = Math.floor(ms / day);
  const hours = Math.floor(ms % day / hour);
  const minutes = Math.floor(ms % hour / minute);
  const parts = [];
  if (days) parts.push(days + (days === 1 ? ' day' : ' days'));
  if (hours) parts.push(hours + ' h');
  if (minutes && !days) parts.push(minutes + ' min');
  return parts.join(' ');
}

// The recorded local time of a tick. "at" keeps the offset of the browser that made the tick.
const clock = at => at.slice(11, 16);
function dayLabel(date, options) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', options);
}
const shortDate = at => dayLabel(at.slice(0, 10), {day: 'numeric', month: 'short', year: 'numeric'});

function topicOf(id) {
  return id.split('.').slice(0, 2).join('.');
}

function byTopic(ticks) {
  const groups = new Map();
  for (const event of ticks) {
    const id = topicOf(event.id);
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(event.at);
  }
  return groups;
}

function Stamp({at}) {
  return <time dateTime={at} title={at}>{shortDate(at)}, {clock(at)}</time>;
}

function Summary({ticks}) {
  return (
    <div className="table-scroll">
      <table className="summary-table">
        <thead>
          <tr><th>Topic</th><th>Ticks</th><th>First tick</th><th>Last tick</th><th>Time span</th></tr>
        </thead>
        <tbody>{Array.from(byTopic(ticks), ([id, times]) => (
          <tr key={id}>
            <th scope="row"><TopicLink id={id} /></th>
            <td className="num">{times.length}</td>
            <td><Stamp at={times[0]} /></td>
            <td><Stamp at={times.at(-1)} /></td>
            <td>{span(times[0], times.at(-1))}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function Rail({ticks}) {
  const days = new Map();
  for (const tick of ticks) {
    const date = tick.at.slice(0, 10);
    if (!days.has(date)) days.set(date, []);
    days.get(date).push(tick);
  }
  return (
    <ol className="rail">
      {[...days.keys()].sort().reverse().map(date => (
        <li key={date} className="rail__day">
          <h3 className="rail__date">
            <time dateTime={date}>{dayLabel(date, {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'})}</time>
          </h3>
          <ul className="rail__topics">{Array.from(byTopic(days.get(date)), ([id, times]) => (
            <li key={id}>
              <span className="rail__topic"><TopicLink id={id} /></span>
              <span className="rail__detail">
                <span>{times.length} {times.length === 1 ? 'tick' : 'ticks'}</span>
                <span>
                  <time dateTime={times[0]} title={times[0]}>{clock(times[0])}</time>
                  {clock(times.at(-1)) !== clock(times[0]) && <> to <time dateTime={times.at(-1)} title={times.at(-1)}>{clock(times.at(-1))}</time></>}
                </span>
              </span>
            </li>
          ))}</ul>
        </li>
      ))}
    </ol>
  );
}

function History({log, ready}) {
  if (!ready) return null;
  const ticks = log.filter(event => event.done).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  if (!ticks.length) {
    const first = phases[0]?.topics[0]?.id;
    return (
      <p className="empty-state">
        Tick a study item on a topic page{first && <>, for example in <TopicLink id={first} /></>}, to start your timeline.
      </p>
    );
  }
  return (
    <>
      <h2 id="all-days">All days</h2>
      <p className="level-note">Time span is the time from the first tick to the last tick of a topic. It includes breaks.</p>
      <Summary ticks={ticks} />
      <h2 id="timeline">Timeline</h2>
      <Rail ticks={ticks} />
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
      <p role="status" className="import-status">{status}</p>
      <History log={progress.log} ready={ready} />
    </>
  );
}
