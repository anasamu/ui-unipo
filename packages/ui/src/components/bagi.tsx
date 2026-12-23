'use client';
import * as React from 'react';
import { ChevronsLeftRight } from 'lucide-react';
import { cn } from '../lib/cn';

// ================================================================ PanelBagi
export interface PanelBagiProps {
  /** Tepat dua panel. */
  children: [React.ReactNode, React.ReactNode];
  arah?: 'mendatar' | 'tegak';
  /** Ukuran panel pertama (persen). */
  awal?: number;
  min?: number;
  maks?: number;
  onUkuran?: (persen: number) => void;
  /** Simpan ukuran di peramban dengan kunci ini. */
  simpan?: string;
  tinggi?: number | string;
  className?: string;
  /** Nama pemisah untuk pembaca layar. */
  'aria-label'?: string;
}

/**
 * Dua panel dengan pemisah yang bisa digeser (seret, panah, Home/End; klik dua kali kembali ke ukuran awal).
 * Panel mendatar bertumpuk bila wadahnya sempit.
 */
export function PanelBagi({ children, arah = 'mendatar', awal = 50, min = 20, maks = 80, onUkuran, simpan, tinggi, className, 'aria-label': label = 'Ubah lebar panel' }: PanelBagiProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  const batas = (n: number) => Math.round(Math.min(maks, Math.max(min, n)) * 10) / 10;
  const [persen, setPersen] = React.useState(() => batas(awal));
  React.useEffect(() => {
    if (!simpan) return;
    try {
      const n = Number.parseFloat(localStorage.getItem(simpan) ?? '');
      if (Number.isFinite(n)) setPersen(Math.min(maks, Math.max(min, n)));
    } catch {
      // Penyimpanan peramban diblokir: pakai ukuran awal.
    }
  }, [simpan, min, maks]);
  const atur = (n: number) => {
    const v = batas(n);
    setPersen(v);
    onUkuran?.(v);
    if (simpan) {
      try {
        localStorage.setItem(simpan, String(v));
      } catch {
        // Diabaikan: ukuran tetap berlaku selama halaman terbuka.
      }
    }
  };
  const tegak = arah === 'tegak';
  return (
    <div className={cn('u-bagi', className)} data-arah={arah} style={{ height: tinggi, '--bagi': `${persen}%` } as React.CSSProperties}>
      <div className="u-bagi-tata" ref={ref}>
        <div className="u-bagi-panel" id={id}>
          {children[0]}
        </div>
        <div
          className="u-bagi-pemisah"
          role="separator"
          tabIndex={0}
          aria-orientation={tegak ? 'horizontal' : 'vertical'}
          aria-label={label}
          aria-controls={id}
          aria-valuenow={Math.round(persen)}
          aria-valuemin={min}
          aria-valuemax={maks}
          onDoubleClick={() => atur(awal)}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const r = ref.current?.getBoundingClientRect();
            if (!r || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
            const f = tegak ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width;
            atur((!tegak && getComputedStyle(ref.current!).direction === 'rtl' ? 1 - f : f) * 100);
          }}
          onKeyDown={(e) => {
            const n = { [tegak ? 'ArrowUp' : 'ArrowLeft']: persen - 5, [tegak ? 'ArrowDown' : 'ArrowRight']: persen + 5, Home: min, End: maks }[e.key];
            if (n === undefined) return;
            e.preventDefault();
            atur(n);
          }}
        />
        <div className="u-bagi-panel">{children[1]}</div>
      </div>
    </div>
  );
}

// ================================================================ GeserBanding
export interface GeserBandingProps {
  /** Gambar atau isi "sebelum". */
  sebelum: React.ReactNode;
  sesudah: React.ReactNode;
  labelSebelum?: string;
  labelSesudah?: string;
  awal?: number;
  /** Perbandingan sisi, mis. "16 / 9". */
  rasio?: string;
  className?: string;
  'aria-label'?: string;
}

/** Bandingkan dua gambar (sebelum/sesudah) dengan menggeser garis. Memakai input range bawaan, jadi panah juga bekerja. */
export function GeserBanding({ sebelum, sesudah, labelSebelum = 'Sebelum', labelSesudah = 'Sesudah', awal = 50, rasio = '16 / 9', className, 'aria-label': label }: GeserBandingProps) {
  const [v, setV] = React.useState(awal);
  return (
    <div className={cn('u-geser', className)} style={{ aspectRatio: rasio, '--geser': `${v}%` } as React.CSSProperties}>
      <div className="u-geser-lapis">{sesudah}</div>
      <div className="u-geser-lapis" data-potong="">
        {sebelum}
      </div>
      <span className="u-geser-label" data-sisi="awal">
        {labelSebelum}
      </span>
      <span className="u-geser-label" data-sisi="akhir">
        {labelSesudah}
      </span>
      <input type="range" min={0} max={100} value={v} onChange={(e) => setV(Number(e.target.value))} aria-label={label ?? `Bandingkan ${labelSebelum.toLowerCase()} dan ${labelSesudah.toLowerCase()}`} aria-valuetext={`${v}% ${labelSebelum.toLowerCase()}`} />
      <span className="u-geser-garis" aria-hidden>
        <ChevronsLeftRight />
      </span>
    </div>
  );
}
