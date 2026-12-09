import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Button as RButton, ComboBox, Input, Popover, ListBox, ListBoxItem, MenuTrigger, Menu, MenuItem, Separator,
  Modal, ModalOverlay, Dialog, Heading, Select, SelectValue, Switch, TooltipTrigger, Tooltip, OverlayArrow, ToggleButton,
} from 'react-aria-components';
import { Icon, Logo } from './icons.jsx';

const cx = (...a) => a.filter(Boolean).join(' ');

// ---------- data (copy as in Figma) ----------
const AUTHORS = [
  { id: 'ee', name: 'Eric Eldon', photo: 'eric-eldon' },
  { id: 'ar', name: 'Alan Rutledge', photo: 'alan-rutledge' },
  { id: 'a1', name: 'Author 1 Updated', photo: 'author-1' },
  { id: 'da', name: 'Demo Author 4567', photo: 'demo-author' },
  { id: 'ta', name: 'Test author A', photo: 'test-author' },
];
const FUNDS = ['AVCF5', 'AVCF6', 'AAVCF1', 'AAVCF2', 'AAVCF3', 'AAVCF4'];
const TAGS = ['Healthcare', 'AI', 'Fintech', 'Climate', 'Deeptech'];
const TAKEN = ['medvision-update', 'portfolio-roundup'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MON = MONTHS.map((m) => m.slice(0, 3));
const TIMES = Array.from({ length: 48 }, (_, i) => i * 30);
const TZS = ['UTC +1, Central European Time', 'UTC +0, Greenwich Mean Time', 'UTC −5, Eastern Time', 'UTC −8, Pacific Time'];
const TZ_SHORT = { 'UTC +1, Central European Time': 'CET', 'UTC +0, Greenwich Mean Time': 'GMT', 'UTC −5, Eastern Time': 'ET', 'UTC −8, Pacific Time': 'PT' };
const TITLE = 'AI-powered diagnostics reshape healthcare market';
const BODY = 'The healthcare diagnostics industry is undergoing a fundamental shift. Traditional diagnostic workflows that once relied heavily on manual analysis and subjective interpretation are rapidly giving way to AI-driven platforms capable of delivering faster, more accurate results at a fraction of the cost. At the center of this transformation is MedVision, one of our earliest Fund I investments.';
// demo "now" — the moment the Figma screens show (Dec 8, 2026, 1:30 PM)
const TODAY = { y: 2026, m: 12, d: 8 };
const NOW_MIN = 13 * 60 + 30;

const pad = (n) => String(n).padStart(2, '0');
const t12 = (min, upper) => { const h = Math.floor(min / 60); const m = min % 60; const ap = h < 12 ? 'am' : 'pm'; return `${((h + 11) % 12) + 1}:${pad(m)}${upper ? ' ' + ap.toUpperCase() : ap}`; };
const cmpDay = (a, b) => (a.y - b.y) || (a.m - b.m) || (a.d - b.d);
// "Dec 15, 2026, 9:00 AM CET" — the format the Figma screens use
const fmtDate = (v) => (v ? `${MON[v.m - 1]} ${v.d}, ${v.y}, ${t12(v.time, true)} ${TZ_SHORT[v.tz] || 'CET'}` : null);
const isFuture = (v) => v && (cmpDay(v, TODAY) > 0 || (cmpDay(v, TODAY) === 0 && v.time > NOW_MIN));
const isPast = (v) => v && cmpDay(v, TODAY) < 0;
const slugify = (t) => t.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').replace(/-+/g, '-').slice(0, 100) || 'untitled';
const validSlug = (s) => {
  if (!/^[a-z0-9-]*$/.test(s)) return 'Use lowercase letters, numbers and hyphens only';
  if (s.length < 3 || s.length > 100) return 'URL must be 3–100 characters';
  if (TAKEN.includes(s)) return 'This URL is already used';
  return null;
};
const token = () => { const c = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'; const r = (n) => Array.from({ length: n }, () => c[Math.floor(Math.random() * c.length)]).join(''); return `${r(4)}-${r(4)}-${r(4)}`; };

const D = (y, m, d, time = 9 * 60) => ({ y, m, d, time, tz: TZS[0] });
const EMPTY_POST = { title: TITLE, author: null, date: null, funds: [], fundsTouched: false, slug: null, locked: false, tags: [], status: 'draft', dirty: false, authorRequired: false, share: { on: false, link: null, viewers: [] } };
const FILLED = { ...EMPTY_POST, slug: slugify(TITLE), author: 'ee', date: D(2026, 12, 8, 13 * 60 + 30), funds: ['AVCF5', 'AVCF6'], tags: ['Healthcare', 'AI'] };
const PUBLISHED = { ...FILLED, status: 'published' };
const LINK = '7kQ2-mR9x-a4Lp';
const VIEWERS = [
  { email: 'anna@northwind.vc', opens: 4, last: '9:40am Dec 8, 2026' },
  { email: 'j.kim@harborlp.com', opens: 1, last: '4:05pm Dec 4, 2026' },
  { email: 'mark@ridgecap.com', opens: 2, last: '8:02am Dec 7, 2026' },
];

// Every scenario of the Figma section. ?screen=<id> opens one; press ? for the list.
export const PRESETS = {
  editor: { post: EMPTY_POST },
  'author-open': { post: EMPTY_POST, editing: 'author' },
  'author-change': { post: { ...EMPTY_POST, author: 'ee' }, editing: 'author' },
  'date-open': { post: EMPTY_POST, editing: 'date' },
  'date-scheduled': { post: { ...EMPTY_POST, date: D(2026, 12, 15) } },
  'date-backdated': { post: { ...EMPTY_POST, date: D(2026, 3, 3) } },
  'date-republish': { post: { ...PUBLISHED, date: D(2026, 12, 10), dirty: true } },
  'funds-open': { post: EMPTY_POST, editing: 'funds' },
  'funds-empty-lps': { post: { ...EMPTY_POST, fundsTouched: true } },
  'funds-many': { post: { ...EMPTY_POST, funds: FUNDS } },
  'url-auto': { post: { ...EMPTY_POST } },
  'url-open': { post: EMPTY_POST, editing: 'url' },
  'url-taken': { post: EMPTY_POST, editing: 'url', urlDraft: 'medvision-update', urlSubmit: true },
  'url-locked': { post: { ...EMPTY_POST, slug: 'ai-diagnostics-medvision', locked: true } },
  'tags-open': { post: EMPTY_POST, editing: 'tags' },
  'filled-draft': { post: FILLED },
  scheduled: { post: { ...FILLED, date: D(2026, 12, 15), status: 'published' } },
  published: { post: PUBLISHED },
  'published-changes': { post: { ...PUBLISHED, dirty: true } },
  'menu-draft': { post: FILLED, menu: true },
  'menu-published': { post: PUBLISHED, menu: true },
  'publish-blocked': { post: EMPTY_POST, dialog: 'blocked' },
  'share-off': { post: PUBLISHED, dialog: 'share' },
  'share-on': { post: { ...PUBLISHED, share: { on: true, link: LINK, viewers: [] } }, dialog: 'share' },
  'share-viewers': { post: { ...PUBLISHED, share: { on: true, link: LINK, viewers: VIEWERS } }, dialog: 'share' },
  'share-off-confirm': { post: { ...PUBLISHED, share: { on: true, link: LINK, viewers: VIEWERS } }, dialog: 'share-off' },
  gate: { post: { ...PUBLISHED, share: { on: true, link: LINK, viewers: [] } }, screen: 'gate' },
  'gate-error': { post: { ...PUBLISHED, share: { on: true, link: LINK, viewers: [] } }, screen: 'gate', gateEmail: 'anna@northwind.co' },
  unlocked: { post: { ...PUBLISHED, share: { on: true, link: LINK, viewers: [] } }, screen: 'unlocked' },
  inactive: { post: PUBLISHED, screen: 'inactive' },
};
export const SCENARIOS = [
  { group: 'Editor', items: [['editor', 'All properties empty'], ['filled-draft', 'All properties filled']] },
  { group: 'Author', items: [['author-open', 'List opens'], ['author-change', 'Change or remove']] },
  { group: 'Date', items: [['date-open', 'Picker opens'], ['date-scheduled', 'Future date → Scheduled'], ['date-backdated', 'Past date (backdated)'], ['date-republish', 'Published, date changed']] },
  { group: 'Funds', items: [['funds-open', 'List opens'], ['funds-empty-lps', 'No fund = every LP'], ['funds-many', 'Many funds']] },
  { group: 'URL', items: [['url-open', 'Edit the URL'], ['url-taken', 'Already used → suggestions'], ['url-locked', 'Locked']] },
  { group: 'Tags', items: [['tags-open', 'List opens']] },
  { group: 'Top bar & actions', items: [['menu-draft', 'Post actions (draft)'], ['publish-blocked', 'Publish blocked'], ['scheduled', 'Scheduled'], ['published', 'Published'], ['published-changes', 'Unpublished changes']] },
  { group: 'Share with a prospect', items: [['menu-published', '⋮ → Share'], ['share-off', 'Sharing off'], ['share-on', 'Sharing on'], ['share-viewers', 'Viewer list'], ['share-off-confirm', 'Turn sharing off']] },
  { group: 'Prospect', items: [['gate', 'Email gate'], ['gate-error', 'Invalid email'], ['unlocked', 'Post unlocked'], ['inactive', 'Link turned off']] },
];

// ---------- small pieces ----------
function Avatar({ photo, size = 20 }) {
  return <span className={cx('avatar', `avatar--${size}`)} aria-hidden="true"><img src={`${import.meta.env.BASE_URL}avatars/${photo}.jpg`} alt="" /></span>;
}
function Badge({ tone = 'gray', children, onRemove, removable, className }) {
  return (
    <span className={cx('badge', `badge--${tone}`, (onRemove || removable) && 'badge--x', className)}>
      <span className="badge-text">{children}</span>
      {onRemove ? (
        <RButton aria-label={`Remove ${children}`} className="badge-remove" onPress={onRemove} excludeFromTabOrder><Icon name="close-8" /></RButton>
      ) : removable ? <span className="badge-remove" aria-hidden="true"><Icon name="close-8" /></span> : null}
    </span>
  );
}
const Caret = ({ thin }) => <span className={cx('caret', thin && 'caret--thin')} aria-hidden="true" />;

function EmptyState({ heading, sub, size = 'mobile' }) {
  return (
    <div className={cx('empty', `empty--${size}`)}>
      <span className="empty-h">{heading}</span>
      <span className="empty-s">{sub}</span>
    </div>
  );
}
function PropRow({ icon, label, children, top }) {
  return (
    <div className={cx('prop', top && 'prop--top')}>
      <div className="prop-label"><Icon name={icon} /><span>{label}</span></div>
      <div className="prop-value">{children}</div>
    </div>
  );
}
// a value you click to edit; the row name is read out with it
function Value({ row, onPress, children, valueRef, className }) {
  return (
    <RButton ref={valueRef} onPress={onPress} className={cx('value-btn', className)}>
      <span className="sr-only">{row}: </span>{children}
    </RButton>
  );
}

// ---------- property editors ----------
function AuthorEditor({ value, onChange, onClose, anchorRef }) {
  const [q, setQ] = useState('');
  const inputRef = useRef(null);
  useEffect(() => { const t = setTimeout(() => inputRef.current?.focus(), 40); return () => clearTimeout(t); }, []);
  const items = AUTHORS.filter((a) => a.name.toLowerCase().includes(q.trim().toLowerCase()));
  const showRemove = value && !q;
  const current = AUTHORS.find((a) => a.id === value);
  return (
    <ComboBox aria-label="Author" inputValue={q} onInputChange={setQ} menuTrigger="focus" defaultFilter={() => true} allowsEmptyCollection
      onSelectionChange={(k) => { if (!k) return; if (k === '__remove') onChange(null); else onChange(k); onClose(); }}
      onOpenChange={(o) => { if (!o && document.activeElement !== inputRef.current) setTimeout(onClose, 0); }} className="inline-combo">
      <span className="inline-field" ref={anchorRef}>
        {q ? <><span className="inline-text">{q}</span><Caret /></>
          : current ? <span className="inline-current"><Avatar photo={current.photo} /><span className="inline-text">{current.name}</span></span>
            : <><Caret /><span className="inline-ph">Empty</span></>}
        <Input ref={inputRef} className="inline-input" onKeyDown={(e) => e.key === 'Escape' && onClose()} onBlur={() => setTimeout(() => { if (!document.activeElement?.closest?.('.menus')) onClose(); }, 120)} />
      </span>
      <Popover triggerRef={anchorRef} isNonModal placement="bottom start" offset={6} shouldFlip={false} className={cx('menus', items.length ? 'menus--240' : 'menus--320')}>
        <ListBox className="menus-list" renderEmptyState={() => <EmptyState heading={`No authors match “${q.trim()}”`} sub="New authors are added by an admin" />}>
          {items.map((a) => (
            <ListBoxItem key={a.id} id={a.id} textValue={a.name} className={({ isFocused }) => cx('menu-item', isFocused && 'is-focused', value === a.id && 'is-selected')}>
              <Avatar photo={a.photo} /><span className="menu-item-text">{a.name}</span>
            </ListBoxItem>
          ))}
          {showRemove && items.length === AUTHORS.length && <ListBoxItem id="__sep" isDisabled className="menu-sep" textValue="—"><span /></ListBoxItem>}
          {showRemove && items.length === AUTHORS.length && (
            <ListBoxItem id="__remove" textValue="Remove author" className={({ isFocused }) => cx('menu-item', isFocused && 'is-focused')}>
              <Icon name="remove-user" /><span className="menu-item-text">Remove author</span>
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </ComboBox>
  );
}

function ChipsEditor({ anchorRef, rowHeight, options, selected, onChange, onClose, tone, creatable, noun }) {
  const [q, setQ] = useState('');
  const [extra, setExtra] = useState([]);
  const inputRef = useRef(null);
  const all = [...options, ...extra];
  const visible = all.filter((o) => !selected.includes(o) && o.toLowerCase().includes(q.trim().toLowerCase()));
  const canCreate = creatable && q.trim() && !all.some((o) => o.toLowerCase() === q.trim().toLowerCase());
  const add = (o) => { onChange([...selected, o]); setQ(''); inputRef.current?.focus(); };
  const create = () => { const v = q.trim(); setExtra((e) => [...e, v]); add(v); };
  const Name = noun[0].toUpperCase() + noun.slice(1);
  return (
    <Popover triggerRef={anchorRef} isOpen onOpenChange={(o) => !o && onClose()} placement="bottom start" offset={-(rowHeight + 10)} crossOffset={-12} shouldFlip={false} className="dropdown-tags">
      <Dialog aria-label={Name} className="dropdown-tags-dialog">
        <div className="dropdown-tags-input" onClick={() => inputRef.current?.focus()}>
          {selected.map((s) => <Badge key={s} tone={tone} className="chip-in" onRemove={() => onChange(selected.filter((x) => x !== s))}>{s}</Badge>)}
          <input ref={inputRef} autoFocus value={q} onChange={(e) => setQ(e.target.value)} aria-label={`Search ${noun}`} className="dropdown-tags-text" style={{ width: `${Math.max(q.length, 1)}ch` }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); if (canCreate && !visible.length) create(); else if (visible[0]) add(visible[0]); }
              if (e.key === 'Backspace' && !q && selected.length) onChange(selected.slice(0, -1));
            }} />
        </div>
        {canCreate && !visible.length ? (
          <ListBox aria-label={`Create ${noun}`} className="dropdown-tags-list" onAction={create}>
            <ListBoxItem id="__create" textValue={`Create ${q}`} className={({ isFocused }) => cx('tags-item', isFocused && 'is-focused')}>
              <span className="tags-create">Create</span><Badge tone={tone} removable>{q.trim()}</Badge>
            </ListBoxItem>
          </ListBox>
        ) : visible.length ? (
          <ListBox aria-label={Name} className="dropdown-tags-list" onAction={(k) => (k === '__add' ? inputRef.current?.focus() : add(k))}>
            {visible.map((o) => (
              <ListBoxItem key={o} id={o} textValue={o} className={({ isFocused }) => cx('tags-item', isFocused && 'is-focused')}><Badge tone={tone} removable>{o}</Badge></ListBoxItem>
            ))}
            {creatable && !q && (
              <ListBoxItem id="__add" textValue={`Add ${noun}`} className={({ isFocused }) => cx('tags-item', 'tags-item--edit', isFocused && 'is-focused')}>
                <Icon name="plus" /><span>Add {noun}</span>
              </ListBoxItem>
            )}
          </ListBox>
        ) : q.trim() ? (
          <EmptyState heading={`No ${noun} match “${q.trim()}”`} sub={`Check the ${noun === 'funds' ? 'fund' : 'tag'} name or clear the search`} />
        ) : null}
      </Dialog>
    </Popover>
  );
}

// MM/DD/YYYY field: digits fill the segments, arrows move between them
function DateSegments({ value, onChange, focused, setFocused }) {
  const [seg, setSeg] = useState(0);
  const [buf, setBuf] = useState('');
  const ref = useRef(null);
  const parts = value ? [pad(value.m), pad(value.d), String(value.y)] : [null, null, null];
  useEffect(() => { ref.current?.focus(); }, []);
  const key = (e) => {
    if (e.key === 'ArrowRight' || e.key === '/') { e.preventDefault(); setSeg((s) => Math.min(2, s + 1)); setBuf(''); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); setSeg((s) => Math.max(0, s - 1)); setBuf(''); return; }
    if (!/^\d$/.test(e.key)) return;
    e.preventDefault();
    const nb = buf + e.key; const max = seg === 2 ? 4 : 2;
    const cur = value || { ...TODAY, time: 9 * 60, tz: TZS[0] };
    const n = parseInt(nb, 10);
    const next = { ...cur };
    if (seg === 0) next.m = Math.min(12, Math.max(1, n || 1));
    if (seg === 1) next.d = Math.min(31, Math.max(1, n || 1));
    if (seg === 2) next.y = nb.length === 4 ? n : cur.y;
    onChange(next);
    if (nb.length >= max || (seg === 0 && n > 1) || (seg === 1 && n > 3)) { setBuf(''); setSeg((s) => Math.min(2, s + 1)); } else setBuf(nb);
  };
  const ph = ['MM', 'DD', 'YYYY'];
  return (
    <div className={cx('field-float', 'field-float--date', focused && 'is-active')} onClick={() => ref.current?.focus()}>
      <span className="field-float-label" id="date-label">Date</span>
      <div ref={ref} tabIndex={0} role="group" aria-labelledby="date-label" className="date-segments" onKeyDown={key} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}>
        {[0, 1, 2].map((i) => (
          <React.Fragment key={i}>
            {i > 0 && <span className="date-slash">/</span>}
            <span className={cx('date-seg', parts[i] ? 'is-filled' : 'is-ph', focused && seg === i && 'is-current')} onMouseDown={(e) => { e.preventDefault(); setSeg(i); setBuf(''); ref.current?.focus(); }}>{parts[i] || ph[i]}</span>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

function CalendarGrid({ value, onPick, view, setView }) {
  const first = new Date(view.y, view.m - 1, 1).getDay();
  const days = new Date(view.y, view.m, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const rows = []; for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  const move = (n) => setView((v) => { const m = v.m + n; return m < 1 ? { y: v.y - 1, m: 12 } : m > 12 ? { y: v.y + 1, m: 1 } : { y: v.y, m }; });
  return (
    <div className="cal">
      <div className="cal-head">
        <RButton aria-label="Previous month" className="btn-icon btn-icon--40 btn-icon--round" onPress={() => move(-1)}><Icon name="chevron-left" /></RButton>
        <span className="cal-month" aria-live="polite">{MONTHS[view.m - 1]} {view.y}</span>
        <RButton aria-label="Next month" className="btn-icon btn-icon--40 btn-icon--round" onPress={() => move(1)}><Icon name="chevron-right" /></RButton>
      </div>
      <div className="cal-row cal-row--week">{['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => <span key={d} className="cal-wd">{d}</span>)}</div>
      {rows.map((r, i) => (
        <div className="cal-row" key={`${view.y}-${view.m}-${i}`}>
          {r.map((d, j) => {
            if (!d) return <span key={j} className="cal-cell" />;
            const day = { y: view.y, m: view.m, d };
            const past = cmpDay(day, TODAY) < 0;
            const today = cmpDay(day, TODAY) === 0;
            const sel = value && cmpDay(day, value) === 0;
            return (
              <RButton key={j} aria-label={`${MONTHS[view.m - 1]} ${d}, ${view.y}`} aria-pressed={sel} className={cx('cal-cell', 'cal-day', past && 'is-past', today && 'is-today', sel && 'is-selected')} onPress={() => onPick(day)}>
                <span className="cal-num">{d}</span>{today && <span className="cal-dot" />}
              </RButton>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function DateEditor({ anchorRef, value, onChange, onClose }) {
  const [v, setV] = useState(value);
  const [view, setView] = useState(value ? { y: value.y, m: value.m } : { y: TODAY.y, m: TODAY.m });
  const [focused, setFocused] = useState(true);
  const time = v?.time ?? 9 * 60;
  const tz = v?.tz ?? TZS[0];
  const set = (patch) => setV((cur) => ({ ...(cur || { ...TODAY, time: 9 * 60, tz: TZS[0] }), ...patch }));
  return (
    <Popover triggerRef={anchorRef} isOpen onOpenChange={(o) => !o && onClose()} placement="bottom start" offset={8} shouldFlip={false} className="date-picker">
      <Dialog aria-label="Date" className="date-picker-dialog">
        <div className="dp-row dp-row--date"><DateSegments value={v} onChange={(n) => { setV(n); setView({ y: n.y, m: n.m }); }} focused={focused} setFocused={setFocused} /></div>
        <div className="dp-row dp-row--time">
          <Select aria-label="Time" selectedKey={time} onSelectionChange={(k) => set({ time: k })} className="dp-select">
            <RButton className="field-float field-float--time"><span className="field-float-label">Time</span><SelectValue className="field-float-value">{() => t12(time)}</SelectValue></RButton>
            <Popover placement="bottom start" offset={4} className="menus menus--time"><ListBox className="menus-list">{TIMES.map((m) => <ListBoxItem key={m} id={m} textValue={t12(m)} className={({ isFocused, isSelected }) => cx('menu-item', 'menu-item--text', isFocused && 'is-focused', isSelected && 'is-selected')}>{t12(m)}</ListBoxItem>)}</ListBox></Popover>
          </Select>
          <Select aria-label="Time zone" selectedKey={tz} onSelectionChange={(k) => set({ tz: k })} className="dp-select dp-select--tz">
            <RButton className="field-select"><SelectValue className="field-select-value">{() => tz}</SelectValue><Icon name="chevron-down-small" /></RButton>
            <Popover placement="bottom start" offset={4} className="menus menus--tz"><ListBox className="menus-list">{TZS.map((z) => <ListBoxItem key={z} id={z} textValue={z} className={({ isFocused, isSelected }) => cx('menu-item', 'menu-item--text', isFocused && 'is-focused', isSelected && 'is-selected')}>{z}</ListBoxItem>)}</ListBox></Popover>
          </Select>
        </div>
        <CalendarGrid value={v} view={view} setView={setView} onPick={(d) => set(d)} />
        <div className="dp-foot">
          {value && <RButton className="btn btn--40 btn--ghost" onPress={() => { onChange(null); onClose(); }}>Clear</RButton>}
          <RButton className="btn btn--40 btn--primary" onPress={() => { if (v) onChange({ ...v, time, tz }); onClose(); }}>Apply</RButton>
        </div>
      </Dialog>
    </Popover>
  );
}

function UrlEditor({ initial, submitNow, onSave, onClose }) {
  const [v, setV] = useState(initial);
  const [err, setErr] = useState(null);
  const [shake, setShake] = useState(0);
  const [typed, setTyped] = useState(false);
  const fieldRef = useRef(null);
  const inputRef = useRef(null);
  const submit = () => { const e = validSlug(v); if (e) { setErr(e); setShake((n) => n + 1); inputRef.current?.focus(); } else { onSave(v); onClose(); } };
  useEffect(() => { inputRef.current?.focus(); const len = inputRef.current?.value.length; inputRef.current?.setSelectionRange(len, len); if (submitNow) submit(); }, []);
  return (
    <div className="url-edit">
      <label ref={fieldRef} className={cx('text-field', err && 'is-error', shake && 'shake')} key={shake} onAnimationEnd={() => {}}>
        <span className="text-field-prefix">/updates/</span>
        <input ref={inputRef} aria-label="URL" aria-invalid={!!err} aria-describedby="url-hint" className="text-field-input" value={v} spellCheck={false}
          onChange={(e) => { setV(e.target.value); setErr(null); setTyped(true); }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } if (e.key === 'Escape') onClose(); }}
          onBlur={(e) => { if (!e.relatedTarget?.closest?.('.menus')) setTimeout(() => { if (!document.activeElement?.closest?.('.menus') && document.activeElement !== inputRef.current) submit(); }, 0); }} />
      </label>
      {(typed || err) && <span id="url-hint" className={cx('hint', 'reveal', err && 'hint--error')}>
        <span className="hint-icon"><Icon name={err ? 'error' : 'info'} /></span>
        <span>{err || 'Lowercase letters, numbers and hyphens · 3–100 characters'}</span>
      </span>}
      {err === 'This URL is already used' && (
        <Popover triggerRef={fieldRef} isOpen isNonModal placement="bottom start" offset={26} shouldFlip={false} className="menus menus--420">
          <ListBox aria-label="Suggested URLs" className="menus-list" onAction={(k) => { onSave(k); onClose(); }}>
            {[2, 3].map((n) => <ListBoxItem key={n} id={`${v}-${n}`} textValue={`/updates/${v}-${n}`} className={({ isFocused }) => cx('menu-item', 'menu-item--text', isFocused && 'is-focused')}>/updates/{v}-{n}</ListBoxItem>)}
          </ListBox>
        </Popover>
      )}
    </div>
  );
}

// ---------- dialogs ----------
function DialogBox({ isOpen, onClose, title, children, action, className }) {
  return (
    <ModalOverlay isOpen={isOpen} onOpenChange={(o) => !o && onClose()} isDismissable className="overlay">
      <Modal className={cx('dialog', className)}>
        <Dialog className="dialog-inner">
          <div className="dialog-top">
            <Heading slot="title" className="dialog-title">{title}</Heading>
            <RButton aria-label="Close" className="btn-icon btn-icon--40 dialog-close" onPress={onClose}><Icon name="close" /></RButton>
          </div>
          <div className="dialog-content">{children}</div>
          <div className="dialog-bottom">{action}</div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}

// ---------- editor ----------
function Editor({ post, setPost, preset, toast, go }) {
  const [editing, setEditing] = useState(preset.editing || null);
  const [dialog, setDialog] = useState(preset.dialog || null);
  const [saved, setSaved] = useState('Autosaved 5m ago');
  const [menuOpen, setMenuOpen] = useState(!!preset.menu);
  const [urlHover, setUrlHover] = useState(false);
  const refs = { author: useRef(null), date: useRef(null), funds: useRef(null), tags: useRef(null) };
  const titleRef = useRef(null);

  useLayoutEffect(() => { const t = titleRef.current; if (t) { t.style.height = '0px'; t.style.height = `${t.scrollHeight}px`; } }, [post.title]);

  const update = (patch) => {
    setPost((p) => ({ ...p, ...patch, dirty: p.status === 'published' ? true : p.dirty }));
    setSaved('Saving…'); clearTimeout(update.t); update.t = setTimeout(() => setSaved('Autosaved just now'), 650);
  };
  const autoSlug = slugify(post.title);
  const slug = post.slug || autoSlug;
  const author = AUTHORS.find((a) => a.id === post.author);
  const isPub = post.status === 'published';
  const scheduled = isFuture(post.date);
  const status = !isPub ? ['Draft', 'gray'] : post.dirty ? ['Unpublished changes', 'yellow'] : scheduled ? ['Scheduled', 'blue'] : ['Published', 'green'];
  const publishLabel = isPub && post.dirty ? 'Republish' : scheduled ? 'Schedule' : 'Publish';

  const publish = () => {
    if (!post.author) { setDialog('blocked'); return; }
    const wasPub = isPub;
    setPost((p) => ({ ...p, status: 'published', dirty: false, date: p.date || { ...TODAY, time: NOW_MIN, tz: TZS[0] } }));
    toast(wasPub ? 'Changes published' : scheduled ? `Scheduled for ${fmtDate(post.date)}` : 'Published on avcf.com');
  };
  const onMenu = (k) => {
    if (k === 'share') setDialog('share');
    if (k === 'schedule') setEditing('date');
    if (k === 'preview') toast('Preview opened in a new tab');
    if (k === 'unpublish') { setPost((p) => ({ ...p, status: 'draft', dirty: false, share: { on: false, link: null, viewers: [] } })); toast('Unpublished'); }
    if (k === 'archive') { setPost((p) => ({ ...p, status: 'draft', dirty: false })); toast('Post archived'); }
    if (k === 'delete') setDialog('delete');
  };
  const rowH = (k) => (refs[k].current?.closest('.prop')?.offsetHeight || 20);

  return (
    <div className="app">
      <nav className="nav" aria-label="Main">
        <div className="nav-top">
          <a href="#" className="nav-logo" aria-label="Startupmap"><Logo /></a>
          <span className="nav-collapse-space" aria-hidden="true" />
        </div>
        <div className="nav-list">
          <a href="#" className="nav-item nav-item--copilot"><span className="nav-ico nav-ico--stars"><Icon name="stars" /></span><span className="nav-text">Copilot</span>
            <span className="nav-add" aria-hidden="true"><Icon name="plus-8" /></span></a>
          <a href="#" className="nav-item"><span className="nav-ico"><Icon name="skyscrapers" /></span><span className="nav-text">Portfolio</span></a>
          <a href="#" className="nav-item is-current" aria-current="page"><span className="nav-ico"><Icon name="details" /></span><span className="nav-text">CMS</span></a>
          <a href="#" className="nav-item"><span className="nav-ico"><Icon name="leafs" /></span><span className="nav-text">Dealflow</span></a>
        </div>
        <div className="nav-me"><Avatar photo="me" size={32} /></div>
      </nav>

      <div className="main">
        <header className="toolbar">
          <RButton aria-label="Back to posts" className="btn-icon btn-icon--32 toolbar-back"><Icon name="arrow-left" /></RButton>
          <span className="toolbar-title">{post.title || 'Untitled'}</span>
          <div className="toolbar-right">
            <Badge tone={status[1]} key={status[0]} className="toolbar-status pop">{status[0]}</Badge>
            <span className="toolbar-saved" key={saved} aria-live="polite">{saved}</span>
            <RButton className="btn btn--32 btn--primary" onPress={publish}><span className="swap" key={publishLabel}>{publishLabel}</span></RButton>
            <MenuTrigger isOpen={menuOpen} onOpenChange={setMenuOpen}>
              <RButton aria-label="Post actions" className="btn-icon btn-icon--32 btn-icon--round toolbar-more"><Icon name="more-vertical" /></RButton>
              <Popover placement="bottom end" offset={14} crossOffset={8} containerPadding={4} shouldFlip={false} className="menus menus--240">
                <Menu className="menus-list" onAction={onMenu} disabledKeys={isPub ? [] : ['share']}>
                  <MenuItem id="preview" textValue="Preview on avcf.com" className={menuCls}><Icon name="eye" /><span className="menu-item-text">Preview on avcf.com</span></MenuItem>
                  <MenuItem id="share" textValue={isPub ? 'Share with a prospect…' : 'Share (publish first)'} className={menuCls}><Icon name="share" /><span className="menu-item-text">{isPub ? 'Share with a prospect…' : 'Share (publish first)'}</span></MenuItem>
                  {!isPub && <MenuItem id="schedule" textValue="Schedule…" className={menuCls}><Icon name="calendar" /><span className="menu-item-text">Schedule…</span></MenuItem>}
                  {isPub && <MenuItem id="unpublish" textValue="Unpublish" className={menuCls}><Icon name="eye-off" /><span className="menu-item-text">Unpublish</span></MenuItem>}
                  {isPub && <MenuItem id="archive" textValue="Archive" className={menuCls}><Icon name="archive" /><span className="menu-item-text">Archive</span></MenuItem>}
                  <Separator className="menu-sep" />
                  <MenuItem id="delete" textValue="Delete post…" className={(s) => cx(menuCls(s), 'menu-item--critical')}><Icon name="delete" /><span className="menu-item-text">Delete post…</span></MenuItem>
                </Menu>
              </Popover>
            </MenuTrigger>
          </div>
        </header>

        <main className="article">
          <textarea ref={titleRef} aria-label="Title" className="article-title" rows={1} value={post.title}
            onChange={(e) => update({ title: e.target.value.replace(/\n/g, ''), slug: post.locked ? slug : post.slug })} />

          <section className="props" aria-label="Post properties">
            <PropRow icon="user" label="Author">
              {editing === 'author' ? <AuthorEditor anchorRef={refs.author} value={post.author} onChange={(a) => update({ author: a, authorRequired: false })} onClose={() => setEditing(null)} /> : (
                <Value row="Author" valueRef={refs.author} onPress={() => setEditing('author')} className={!author && 'is-empty'}>
                  {author ? <span className="fade-in" key={author.id}><Avatar photo={author.photo} /><span>{author.name}</span></span>
                    : post.authorRequired ? <span className="value-required">Required to publish</span> : <span className="value-empty">Empty</span>}
                </Value>
              )}
            </PropRow>

            <PropRow icon="calendar" label="Date">
              {editing === 'date' ? (
                <span className="inline-field" ref={refs.date}><Caret /><span className={post.date ? 'inline-text' : 'inline-ph'}>{fmtDate(post.date) || 'Empty'}</span></span>
              ) : (
                <Value row="Date" valueRef={refs.date} onPress={() => setEditing('date')} className={!post.date && 'is-empty'}>
                  {post.date ? <span className="value-text fade-in" key={fmtDate(post.date)}>{fmtDate(post.date)}</span> : <span className="value-empty">Empty</span>}
                </Value>
              )}
              {editing !== 'date' && post.date && isPub && post.dirty && <Badge tone="yellow" className="pop">Live date changes after Republish</Badge>}
              {editing !== 'date' && post.date && !(isPub && post.dirty) && isFuture(post.date) && !isPub && <Badge tone="blue" className="pop">Scheduled</Badge>}
              {editing !== 'date' && post.date && !isPub && isPast(post.date) && <Badge tone="gray" className="pop">{`Backdated — goes live on Publish, listed under ${MON[post.date.m - 1]} ${post.date.d}`}</Badge>}
              {editing === 'date' && <DateEditor anchorRef={refs.date} value={post.date} onChange={(d) => update({ date: d })} onClose={() => setEditing(null)} />}
            </PropRow>

            <PropRow icon="dollar" label="Funds">
              <Value row="Funds" valueRef={refs.funds} onPress={() => setEditing('funds')} className={cx(!post.funds.length && 'is-empty', 'value-btn--chips')}>
                {editing === 'funds' ? <span className="inline-field"><Caret /><span className="inline-ph">Empty</span></span>
                  : post.funds.length ? post.funds.map((f) => <Badge key={f} tone="turquoise" className="pop">{f}</Badge>)
                    : <span className="value-empty">Empty</span>}
              </Value>
              {editing !== 'funds' && !post.funds.length && post.fundsTouched && <Badge tone="yellow" className="pop">Visible to all LPs</Badge>}
              {editing === 'funds' && <ChipsEditor anchorRef={refs.funds} rowHeight={rowH('funds')} noun="funds" tone="turquoise" options={FUNDS} selected={post.funds} onChange={(f) => update({ funds: f })} onClose={() => { setEditing(null); setPost((p) => ({ ...p, fundsTouched: true })); }} />}
            </PropRow>

            <PropRow icon="link" label="URL" top={editing === 'url'}>
              {editing === 'url' ? <UrlEditor initial={preset.urlDraft || slug} submitNow={preset.urlSubmit} onSave={(s) => update({ slug: s })} onClose={() => setEditing(null)} /> : (
                <span className="url-row" onMouseEnter={() => setUrlHover(true)} onMouseLeave={() => setUrlHover(false)}>
                  <Value row="URL" onPress={() => setEditing('url')} className={cx('value-btn--url', post.locked && 'is-locked')}><span className="value-text fade-in" key={slug}>/updates/{slug}</span></Value>
                  {!post.slug && !post.locked && <Badge tone="gray">Auto</Badge>}
                  <TooltipTrigger delay={250} closeDelay={0}>
                    <ToggleButton aria-label={post.locked ? 'Unlock URL' : 'Lock URL'} isSelected={post.locked} onChange={(l) => update({ locked: l, slug: l ? slug : null })}
                      className={cx('btn-icon', 'btn-icon--32', 'url-lock', (urlHover || post.locked) && 'is-shown')}>
                      <span className="swap" key={String(post.locked)}><Icon name={post.locked ? 'lock' : 'unlock'} /></span>
                    </ToggleButton>
                    <Tooltip placement="bottom" offset={4} className="tooltip">
                      <OverlayArrow className="tooltip-arrow"><svg width="12" height="6" viewBox="0 0 12 6"><path d="M6 0L12 6H0L6 0Z" /></svg></OverlayArrow>
                      {post.locked ? 'Unlock URL — follow the title again' : 'Lock URL — keep it when the title changes'}
                    </Tooltip>
                  </TooltipTrigger>
                </span>
              )}
            </PropRow>

            <PropRow icon="tag" label="Tags">
              <Value row="Tags" valueRef={refs.tags} onPress={() => setEditing('tags')} className={cx(!post.tags.length && 'is-empty', 'value-btn--chips')}>
                {editing === 'tags' ? <span className="inline-field"><Caret /><span className="inline-ph">Empty</span></span>
                  : post.tags.length ? post.tags.map((t) => <Badge key={t} tone="graydark" className="pop">{t}</Badge>)
                    : <span className="value-empty">Empty</span>}
              </Value>
              {editing === 'tags' && <ChipsEditor anchorRef={refs.tags} rowHeight={rowH('tags')} noun="tags" tone="graydark" creatable options={TAGS} selected={post.tags} onChange={(t) => update({ tags: t })} onClose={() => setEditing(null)} />}
            </PropRow>
          </section>

          <p className="article-body">{BODY}</p>
        </main>
      </div>

      <DialogBox isOpen={dialog === 'blocked'} onClose={() => { setDialog(null); setPost((p) => ({ ...p, authorRequired: true })); }} title="Can’t publish yet"
        action={<RButton className="btn btn--40 btn--primary" onPress={() => { setDialog(null); setPost((p) => ({ ...p, authorRequired: true })); setTimeout(() => setEditing('author'), 120); }}>Add author</RButton>}>
        <p className="dialog-text">Add an author before publishing. The title and content are ready.</p>
      </DialogBox>

      <DialogBox isOpen={dialog === 'delete'} onClose={() => setDialog(null)} title="Delete this post?"
        action={<RButton className="btn btn--40 btn--critical" onPress={() => { setDialog(null); toast('Post deleted'); }}>Delete post</RButton>}>
        <p className="dialog-text dialog-text--20">The post and its published version are removed for good. You can’t undo this.</p>
      </DialogBox>

      <DialogBox isOpen={dialog === 'share'} onClose={() => setDialog(null)} title="Share with a prospect" className="dialog--share"
        action={<RButton className="btn btn--40 btn--primary" onPress={() => setDialog(null)}>Done</RButton>}>
        <div className="share-switch">
          <Switch isSelected={post.share.on} onChange={(on) => { if (!on) setDialog('share-off'); else setPost((p) => ({ ...p, share: { on: true, link: token(), viewers: [] } })); }} className="switch">
            <span className="switch-track"><span className="switch-knob" /></span>
            <span className="switch-label">Share via link</span>
          </Switch>
          <p className="share-desc"><span className="nowrap-wide">Anyone with the link can read this post after entering their email.</span> No account needed.</p>
        </div>
        {post.share.on && (
          <>
            <div className="share-link reveal">
              <div className="share-link-field">
                <a href="?screen=gate" className="share-link-text" onClick={(e) => { e.preventDefault(); go('gate'); }}>avcf.com/s/{post.share.link}</a>
                <RButton aria-label="Copy link" className="share-copy" onPress={() => { navigator.clipboard?.writeText(`https://avcf.com/s/${post.share.link}`).catch(() => {}); toast('Link copied'); }}><Icon name="copy" /></RButton>
              </div>
            </div>
            <hr className="share-divider reveal" />
            <span className="share-viewers-title reveal">{post.share.viewers.length ? `Viewers · ${post.share.viewers.length}` : 'Viewers'}</span>
            {post.share.viewers.length ? (
              <div className="inline-table" role="table" aria-label="Viewers">
                {post.share.viewers.map((v, i) => (
                  <div key={v.email} className="inline-row row-in" role="row" style={{ animationDelay: `${i * 40}ms` }}>
                    <span className="inline-cell inline-cell--label" role="cell">{v.email}</span>
                    <span className="inline-cell" role="cell">{v.opens} {v.opens === 1 ? 'open' : 'opens'} · last {v.last}</span>
                  </div>
                ))}
              </div>
            ) : <div className="reveal"><EmptyState heading="No one has opened the link yet" sub="Emails appear here after someone unlocks the post" /></div>}
          </>
        )}
      </DialogBox>

      <DialogBox isOpen={dialog === 'share-off'} onClose={() => setDialog('share')} title="Turn off sharing?"
        action={<RButton className="btn btn--40 btn--primary" onPress={() => { setPost((p) => ({ ...p, share: { on: false, link: null, viewers: [] } })); setDialog('share'); toast('Sharing turned off'); }}>Turn off</RButton>}>
        <p className="dialog-text dialog-text--20">The current link stops working right away, also for people who already opened it. If you turn sharing on again, a new link is created.</p>
      </DialogBox>
    </div>
  );
}
const menuCls = ({ isFocused, isDisabled }) => cx('menu-item', isFocused && 'is-focused', isDisabled && 'is-disabled');

// ---------- prospect ----------
function ProspectHeader() { return <header className="pros-head"><span className="pros-logo">AVCF</span></header>; }
function Gate({ post, setPost, go, preset }) {
  const [email, setEmail] = useState(preset.gateEmail || '');
  const [err, setErr] = useState(!!preset.gateEmail);
  const [n, setN] = useState(0);
  const submit = (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email) || /\.co$/i.test(email) && preset.gateEmail === email) { setErr(true); setN((x) => x + 1); return; }
    setPost((p) => ({ ...p, share: { ...p.share, viewers: [{ email, opens: 1, last: '10:05am Dec 9, 2026' }, ...p.share.viewers.filter((v) => v.email !== email)] } }));
    go('unlocked');
  };
  if (!post.share.on) return <Inactive />;
  return (
    <div className="pros page-in">
      <ProspectHeader />
      <div className="pros-body pros-body--center">
        <form className="gate" onSubmit={submit} noValidate>
          <span className="gate-kicker">Shared update</span>
          <h1 className="gate-title">{post.title}</h1>
          <p className="gate-desc">Enter your email to read this update.<br />No account needed.</p>
          <div className="gate-field">
            <label htmlFor="gate-email" className="gate-label">Email</label>
            <input id="gate-email" type="email" autoComplete="email" placeholder="name@company.com" value={email} aria-invalid={err} aria-describedby={err ? 'gate-err' : undefined}
              className={cx('gate-input', err && 'is-error', err && n > 0 && 'shake')} key={n} onChange={(e) => { setEmail(e.target.value); setErr(false); }} />
            {err && <span id="gate-err" className="hint hint--error hint--14"><span className="hint-icon"><Icon name="error" /></span><span>Enter a valid email address</span></span>}
          </div>
          <RButton type="submit" className="btn btn--48 btn--primary btn--block">Read update</RButton>
          <p className="gate-note">AVCF records your email and when you opened this update.</p>
        </form>
      </div>
    </div>
  );
}
function Unlocked({ post }) {
  const author = AUTHORS.find((a) => a.id === post.author);
  return (
    <div className="pros page-in">
      <ProspectHeader />
      <div className="pros-body">
        <article className="pros-article">
          <span className="pros-meta">{post.date ? `${MON[post.date.m - 1]} ${post.date.d}, ${post.date.y}` : 'Dec 9, 2026'} · {author?.name || 'AVCF'}</span>
          <h1 className="pros-title">{post.title}</h1>
          <p className="pros-text">{BODY}</p>
        </article>
      </div>
    </div>
  );
}
function Inactive() {
  return (
    <div className="pros page-in">
      <ProspectHeader />
      <div className="pros-body pros-body--center"><EmptyState size="desktop" heading="This update is no longer available" sub="Ask the person who sent you the link for a new one." /></div>
    </div>
  );
}

// ---------- scenario panel (press ?) ----------
function ScenarioPanel({ onClose, current }) {
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  return (
    <aside className="proto-panel" aria-label="Scenarios">
      <div className="proto-head"><span>Scenarios</span><RButton aria-label="Close" className="btn-icon btn-icon--32" onPress={onClose}><Icon name="close" /></RButton></div>
      <div className="proto-scroll">
        {SCENARIOS.map((g) => (
          <div key={g.group} className="proto-group">
            <span className="proto-group-name">{g.group}</span>
            {g.items.map(([id, name]) => <a key={id} href={`?screen=${id}`} className={cx('proto-link', current === id && 'is-current')}>{name}</a>)}
          </div>
        ))}
      </div>
    </aside>
  );
}

// ---------- app ----------
export const SCREENS = PRESETS;
export function App({ initial }) {
  const id = PRESETS[initial] ? initial : 'editor';
  const preset = PRESETS[id];
  const [post, setPost] = useState(preset.post);
  const [screen, setScreen] = useState(preset.screen || 'editor');
  const [toasts, setToasts] = useState([]);
  const [panel, setPanel] = useState(false);
  const toast = (msg) => { const k = Date.now(); setToasts([{ k, msg }]); setTimeout(() => setToasts((t) => t.map((x) => (x.k === k ? { ...x, out: true } : x))), 2600); setTimeout(() => setToasts((t) => t.filter((x) => x.k !== k)), 2800); };
  useEffect(() => {
    const k = (e) => { const typing = /INPUT|TEXTAREA/.test(document.activeElement?.tagName); if (e.key === '?' && !typing) { e.preventDefault(); setPanel((p) => !p); } };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, []);
  return (
    <>
      {screen === 'editor' && <Editor post={post} setPost={setPost} preset={preset} toast={toast} go={setScreen} />}
      {screen === 'gate' && <Gate post={post} setPost={setPost} go={setScreen} preset={preset} />}
      {screen === 'unlocked' && <Unlocked post={post} />}
      {screen === 'inactive' && <Inactive />}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.k} className={cx('snackbar', t.out && 'is-out')} role="status">
            <span className="snackbar-icon"><Icon name="notification-positive" /></span>
            <span className="snackbar-text">{t.msg}</span>
            <RButton aria-label="Dismiss" className="btn-icon btn-icon--32 btn-icon--round" onPress={() => setToasts([])}><Icon name="close" /></RButton>
          </div>
        ))}
      </div>
      {panel && <ScenarioPanel current={id} onClose={() => setPanel(false)} />}
    </>
  );
}
