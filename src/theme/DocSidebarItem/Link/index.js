import React from 'react';
import Link from '@theme-original/DocSidebarItem/Link';
import {percentage} from '@site/src/course';
import {useProgress} from '@site/src/components/Tracking';

export default function SidebarLink({item, ...props}) {
  const {progress} = useProgress();
  const id = item.customProps?.topicId;
  const label = id ? `${item.label} · ${percentage(id, progress.items)}%` : item.label;
  return <Link {...props} item={{...item, label}} />;
}
