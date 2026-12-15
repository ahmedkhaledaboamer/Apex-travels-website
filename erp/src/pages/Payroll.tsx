import { useEffect, useMemo, useState } from 'react';
import { BadgeCheckIcon, CoinsIcon, PrinterIcon, UndoIcon, UsersIcon, WalletIcon } from 'lucide-react';
import { Badge, Button, Card, Input, Money, PageHeader, Select, Stat } from '../components/ui';
import { useDialogs } from '../components/ui';
import { useI18n } from '../i18n';
import { draftPayroll, nextNumber, round2, sum, today, uid } from '../lib/calc';
import { navigate } from '../lib/router';
import { useLookup, useStore } from '../store';
import type { PayrollLine } from '../types';

const recalc = (l: PayrollLine): PayrollLine => ({ ...l, net: round2(l.base + l.commission + l.allowances - l.deductions) });

/** Monthly payroll: draft from salaries, commission and unpaid leave; posting books one salaries expense. */
export function Payroll() {
  const { t, money } = useI18n();
  const { db, transact } = useStore();
  const lk = useLookup();
  const { toast, confirm } = useDialogs();
  const [month, setMonth] = useState(today().slice(0, 7));
  const posted = db.payrolls.find((p) => p.month === month);
  const [lines, setLines] = useState<PayrollLine[]>([]);

  // Reload the draft when the month (or the posted run) changes.
  useEffect(() => {
    setLines(posted ? posted.lines : draftPayroll(db, month));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, posted?.id]);

  const months = useMemo(() => {
    const set = new Set(db.payrolls.map((p) => p.month));
    const d = new Date();
    for (let i = -1; i < 12; i++) set.add(new Date(d.getFullYear(), d.getMonth() - i, 1).toISOString().slice(0, 7));
    return [...set].sort().reverse();
  }, [db.payrolls]);

  const total = round2(sum(lines, (l) => l.net));
  const edit = (i: number, patch: Partial<PayrollLine>) => setLines((ls) => ls.map((l, j) => (j === i ? recalc({ ...l, ...patch }) : l)));

  const post = () => {
    const expenseId = uid();
    transact(
      (d) => ({
        ...d,
        expenses: [
          ...d.expenses,
          { id: expenseId, number: nextNumber(d.settings.expensePrefix, d.expenses.map((x) => x.number)), date: today(), category: 'salaries', amount: total, supplierId: '', bookingId: '', campaignId: '', method: 'bank', description: `${t('payroll')} ${month}` }
        ],
        payrolls: [...d.payrolls, { id: uid(), month, lines, total, expenseId, postedOn: today() }]
      }),
      t('payroll_posted', { month })
    );
    toast(t('payroll_posted', { month }));
  };

  const unpost = async () => {
    if (!posted) return;
    const ok = await confirm({ title: t('unpost'), body: `${t('payroll')} ${month} · ${money(posted.total)}`, danger: true, okLabel: t('unpost') });
    if (!ok) return;
    transact((d) => ({ ...d, payrolls: d.payrolls.filter((p) => p.id !== posted.id), expenses: d.expenses.filter((e) => e.id !== posted.expenseId) }), `${t('unpost')}: ${t('payroll')} ${month}`);
  };

  const num = (v: number, onChange: (n: number) => void) =>
    posted ? <Money value={v} /> : <Input type="number" min={0} step="any" value={v || ''} onChange={(e) => onChange(Number(e.target.value) || 0)} className="h-8 w-24 text-end" dir="ltr" />;

  return (
    <>
      <PageHeader
        title={t('payroll')}
        subtitle={t('payroll_note')}
        actions={
          <>
            <Select value={month} onChange={(e) => setMonth(e.target.value)} options={months.map((m) => ({ value: m, label: m }))} className="w-36" />
            <Button icon={PrinterIcon} onClick={() => window.print()}>{t('print')}</Button>
            {posted ? (
              <Button icon={UndoIcon} variant="danger" onClick={unpost}>{t('unpost')}</Button>
            ) : (
              <Button icon={BadgeCheckIcon} variant="primary" onClick={post} disabled={!lines.length || total <= 0}>{t('post_payroll')}</Button>
            )}
          </>
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('employees')} value={lines.length} icon={UsersIcon} />
        <Stat label={t('base_salary')} value={<Money value={sum(lines, (l) => l.base)} />} icon={WalletIcon} tone="blue" />
        <Stat label={t('commission')} value={<Money value={sum(lines, (l) => l.commission)} />} icon={CoinsIcon} tone="green" />
        <Stat label={t('net_salary')} value={<Money value={total} />} icon={BadgeCheckIcon} tone="amber" />
      </div>
      <Card
        className="print-area"
        title={`${t('payroll')} · ${month}`}
        action={posted ? <Badge tone="green">{t('posted')}</Badge> : <Badge tone="amber">{t('not_posted')}</Badge>}
        padded={false}
      >
        <div className="thin-scroll overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-line/[0.06] text-xs text-ink/50">
                <th className="px-4 py-2.5 text-start font-semibold">{t('employees')}</th>
                <th className="px-3 py-2.5 text-end font-semibold">{t('base_salary')}</th>
                <th className="px-3 py-2.5 text-end font-semibold">{t('commission')}</th>
                <th className="px-3 py-2.5 text-end font-semibold">{t('allowances')}</th>
                <th className="px-3 py-2.5 text-end font-semibold">{t('deductions')}</th>
                <th className="px-4 py-2.5 text-end font-semibold">{t('net_salary')}</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {lines.map((l, i) => {
                const e = lk.employee.get(l.employeeId);
                return (
                  <tr key={l.employeeId} className="border-b border-line/[0.04]">
                    <td className="px-4 py-2">
                      <button type="button" className="text-start font-semibold hover:text-primary" onClick={() => navigate('employees')}>{e?.name || '—'}</button>
                      <div className="text-xs text-ink/45">{e?.role}{e?.commissionRate ? ` · ${e.commissionRate}%` : ''}</div>
                    </td>
                    <td className="px-3 py-2 text-end">{num(l.base, (n) => edit(i, { base: n }))}</td>
                    <td className="px-3 py-2 text-end">{num(l.commission, (n) => edit(i, { commission: n }))}</td>
                    <td className="px-3 py-2 text-end">{num(l.allowances, (n) => edit(i, { allowances: n }))}</td>
                    <td className="px-3 py-2 text-end text-red-600">{num(l.deductions, (n) => edit(i, { deductions: n }))}</td>
                    <td className="px-4 py-2 text-end font-bold"><Money value={l.net} /></td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-muted/60 font-bold">
                <td className="px-4 py-3">{t('total')}</td>
                <td className="px-3 py-3 text-end"><Money value={sum(lines, (l) => l.base)} /></td>
                <td className="px-3 py-3 text-end"><Money value={sum(lines, (l) => l.commission)} /></td>
                <td className="px-3 py-3 text-end"><Money value={sum(lines, (l) => l.allowances)} /></td>
                <td className="px-3 py-3 text-end"><Money value={sum(lines, (l) => l.deductions)} /></td>
                <td className="px-4 py-3 text-end text-primary-dark"><Money value={total} /></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>

      <Card title={t('history')} className="no-print mt-5" padded={false}>
        <div className="thin-scroll overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="border-b border-line/[0.06] text-xs text-ink/50">
                <th className="px-4 py-2.5 text-start font-semibold">{t('month')}</th>
                <th className="px-3 py-2.5 text-start font-semibold">{t('posted')}</th>
                <th className="px-3 py-2.5 text-end font-semibold">{t('employees')}</th>
                <th className="px-4 py-2.5 text-end font-semibold">{t('total')}</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {[...db.payrolls].sort((a, b) => b.month.localeCompare(a.month)).map((p) => (
                <tr key={p.id} className="cursor-pointer border-b border-line/[0.04] hover:bg-muted/50" onClick={() => setMonth(p.month)}>
                  <td className="px-4 py-2 font-semibold" dir="ltr">{p.month}</td>
                  <td className="px-3 py-2 text-xs text-ink/55">{p.postedOn}</td>
                  <td className="px-3 py-2 text-end">{p.lines.length}</td>
                  <td className="px-4 py-2 text-end font-semibold"><Money value={p.total} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
