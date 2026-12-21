import React from 'react';
import Link from '@theme-original/DocSidebarItem/Link';
import {percentage} from '@site/src/course';
import {useProgress} from '@site/src/components/Tracking';

// Wrap swizzle: add a muted percent badge to each topic link in the sidebar.
export default function SidebarLink({item, ...props}) {
  const {progress} = useProgress();
  const id = item.customProps?.topicId;
  if (!id) return <Link {...props} item={item} />;
  const value = percentage(id, progress.items);
  const complete = !!progress.items[id]?.done;
  const label = (
    <span className="sidebar-progress">
      <span className="sidebar-progress__title">{item.label}</span>
      <span className={'progress-badge' + (complete ? ' progress-badge--complete' : '')}
        title={complete ? `Complete, ${value}% of items` : `${value}% of items`}>
        {complete && '✓ '}{value}%
      </span>
    </span>
  );
  return <Link {...props} item={{...item, label}} />;
}
