import React, {Fragment} from 'react';
import Heading from '@theme/Heading';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {Marked, Renderer} from 'marked';
import {topics} from '../course';
import {Check, TopicLink, TopicProgress} from './Tracking';

const levels = {
  basic: 'Basic', moderate: 'Moderate', expert: 'Expert',
  more: 'More', notRecommended: 'Not recommended',
};
// One short line under each level heading: what the level is for.
const levelNotes = {
  basic: 'Start here. These links explain the main ideas in simple words.',
  moderate: 'Read these next. They give the details that you need for daily work.',
  expert: 'Read these for interviews and production work. They explain the internals.',
  more: 'Use these links for a different view or for more practice. They are optional.',
  notRecommended: 'Do not study from these links. Each link gives the reason. They do not count toward your progress.',
};
const visuals = {
  diagram: ['🎨', 'Diagram'], interactive: ['🕹️', 'Interactive'], video: ['🎬', 'Video'],
};

const renderer = new Renderer();
renderer.link = function (token) {
  return Renderer.prototype.link.call(this, token)
    .replace('<a ', '<a target="_blank" rel="noopener noreferrer" ');
};
const markdown = new Marked({renderer});

// Markdown comes only from the checked-in course files, never from progress imports.
function Text({children, className = 'md'}) {
  return <div className={className} dangerouslySetInnerHTML={{__html: markdown.parse(children)}} />;
}

// "Covers:" and the subtopic labels as links to the subtopics on the same page.
function Covers({labels, subtopics}) {
  if (!labels?.length) return null;
  const anchors = new Map(subtopics.map(s => [s.label, s.id]));
  return (
    <p className="covers">
      <span className="covers__label">Covers:</span>{' '}
      {labels.map((label, n) => (
        <Fragment key={label}>
          {n > 0 && ', '}
          {anchors.has(label)
            ? <a href={'#' + anchors.get(label)}>{label}</a>
            : <span className="covers__plain">{label}</span>}
        </Fragment>
      ))}
    </p>
  );
}

function Resources({items, subtopics, muted = false}) {
  return (
    <div className={'entries' + (muted ? ' entries--muted' : '')}>
      {items.map(item => <Resource key={item.id} item={item} subtopics={subtopics} />)}
    </div>
  );
}

function Resource({item, subtopics}) {
  const path = useBaseUrl(item.path || '');
  const visual = visuals[item.visual];
  const source = item.company && item.source?.startsWith(item.company) ? item.source
    : [item.company, item.source].filter(Boolean).join(', ');
  const showType = item.type && item.type !== item.visual;
  return (
    <div id={item.id} className="entry">
      <div className="entry__mark"><Check id={item.id} label={item.title} /></div>
      <div className="entry__body">
        <p className="entry__title">
          <a href={item.url || path} target="_blank" rel="noopener noreferrer">{item.title}</a>
          {visual && <span className="visual-chip"><span aria-hidden="true">{visual[0]}</span> {visual[1]}</span>}
        </p>
        {(source || item.type || item.date) && (
          <p className="entry__meta">
            {source && <span>{source}</span>}
            {showType && <span className="type-tag">{item.type}</span>}
            {item.date && <span>{item.date}</span>}
          </p>
        )}
        {item.about && <Text>{item.about}</Text>}
        {item.problem && (
          <div className="steps">
            <div className="step">
              <p className="step__label">Problem</p>
              <Text>{item.problem}</Text>
            </div>
            <span className="step__arrow" aria-hidden="true" />
            <div className="step">
              <p className="step__label">Change</p>
              <Text>{item.change}</Text>
            </div>
            <span className="step__arrow" aria-hidden="true" />
            <div className="step step--result">
              <p className="step__label">Result</p>
              <Text>{item.result}</Text>
            </div>
          </div>
        )}
        {item.reason && (
          <div className="reason-note">
            <p className="small-label">Reason</p>
            <Text>{item.reason}</Text>
          </div>
        )}
        <Covers labels={item.covers} subtopics={subtopics} />
      </div>
    </div>
  );
}

function Cases({items, kind}) {
  return (
    <ul className={`cases cases--${kind}`}>{items.map(({text, why}) => (
      <li key={text} className="case">
        <span className="case__mark" aria-hidden="true">{kind === 'when' ? '✓' : '✕'}</span>
        <div>
          <Text>{text}</Text>
          <div className="case__why">
            <span className="visually-hidden">Reason: </span>
            <Text>{why}</Text>
          </div>
        </div>
      </li>
    ))}</ul>
  );
}

function Alternatives({items}) {
  return (
    <div className="table-scroll">
      <table className="alternatives">
        <thead><tr><th>Option</th><th>Choose when</th><th>Avoid when</th></tr></thead>
        <tbody>{items.map(row => (
          <tr key={row.option}>
            <th scope="row"><Text>{row.option}</Text></th>
            <td><Text>{row.chooseWhen}</Text></td>
            <td><Text>{row.avoidWhen}</Text></td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function Concern({item, subtopics}) {
  return (
    <>
      {item.terms.length > 0 && <>
        <h4 className="minor-heading">Terms</h4>
        <dl className="glossary">{item.terms.map(({term, text}) => (
          <div key={term} className="glossary__row">
            <dt>{term}</dt>
            <dd><Text>{text}</Text></dd>
          </div>
        ))}</dl>
      </>}
      {item.practices.length > 0 && <>
        <h4 className="minor-heading">Best practices</h4>
        <div className="entries">{item.practices.map(p => (
          <div key={p.id} id={p.id} className="entry">
            <div className="entry__mark"><Check id={p.id} label={p.text} /></div>
            <div className="entry__body">
              <Text className="md practice-action">{p.text}</Text>
              <div className="practice-reasons">
                <div>
                  <p className="small-label">Why</p>
                  <Text>{p.why}</Text>
                </div>
                <div>
                  <p className="small-label">Why not always</p>
                  <Text>{p.whyNot}</Text>
                </div>
              </div>
            </div>
          </div>
        ))}</div>
      </>}
      {item.links.length > 0 && <>
        <h4 className="minor-heading">Links</h4>
        <Resources items={item.links} subtopics={subtopics} />
      </>}
    </>
  );
}

function Questions({items}) {
  return (
    <ol className="numbered">{items.map(({id, q, a}) => (
      <li id={id} key={id} className="numbered__item">
        <div className="numbered__head">
          <Text className="md numbered__text">{q}</Text>
          <label className="inline-check"><Check id={id} label="I answered it" /> I answered it</label>
        </div>
        <details className="answer">
          <summary>Show answer</summary>
          <div className="answer__body">
            <Text>{a}</Text>
            <label className="inline-check"><Check id={id + '.ans'} label="I checked my answer" /> I checked my answer</label>
          </div>
        </details>
      </li>
    ))}</ol>
  );
}

function Practice({items}) {
  return (
    <ol className="numbered">{items.map(p => (
      <li key={p.id} id={p.id} className="numbered__item">
        <div className="numbered__head">
          <Text className="md numbered__text">{p.task}</Text>
          <label className="inline-check"><Check id={p.id} label={p.task} /> I completed this task</label>
        </div>
        <div className="inset">
          <p className="small-label">Check</p>
          <Text>{p.check}</Text>
        </div>
      </li>
    ))}</ol>
  );
}

// Generate the headings and TOC together so empty sections disappear from both.
// Sections with the same `group` render side by side in one wrapper.
function sectionsFor(id) {
  const t = topics.get(id);
  const subs = t.subtopics;
  const sections = [];
  function add(value, body, level = 2, anchor = value.toLowerCase().replaceAll(' ', '-'), extra = {}) {
    sections.push({value, id: anchor, level, body, ...extra});
  }

  if (t.plain) add('In plain words', <Text className="md topic-lead">{t.plain}</Text>, 2, undefined,
    {headingClass: 'quiet-heading'});
  if (t.before.length) add('Before you start', <ul>{t.before.map(ref => (
    <li key={ref}><TopicLink id={ref} /></li>
  ))}</ul>);
  if (subs.length) add('Subtopics', <div className="entries">{subs.map(s => (
    <div key={s.id} id={s.id} className="entry">
      <div className="entry__mark"><Check id={s.id} label={s.label} /></div>
      <div className="entry__body">
        <p className="entry__title">{s.label}</p>
        <Text>{s.details}</Text>
      </div>
    </div>
  ))}</div>);
  const available = Object.keys(levels).filter(key => t.links[key].length);
  if (available.length) add('Study links');
  for (const key of available) add(levels[key], <>
    <p className="level-note">{levelNotes[key]}</p>
    <Resources items={t.links[key]} subtopics={subs} muted={key === 'notRecommended'} />
  </>, 3);
  if (t.blogs.length) add('Engineering blogs', <Resources items={t.blogs} subtopics={subs} />);
  const choice = t.choose;
  if (choice && Object.values(choice).some(rows => rows.length)) {
    add('Choose it or not');
    if (choice.when.length) add('Choose it when', <Cases items={choice.when} kind="when" />, 3, undefined, {group: 'choose-pair'});
    if (choice.avoid.length) add('Avoid it when', <Cases items={choice.avoid} kind="avoid" />, 3, undefined, {group: 'choose-pair'});
    if (choice.alternatives.length) add('Alternatives', <Alternatives items={choice.alternatives} />, 3);
  }
  if (t.concerns.length) add('Concerns');
  for (const c of t.concerns) add(c.label, <Concern item={c} subtopics={subs} />, 3, c.id.replaceAll('.', '-'));
  if (t.questions.length) add('Interview questions', <Questions items={t.questions} />);
  if (t.explainers.length) add('Explainers', <Resources items={t.explainers} subtopics={subs} />);
  if (t.practice.length) add('Practice', <Practice items={t.practice} />);
  return sections;
}

export function tocFor(id) {
  return sectionsFor(id).map(({value, id, level}) => ({value, id, level}));
}

function Section({section}) {
  return (
    <>
      <Heading as={'h' + section.level} id={section.id} className={section.headingClass}>{section.value}</Heading>
      {section.body}
    </>
  );
}

export default function Topic({id}) {
  // Put consecutive sections of one group into one wrapper.
  const blocks = [];
  for (const section of sectionsFor(id)) {
    const last = blocks.at(-1);
    if (section.group && last?.group === section.group) last.sections.push(section);
    else blocks.push({group: section.group, sections: [section]});
  }
  return (
    <>
      <TopicProgress id={id} />
      {blocks.map(block => block.group ? (
        <div key={block.sections[0].id} className={block.group}>
          {block.sections.map(section => (
            <div key={section.id} className={block.group + '__col'}><Section section={section} /></div>
          ))}
        </div>
      ) : (
        <Fragment key={block.sections[0].id}><Section section={block.sections[0]} /></Fragment>
      ))}
    </>
  );
}
