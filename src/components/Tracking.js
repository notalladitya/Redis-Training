import React, {createContext, useContext, useEffect, useState} from 'react';
import Link from '@docusaurus/Link';
import {percentage, topics} from '../course';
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

export function Meter({id}) {
  const {progress} = useProgress();
  const value = percentage(id, progress.items);
  return (
    <span data-group={id}>
      <progress aria-label={id + ' progress'} max="100" value={value} /> {value}%
    </span>
  );
}

export function TopicLink({id}) {
  const topic = topics.get(id);
  return topic ? <Link to={'/' + id.replace('.', '-')}>{topic.title}</Link> : id;
}
