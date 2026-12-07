import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Camera } from 'lucide-react';
import { getBlob, putBlob, resizeImage } from '../lib/idb';
import { uid } from '../store/store';

export function useBlobURL(id?: string): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    let u: string | null = null;
    let alive = true;
    getBlob(id).then((b) => { if (b && alive) { u = URL.createObjectURL(b); setUrl(u); } }).catch(() => undefined);
    return () => { alive = false; if (u) URL.revokeObjectURL(u); };
  }, [id]);
  return url;
}

export function PhotoThumb({ id, caption, onClick }: { id: string; caption?: string; onClick?: () => void }) {
  const url = useBlobURL(id);
  return (
    <div className="photo" onClick={onClick} style={onClick ? { cursor: 'pointer' } : undefined}>
      {url ? <img src={url} alt={caption ?? 'Photo'} /> : <div style={{ display: 'grid', placeItems: 'center', height: '100%' }} className="tiny faint">…</div>}
      {caption && <span className="cap">{caption}</span>}
    </div>
  );
}

/** Pick or take a photo, downscale it and store it in IndexedDB. Returns the new blob id. */
export function PhotoAdd({ onAdded, label = 'Add photo', children }: { onAdded: (id: string) => void; label?: string; children?: ReactNode }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <>
      <input ref={ref} type="file" accept="image/*" hidden onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (!f) return;
        if (!f.type.startsWith('image/')) { setErr('Please choose an image.'); return; }
        setBusy(true); setErr(null);
        try {
          const blob = await resizeImage(f);
          const id = 'img_' + uid();
          await putBlob(id, blob);
          onAdded(id);
        } catch (x) {
          setErr(x instanceof Error ? x.message : 'Could not save the photo.');
        } finally { setBusy(false); }
      }} />
      {children ? <span onClick={() => ref.current?.click()}>{children}</span> : (
        <button className="btn block" disabled={busy} onClick={() => ref.current?.click()}><Camera size={17} /> {busy ? 'Saving…' : label}</button>
      )}
      {err && <div className="err-text">{err}</div>}
    </>
  );
}
