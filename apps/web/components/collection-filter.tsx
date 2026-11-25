'use client';
import { Text, useLanguage } from './language-provider';

import { Fragment, useId, useRef, useState, type ReactNode, type Ref } from 'react';
import styles from './collection-filter.module.css';

type Option = { id: string; label: string; icon?: string; color?: string };
type Item = { id: string; category: string; extraCategories?: readonly string[]; origin?: string; areas?: readonly string[]; content: ReactNode };
const matches = (item: Item, category: string) => category === 'all' || item.category === category || item.extraCategories?.includes(category);

function ProjectFilter({ name, label, options, count, value, onChange, resultId, controlRef }: {
  name: string; label: string; options: readonly Option[]; count: (id: string) => number; value: string;
  onChange: (value: string) => void; resultId: string; controlRef?: Ref<HTMLSelectElement>;
}) {
  const { t } = useLanguage();
  return <div className={styles.selectField}>
    <select ref={controlRef} value={value} data-active={value !== 'all' || undefined}
      aria-label={t(label)} aria-controls={resultId} onChange={event => onChange(event.target.value)}>
      <option value="all">{t(name)} · {count('all')}</option>
      {options.map(option => <option key={option.id} value={option.id}>{t(option.label)} · {count(option.id)}</option>)}
    </select>
    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
  </div>;
}

export function CollectionFilter({ label, allLabel, options, items, gridClassName, allView, showCounts = false, areas, origins }: {
  label: string; allLabel: string; options: readonly Option[]; items: readonly Item[];
  gridClassName?: string; allView?: ReactNode; showCounts?: boolean; areas?: readonly Option[]; origins?: readonly Option[];
}) {
  const { t } = useLanguage();
  const resultId = useId();
  const resetButton = useRef<HTMLButtonElement>(null);
  const stateFilter = useRef<HTMLSelectElement>(null);
  const [selected, setSelected] = useState('all');
  const [area, setArea] = useState('all');
  const [origin, setOrigin] = useState('all');
  const areaMatch = (item: Item) => area === 'all' || item.areas?.includes(area);
  const originMatch = (item: Item) => origin === 'all' || item.origin === origin;
  const stateMatch = (item: Item) => matches(item, selected);
  const stateItems = items.filter(item => areaMatch(item) && originMatch(item));
  const areaItems = items.filter(item => stateMatch(item) && originMatch(item));
  const originItems = items.filter(item => stateMatch(item) && areaMatch(item));
  const visible = stateItems.filter(stateMatch);
  const all = { id: 'all', label: allLabel, icon: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', color: 'blue' };
  const currentLabel = options.find(option => option.id === selected)?.label ?? allLabel;

  return <>
    {(origins || areas) ? <div className={styles.projectControls}>
      {origins && <ProjectFilter name="Tipo" label="Filtrar proyectos por tipo" options={origins}
        value={origin} onChange={setOrigin} resultId={resultId}
        count={id => originItems.filter(item => id === 'all' || item.origin === id).length} />}
      {areas && <ProjectFilter name="Área" label="Filtrar proyectos por área" options={areas}
        value={area} onChange={setArea} resultId={resultId}
        count={id => areaItems.filter(item => id === 'all' || item.areas?.includes(id)).length} />}
      <ProjectFilter name="Estado" label={label} options={options} controlRef={stateFilter}
        value={selected} onChange={setSelected} resultId={resultId}
        count={id => stateItems.filter(item => matches(item, id)).length} />
    </div> : <div className={styles.controls} role="group" aria-label={t(label)}>
      {[all, ...options].map(option => (
        <button key={option.id} ref={option.id === 'all' ? resetButton : undefined} type="button" data-color={option.color}
          aria-pressed={selected === option.id} aria-controls={resultId} onClick={() => setSelected(option.id)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={option.icon} /></svg>
          <Text>{option.label}</Text>
          {showCounts && <span>{stateItems.filter(item => matches(item, option.id)).length}</span>}
        </button>
      ))}
    </div>}
    <p className={styles.announcement} role="status"><Text>{origins?.find(option => option.id === origin)?.label ?? ''}</Text> <Text>{areas?.find(option => option.id === area)?.label ?? ''}</Text> <Text>{currentLabel}</Text> · {visible.length} <Text>resultados</Text></p>
    <div id={resultId}>
      <div key={`${area}-${origin}-${selected}`} className={styles.enter}>
        {visible.length === 0 ? <div className={styles.empty}>
          <p><Text>No hay proyectos con los filtros seleccionados.</Text></p>
          <button type="button" onClick={() => {
            setSelected('all');
            setArea('all');
            setOrigin('all');
            (stateFilter.current ?? resetButton.current)?.focus({ preventScroll: true });
          }}><Text>Ver todos los proyectos</Text></button>
        </div> : selected === 'all' && area === 'all' && origin === 'all' && allView ? allView :
          <div className={gridClassName}>{visible.map(item => <Fragment key={item.id}>{item.content}</Fragment>)}</div>}
      </div>
    </div>
  </>;
}
