'use client';
import * as React from 'react';
import { cn } from '../lib/cn';
import { Button, Spinner } from './actions';

// ================================================================ DaftarVirtual
export interface DaftarVirtualProps<T> {
  items: T[];
  itemKey: (item: T, indeks: number) => string | number;
  children: (item: T, indeks: number) => React.ReactNode;
  /** Perkiraan tinggi baris (px); tinggi sebenarnya diukur setelah tampil, jadi baris boleh beda tinggi. */
  perkiraan?: number;
  tinggi?: number | string;
  /** Dipanggil saat mendekati akhir, untuk memuat halaman berikutnya. */
  onAkhir?: () => void;
  className?: string;
  'aria-label': string;
}

/** Daftar ribuan baris: hanya baris yang terlihat yang dibuat. */
export function DaftarVirtual<T>({ items, itemKey, children, perkiraan = 48, tinggi = 400, onAkhir, className, 'aria-label': label }: DaftarVirtualProps<T>) {
  const ref = React.useRef<HTMLDivElement>(null);
  const ukuran = React.useRef(new Map<string | number, number>());
  const [, segarkan] = React.useReducer((n: number) => n + 1, 0);
  const [pandang, setPandang] = React.useState({ atas: 0, tinggi: typeof tinggi === 'number' ? tinggi : 600 });
  const awal: number[] = [0];
  items.forEach((it, i) => awal.push(awal[i]! + (ukuran.current.get(itemKey(it, i)) ?? perkiraan)));
  const total = awal[items.length]!;
  // Pencarian biner baris pertama yang terlihat.
  let a = 0;
  let z = items.length;
  while (a < z) {
    const m = (a + z) >> 1;
    if (awal[m + 1]! <= pandang.atas) a = m + 1;
    else z = m;
  }
  const dari = Math.max(0, a - 4);
  let sampai = a;
  while (sampai < items.length && awal[sampai]! < pandang.atas + pandang.tinggi) sampai++;
  sampai = Math.min(items.length, sampai + 4);

  const pengamat = React.useRef<ResizeObserver | null>(null);
  const amati = React.useCallback((el: HTMLElement | null) => {
    if (!el || typeof ResizeObserver === 'undefined') return;
    pengamat.current ??= new ResizeObserver((entri) => {
      let berubah = false;
      for (const e of entri) {
        const t = e.target as HTMLElement & { kunci?: string | number };
        const h = t.offsetHeight;
        if (t.kunci !== undefined && h > 0 && ukuran.current.get(t.kunci) !== h) {
          ukuran.current.set(t.kunci, h);
          berubah = true;
        }
      }
      if (berubah) segarkan();
    });
    const p = pengamat.current;
    p.observe(el);
    return () => p.unobserve(el);
  }, []);
  React.useEffect(() => () => pengamat.current?.disconnect(), []);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const baca = () => setPandang((p) => (p.atas === el.scrollTop && p.tinggi === el.clientHeight ? p : { atas: el.scrollTop, tinggi: el.clientHeight }));
    baca();
    el.addEventListener('scroll', baca, { passive: true });
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(baca);
    ro?.observe(el);
    return () => (el.removeEventListener('scroll', baca), ro?.disconnect());
  }, []);
  const akhir = React.useRef(onAkhir);
  akhir.current = onAkhir;
  const diAkhir = items.length > 0 && sampai >= items.length;
  React.useEffect(() => {
    if (diAkhir) akhir.current?.();
  }, [diAkhir, items.length]);

  return (
    <div ref={ref} className={cn('u-virtual', className)} style={{ height: tinggi }} tabIndex={0} role="list" aria-label={label}>
      <div role="presentation" style={{ height: total }}>
        {items.slice(dari, sampai).map((it, k) => {
          const i = dari + k;
          const kunci = itemKey(it, i);
          return (
            <div
              key={kunci}
              ref={(el) => {
                if (el) (el as HTMLElement & { kunci?: string | number }).kunci = kunci;
                return amati(el);
              }}
              role="listitem"
              aria-setsize={items.length}
              aria-posinset={i + 1}
              className="u-virtual-baris"
              style={{ transform: `translateY(${awal[i]}px)` }}
            >
              {children(it, i)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ================================================================ GulirMuat
export interface GulirMuatProps {
  children: React.ReactNode;
  adaLagi: boolean;
  memuat: boolean;
  onMuat: () => void;
  galat?: string | null;
  /** Muat sendiri saat digulir sebanyak ini, lalu berganti tombol supaya kaki halaman tetap terjangkau. */
  otomatis?: number;
  /** Mis. "Menampilkan 40 dari 312". */
  ringkasan?: React.ReactNode;
  className?: string;
}

/** Memuat halaman berikutnya saat mendekati akhir daftar, dengan tombol sebagai cadangan. */
export function GulirMuat({ children, adaLagi, memuat, onMuat, galat, otomatis = 3, ringkasan, className }: GulirMuatProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const kali = React.useRef(0);
  const muat = React.useRef(onMuat);
  muat.current = onMuat;
  const [manual, setManual] = React.useState(otomatis <= 0);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || !adaLagi || memuat || galat || manual || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        io.disconnect();
        kali.current += 1;
        if (kali.current >= otomatis) setManual(true);
        muat.current();
      },
      { rootMargin: '300px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [adaLagi, memuat, galat, manual, otomatis]);
  return (
    <div className={cn('u-gulir-muat', className)} aria-busy={memuat || undefined}>
      {children}
      <div ref={ref} className="u-gulir-muat-kaki">
        {galat && <p role="alert">{galat}</p>}
        {memuat ? (
          <Spinner label="Memuat lagi" />
        ) : adaLagi ? (
          <Button variant="outline" size="sm" onClick={onMuat}>
            {galat ? 'Coba lagi' : 'Muat lagi'}
          </Button>
        ) : null}
        {ringkasan && <span role="status">{ringkasan}</span>}
      </div>
    </div>
  );
}
