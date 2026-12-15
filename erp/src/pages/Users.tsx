import { useState } from 'react';
import { InfoIcon, PlusIcon } from 'lucide-react';
import { DataTable, type Column } from '../components/DataTable';
import { useOptions } from '../components/Dialogs';
import { EntityForm, type FieldDef } from '../components/EntityForm';
import { Badge, Button, PageHeader, StatusBadge, useDialogs } from '../components/ui';
import { useEnumOptions, useI18n } from '../i18n';
import { useAuth } from '../lib/auth';
import { hashPassword } from '../lib/password';
import { useLookup, useStore } from '../store';
import { USER_ROLES, type User } from '../types';

type Form = User & { password: string };

/** Logins: who can sign in, and as admin or staff. */
export function Users() {
  const { t, te } = useI18n();
  const { db, save, remove } = useStore();
  const { user: me } = useAuth();
  const lk = useLookup();
  const eo = useEnumOptions();
  const opts = useOptions();
  const { toast, confirm } = useDialogs();
  const [dialog, setDialog] = useState<Form | null>(null);
  const blank = (): Form => ({ id: '', name: '', username: '', passwordHash: '', role: 'staff', employeeId: '', active: true, password: '' });

  const activeAdmins = (except: string) => db.users.filter((u) => u.id !== except && u.active && u.role === 'admin').length;

  const fields = (v: Form): FieldDef<Form>[] => [
    { key: 'name', label: t('name'), required: true },
    { key: 'username', label: t('username'), required: true, dir: 'ltr' },
    { key: 'password', label: v.id ? t('new_password') : t('password'), type: 'password', required: !v.id, hint: v.id ? t('password_keep') : t('password_short') },
    { key: 'role', label: t('user_role'), type: 'select', options: eo('user_role', USER_ROLES) },
    { key: 'employeeId', label: t('linked_employee'), type: 'select', options: opts.employees, placeholder: t('none') },
    { key: 'active', label: t('active'), type: 'checkbox' }
  ];

  const submit = (v: Form) => {
    const username = v.username.trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,}$/.test(username)) return toast(`${t('username')}: a-z 0-9 . _ -`, 'error');
    if (db.users.some((u) => u.id !== v.id && u.username.toLowerCase() === username)) return toast(t('username_taken'), 'error');
    if (v.password && v.password.length < 6) return toast(`${t('password')}: ${t('password_short')}`, 'error');
    if (v.id && !(v.active && v.role === 'admin') && !activeAdmins(v.id)) return toast(t('last_admin'), 'error');
    const old = db.users.find((u) => u.id === v.id);
    // The hash is salted with the username, so a new username needs the password again.
    if (old && old.username !== username && !v.password) return toast(`${t('new_password')}: ${t('required')}`, 'error');
    const { password, ...rest } = v;
    save(
      'users',
      { ...rest, id: v.id || undefined, username, passwordHash: password ? hashPassword(username, password) : old?.passwordHash || '' },
      t('log_saved', { what: `${t('users')}: ${v.name}` })
    );
    toast(t('saved'));
    setDialog(null);
  };

  const onDelete = async (ids: string[]) => {
    if (me && ids.includes(me.id)) return toast(t('last_admin'), 'error');
    if (!db.users.some((u) => !ids.includes(u.id) && u.active && u.role === 'admin')) return toast(t('last_admin'), 'error');
    if (!(await confirm({ title: t('confirm_delete_title'), body: t('confirm_delete_body'), danger: true, okLabel: t('delete') }))) return;
    remove('users', ids, t('log_deleted', { n: ids.length, what: t('users') }));
    toast(t('deleted'));
  };

  const columns: Column<User>[] = [
    { key: 'n', header: t('name'), cell: (u) => <span className="font-semibold">{u.name}{u.id === me?.id && <span className="text-xs font-normal text-ink/45"> ({t('you')})</span>}</span>, sort: (u) => u.name },
    { key: 'u', header: t('username'), cell: (u) => <span dir="ltr" className="text-xs">@{u.username}</span>, sort: (u) => u.username },
    { key: 'r', header: t('user_role'), cell: (u) => <StatusBadge group="user_role" value={u.role} />, sort: (u) => u.role, csv: (u) => te('user_role', u.role) },
    { key: 'e', header: t('linked_employee'), cell: (u) => lk.employee.get(u.employeeId)?.name || '—', sort: (u) => lk.employee.get(u.employeeId)?.name || '', hideSm: true },
    { key: 'a', header: t('status'), cell: (u) => (u.active ? <Badge tone="green">{t('active')}</Badge> : <Badge>{t('inactive')}</Badge>), sort: (u) => (u.active ? 1 : 0) }
  ];

  return (
    <>
      <PageHeader title={t('users')} actions={<Button variant="primary" icon={PlusIcon} onClick={() => setDialog(blank())}>{t('new_user')}</Button>} />
      <p className="mb-4 flex gap-2 rounded-xl bg-primary-soft px-4 py-3 text-sm text-primary-dark">
        <InfoIcon className="mt-0.5 h-4 w-4 shrink-0" />
        {t('users_note')}
      </p>
      <DataTable rows={db.users} columns={columns} searchText={(u) => `${u.name} ${u.username}`} onRowClick={(u) => setDialog({ ...u, password: '' })} onDelete={onDelete} defaultSort={{ key: 'n', dir: 'asc' }} />
      <EntityForm
        open={!!dialog}
        title={dialog?.id ? dialog.name : t('new_user')}
        initial={dialog || blank()}
        fields={fields}
        onPatch={(next, patch) => {
          // Picking an employee fills in the name.
          if ('employeeId' in patch && !next.name) return { ...next, name: lk.employee.get(next.employeeId)?.name || '' };
          return next;
        }}
        onClose={() => setDialog(null)}
        onSubmit={submit}
      />
    </>
  );
}
