import { useEffect, useId, useState } from 'react';
import { FolderOpen } from 'lucide-react';

type FileOption = { id: string; name: string; method: string; leadCount: number };
export function LeadExclusionPicker({ selected, onChange, disabled, previewFiles }: {
  selected: string[]; onChange: (ids: string[]) => void; disabled: boolean; previewFiles?: FileOption[];
}) {
  const [files, setFiles] = useState<FileOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [open, setOpen] = useState(false);
  const panelId = useId();
  useEffect(() => {
    if (!open || previewFiles) return;
    const controller = new AbortController();
    setLoading(true); setError('');
    void fetch('/api/workspace/files/options', { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error('Could not load saved files. Retry to choose files.');
        const data: unknown = await response.json();
        if (!Array.isArray(data) || !data.every(file => typeof file.id === 'string' && typeof file.name === 'string' && typeof file.leadCount === 'number')) throw new Error('Could not read saved files. Please retry.');
        if (!controller.signal.aborted) setFiles(data);
      }).catch(reason => { if (!controller.signal.aborted) setError(reason.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [open, revision, previewFiles]);
  const options = previewFiles ?? files;
  return <div className="lead-exclusion-picker" data-open={open}>
    <button type="button" className="lead-exclusion-trigger" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(value => !value)}><FolderOpen size={17}/><span>Skip leads from saved files</span><span className="workspace-chip">{selected.length ? `${selected.length} selected` : 'Optional'}</span></button>
    <div id={panelId} className="lead-exclusion-reveal" inert={!open}>
      <div className="lead-exclusion-clip">
        <div className="lead-exclusion-body">
          {loading && !previewFiles ? <p role="status">Loading saved files…</p> : error ? (
            <div role="alert">
              <p>Could not load saved files.</p>
              <button type="button" className="workspace-button" onClick={() => setRevision(value => value + 1)}>Retry</button>
            </div>
          ) : !options.length ? <p>No saved files yet.</p> : <div className="lead-exclusion-options">{options.map(file => <label key={file.id}>
            <input type="checkbox" checked={selected.includes(file.id)} disabled={disabled} onChange={event => onChange(event.target.checked ? [...selected, file.id] : selected.filter(id => id !== file.id))}/>
            <span>{file.name}<small>{file.leadCount} leads · {file.method === 'maps' ? 'Google Places' : 'Website search'}</small></span>
          </label>)}</div>}
        </div>
      </div>
    </div>
  </div>;
}

const exampleFiles: FileOption[] = [
  { id: 'cafes', name: 'Delhi cafés', method: 'maps', leadCount: 24 },
  { id: 'bakery', name: 'Mumbai bakeries', method: 'maps', leadCount: 16 },
  { id: 'studios', name: 'Bengaluru design studios', method: 'maps', leadCount: 12 },
  { id: 'florists', name: 'Pune florists', method: 'maps', leadCount: 9 },
  { id: 'salons', name: 'Jaipur salons', method: 'maps', leadCount: 31 },
  { id: 'boutiques', name: 'Hyderabad boutiques', method: 'maps', leadCount: 18 },
];

export function ExampleLeadExclusionPicker() {
  const [selected, setSelected] = useState(['cafes']);
  return <LeadExclusionPicker selected={selected} onChange={setSelected} disabled={false} previewFiles={exampleFiles} />;
}

export function LeadExclusionPreview() {
  return (
    <main className="info-main">
      <h1>Skip leads preview</h1>
      <ExampleLeadExclusionPicker />
    </main>
  );
}
