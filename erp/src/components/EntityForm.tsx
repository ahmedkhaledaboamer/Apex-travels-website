import React, { useCallback, useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import { usage } from '../lib/calc';
import { navigate } from '../lib/router';
import { useStore } from '../store';
import type { CollectionName, EntityOf, ID } from '../types';
import { Button, Checkbox, Field, Input, Modal, Select, Textarea, cx, useDialogs, type Option } from './ui';

export type FieldDef<T> = {
  key: keyof T & string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'email' | 'tel' | 'password' | 'select' | 'textarea' | 'checkbox';
  options?: Option[];
  /** Adds an empty first option to a select. */
  placeholder?: string;
  required?: boolean;
  /** Full width in the 2-column grid. */
  wide?: boolean;
  hint?: string;
  min?: number;
  step?: number;
  dir?: 'ltr' | 'rtl';
};

/** Modal form for one record. `initial` is the record being edited (or the defaults of a new one). */
export function EntityForm<T extends { id?: string }>({
  open,
  title,
  initial,
  fields,
  onClose,
  onSubmit,
  onPatch,
  extra,
  size = 'md'
}: {
  open: boolean;
  title: string;
  initial: T;
  /** Field list, or a function of the current value (for fields that depend on other fields). */
  fields: FieldDef<T>[] | ((value: T) => FieldDef<T>[]);
  onClose: () => void;
  onSubmit: (value: T) => void;
  /** Adjust the value after each change (e.g. clear a field that no longer fits). */
  onPatch?: (next: T, patch: Partial<T>) => T;
  /** Extra content under the fields (e.g. computed info). */
  extra?: (value: T, set: (patch: Partial<T>) => void) => React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}) {
  const { t } = useI18n();
  const [value, setValue] = useState<T>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setValue(initial);
      setErrors({});
    }
    // Reset only when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const set = useCallback(
    (patch: Partial<T>) =>
      setValue((v) => {
        const next = { ...v, ...patch };
        return onPatch ? onPatch(next, patch) : next;
      }),
    [onPatch]
  );
  const fieldList = typeof fields === 'function' ? fields(value) : fields;

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const errs: Record<string, string> = {};
    for (const f of fieldList) {
      const v = (value as Record<string, unknown>)[f.key];
      if (f.required && (v === '' || v === undefined || v === null)) errs[f.key] = t('required');
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;
    onSubmit(value);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size={size}
      footer={
        <>
          <Button onClick={onClose}>{t('cancel')}</Button>
          <Button variant="primary" onClick={() => submit()}>
            {t('save')}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        {fieldList.map((f) => {
          const v = (value as Record<string, unknown>)[f.key];
          const onText = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
            set({ [f.key]: f.type === 'number' ? (e.target.value === '' ? 0 : Number(e.target.value)) : e.target.value } as Partial<T>);
          let control: React.ReactNode;
          switch (f.type) {
            case 'select':
              control = <Select value={String(v ?? '')} onChange={onText} options={f.options || []} placeholder={f.placeholder} />;
              break;
            case 'textarea':
              control = <Textarea value={String(v ?? '')} onChange={onText} />;
              break;
            case 'checkbox':
              return (
                <div key={f.key} className={cx('flex items-end pb-2', f.wide && 'sm:col-span-2')}>
                  <Checkbox checked={!!v} onChange={(c) => set({ [f.key]: c } as Partial<T>)} label={f.label} />
                </div>
              );
            default:
              control = (
                <Input
                  type={f.type || 'text'}
                  value={f.type === 'number' ? (v as number) ?? 0 : String(v ?? '')}
                  onChange={onText}
                  min={f.min}
                  step={f.step ?? (f.type === 'number' ? 'any' : undefined)}
                  dir={f.dir || (f.type === 'email' || f.type === 'tel' || f.type === 'number' || f.type === 'password' ? 'ltr' : undefined)}
                  autoComplete={f.type === 'password' ? 'new-password' : undefined}
                  onFocus={f.type === 'number' ? (e) => e.target.select() : undefined}
                />
              );
          }
          return (
            <Field key={f.key} label={f.label} required={f.required} error={errors[f.key]} hint={f.hint} className={f.wide || f.type === 'textarea' ? 'sm:col-span-2' : ''}>
              {control}
            </Field>
          );
        })}
        {extra && <div className="sm:col-span-2">{extra(value, set)}</div>}
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  );
}

/**
 * Save and delete for one collection, with toasts, a confirm dialog and
 * a check that blocks deleting records that other records still point to.
 */
export function useCrud<K extends CollectionName>(col: K, label: (item: EntityOf<K>) => string) {
  const { db, save, remove } = useStore();
  const { t } = useI18n();
  const { toast, confirm } = useDialogs();

  const saveItem = useCallback(
    (item: Partial<EntityOf<K>> & { id?: ID }) => {
      const id = save(col, item, t('log_saved', { what: label(item as EntityOf<K>) }));
      toast(t('saved'));
      return id;
    },
    [save, col, t, toast, label]
  );

  const deleteItems = useCallback(
    async (ids: ID[]) => {
      const used = ids.reduce((n, id) => n + usage(db, col, id), 0);
      if (used) {
        toast(t('cannot_delete_used', { n: used }), 'error');
        return false;
      }
      const ok = await confirm({ title: t('confirm_delete_title'), body: t('confirm_delete_body'), danger: true, okLabel: t('delete') });
      if (!ok) return false;
      const items = (db[col] as EntityOf<K>[]).filter((x) => ids.includes(x.id));
      remove(col, ids, t('log_deleted', { n: ids.length, what: items.map(label).join('، ').slice(0, 80) }));
      toast(t('deleted'));
      return true;
    },
    [db, col, remove, t, toast, confirm, label]
  );

  return { saveItem, deleteItems };
}

/**
 * Dialog state driven by the URL: #/page/new opens a blank record, #/page/<id> opens that record
 * (used by global search and quick add). Closing returns to #/page.
 */
export function useRouteDialog<T extends { id: string }>(page: string, openId: string | undefined, items: T[], blank: () => T) {
  const [dialog, setDialog] = useState<T | null>(null);
  useEffect(() => {
    if (!openId) return;
    if (openId === 'new') setDialog(blank());
    else {
      const found = items.find((x) => x.id === openId);
      if (found) setDialog(found);
    }
    // Only when the URL changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openId]);
  const close = useCallback(() => {
    setDialog(null);
    if (openId) navigate(page);
  }, [openId, page]);
  return [dialog, setDialog, close] as const;
}
