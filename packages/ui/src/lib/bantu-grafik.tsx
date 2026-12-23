'use client';
import * as React from 'react';
import { formatNumber } from './format';

// Bagian yang dipakai bersama oleh semua grafik (charts.tsx, grafik-lanjut.tsx). Tidak diekspor dari paket.

export const fmt = (n: number | null | undefined, f?: (n: number) => string) => (n == null ? '–' : f ? f(n) : formatNumber(n));

// ================================================================ Tooltip bersama
interface Tip {
  x: number;
  y: number;
  content: React.ReactNode;
}
export function useTip() {
  const ref = React.useRef<HTMLDivElement>(null);
  const tipRef = React.useRef<HTMLDivElement>(null);
  const [tip, setTip] = React.useState<Tip | null>(null);
  // Tooltip tidak boleh keluar dari sisi kiri/kanan grafik (kartu sempit di ponsel): geser masuk setelah lebarnya diketahui.
  React.useLayoutEffect(() => {
    const el = tipRef.current;
    const box = ref.current;
    if (!el || !box || !tip) return;
    const w = el.offsetWidth;
    el.style.left = `${Math.max(w / 2, Math.min(box.clientWidth - w / 2, tip.x))}px`;
  }, [tip]);
  const show = (e: React.PointerEvent | React.FocusEvent, content: React.ReactNode) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    const t = (e.target as Element).getBoundingClientRect();
    const px = 'clientX' in e && e.pointerType === 'mouse' ? e.clientX : t.left + t.width / 2;
    setTip({ x: px - box.left, y: t.top - box.top, content });
  };
  /** Tampilkan di atas elemen (tengah, tepi atas). Untuk kelompok, tepi atas = anak tertinggi. */
  const anchor = (el: Element | null | undefined, content: React.ReactNode) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box || !el) return;
    const t = el.getBoundingClientRect();
    const anak = Array.from(el.children).map((c) => c.getBoundingClientRect().top);
    setTip({ x: t.left + t.width / 2 - box.left, y: Math.min(t.top, ...anak) - box.top, content });
  };
  /** Tampilkan di koordinat layar (clientX/clientY). */
  const showAt = (clientX: number, clientY: number, content: React.ReactNode) => {
    const box = ref.current?.getBoundingClientRect();
    if (box) setTip({ x: clientX - box.left, y: clientY - box.top, content });
  };
  const el = tip ? (
    <div className="u-chart-tip" ref={tipRef} aria-hidden style={{ left: tip.x, top: tip.y }}>
      {tip.content}
    </div>
  ) : null;
  return { ref, show, anchor, showAt, hide: () => setTip(null), el };
}

// ================================================================ Sumbu bersama (batang & garis)
type Nilai = number | null | undefined;
export const ada = (v: Nilai): v is number => v != null && Number.isFinite(v);

/** Lebar elemen terkini. Ref berupa callback supaya tetap terpasang bila elemen baru muncul setelah memuat. */
function useLebar() {
  const [el, setEl] = React.useState<HTMLElement | null>(null);
  const [w, setW] = React.useState(0);
  React.useLayoutEffect(() => {
    if (!el) return;
    const baca = () => setW(el.clientWidth);
    baca();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(baca);
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return [setEl, w] as const;
}

/** Garis bantu 0, ½, dan maks di dalam plot (tanpa teks; angka ada di SumbuY). */
export function GarisBantu() {
  return (
    <>
      {[0, 0.5, 1].map((g) => (
        <span key={g} className="u-bars-grid" style={{ bottom: `${g * 100}%` }} />
      ))}
    </>
  );
}

/** Angka sumbu Y di kolom sendiri; lebar kolom mengikuti angka terpanjang, jadi "Rp 11,1 M" tidak keluar kartu. */
export function SumbuY({ max, format, height }: { max: number; format?: (n: number) => string; height: number }) {
  const ticks = [0, 0.5, 1].map((g) => [g, fmt(max * g, format)] as const);
  return (
    <div className="u-axis-y" style={{ height }} aria-hidden>
      <span className="u-axis-y-ukur">
        {ticks.map(([g, t]) => (
          <span key={g}>{t}</span>
        ))}
      </span>
      {ticks.map(([g, t]) => (
        <span key={g} className="u-axis-y-label" style={{ bottom: `${g * 100}%` }}>
          {t}
        </span>
      ))}
    </div>
  );
}

/**
 * Label sumbu X. `pos(i)` = titik tengah label sebagai pecahan lebar plot (pita: (i + ½) / n, titik: i / (n − 1)), jadi
 * tiap label tepat di bawah batang/titiknya. Lebar label diukur lalu label dijarangkan sesuai ruang (label terakhir,
 * periode terbaru, selalu tampil); label di tepi digeser masuk dan yang tetap kepanjangan disingkat dengan elipsis.
 */
export function SumbuX({ labels, pos }: { labels: string[]; pos: (i: number) => number }) {
  const [refLebar, W] = useLebar();
  const ukur = React.useRef<HTMLSpanElement>(null);
  const [lebar, setLebar] = React.useState<number[]>([]);
  const kunci = labels.join('\u0000');
  React.useLayoutEffect(() => {
    const el = ukur.current;
    if (!el) return;
    const baca = () => setLebar(Array.from(el.children, (c) => (c as HTMLElement).offsetWidth));
    baca();
    // Fon web selesai dimuat → lebar label berubah → ukur ulang.
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(baca);
    ro.observe(el);
    return () => ro.disconnect();
  }, [kunci]);
  const n = labels.length;
  const tampil: Array<{ i: number; left: number }> = [];
  if (W > 0 && lebar.length === n && n > 0) {
    const jarak = W * (Math.abs(pos(1) - pos(0)) || 1);
    // Langkah terkecil yang membuat semua label (setelah label tepi digeser masuk) tidak bertabrakan; jarak tetap rata.
    for (let step = Math.max(1, Math.ceil((Math.max(...lebar) + 10) / jarak)); step <= n; step++) {
      tampil.length = 0;
      let batas = Infinity;
      let bentrok = false;
      for (let i = n - 1; i >= 0; i -= step) {
        const w = Math.min(lebar[i]!, W);
        const left = Math.max(0, Math.min(W - w, pos(i) * W - w / 2));
        if (left + w > batas - 6) {
          bentrok = true;
          break;
        }
        tampil.unshift({ i, left });
        batas = left;
      }
      if (!bentrok) break;
    }
  }
  return (
    <div className="u-axis-x" ref={refLebar} aria-hidden>
      <span className="u-axis-x-ukur" ref={ukur}>
        {labels.map((l, i) => (
          <span key={i}>{l}</span>
        ))}
      </span>
      {tampil.map(({ i, left }) => (
        <span key={i} className="u-axis-x-label" style={{ left, maxWidth: W }}>
          {labels[i]}
        </span>
      ))}
    </div>
  );
}

export function niceMax(v: number) {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

