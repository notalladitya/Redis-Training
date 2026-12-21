import React, {useEffect} from 'react';
import {ProgressProvider} from '../components/Tracking';

// The key "/" puts the cursor in the search box (GUIDE section 1).
// The handler ignores keys typed into fields, so a "/" in a search text still works.
// It accepts "/" with or without Shift, for keyboard layouts that need Shift for "/".
function useSlashToSearch() {
  useEffect(() => {
    const onKey = event => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (target.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;
      const box = document.querySelector('.navbar__search-input');
      if (!box) return;
      event.preventDefault();
      box.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

export default function Root({children}) {
  useSlashToSearch();
  return <ProgressProvider>{children}</ProgressProvider>;
}
