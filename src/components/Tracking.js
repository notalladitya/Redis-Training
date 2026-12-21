import React, {createContext, useContext, useEffect, useState} from 'react';
import Link from '@docusaurus/Link';
import {counts, topics} from '../course';
import {empty, merge, progressKey, timestamp} from '../progress';

const Context = createContext(null);
export const useProgress = () => useContext(Context);

// Read the stored progress. Returns null when nothing is stored. Throws when the stored text is invalid.
function readStored() {
  const saved = localStorage.getItem(progressKey);
  return saved ? merge(empty(), JSON.parse(saved)) : null;
}

export function ProgressProvider({children}) {
  const [progress, setProgress] = useState(empty);
  const [ready, setReady] = useState(false);
  const [warning, setWarning] = useState('');

  useEffect(() => {
    try {
      const stored = readStored();
      if (stored) setProgress(stored);
    } catch {
      // Keep the invalid data under a backup key, so that the next tick cannot destroy it.
      const backup = `${progressKey}:backup-${Date.now()}`;
      try {
        localStorage.setItem(backup, localStorage.getItem(progressKey));
        localStorage.removeItem(progressKey);
        setWarning(`Saved progress was invalid. A copy is in localStorage under "${backup}".`);
      } catch {
        setWarning('Could not load saved progress. Export your work before you leave.');
      }
    }
    setReady(true);
    // Another tab changed the progress: show its ticks here too.
    const onStorage = event => {
      if (event.key !== progressKey) return;
      try {
        setProgress(event.newValue ? merge(empty(), JSON.parse(event.newValue)) : empty());
      } catch { /* the next save merges again */ }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Merge with the stored state before each write, so that ticks from other tabs stay.
  function save(change) {
    let base = progress;
    try {
      const stored = readStored();
      if (stored) base = merge(progress, stored);
    } catch { /* keep the in-memory state */ }
    const next = change(base);
    setProgress(next);
    try {
      localStorage.setItem(progressKey, JSON.stringify(next));
      setWarning('');
    } catch {
      setWarning('Browser storage is unavailable. Export your progress before you leave.');
    }
  }

  function tick(id, done) {
    const state = {done, at: timestamp(new Date())};
    save(base => ({
      ...base,
      items: {...base.items, [id]: state},
      log: [...base.log, {id, ...state}],
    }));
  }

  // merge() throws on an invalid file before anything is saved.
  const importFile = data => {
    merge(empty(), data);
    save(base => merge(base, data));
  };
  return (
    <Context.Provider value={{progress, ready, tick, importFile}}>
      {warning && <div className="alert alert--warning" role="alert">{warning}</div>}
      {children}
    </Context.Provider>
  );
}

export function Check({id, label}) {
  const {progress, ready, tick} = useProgress();
  return (
    <input type="checkbox" data-id={id} aria-label={label} disabled={!ready}
      checked={!!progress.items[id]?.done} onChange={e => tick(id, e.target.checked)} />
  );
}

// "23%" and "12 of 51 items" for a topic or a phase.
export function ProgressSummary({id}) {
  const {progress} = useProgress();
  const {done, total, value} = counts(id, progress.items);
  return (
    <span className="progress-summary">
      <span className="progress-summary__value">{value}%</span>{' '}
      <span className="progress-summary__count">{done} of {total} items</span>
    </span>
  );
}

// A slim bar. `name` is the topic or phase title for screen readers.
export function ProgressTrack({id, name, size = 'md'}) {
  const {progress} = useProgress();
  const {done, total, value} = counts(id, progress.items);
  return (
    <div className={`progress-track progress-track--${size}`} role="progressbar"
      aria-label={`${name} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}
      aria-valuetext={`${done} of ${total} study items, ${value} percent`} data-group={id}>
      <div className="progress-fill" style={{'--progress': value + '%'}} />
    </div>
  );
}

// The green check for a topic that you marked complete (a manual tick, not 100%).
export function CompleteMark({id, text = 'Complete'}) {
  const {progress} = useProgress();
  return progress.items[id]?.done ? <span className="progress-complete-mark">✓ {text}</span> : null;
}

// Topic page header: the "Topic complete" box, the summary and the bar.
export function TopicProgress({id}) {
  const topic = topics.get(id);
  return (
    <div className="progress-block">
      <div className="progress-row">
        <label className="progress-topic-check">
          <Check id={id} label="Topic complete" /> Topic complete <CompleteMark id={id} text="" />
        </label>
        <ProgressSummary id={id} />
      </div>
      <ProgressTrack id={id} name={topic?.title || id} />
    </div>
  );
}

export function TopicLink({id}) {
  const topic = topics.get(id);
  return topic ? <Link to={'/' + id.replace('.', '-')}>{topic.title}</Link> : id;
}
