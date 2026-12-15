import { useRef } from 'react';
import { CheckCircle2Icon, CloudUploadIcon, FileJsonIcon, MinusIcon, PencilIcon, PlusIcon, RotateCcwIcon, UndoDotIcon, UploadIcon } from 'lucide-react';
import { defaultContent } from '@site/content/defaults';
import { collections, type Change } from '../lib/catalog';
import { navigate } from '../lib/router';
import { exportContent, fmtDate, readContentFile, timeAgo } from '../lib/utils';
import { useStore } from '../store';
import { Badge, Button, Card, PageHeader, SectionTitle, cx, useConfirm, useToast } from '../components/ui';

const kindIcon = { added: PlusIcon, removed: MinusIcon, edited: PencilIcon };
const kindTone = { added: 'ok', removed: 'danger', edited: 'info' } as const;

const changeLabel = (c: Change) => c.key === 'settings' ? 'Contact & social' : c.key === 'currency' ? 'Pricing' : collections[c.key].label;

export function Publish() {
  const { content, changes, markPublished, replace, discardChanges, exportedAt, activity, published } = useStore();
  const confirm = useConfirm();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const doExport = async () => {
    const saved = await exportContent(content);
    if (saved) {
      markPublished(saved);
      toast('content.json saved — put it in website/public and upload the site.');
    }
  };

  const open = (c: Change) => {
    if (c.key === 'settings') return navigate('contact');
    if (c.key === 'currency') return navigate('pricing');
    const def = collections[c.key];
    navigate(def.route, { tab: def.tab, edit: c.kind === 'removed' ? null : c.id });
  };

  return (
    <div>
      <PageHeader eyebrow="Publish" title="Publish to website" description="The dashboard keeps your edits in this browser. Export content.json and place it on the website to make them live." />

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-5">
          <Card className={cx(changes.length ? 'ring-2 ring-amber-400/40' : '')}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-ink">{changes.length ? `${changes.length} unpublished change${changes.length > 1 ? 's' : ''}` : 'Everything is published'}</h2>
                  {changes.length ? <Badge tone="warn">Draft</Badge> : <Badge tone="ok">Live</Badge>}
                </div>
                <p className="mt-1 text-sm text-ink/50">Last export: {fmtDate(exportedAt)}{published.updatedAt ? ` · Live file dated ${fmtDate(published.updatedAt)}` : ''}</p>
              </div>
              <Button variant="brand" className="!h-11 !px-5" onClick={doExport}>
                <CloudUploadIcon className="h-4 w-4" /> Export content.json
              </Button>
            </div>

            {changes.length > 0 &&
            <ul className="thin-scroll mt-5 max-h-80 divide-y divide-line/[0.06] overflow-y-auto rounded-xl border border-line/[0.07]">
                {changes.map((c, i) => {
                const Icon = kindIcon[c.kind];
                return (
                  <li key={i}>
                      <button type="button" onClick={() => open(c)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition hover:bg-muted/50">
                        <Badge tone={kindTone[c.kind]}>
                          <Icon className="h-3 w-3" /> {c.kind}
                        </Badge>
                        <span className="min-w-0 flex-1 truncate font-semibold text-ink" dir="auto">
                          {c.name || 'Untitled'}
                        </span>
                        <span className="shrink-0 text-xs text-ink/40">{changeLabel(c)}</span>
                      </button>
                    </li>);

              })}
              </ul>
            }
            {changes.length > 0 &&
            <button
              type="button"
              className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink/50 hover:text-red-600"
              onClick={async () => {
                if (await confirm({ title: 'Discard all unpublished changes?', text: 'The dashboard goes back to what is live on the website. You can undo this with Ctrl+Z.', confirmLabel: 'Discard', danger: true })) {
                  discardChanges();
                  toast('Changes discarded');
                }
              }}>
                <UndoDotIcon className="h-3.5 w-3.5" /> Discard changes
              </button>
            }
          </Card>

          <Card>
            <SectionTitle>How publishing works</SectionTitle>
            <ol className="space-y-4">
              {[
              <>Click <b>Export content.json</b>. In Chrome or Edge you can save it straight into the project folder.</>,
              <>Save it as <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">website/public/content.json</code>, replacing the old file.</>,
              <>Run <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">npm run build</code> in <code className="font-mono text-xs">website/</code> and upload <code className="font-mono text-xs">dist/</code> — or upload just <code className="font-mono text-xs">content.json</code> next to <code className="font-mono text-xs">index.html</code> on your host.</>].
              map((step, i) =>
              <li key={i} className="flex gap-3 text-sm text-ink/70">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">{i + 1}</span>
                  <span className="pt-0.5">{step}</span>
                </li>
              )}
            </ol>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <SectionTitle>Backup & restore</SectionTitle>
            <div className="space-y-3">
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  const next = await readContentFile(file);
                  if (!next) return toast('That file is not a valid content.json', { tone: 'error' });
                  if (await confirm({ title: `Import ${file.name}?`, text: 'This replaces the content in the dashboard. You can undo with Ctrl+Z.', confirmLabel: 'Import' })) {
                    replace(next, `Imported ${file.name}`);
                    toast(`Imported ${file.name}`);
                  }
                }} />
              <Row icon={<UploadIcon className="h-4 w-4" />} title="Import a file" text="Continue from a content.json (e.g. on another computer).">
                <Button size="sm" onClick={() => fileRef.current?.click()}>
                  Choose file
                </Button>
              </Row>
              <Row icon={<FileJsonIcon className="h-4 w-4" />} title="Download a backup" text="Same as export, keep it somewhere safe.">
                <Button size="sm" onClick={() => exportContent(content).then((s) => s && toast('Backup saved'))}>
                  Download
                </Button>
              </Row>
              <Row icon={<RotateCcwIcon className="h-4 w-4" />} title="Reset to original" text="Back to the content written in the website code.">
                <Button
                  size="sm"
                  variant="danger"
                  onClick={async () => {
                    if (await confirm({ title: 'Reset everything to the original content?', text: 'All dashboard edits are replaced. You can undo with Ctrl+Z.', confirmLabel: 'Reset', danger: true })) {
                      replace(defaultContent, 'Reset to original content');
                      toast('Content reset');
                    }
                  }}>
                  Reset
                </Button>
              </Row>
            </div>
          </Card>

          <Card>
            <SectionTitle>Activity</SectionTitle>
            {activity.length ?
            <ul className="thin-scroll max-h-80 space-y-3 overflow-y-auto pr-1">
                {activity.slice(0, 25).map((a, i) =>
              <li key={i} className="flex items-start gap-3 text-sm">
                    <CheckCircle2Icon className="mt-0.5 h-4 w-4 shrink-0 text-ink/25" />
                    <span className="min-w-0 flex-1 text-ink/75" dir="auto">
                      {a.label}
                    </span>
                    <span className="shrink-0 text-xs text-ink/35">{timeAgo(a.at)}</span>
                  </li>
              )}
              </ul> :

            <p className="text-sm text-ink/45">No activity yet.</p>
            }
          </Card>
        </div>
      </div>
    </div>);

}

function Row({ icon, title, text, children }: {icon: React.ReactNode;title: string;text: string;children: React.ReactNode;}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line/[0.07] p-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-dark">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink">{title}</p>
        <p className="text-xs text-ink/45">{text}</p>
      </div>
      {children}
    </div>);

}
