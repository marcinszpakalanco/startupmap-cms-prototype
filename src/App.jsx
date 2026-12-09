import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Button as AriaButton, ComboBox, Input, Popover, ListBox, ListBoxItem, MenuTrigger, Menu, MenuItem, Separator,
  Modal, ModalOverlay, Dialog, Heading, Calendar, CalendarGrid, CalendarCell, Select, SelectValue, Label, Switch,
  TooltipTrigger, Tooltip, ToggleButton, TextField as AriaTextField, Group, FieldError, Link, Text,
} from 'react-aria-components';
import { today, getLocalTimeZone, CalendarDate } from '@internationalized/date';
import { Button, ButtonIcon } from './serenity/Button.jsx';
import { TextField } from './serenity/TextField.jsx';
import { Icon } from './icons.jsx';

const cx = (...a) => a.filter(Boolean).join(' ');

// ---------- data ----------
const AUTHORS = [
  { id: 'ee', name: 'Eric Eldon', initials: 'EE' },
  { id: 'ar', name: 'Alan Rutledge', initials: 'AR' },
  { id: 'a1', name: 'Author 1 Updated', initials: 'A1' },
  { id: 'da', name: 'Demo Author 4567', initials: 'DA' },
  { id: 'ta', name: 'Test author A', initials: 'TA' },
];
const FUNDS = ['AVCF5', 'AVCF6', 'AAVCF1', 'AAVCF2', 'AAVCF3', 'AAVCF4'];
const TAGS = ['Healthcare', 'AI', 'Fintech', 'Climate', 'Deeptech'];
const TAKEN = ['medvision-update', 'portfolio-roundup'];
const TIMES = Array.from({ length: 21 }, (_, i) => { const m = 8 * 60 + i * 30; const h = Math.floor(m / 60); const mm = m % 60; return { id: m, label: `${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}` }; });
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const TITLE = 'AI-powered diagnostics reshape healthcare market';
const BODY = 'The healthcare diagnostics industry is undergoing a fundamental shift. Traditional diagnostic workflows that once relied heavily on manual analysis and subjective interpretation are rapidly giving way to AI-driven platforms capable of delivering faster, more accurate results at a fraction of the cost. At the center of this transformation is MedVision, one of our earliest Fund I investments.';
const NOW = new CalendarDate(2026, 12, 9);
const NOW_MIN = 10 * 60;

const slugify = (t) => t.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').replace(/-+/g, '-').slice(0, 100) || 'draft';
const fmtDate = (d) => (d ? `${TIMES.find((t) => t.id === d.time)?.label} ${MONTHS[d.date.month - 1]} ${d.date.day}, ${d.date.year} CET` : null);
const isFuture = (d) => d && (d.date.compare(NOW) > 0 || (d.date.compare(NOW) === 0 && d.time > NOW_MIN));
const isPast = (d) => d && (d.date.compare(NOW) < 0);
const validSlug = (s) => {
  if (!/^[a-z0-9-]*$/.test(s)) return 'Use lowercase letters, numbers and hyphens only';
  if (s.length < 3 || s.length > 100) return 'URL must be 3–100 characters';
  if (TAKEN.includes(s)) return 'This URL is already used';
  return null;
};
const token = () => Math.random().toString(36).slice(2, 6) + '-' + Math.random().toString(36).slice(2, 6);

const EMPTY_POST = { title: TITLE, author: null, date: null, funds: [], fundsTouched: false, slug: null, locked: false, tags: [], status: 'draft', dirty: false, share: { on: false, link: null, viewers: [] } };
const FILLED = { ...EMPTY_POST, author: 'ee', funds: ['AVCF5', 'AVCF6'], tags: ['Healthcare', 'AI'] };
const VIEWERS = [
  { email: 'anna@northwind.vc', first: '10:12am Dec 3, 2026', last: '9:40am Dec 8, 2026', opens: 4 },
  { email: 'j.kim@harborlp.com', first: '4:05pm Dec 4, 2026', last: '4:05pm Dec 4, 2026', opens: 1 },
  { email: 'mark@ridgecap.com', first: '11:30am Dec 6, 2026', last: '8:02am Dec 7, 2026', opens: 2 },
];

// Every scenario: its post, the screen and what is open. The panel (press ?) lists them.
export const PRESETS = {
  editor: { post: EMPTY_POST },
  'author-open': { post: EMPTY_POST, editing: 'author' },
  'date-open': { post: { ...EMPTY_POST, author: 'ee' }, editing: 'date' },
  'funds-open': { post: { ...EMPTY_POST, author: 'ee' }, editing: 'funds' },
  'url-open': { post: FILLED, editing: 'url' },
  'tags-open': { post: FILLED, editing: 'tags' },
  'filled-draft': { post: FILLED },
  scheduled: { post: { ...FILLED, date: { date: new CalendarDate(2026, 12, 15), time: 9 * 60 }, status: 'published' } },
  published: { post: { ...FILLED, status: 'published', date: { date: NOW, time: 9 * 60 } } },
  'published-changes': { post: { ...FILLED, status: 'published', dirty: true, date: { date: NOW, time: 9 * 60 } } },
  'publish-blocked': { post: { ...EMPTY_POST, funds: ['AVCF5'] }, dialog: 'blocked' },
  'share-off': { post: { ...FILLED, status: 'published' }, dialog: 'share' },
  'share-on': { post: { ...FILLED, status: 'published', share: { on: true, link: '7kQ2-mR9x', viewers: [] } }, dialog: 'share' },
  'share-viewers': { post: { ...FILLED, status: 'published', share: { on: true, link: '7kQ2-mR9x', viewers: VIEWERS } }, dialog: 'share' },
  gate: { post: { ...FILLED, status: 'published', share: { on: true, link: '7kQ2-mR9x', viewers: [] } }, screen: 'gate' },
  unlocked: { post: { ...FILLED, status: 'published', share: { on: true, link: '7kQ2-mR9x', viewers: [] } }, screen: 'unlocked' },
  inactive: { post: { ...FILLED, status: 'published' }, screen: 'inactive' },
};
export const SCENARIOS = [
  { group: 'Editor', items: [['editor', 'Empty post'], ['filled-draft', 'All properties set'], ['author-open', 'Pick an author'], ['date-open', 'Set the date'], ['funds-open', 'Assign funds'], ['url-open', 'Edit the URL'], ['tags-open', 'Add tags']] },
  { group: 'Publishing', items: [['publish-blocked', 'Publish without an author'], ['scheduled', 'Scheduled'], ['published', 'Published'], ['published-changes', 'Unpublished changes']] },
  { group: 'Share with a prospect', items: [['share-off', 'Sharing off'], ['share-on', 'Sharing on, no viewers'], ['share-viewers', 'Viewer list']] },
  { group: 'Prospect', items: [['gate', 'Email gate'], ['unlocked', 'Post unlocked'], ['inactive', 'Link turned off']] },
];

// ---------- small Serenity pieces ----------
function Badge({ tone = 'gray', children, onRemove, className }) {
  return (
    <span className={cx('srn-badge', `srn-badge--${tone}`, 'text-caption-strong-small', className)}>
      {children}
      {onRemove && (
        <AriaButton aria-label={`Remove ${children}`} className="srn-badge-x motion-feedback-press" onPress={onRemove}><Icon name="x" /></AriaButton>
      )}
    </span>
  );
}
function Avatar({ initials }) { return <span className="srn-avatar text-caption-strong-xsmall" aria-hidden="true">{initials}</span>; }
function Caret() { return <span className="srn-caret" aria-hidden="true" />; }

function PropRow({ icon, label, children, align }) {
  return (
    <div className={cx('cms-prop', align === 'top' && 'cms-prop--top')}>
      <div className="cms-prop-label text-body-medium"><Icon name={icon} /><span>{label}</span></div>
      <div className="cms-prop-value">{children}</div>
    </div>
  );
}
function ValueButton({ empty, children, onPress, label, row }) {
  // with visible text the name comes from it (WCAG 2.5.3), the row name is added for screen readers only
  return (
    <AriaButton aria-label={row ? undefined : label} onPress={onPress} className={({ isFocusVisible }) => cx('cms-value-btn', 'text-body-medium', 'motion-feedback-hover', empty && 'is-empty', isFocusVisible && 'effect-focus-neutral')}>
      {row && <span className="sr-only">{row}: </span>}{children}
    </AriaButton>
  );
}

function EmptyState({ heading, sub }) {
  return (
    <div className="srn-empty motion-enter-fade">
      <span className="text-body-medium srn-empty-h">{heading}</span>
      <span className="text-caption-medium srn-empty-s">{sub}</span>
    </div>
  );
}

// ---------- property editors ----------
function AuthorEditor({ value, onChange, onClose }) {
  const [q, setQ] = useState('');
  const inputRef = useRef(null);
  // a closing dialog hands focus back to its trigger; take it after that so the cursor lands here
  useEffect(() => { const t = setTimeout(() => inputRef.current?.focus(), 60); return () => clearTimeout(t); }, []);
  const items = AUTHORS.filter((a) => a.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <ComboBox aria-label="Author" inputValue={q} onInputChange={setQ} menuTrigger="focus" defaultFilter={() => true} allowsEmptyCollection
      onSelectionChange={(k) => { if (k === '__remove') onChange(null); else if (k) onChange(k); onClose(); }}
      onOpenChange={(o) => { if (!o && document.activeElement !== inputRef.current) setTimeout(onClose, 0); }} className="cms-inline-combo">
      
      <Input ref={inputRef} autoFocus placeholder={value ? '' : 'Empty'} className="cms-inline-input text-body-medium" onKeyDown={(e) => e.key === 'Escape' && onClose()} />
      <Popover isNonModal placement="bottom start" offset={6} className="srn-popover effect-elevation-floating motion-enter-pop">
        <ListBox className="srn-listbox" renderEmptyState={() => <EmptyState heading={`No authors match “${q}”`} sub="New authors are added by an admin" />}>
          {items.map((a) => (
            <ListBoxItem key={a.id} id={a.id} textValue={a.name} className={({ isFocused }) => cx('srn-option', 'text-body-medium', isFocused && 'is-focused', value === a.id && 'is-selected')}>
              <Avatar initials={a.initials} /><span className="srn-option-label">{a.name}</span>{value === a.id && <Icon name="check" className="srn-option-check" />}
            </ListBoxItem>
          ))}
          {value && !q && (
            <ListBoxItem id="__remove" textValue="Remove author" className={({ isFocused }) => cx('srn-option', 'srn-option--sep', 'text-body-medium', isFocused && 'is-focused')}>
              <Icon name="user" /><span className="srn-option-label">Remove author</span>
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </ComboBox>
  );
}

function ChipsEditor({ triggerRef, options, selected, onChange, onClose, tone, creatable, noun }) {
  const [q, setQ] = useState('');
  const [extra, setExtra] = useState([]);
  const all = [...options, ...extra];
  const visible = all.filter((o) => !selected.includes(o) && o.toLowerCase().includes(q.toLowerCase()));
  const canCreate = creatable && q.trim() && !all.some((o) => o.toLowerCase() === q.trim().toLowerCase());
  const add = (o) => { onChange([...selected, o]); setQ(''); };
  return (
    <Popover triggerRef={triggerRef} isOpen onOpenChange={(o) => !o && onClose()} placement="bottom start" offset={-34} crossOffset={-12} className="srn-popover srn-tags-popover effect-elevation-floating motion-enter-pop">
      <Dialog aria-label={noun} className="srn-tags-dialog">
        <div className="srn-tags-input">
          {selected.map((s) => <Badge key={s} tone={tone} className="motion-enter-item" onRemove={() => onChange(selected.filter((x) => x !== s))}>{s}</Badge>)}
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} aria-label={`Search ${noun}`} className="srn-tags-text text-body-medium"
            onKeyDown={(e) => { if (e.key === 'Enter' && (visible[0] || canCreate)) { if (canCreate && !visible[0]) { setExtra([...extra, q.trim()]); add(q.trim()); } else add(visible[0]); } if (e.key === 'Backspace' && !q && selected.length) onChange(selected.slice(0, -1)); }} />
        </div>
        <ListBox aria-label={noun} className="srn-listbox srn-tags-list" onAction={(k) => { if (k === '__create') { setExtra([...extra, q.trim()]); add(q.trim()); } else add(k); }}
          renderEmptyState={() => (canCreate ? null : <EmptyState heading={q ? `No ${noun} match “${q}”` : `All ${noun} added`} sub={q ? `Check the name or clear the search` : ' '} />)}>
          {visible.map((o) => (
            <ListBoxItem key={o} id={o} textValue={o} className={({ isFocused }) => cx('srn-option', 'srn-option--chip', isFocused && 'is-focused')}><Badge tone={tone}>{o}</Badge></ListBoxItem>
          ))}
          {canCreate && (
            <ListBoxItem id="__create" textValue={`Create ${q}`} className={({ isFocused }) => cx('srn-option', 'srn-option--chip', 'text-body-medium', isFocused && 'is-focused')}>
              <Icon name="plus" /><span>Create</span><Badge tone={tone}>{q.trim()}</Badge>
            </ListBoxItem>
          )}
        </ListBox>
      </Dialog>
    </Popover>
  );
}

function DateEditor({ triggerRef, value, onChange, onClose }) {
  const [date, setDate] = useState(value?.date || NOW);
  const [time, setTime] = useState(value?.time ?? 9 * 60);
  return (
    <Popover triggerRef={triggerRef} isOpen onOpenChange={(o) => !o && onClose()} placement="bottom start" offset={8} className="srn-popover srn-date-popover effect-elevation-floating motion-enter-pop">
      <Dialog aria-label="Date" className="srn-date-dialog">
        <Calendar aria-label="Publish date" value={date} onChange={setDate} className="srn-calendar">
          <header className="srn-cal-head">
            <ButtonIcon slot="previous" aria-label="Previous month"><Icon name="chevronL" /></ButtonIcon>
            <Heading className="text-label-strong-medium" />
            <ButtonIcon slot="next" aria-label="Next month"><Icon name="chevronR" /></ButtonIcon>
          </header>
          <CalendarGrid className="srn-cal-grid">{(d) => <CalendarCell date={d} className={({ isSelected, isFocusVisible, isOutsideMonth }) => cx('srn-cal-cell', 'text-body-small', 'motion-feedback-select', isSelected && 'is-selected', isOutsideMonth && 'is-outside', isFocusVisible && 'effect-focus-neutral', d.compare(NOW) === 0 && 'is-today')} />}</CalendarGrid>
        </Calendar>
        <div className="srn-date-row">
          <Select aria-label="Time" selectedKey={time} onSelectionChange={setTime} className="srn-select">
            <Label className="text-caption-medium srn-field-label-s">Time</Label>
            <AriaButton className={({ isFocusVisible }) => cx('srn-select-btn', 'text-body-medium', isFocusVisible && 'effect-focus-neutral')}><SelectValue /></AriaButton>
            <Popover className="srn-popover effect-elevation-floating motion-enter-pop srn-time-pop"><ListBox items={TIMES} className="srn-listbox">{(t) => <ListBoxItem id={t.id} className={({ isFocused, isSelected }) => cx('srn-option', 'text-body-medium', isFocused && 'is-focused', isSelected && 'is-selected')}>{t.label}</ListBoxItem>}</ListBox></Popover>
          </Select>
          <div className="srn-select"><span className="text-caption-medium srn-field-label-s">Time zone</span><span className="srn-select-btn is-static text-body-medium">CET (UTC+1)</span></div>
        </div>
        <div className="srn-date-actions">
          {value && <Button variant="outlined" tone="secondary" onPress={() => { onChange(null); onClose(); }}>Clear date</Button>}
          <Button variant="solid" tone="primary" onPress={() => { onChange({ date, time }); onClose(); }}>Apply</Button>
        </div>
      </Dialog>
    </Popover>
  );
}

function UrlEditor({ initial, onSave, onClose }) {
  const [v, setV] = useState(initial);
  const [err, setErr] = useState(null);
  const [shake, setShake] = useState(0);
  const groupRef = useRef(null);
  const submit = () => { const e = validSlug(v); if (e) { setErr(e); setShake((n) => n + 1); } else { onSave(v); onClose(); } };
  return (
    <div className="cms-url-edit">
      <AriaTextField aria-label="URL" value={v} onChange={(x) => { setV(x); setErr(null); }} isInvalid={!!err} className="srn-field motion-feedback-error" data-motion-play={shake || undefined} key={shake}>
        <Group ref={groupRef} className={({ isFocusWithin }) => cx('srn-field-group', 'srn-size-s', isFocusWithin ? (err ? 'effect-focus-danger' : 'effect-focus-neutral') : (err ? 'effect-field-invalid' : 'effect-field-default'))}>
          <span className="cms-url-prefix text-body-medium">/updates/</span>
          <Input autoFocus className="srn-input text-body-medium" onKeyDown={(e) => { if (e.key === 'Enter') submit(); if (e.key === 'Escape') onClose(); }} onBlur={(e) => { if (!e.relatedTarget?.closest?.('.srn-popover')) submit(); }} />
        </Group>
        {err ? <FieldError className="srn-field-error text-caption-medium"><Icon name="alert" />{err}</FieldError> : <Text slot="description" className="srn-field-description text-caption-medium">Lowercase letters, numbers and hyphens · 3–100 characters</Text>}
      </AriaTextField>
      {err === 'This URL is already used' && (
        <Popover triggerRef={groupRef} isOpen isNonModal placement="bottom start" offset={30} className="srn-popover effect-elevation-floating motion-enter-pop">
          <ListBox aria-label="Suggestions" className="srn-listbox" onAction={(k) => { onSave(k); onClose(); }}>
            {[2, 3].map((n) => <ListBoxItem key={n} id={`${v}-${n}`} className={({ isFocused }) => cx('srn-option', 'text-body-medium', isFocused && 'is-focused')}>/updates/{v}-{n}</ListBoxItem>)}
          </ListBox>
        </Popover>
      )}
    </div>
  );
}

// ---------- dialogs ----------
function SrnDialog({ isOpen, onClose, title, children, actions, size = 'm' }) {
  return (
    <ModalOverlay isOpen={isOpen} onOpenChange={(o) => !o && onClose()} isDismissable className="srn-scrim motion-enter-scrim">
      <Modal className={cx('srn-dialog', `srn-dialog--${size}`, 'effect-elevation-dialog', 'motion-enter-dialog')}>
        <Dialog className="srn-dialog-inner">
          <header className="srn-dialog-head">
            <Heading slot="title" className="text-subtitle-small">{title}</Heading>
            <ButtonIcon aria-label="Close" onPress={onClose}><Icon name="x" /></ButtonIcon>
          </header>
          <div className="srn-dialog-body">{children}</div>
          <footer className="srn-dialog-foot">{actions}</footer>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}

// ---------- screens ----------
function Editor({ post, setPost, editingInit, dialogInit, toast, go }) {
  const [editing, setEditing] = useState(editingInit || null);
  const [dialog, setDialog] = useState(dialogInit || null);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const refs = { date: useRef(null), funds: useRef(null), tags: useRef(null) };

  const update = (patch) => {
    setPost((p) => ({ ...p, ...patch, dirty: p.status === 'published' ? true : p.dirty }));
    setSaving(true); clearTimeout(update.t); update.t = setTimeout(() => setSaving(false), 700);
  };
  const autoSlug = slugify(post.title);
  const slug = post.slug || autoSlug;
  const scheduled = post.status === 'published' && isFuture(post.date);
  const status = post.status === 'archived' ? ['Archived', 'gray'] : post.status === 'draft' ? ['Draft', 'gray'] : post.dirty ? ['Unpublished changes', 'yellow'] : scheduled ? ['Scheduled', 'blue'] : ['Published', 'green'];
  const author = AUTHORS.find((a) => a.id === post.author);
  const publishLabel = post.status === 'published' ? (post.dirty ? 'Republish' : scheduled ? 'Scheduled' : 'Published') : isFuture(post.date) ? 'Schedule' : 'Publish';

  const publish = () => {
    if (!post.author) { setDialog('blocked'); return; }
    const willSchedule = isFuture(post.date);
    setPost((p) => ({ ...p, status: 'published', dirty: false, date: p.date || { date: NOW, time: NOW_MIN } }));
    toast(post.status === 'published' ? 'Changes published' : willSchedule ? `Scheduled for ${fmtDate(post.date)}` : 'Published on avcf.com');
  };
  const onMenu = (k) => {
    if (k === 'share') setDialog('share');
    if (k === 'schedule') setEditing('date');
    if (k === 'preview') toast('Preview opens avcf.com in a new tab');
    if (k === 'unpublish') { setPost((p) => ({ ...p, status: 'draft', dirty: false, share: { ...p.share, on: false } })); toast('Unpublished — removed from avcf.com'); }
    if (k === 'archive') { setPost((p) => ({ ...p, status: 'archived', share: { ...p.share, on: false } })); toast('Archived'); }
    if (k === 'restore') { setPost((p) => ({ ...p, status: 'draft' })); toast('Restored as a draft'); }
    if (k === 'delete') setDialog('delete');
  };
  const isPub = post.status === 'published';

  return (
    <div className="cms-app">
      <nav className="cms-nav" aria-label="Main">
        <span className="cms-logo" aria-hidden="true"><Icon name="sparkles" /></span>
        {[['sparkles', 'Copilot'], ['briefcase', 'Portfolio'], ['doc', 'CMS'], ['sprout', 'Dealflow']].map(([i, l]) => (
          <Link key={l} href="#" aria-current={l === 'CMS' ? 'page' : undefined} className={({ isFocusVisible }) => cx('cms-nav-item', 'text-body-medium', 'motion-feedback-hover', l === 'CMS' && 'is-current', isFocusVisible && 'effect-focus-neutral')}><Icon name={i} />{l}</Link>
        ))}
        <span className="cms-nav-me"><Avatar initials="MS" /></span>
      </nav>
      <div className="cms-main">
        <header className="cms-topbar">
          <ButtonIcon aria-label="Back to posts"><Icon name="back" /></ButtonIcon>
          <span className="cms-topbar-title text-subtitle-small">{post.title || 'Untitled'}</span>
          <span className="cms-topbar-right">
            <Badge tone={status[1]} key={status[0]} className="motion-enter-pop">{status[0]}</Badge>
            <span className="text-caption-medium cms-saved motion-feedback-label" key={saving ? 's' : 'd'}>{saving ? 'Saving…' : 'Saved just now'}</span>
            <Button variant="solid" tone="primary" isDisabled={isPub && !post.dirty} onPress={publish}><span className="motion-feedback-label" key={publishLabel}>{publishLabel}</span></Button>
            <MenuTrigger>
              <ButtonIcon aria-label="Post actions"><Icon name="more" /></ButtonIcon>
              <Popover placement="bottom end" offset={6} className="srn-popover effect-elevation-floating motion-enter-pop">
                <Menu className="srn-menu" onAction={onMenu} disabledKeys={isPub ? [] : ['share']}>
                  <MenuItem id="preview" className={menuCls}><Icon name="eye" />Preview on avcf.com</MenuItem>
                  <MenuItem id="share" textValue="Share with a prospect" className={menuCls}><Icon name="share" />{isPub ? 'Share with a prospect…' : 'Share (publish first)'}</MenuItem>
                  {post.status === 'draft' && <MenuItem id="schedule" className={menuCls}><Icon name="calendar" />Schedule…</MenuItem>}
                  {isPub && <MenuItem id="unpublish" className={menuCls}><Icon name="eyeOff" />Unpublish</MenuItem>}
                  {isPub && <MenuItem id="archive" className={menuCls}><Icon name="archive" />Archive</MenuItem>}
                  {post.status === 'archived' && <MenuItem id="restore" className={menuCls}><Icon name="back" />Restore</MenuItem>}
                  <Separator className="srn-sep" />
                  <MenuItem id="delete" className={(s) => cx(menuCls(s), 'is-danger')}><Icon name="trash" />Delete post…</MenuItem>
                </Menu>
              </Popover>
            </MenuTrigger>
          </span>
        </header>

        <main className="cms-article motion-enter-fade">
          <textarea aria-label="Title" className="cms-title text-subtitle-large" rows={2} value={post.title} onChange={(e) => update({ title: e.target.value })} />

          <section className="cms-props" aria-label="Post properties">
            <PropRow icon="user" label="Author">
              {editing === 'author' ? <AuthorEditor value={post.author} onChange={(a) => update({ author: a })} onClose={() => setEditing(null)} /> : (
                <ValueButton empty={!author} row="Author" onPress={() => setEditing('author')}>
                  {author ? <><Avatar initials={author.initials} />{author.name}</> : post.status === 'draft' && dialog === 'blocked-seen' ? <span className="is-error">Required to publish</span> : 'Empty'}
                </ValueButton>
              )}
            </PropRow>

            <PropRow icon="calendar" label="Date">
              <span ref={refs.date} className="cms-anchor">
                <ValueButton empty={!post.date} row="Date" onPress={() => setEditing('date')}>{fmtDate(post.date) || 'Empty'}</ValueButton>
                {isFuture(post.date) && <Badge tone="blue" className="motion-enter-pop">Scheduled</Badge>}
                {isPast(post.date) && post.status === 'draft' && <Badge tone="gray" className="motion-enter-pop">Backdated</Badge>}
                {isPub && post.dirty && post.date && <Badge tone="yellow" className="motion-enter-pop">Live after Republish</Badge>}
              </span>
              {editing === 'date' && <DateEditor triggerRef={refs.date} value={post.date} onChange={(d) => update({ date: d })} onClose={() => setEditing(null)} />}
            </PropRow>

            <PropRow icon="dollar" label="Funds">
              <span ref={refs.funds} className="cms-anchor cms-chips">
                {post.funds.length ? post.funds.map((f) => <Badge key={f} tone="teal">{f}</Badge>) : null}
                <ValueButton empty={!post.funds.length} label="Assign funds" row={post.funds.length ? undefined : 'Funds'} onPress={() => setEditing('funds')}>{post.funds.length ? <Icon name="plus" /> : 'Empty'}</ValueButton>
                {!post.funds.length && post.fundsTouched && <Badge tone="yellow" className="motion-enter-pop">Visible to all LPs</Badge>}
              </span>
              {editing === 'funds' && <ChipsEditor triggerRef={refs.funds} noun="funds" tone="teal" options={FUNDS} selected={post.funds} onChange={(f) => update({ funds: f, fundsTouched: true })} onClose={() => { setEditing(null); update({ fundsTouched: true }); }} />}
            </PropRow>

            <PropRow icon="link" label="URL" align={editing === 'url' ? 'top' : undefined}>
              {editing === 'url' ? <UrlEditor initial={slug} onSave={(s) => update({ slug: s })} onClose={() => setEditing(null)} /> : (
                <span className="cms-anchor">
                  <ValueButton row="URL" onPress={() => setEditing('url')}>/updates/{slug}</ValueButton>
                  {!post.slug && !post.locked && <Badge tone="gray">Auto</Badge>}
                  <TooltipTrigger delay={300}>
                    <ToggleButton aria-label="Lock URL" isSelected={post.locked} onChange={(l) => update({ locked: l, slug: l ? slug : post.slug })} className={({ isFocusVisible, isSelected }) => cx('srn-button-icon', 'srn-button-icon--ghost-secondary', 'motion-feedback-press', isSelected && 'is-on', isFocusVisible && 'effect-focus-neutral')}>
                      <span className="motion-feedback-icon" key={String(post.locked)}><Icon name={post.locked ? 'lock' : 'unlock'} /></span>
                    </ToggleButton>
                    <Tooltip offset={6} className="srn-tooltip text-caption-medium motion-enter-slide">{post.locked ? 'URL locked — title changes won’t update it' : 'Lock URL — keep it when the title changes'}</Tooltip>
                  </TooltipTrigger>
                  {post.locked && <Badge tone="gray" className="motion-enter-pop">Locked</Badge>}
                </span>
              )}
            </PropRow>

            <PropRow icon="hash" label="Tags">
              <span ref={refs.tags} className="cms-anchor cms-chips">
                {post.tags.map((t) => <Badge key={t} tone="graydark">{t}</Badge>)}
                <ValueButton empty={!post.tags.length} label="Add tags" row={post.tags.length ? undefined : 'Tags'} onPress={() => setEditing('tags')}>{post.tags.length ? <Icon name="plus" /> : 'Empty'}</ValueButton>
              </span>
              {editing === 'tags' && <ChipsEditor triggerRef={refs.tags} noun="tags" tone="graydark" creatable options={TAGS} selected={post.tags} onChange={(t) => update({ tags: t })} onClose={() => setEditing(null)} />}
            </PropRow>
          </section>

          <p className="cms-body text-body-reading">{BODY}</p>
        </main>
      </div>

      <SrnDialog isOpen={dialog === 'blocked'} onClose={() => setDialog('blocked-seen')} title="Can’t publish yet"
        actions={<><Button variant="outlined" tone="secondary" onPress={() => setDialog('blocked-seen')}>Cancel</Button><Button variant="solid" tone="primary" onPress={() => { setDialog('blocked-seen'); setEditing('author'); }}>Add author</Button></>}>
        <p className="text-body-medium cms-muted">Add an author before publishing. The title and content are ready.</p>
      </SrnDialog>

      <SrnDialog isOpen={dialog === 'delete'} onClose={() => setDialog(null)} title="Delete this post?"
        actions={<><Button variant="outlined" tone="secondary" onPress={() => setDialog(null)}>Cancel</Button><Button variant="solid" tone="danger" onPress={() => { setDialog(null); toast('Post deleted'); }}>Delete</Button></>}>
        <p className="text-body-medium cms-muted">The post and its published version are removed for good. You can’t undo this.</p>
      </SrnDialog>

      <SrnDialog size="l" isOpen={dialog === 'share'} onClose={() => setDialog(null)} title="Share with a prospect"
        actions={<Button variant="solid" tone="primary" onPress={() => setDialog(null)}>Done</Button>}>
        <Switch isSelected={post.share.on} onChange={(on) => { if (!on) setDialog('share-off'); else setPost((p) => ({ ...p, share: { ...p.share, on: true, link: token(), viewers: [] } })); }}
          className={({ isFocusVisible }) => cx('srn-switch', 'motion-feedback-toggle', isFocusVisible && 'is-focus')}>
          <span className={cx('srn-switch-track', post.share.on && 'is-on')}><span className="srn-switch-thumb" data-motion-part="thumb" /></span>
          <span className="srn-switch-text"><span className="text-label-strong-medium">Share via link</span><span className="text-caption-medium cms-muted">Anyone with the link can read this post after entering their email. No account needed.</span></span>
        </Switch>
        {post.share.on && (
          <div className="share-on motion-enter-fade">
            <div className="share-link">
              <TextField aria-label="Share link" value={`avcf.com/s/${post.share.link}`} isReadOnly size="s" className="share-link-field" />
              <span className="share-link-copy">
                <ButtonIcon aria-label={copied ? 'Copied' : 'Copy link'} onPress={() => { navigator.clipboard?.writeText(`https://avcf.com/s/${post.share.link}`); setCopied(true); setTimeout(() => setCopied(false), 1600); toast('Link copied'); }}>
                  <span className="motion-feedback-label" key={String(copied)}><Icon name={copied ? 'check' : 'copy'} /></span>
                </ButtonIcon>
              </span>
            </div>
            <Link href="#" onPress={() => go('gate')} className="text-caption-medium share-open">Open as the prospect →</Link>
            <hr className="srn-divider" />
            <span className="text-label-strong-medium">{post.share.viewers.length ? `Viewers · ${post.share.viewers.length}` : 'Viewers'}</span>
            {post.share.viewers.length ? (
              <dl className="inline-table">{post.share.viewers.map((v, i) => (
                <div key={v.email} className="inline-table-row motion-enter-item" style={{ '--i': i }}>
                  <dt className="text-body-medium cms-muted">{v.email}</dt>
                  <dd className="text-body-medium">{v.opens} {v.opens === 1 ? 'open' : 'opens'} · last {v.last}</dd>
                </div>))}</dl>
            ) : <EmptyState heading="No one has opened the link yet" sub="Emails appear here after someone unlocks the post" />}
          </div>
        )}
      </SrnDialog>

      <SrnDialog isOpen={dialog === 'share-off'} onClose={() => setDialog('share')} title="Turn off sharing?"
        actions={<><Button variant="outlined" tone="secondary" onPress={() => setDialog('share')}>Cancel</Button><Button variant="solid" tone="primary" onPress={() => { setPost((p) => ({ ...p, share: { ...p.share, on: false } })); setDialog('share'); toast('Link turned off'); }}>Turn off</Button></>}>
        <p className="text-body-medium cms-muted">The current link stops working right away, also for people who already opened it. If you turn sharing on again, a new link is created.</p>
      </SrnDialog>
    </div>
  );
}
const menuCls = ({ isFocused, isDisabled }) => cx('srn-menu-item', 'text-body-medium', isFocused && 'is-focused', isDisabled && 'is-disabled');

function Gate({ post, setPost, go }) {
  const [email, setEmail] = useState('');
  const [err, setErr] = useState(false);
  const [n, setN] = useState(0);
  const submit = (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setErr(true); setN((x) => x + 1); return; }
    setPost((p) => ({ ...p, share: { ...p.share, viewers: [{ email, first: '10:05am Dec 9, 2026', last: '10:05am Dec 9, 2026', opens: 1 }, ...p.share.viewers.filter((v) => v.email !== email)] } }));
    go('unlocked');
  };
  if (!post.share.on) return <Inactive />;
  return (
    <div className="pros-page motion-navigate-fade">
      <header className="pros-head text-subtitle-medium">AVCF</header>
      <form className="pros-gate" onSubmit={submit} noValidate>
        <span className="text-caption-strong-medium cms-muted">Shared update</span>
        <h1 className="text-subtitle-medium pros-title">{post.title}</h1>
        <p className="text-body-medium cms-muted">Enter your email to read this update. No account needed.</p>
        <TextField key={n} label="Email" type="email" value={email} onChange={(v) => { setEmail(v); setErr(false); }} isInvalid={err} playError={err ? n : undefined} errorMessage="Enter a valid email address" placeholder="name@company.com" size="l" />
        <Button type="submit" variant="solid" tone="primary" size="l">Read update</Button>
        <p className="text-caption-medium cms-muted">AVCF records your email and when you opened this update.</p>
      </form>
    </div>
  );
}
function Unlocked({ post }) {
  return (
    <div className="pros-page motion-navigate-fade">
      <header className="pros-head text-subtitle-medium">AVCF</header>
      <article className="pros-article">
        <span className="text-caption-medium cms-muted">Dec 9, 2026 · {AUTHORS.find((a) => a.id === post.author)?.name || 'AVCF'}</span>
        <h1 className="text-subtitle-large">{post.title}</h1>
        <p className="text-body-reading cms-body">{BODY}</p>
      </article>
    </div>
  );
}
function Inactive() {
  return (
    <div className="pros-page motion-navigate-fade">
      <header className="pros-head text-subtitle-medium">AVCF</header>
      <div className="pros-center"><EmptyState heading="This update is no longer available" sub="Ask the person who sent you the link for a new one." /></div>
    </div>
  );
}

function ScenarioPanel({ onClose, current }) {
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  return (
    <aside className="proto-panel effect-elevation-floating motion-enter-sheet" data-motion-edge="end" aria-label="Scenarios">
      <div className="proto-panel-head"><span className="text-subtitle-small">Startupmap CMS</span><ButtonIcon aria-label="Close" onPress={onClose}><Icon name="x" /></ButtonIcon></div>
      {SCENARIOS.map((g) => (
        <div key={g.group} className="proto-group">
          <span className="text-caption-strong-small cms-muted">{g.group}</span>
          {g.items.map(([id, name]) => <a key={id} href={`?screen=${id}`} className={cx('proto-link', 'text-body-medium', current === id && 'is-current')}>{name}</a>)}
        </div>
      ))}
      <span className="text-caption-small cms-muted">Press ? to open or close · &theme=dark for Dark</span>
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
  const toast = (msg) => { const k = Date.now(); setToasts((t) => [...t.slice(-1), { k, msg }]); setTimeout(() => setToasts((t) => t.filter((x) => x.k !== k)), 2600); };
  useEffect(() => {
    const k = (e) => { const typing = /INPUT|TEXTAREA/.test(document.activeElement?.tagName); if ((e.key === '?' && !typing) || (e.key === '?' && e.ctrlKey && e.shiftKey)) { e.preventDefault(); setPanel((p) => !p); } };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, []);
  return (
    <>
      {screen === 'editor' && <Editor post={post} setPost={setPost} editingInit={preset.editing} dialogInit={preset.dialog} toast={toast} go={setScreen} />}
      {screen === 'gate' && <Gate post={post} setPost={setPost} go={setScreen} />}
      {screen === 'unlocked' && <Unlocked post={post} />}
      {screen === 'inactive' && <Inactive />}
      <div className="srn-toast-region" aria-live="polite">
        {toasts.map((t) => <div key={t.k} className="srn-toast text-body-medium effect-elevation-floating motion-enter-toast"><Icon name="check" />{t.msg}</div>)}
      </div>
      {panel && <ScenarioPanel current={id} onClose={() => setPanel(false)} />}
    </>
  );
}
