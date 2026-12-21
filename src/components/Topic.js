import React, {Fragment} from 'react';
import Heading from '@theme/Heading';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {Marked, Renderer} from 'marked';
import {topics} from '../course';
import {Check, Meter, TopicLink} from './Tracking';

const levels = {
  basic: 'Basic', moderate: 'Moderate', expert: 'Expert',
  more: 'More', notRecommended: 'Not recommended',
};
const visuals = {diagram: '🎨', interactive: '🕹️', video: '🎬'};

const renderer = new Renderer();
renderer.link = function (token) {
  return Renderer.prototype.link.call(this, token)
    .replace('<a ', '<a target="_blank" rel="noopener noreferrer" ');
};
const markdown = new Marked({renderer});

// Markdown comes only from the checked-in course files, never from progress imports.
function Text({children, label}) {
  return (
    <>
      {label && <strong>{label}</strong>}
      <div dangerouslySetInnerHTML={{__html: markdown.parse(children)}} />
    </>
  );
}

function Resources({items}) {
  return items.map(item => <Resource key={item.id} item={item} />);
}

function Resource({item}) {
  const path = useBaseUrl(item.path || '');
  const meta = [...new Set([item.company, item.source, item.type, item.date].filter(Boolean))];
  return (
    <div id={item.id} className="margin-bottom--lg">
      <Check id={item.id} label={item.title} />{' '}
      {item.visual && <span title={item.visual}>{visuals[item.visual]} </span>}
      <strong><a href={item.url || path} target="_blank" rel="noopener noreferrer">{item.title}</a></strong>
      {meta.length > 0 && <div><small>{meta.join(' · ')}</small></div>}
      {item.about && <Text>{item.about}</Text>}
      {item.reason && <Text label="Reason">{item.reason}</Text>}
      {item.problem && <>
        <Text label="Problem">{item.problem}</Text>
        <Text label="Change">{item.change}</Text>
        <Text label="Result">{item.result}</Text>
      </>}
      <small>Covers {item.covers.join(' · ')}</small>
    </div>
  );
}

function Cases({items}) {
  return <ul>{items.map(({text, why}) => (
    <li key={text}><Text>{text}</Text><Text label="Why">{why}</Text></li>
  ))}</ul>;
}

function Alternatives({items}) {
  return (
    <table>
      <thead><tr><th>Option</th><th>Choose when</th><th>Avoid when</th></tr></thead>
      <tbody>{items.map(row => (
        <tr key={row.option}>
          <th scope="row"><Text>{row.option}</Text></th>
          <td><Text>{row.chooseWhen}</Text></td>
          <td><Text>{row.avoidWhen}</Text></td>
        </tr>
      ))}</tbody>
    </table>
  );
}

function Concern({item}) {
  return (
    <>
      {item.terms.length > 0 && <>
        <h4>Terms</h4>
        <dl>{item.terms.map(({term, text}) => (
          <Fragment key={term}><dt><strong>{term}</strong></dt><dd><Text>{text}</Text></dd></Fragment>
        ))}</dl>
      </>}
      {item.practices.length > 0 && <h4>Best practices</h4>}
      {item.practices.map(p => (
        <div key={p.id} id={p.id}>
          <label><Check id={p.id} label={p.text} /> I follow this practice</label>
          <Text>{p.text}</Text>
          <Text label="Why">{p.why}</Text>
          <Text label="Why not always">{p.whyNot}</Text>
        </div>
      ))}
      {item.links.length > 0 && <h4>Links</h4>}
      <Resources items={item.links} />
    </>
  );
}

function Questions({items}) {
  return <ol>{items.map(({id, q, a}) => (
    <li id={id} key={id} className="margin-bottom--lg">
      <Text>{q}</Text>
      <label><Check id={id} label="I answered it" /> I answered it</label>
      <details className="alert alert--secondary margin-top--sm">
        <summary>Show answer</summary>
        <Text>{a}</Text>
        <label><Check id={id + '.ans'} label="I checked my answer" /> I checked my answer</label>
      </details>
    </li>
  ))}</ol>;
}

// Generate the headings and TOC together so empty sections disappear from both.
function sectionsFor(id) {
  const t = topics.get(id);
  const sections = [];
  function add(value, body, level = 2, anchor = value.toLowerCase().replaceAll(' ', '-')) {
    sections.push({value, id: anchor, level, body});
  }

  if (t.plain) add('In plain words', <Text>{t.plain}</Text>);
  if (t.before.length) add('Before you start', <ul>{t.before.map(ref => (
    <li key={ref}><TopicLink id={ref} /></li>
  ))}</ul>);
  if (t.subtopics.length) add('Subtopics', t.subtopics.map(s => (
    <div key={s.id} id={s.id}>
      <label><Check id={s.id} label={s.label} /> <strong>{s.label}</strong></label>
      <Text>{s.details}</Text>
    </div>
  )));
  const available = Object.keys(levels).filter(key => t.links[key].length);
  if (available.length) add('Study links');
  for (const key of available) add(levels[key], <Resources items={t.links[key]} />, 3);
  if (t.blogs.length) add('Engineering blogs', <Resources items={t.blogs} />);
  const choice = t.choose;
  if (choice && Object.values(choice).some(rows => rows.length)) {
    add('Choose it or not');
    if (choice.when.length) add('Choose it when', <Cases items={choice.when} />, 3);
    if (choice.avoid.length) add('Avoid it when', <Cases items={choice.avoid} />, 3);
    if (choice.alternatives.length) add('Alternatives', <Alternatives items={choice.alternatives} />, 3);
  }
  if (t.concerns.length) add('Concerns');
  for (const c of t.concerns) add(c.label, <Concern item={c} />, 3, c.id.replaceAll('.', '-'));
  if (t.questions.length) add('Interview questions', <Questions items={t.questions} />);
  if (t.explainers.length) add('Explainers', <Resources items={t.explainers} />);
  if (t.practice.length) add('Practice', <ol>{t.practice.map(p => (
    <li key={p.id} id={p.id}>
      <Text>{p.task}</Text>
      <Text label="Check">{p.check}</Text>
      <label><Check id={p.id} label={p.task} /> I completed this task</label>
    </li>
  ))}</ol>);
  return sections;
}

export function tocFor(id) {
  return sectionsFor(id).map(({value, id, level}) => ({value, id, level}));
}

export default function Topic({id}) {
  return (
    <>
      <p>
        <label><Check id={id} label="Topic complete" /> Topic complete</label>{' '}
        <Meter id={id} />
      </p>
      {sectionsFor(id).map(section => (
        <Fragment key={section.id}>
          <Heading as={'h' + section.level} id={section.id}>{section.value}</Heading>
          {section.body}
        </Fragment>
      ))}
    </>
  );
}
