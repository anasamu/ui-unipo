'use client';
import * as React from 'react';
import { cn, dataFlag } from '../lib/cn';
import { formatDate, formatNumber } from '../lib/format';
import { GarisBantu, SumbuX, SumbuY, ada, fmt, niceMax, useTip } from '../lib/bantu-grafik';
import { Skeleton } from './actions';
import { chartColor, type ChartSeries } from './charts';

// Grafik lanjutan, satu bahasa rupa dengan charts.tsx: SVG + CSS tanpa pustaka, warna dari token, nilai selalu bisa
// dibaca tanpa warna (tooltip, legenda, dan teks untuk pembaca layar).

const HARI = 86_400_000;
/** 'YYYY-MM-DD' atau Date menjadi nomor hari (UTC) supaya zona waktu peramban tidak menggeser tanggal. */
const keHari = (t: string | Date): number => {
  if (typeof t !== 'string') return Math.floor(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / HARI);
  const [y, m, d] = t.slice(0, 10).split('-').map(Number);
  return Math.floor(Date.UTC(y!, (m ?? 1) - 1, d ?? 1) / HARI);
};
const isoHari = (h: number) => new Date(h * HARI).toISOString().slice(0, 10);
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function Tip({ judul, baris }: { judul: React.ReactNode; baris: Array<{ warna?: string; label: React.ReactNode; nilai?: React.ReactNode }> }) {
  return (
    <>
      <span className="u-chart-tip-label">{judul}</span>
      {baris.map((b, i) => (
        <span key={i} className="u-chart-tip-row">
          {b.warna && <i style={{ background: b.warna }} />}
          {b.label}
          {b.nilai != null && <b>{b.nilai}</b>}
        </span>
      ))}
    </>
  );
}

function Legenda({ isi }: { isi: Array<{ label: string; warna: string; nilai?: string }> }) {
  return (
    <ul className="u-legend" data-inline="" aria-hidden>
      {isi.map((s) => (
        <li key={s.label}>
          <i style={{ background: s.warna }} />
          <span className="u-legend-label">{s.label}</span>
          {s.nilai && <span className="u-legend-value">{s.nilai}</span>}
        </li>
      ))}
    </ul>
  );
}

const Kosong = ({ children, className }: { children: React.ReactNode; className?: string }) => <div className={cn('u-chart-empty', className)}>{children}</div>;

interface DasarGrafik {
  height?: number;
  format?: (n: number) => string;
  loading?: boolean;
  emptyLabel?: string;
  className?: string;
  'aria-label'?: string;
}

// ================================================================ GrafikAreaTumpuk
export interface GrafikAreaTumpukProps extends DasarGrafik {
  labels: string[];
  titles?: string[];
  series: ChartSeries[];
  /** `nilai`: tumpukan jumlah; `persen`: komposisi 100% per titik. */
  mode?: 'nilai' | 'persen';
}

/** Area bertumpuk: perubahan total sekaligus komposisinya, mis. mahasiswa aktif per fakultas. */
export function GrafikAreaTumpuk({ labels, titles, series, mode = 'nilai', height = 200, format, loading, emptyLabel = 'Belum ada data', className, 'aria-label': label }: GrafikAreaTumpukProps) {
  const tip = useTip();
  const plot = React.useRef<HTMLDivElement>(null);
  const [aktif, setAktif] = React.useState<number | null>(null);
  const n = labels.length;
  if (loading) return <Skeleton className={className} style={{ height, width: '100%' }} />;
  if (!n || !series.length) return <Kosong className={className}>{emptyLabel}</Kosong>;
  const v = (s: ChartSeries, i: number) => Math.max(0, s.values[i] ?? 0);
  const total = labels.map((_, i) => series.reduce((a, s) => a + v(s, i), 0));
  const persen = mode === 'persen';
  const maks = persen ? 100 : niceMax(Math.max(1, ...total));
  const nilai = (s: ChartSeries, i: number) => (persen ? (total[i] ? (v(s, i) / total[i]!) * 100 : 0) : v(s, i));
  const fx = (i: number) => (n <= 1 ? 0.5 : i / (n - 1));
  const y = (x: number) => height - (x / maks) * height;
  const warna = (s: ChartSeries, j: number) => s.color ?? chartColor(j);
  const lapis: number[][] = [];
  series.forEach((s, j) => lapis.push(labels.map((_, i) => (j ? lapis[j - 1]![i]! : 0) + nilai(s, i))));
  const titik = (nilai: number[]) => nilai.map((a, i) => `${(fx(i) * 1000).toFixed(1)} ${y(a).toFixed(1)}`);
  const persenTeks = (x: number) => `${formatNumber(x, { maximumFractionDigits: 1 })}%`;
  const pilih = (i: number) => {
    const b = plot.current?.getBoundingClientRect();
    if (!b) return;
    setAktif(i);
    tip.showAt(
      b.left + fx(i) * b.width,
      b.top,
      <Tip
        judul={titles?.[i] ?? labels[i]}
        baris={[
          ...series.map((s, j) => ({ warna: warna(s, j), label: s.label, nilai: persen ? `${fmt(v(s, i), format)} (${persenTeks(nilai(s, i))})` : fmt(s.values[i], format) })).reverse(),
          { label: 'Total', nilai: fmt(total[i], format) },
        ]}
      />,
    );
  };
  const lepas = () => (setAktif(null), tip.hide());
  return (
    <div className={cn('u-line', className)} ref={tip.ref}>
      <Legenda isi={series.map((s, j) => ({ label: s.label, warna: warna(s, j) }))} />
      <div className="u-chart-body">
        <SumbuY max={maks} format={persen ? persenTeks : format} height={height} />
        <div
          ref={plot}
          className="u-bars-plot"
          style={{ height }}
          tabIndex={0}
          role="img"
          aria-label={`${label ?? 'Grafik area bertumpuk'}. ${series.map((s) => `${s.label} terakhir ${fmt(s.values[n - 1], format)}`).join('; ')}. Panah kiri atau kanan untuk nilai per titik.`}
          onPointerMove={(e) => {
            const b = plot.current!.getBoundingClientRect();
            pilih(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - b.left) / b.width) * (n - 1)))));
          }}
          onPointerLeave={lepas}
          onFocus={() => pilih(aktif ?? n - 1)}
          onBlur={lepas}
          onKeyDown={(e) => {
            const i = aktif ?? n - 1;
            const ke = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: n - 1 }[e.key];
            if (ke === undefined || ke < 0 || ke >= n) return;
            e.preventDefault();
            pilih(ke);
          }}
        >
          <GarisBantu />
          <svg className="u-line-svg" viewBox={`0 0 1000 ${height}`} preserveAspectRatio="none" width="100%" height={height} aria-hidden>
            {series.map((s, j) => {
              const atas = titik(lapis[j]!);
              const bawah = titik(j ? lapis[j - 1]! : labels.map(() => 0)).reverse();
              return (
                <g key={s.label} style={{ color: warna(s, j) }}>
                  <path d={`M${atas.join(' L')} L${bawah.join(' L')} Z`} fill="currentColor" opacity={0.28} />
                  <path d={`M${atas.join(' L')}`} fill="none" stroke="currentColor" strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
                </g>
              );
            })}
          </svg>
          {aktif != null && <span className="u-line-cross" style={{ left: `${fx(aktif) * 100}%` }} />}
        </div>
        <span />
        <SumbuX labels={labels} pos={fx} />
      </div>
      {tip.el}
    </div>
  );
}

// ================================================================ GrafikSebar
export interface TitikSebar {
  x: number;
  y: number;
  label: string;
  grup?: string;
  /** Nilai ketiga; menjadi luas lingkaran (grafik gelembung). */
  ukuran?: number;
}

export interface GrafikSebarProps extends Omit<DasarGrafik, 'format'> {
  data: TitikSebar[];
  labelX: string;
  labelY: string;
  labelUkuran?: string;
  formatX?: (n: number) => string;
  formatY?: (n: number) => string;
  minX?: number;
  maksX?: number;
  maksY?: number;
  /** Garis kecenderungan linear (kuadrat terkecil). */
  tren?: boolean;
}

/** Sebaran dua nilai, mis. kehadiran terhadap nilai akhir. Isi `ukuran` untuk grafik gelembung. */
export function GrafikSebar({ data, labelX, labelY, labelUkuran = 'Jumlah', formatX, formatY, minX, maksX, maksY, tren, height = 240, loading, emptyLabel = 'Belum ada data', className, 'aria-label': label }: GrafikSebarProps) {
  const tip = useTip();
  const [fokus, setFokus] = React.useState(0);
  if (loading) return <Skeleton className={className} style={{ height, width: '100%' }} />;
  if (!data.length) return <Kosong className={className}>{emptyLabel}</Kosong>;
  const x0 = minX ?? 0;
  const x1 = maksX ?? x0 + niceMax(Math.max(1e-9, Math.max(...data.map((d) => d.x)) - x0));
  const y1 = maksY ?? niceMax(Math.max(1e-9, ...data.map((d) => d.y)));
  const grup = [...new Set(data.map((d) => d.grup ?? ''))];
  const warna = (g?: string) => (grup.length > 1 ? chartColor(grup.indexOf(g ?? '')) : 'var(--u-primary)');
  const uMaks = Math.max(0, ...data.map((d) => d.ukuran ?? 0));
  const px = (x: number) => ((x - x0) / (x1 - x0 || 1)) * 100;
  const py = (y: number) => (y / y1) * 100;
  // Panah berpindah menurut urutan sumbu X, bukan urutan data.
  const urut = data.map((_, i) => i).sort((a, b) => data[a]!.x - data[b]!.x);
  let garis: { a: number; b: number } | null = null;
  if (tren && data.length > 2) {
    const mx = data.reduce((a, d) => a + d.x, 0) / data.length;
    const my = data.reduce((a, d) => a + d.y, 0) / data.length;
    const sxx = data.reduce((a, d) => a + (d.x - mx) ** 2, 0);
    if (sxx > 0) {
      const b = data.reduce((a, d) => a + (d.x - mx) * (d.y - my), 0) / sxx;
      garis = { b, a: my - b * mx };
    }
  }
  const isi = (d: TitikSebar) => (
    <Tip
      judul={d.label}
      baris={[
        ...(d.grup ? [{ warna: warna(d.grup), label: d.grup }] : []),
        { label: labelX, nilai: fmt(d.x, formatX) },
        { label: labelY, nilai: fmt(d.y, formatY) },
        ...(d.ukuran != null ? [{ label: labelUkuran, nilai: fmt(d.ukuran) }] : []),
      ]}
    />
  );
  const tanda = [0, 0.25, 0.5, 0.75, 1];
  return (
    <div className={cn('u-bars u-sebar', className)} ref={tip.ref} role="group" aria-label={label ?? `Sebaran ${labelY} menurut ${labelX}`}>
      {grup.length > 1 && <Legenda isi={grup.map((g) => ({ label: g || 'Lainnya', warna: warna(g) }))} />}
      <span className="u-sebar-sumbu">{labelY}</span>
      <div className="u-chart-body">
        <SumbuY max={y1} format={formatY} height={height} />
        <div className="u-bars-plot" style={{ height }}>
          <GarisBantu />
          {garis && (
            <svg className="u-sebar-tren" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
              <line x1={0} x2={100} y1={100 - py(garis.a + garis.b * x0)} y2={100 - py(garis.a + garis.b * x1)} vectorEffect="non-scaling-stroke" />
            </svg>
          )}
          {data.map((d, i) => {
            const r = d.ukuran != null && uMaks > 0 ? 8 + Math.sqrt(d.ukuran / uMaks) * 32 : 10;
            return (
              <span
                key={i}
                className="u-sebar-titik"
                data-gelembung={dataFlag(d.ukuran != null)}
                role="img"
                tabIndex={i === fokus ? 0 : -1}
                aria-label={`${d.label}${d.grup ? `, ${d.grup}` : ''}: ${labelX} ${fmt(d.x, formatX)}, ${labelY} ${fmt(d.y, formatY)}${d.ukuran != null ? `, ${labelUkuran} ${fmt(d.ukuran)}` : ''}`}
                style={{ left: `${px(d.x)}%`, bottom: `${py(d.y)}%`, width: r, height: r, color: warna(d.grup) }}
                onPointerEnter={(e) => tip.show(e, isi(d))}
                onPointerLeave={tip.hide}
                onFocus={(e) => (setFokus(i), tip.show(e, isi(d)))}
                onBlur={tip.hide}
                onKeyDown={(e) => {
                  const p = urut.indexOf(i);
                  const ke = { ArrowRight: p + 1, ArrowLeft: p - 1, Home: 0, End: urut.length - 1 }[e.key];
                  if (ke === undefined || urut[ke] === undefined) return;
                  e.preventDefault();
                  (e.currentTarget.parentElement!.querySelectorAll('.u-sebar-titik')[urut[ke]!] as HTMLElement).focus();
                }}
              />
            );
          })}
        </div>
        <span />
        <SumbuX labels={tanda.map((t) => fmt(x0 + (x1 - x0) * t, formatX))} pos={(i) => tanda[i] ?? 0} />
      </div>
      <span className="u-sebar-sumbu" data-sumbu="x">
        {labelX}
      </span>
      {tip.el}
    </div>
  );
}

// ================================================================ GrafikRadar
export interface GrafikRadarProps extends Omit<DasarGrafik, 'height'> {
  /** Minimal 3 aspek. */
  sumbu: string[];
  /** 1–3 seri. */
  series: ChartSeries[];
  maks?: number;
  /** Garis kisi melingkar atau bersudut. */
  bentuk?: 'bersudut' | 'lingkaran';
  ukuran?: number;
}

/** Profil beberapa aspek sekaligus, mis. capaian kompetensi terhadap rata-rata angkatan. */
export function GrafikRadar({ sumbu, series, maks, bentuk = 'bersudut', ukuran = 280, format, loading, emptyLabel = 'Belum ada data', className, 'aria-label': label }: GrafikRadarProps) {
  if (loading) return <Skeleton className={className} style={{ height: ukuran, width: '100%' }} />;
  const n = sumbu.length;
  if (n < 3 || !series.length) return <Kosong className={className}>{emptyLabel}</Kosong>;
  const m = maks ?? niceMax(Math.max(1, ...series.flatMap((s) => s.values.filter(ada))));
  const R = 100;
  const pos = (i: number, r: number): [number, number] => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return [Math.cos(a) * r, Math.sin(a) * r];
  };
  const poli = (r: (i: number) => number) => sumbu.map((_, i) => pos(i, r(i)).map((x) => x.toFixed(1)).join(',')).join(' ');
  const warna = (s: ChartSeries, j: number) => s.color ?? (series.length === 1 ? 'var(--u-primary)' : chartColor(j));
  return (
    <figure className={cn('u-radar', className)}>
      {series.length > 1 && <Legenda isi={series.map((s, j) => ({ label: s.label, warna: warna(s, j) }))} />}
      <div className="u-radar-bidang" style={{ maxWidth: ukuran * 1.5 }} aria-hidden>
        <svg viewBox="-190 -122 380 244">
          {[0.25, 0.5, 0.75, 1].map((g) => (bentuk === 'lingkaran' ? <circle key={g} r={R * g} className="u-radar-kisi" /> : <polygon key={g} points={poli(() => R * g)} className="u-radar-kisi" />))}
          {sumbu.map((_, i) => {
            const [x, y] = pos(i, R);
            return <line key={i} x2={x} y2={y} className="u-radar-kisi" />;
          })}
          {series.map((s, j) => (
            <g key={s.label} style={{ color: warna(s, j) }}>
              <polygon points={poli((i) => (Math.min(m, Math.max(0, s.values[i] ?? 0)) / m) * R)} fill="currentColor" fillOpacity={0.14} stroke="currentColor" strokeWidth={1.75} strokeLinejoin="round" />
              {sumbu.map((_, i) => {
                const [x, y] = pos(i, (Math.min(m, Math.max(0, s.values[i] ?? 0)) / m) * R);
                return <circle key={i} cx={x} cy={y} r={2.5} fill="currentColor" />;
              })}
            </g>
          ))}
          {sumbu.map((t, i) => {
            const [x, y] = pos(i, R + 10);
            return (
              <text key={t} x={x} y={y} className="u-radar-label" textAnchor={Math.abs(x) < 8 ? 'middle' : x > 0 ? 'start' : 'end'} dominantBaseline={y < -R ? 'auto' : y > R ? 'hanging' : 'middle'}>
                {t.length > 18 ? `${t.slice(0, 17)}…` : t}
              </text>
            );
          })}
        </svg>
      </div>
      {/* Nilai pasti ada di tabel, jadi grafik tidak bergantung pada perkiraan mata. */}
      <table className="u-radar-tabel">
        <caption className="u-sr-only">{label ?? 'Nilai per aspek'}</caption>
        <thead>
          <tr>
            <th scope="col">Aspek</th>
            {series.map((s) => (
              <th key={s.label} scope="col">
                {s.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sumbu.map((t, i) => (
            <tr key={t}>
              <th scope="row">{t}</th>
              {series.map((s) => (
                <td key={s.label}>{fmt(s.values[i], format)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

// ================================================================ PetaPanas
export interface PetaPanasProps extends Omit<DasarGrafik, 'height'> {
  baris: string[];
  kolom: string[];
  /** `nilai[baris][kolom]`; null = tidak ada data. */
  nilai: Array<Array<number | null | undefined>>;
  maks?: number;
  /** Tulis angka di tiap kotak. */
  angka?: boolean;
  tone?: string;
}

const panas = (v: number, maks: number) => (v <= 0 ? 0 : Math.min(5, Math.max(1, Math.ceil((v / (maks || 1)) * 5))));

function SkalaPanas({ tone }: { tone?: string }) {
  return (
    <span className="u-panas-skala" aria-hidden style={tone ? ({ '--panas': tone } as React.CSSProperties) : undefined}>
      Sedikit
      {[0, 1, 2, 3, 4, 5].map((l) => (
        <i key={l} data-tingkat={l} />
      ))}
      Banyak
    </span>
  );
}

/** Kepadatan per baris dan kolom, mis. pemakaian ruang per hari dan jam. Berupa tabel, jadi terbaca pembaca layar. */
export function PetaPanas({ baris, kolom, nilai, maks, angka, tone, format, loading, emptyLabel = 'Belum ada data', className, 'aria-label': label = 'Peta kepadatan' }: PetaPanasProps) {
  const tip = useTip();
  if (loading) return <Skeleton className={className} style={{ height: 180, width: '100%' }} />;
  if (!baris.length || !kolom.length) return <Kosong className={className}>{emptyLabel}</Kosong>;
  const m = maks ?? Math.max(1, ...nilai.flat().filter(ada));
  return (
    <div className={cn('u-panas', className)} ref={tip.ref} style={tone ? ({ '--panas': tone } as React.CSSProperties) : undefined}>
      <div className="u-panas-gulir" tabIndex={0} role="group" aria-label={label}>
        <table>
          <caption className="u-sr-only">{label}</caption>
          <thead>
            <tr>
              <td />
              {kolom.map((k) => (
                <th key={k} scope="col">
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {baris.map((b, i) => (
              <tr key={b}>
                <th scope="row">{b}</th>
                {kolom.map((k, j) => {
                  const v = nilai[i]?.[j];
                  return (
                    <td key={k} data-tingkat={ada(v) ? panas(v, m) : 'kosong'} onPointerEnter={(e) => tip.show(e, <Tip judul={`${b}, ${k}`} baris={[{ label: ada(v) ? fmt(v, format) : 'Tidak ada data' }]} />)} onPointerLeave={tip.hide}>
                      <span className={angka ? undefined : 'u-sr-only'}>{ada(v) ? fmt(v, format) : angka ? '–' : 'Tidak ada data'}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SkalaPanas />
      {tip.el}
    </div>
  );
}

// ================================================================ PetaPanasKalender
export interface PetaPanasKalenderProps extends Omit<DasarGrafik, 'height'> {
  /** Tanggal 'YYYY-MM-DD'. Hari tanpa data dianggap 0. */
  data: Array<{ tanggal: string; nilai: number }>;
  dari: string;
  sampai: string;
  maks?: number;
  tone?: string;
  /** Kata benda untuk nilai, mis. "kehadiran". */
  satuan?: string;
  onPilih?: (tanggal: string, nilai: number) => void;
}

/** Aktivitas harian dalam rentang panjang, satu kolom per pekan (Senin di atas), mis. kehadiran selama satu semester. */
export function PetaPanasKalender({ data, dari, sampai, maks, tone, satuan = '', format, onPilih, loading, className, 'aria-label': label = 'Aktivitas harian' }: PetaPanasKalenderProps) {
  const tip = useTip();
  const a = keHari(dari);
  const z = keHari(sampai);
  const [fokus, setFokus] = React.useState(z);
  if (loading) return <Skeleton className={className} style={{ height: 140, width: '100%' }} />;
  if (!(z >= a)) return <Kosong className={className}>Rentang tanggal tidak sah</Kosong>;
  const peta = new Map(data.map((d) => [keHari(d.tanggal), d.nilai]));
  const m = maks ?? Math.max(1, ...data.map((d) => d.nilai));
  const senin = (h: number) => (new Date(h * HARI).getUTCDay() + 6) % 7;
  const awal = a - senin(a);
  const pekan = Math.ceil((z - awal + 1) / 7);
  const total = data.reduce((s, d) => (keHari(d.tanggal) >= a && keHari(d.tanggal) <= z ? s + d.nilai : s), 0);
  const teks = (h: number) => `${fmt(peta.get(h) ?? 0, format)}${satuan ? ` ${satuan}` : ''}`;
  const bulan: Array<{ kolom: number; teks: string }> = [];
  for (let p = 0; p < pekan; p++) {
    const h = Math.max(a, awal + p * 7);
    const b = new Date(h * HARI).getUTCMonth();
    const lalu = bulan.at(-1);
    if (!lalu || lalu.teks !== BULAN[b]) {
      // Bulan yang hanya punya satu-dua kolom di awal digantikan bulan berikutnya supaya label tidak bertumpuk.
      if (lalu && p - lalu.kolom < 3) bulan.pop();
      bulan.push({ kolom: p, teks: BULAN[b]! });
    }
  }
  return (
    <div className={cn('u-panas u-panas-kalender', className)} ref={tip.ref} style={tone ? ({ '--panas': tone } as React.CSSProperties) : undefined}>
      <div className="u-panas-gulir">
        <div className="u-panas-kisi" role="group" aria-label={`${label}, ${formatDate(isoHari(a), 'medium')} sampai ${formatDate(isoHari(z), 'medium')}, total ${fmt(total, format)}${satuan ? ` ${satuan}` : ''}`} style={{ '--pekan': pekan } as React.CSSProperties}>
          {bulan.map((b) => (
            <span key={b.kolom} className="u-panas-bulan" aria-hidden style={{ gridColumn: `${b.kolom + 2} / span 3` }}>
              {b.teks}
            </span>
          ))}
          {['Sen', 'Rab', 'Jum'].map((h, i) => (
            <span key={h} className="u-panas-hari" aria-hidden style={{ gridRow: i * 2 + 2 }}>
              {h}
            </span>
          ))}
          {Array.from({ length: z - a + 1 }, (_, i) => a + i).map((h) => {
            const v = peta.get(h) ?? 0;
            const Elemen = onPilih ? 'button' : 'span';
            const isi = <Tip judul={formatDate(isoHari(h), 'full')} baris={[{ label: teks(h) }]} />;
            return (
              <Elemen
                key={h}
                {...(onPilih ? { type: 'button' as const, onClick: () => onPilih(isoHari(h), v) } : { role: 'img' })}
                className="u-panas-kotak"
                data-h={h}
                data-tingkat={panas(v, m)}
                tabIndex={h === Math.min(z, Math.max(a, fokus)) ? 0 : -1}
                aria-label={`${formatDate(isoHari(h), 'long')}: ${teks(h)}`}
                style={{ gridColumn: Math.floor((h - awal) / 7) + 2, gridRow: senin(h) + 2 }}
                onPointerEnter={(e: React.PointerEvent) => tip.show(e, isi)}
                onPointerLeave={tip.hide}
                onFocus={(e: React.FocusEvent) => (setFokus(h), tip.show(e, isi))}
                onBlur={tip.hide}
                onKeyDown={(e: React.KeyboardEvent<HTMLElement>) => {
                  const g = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[e.key];
                  if (g === undefined) return;
                  e.preventDefault();
                  e.currentTarget.parentElement!.querySelector<HTMLElement>(`[data-h="${h + g}"]`)?.focus();
                }}
              />
            );
          })}
        </div>
      </div>
      <SkalaPanas />
      {tip.el}
    </div>
  );
}

// ================================================================ PetaPohon
export interface ButirPohon {
  label: string;
  nilai: number;
  warna?: string;
  keterangan?: string;
}
interface Petak {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Susunan persegi (squarified): petak dibuat sedekat mungkin dengan bujur sangkar. */
export function susunPetak(nilai: number[], w: number, h: number): Petak[] {
  const total = nilai.reduce((a, b) => a + b, 0);
  const luas = nilai.map((v) => (v / (total || 1)) * w * h);
  const hasil: Petak[] = [];
  let kotak: Petak = { x: 0, y: 0, w, h };
  const buruk = (baris: number[], sisi: number) => {
    const s = baris.reduce((a, b) => a + b, 0);
    return Math.max((sisi * sisi * Math.max(...baris)) / (s * s), (s * s) / (sisi * sisi * Math.min(...baris)));
  };
  let i = 0;
  while (i < luas.length) {
    const sisi = Math.min(kotak.w, kotak.h);
    const baris = [luas[i]!];
    while (i + baris.length < luas.length && buruk([...baris, luas[i + baris.length]!], sisi) <= buruk(baris, sisi)) baris.push(luas[i + baris.length]!);
    const s = baris.reduce((a, b) => a + b, 0);
    const tebal = sisi > 0 ? s / sisi : 0;
    let geser = 0;
    for (const l of baris) {
      const p = tebal > 0 ? l / tebal : 0;
      hasil.push(kotak.w >= kotak.h ? { x: kotak.x, y: kotak.y + geser, w: tebal, h: p } : { x: kotak.x + geser, y: kotak.y, w: p, h: tebal });
      geser += p;
    }
    kotak = kotak.w >= kotak.h ? { ...kotak, x: kotak.x + tebal, w: kotak.w - tebal } : { ...kotak, y: kotak.y + tebal, h: kotak.h - tebal };
    i += baris.length;
  }
  return hasil;
}

export interface PetaPohonProps extends DasarGrafik {
  data: ButirPohon[];
  /** `kategori`: warna berbeda per butir (paling banyak 8); `tunggal`: satu warna, makin besar makin pekat. */
  warna?: 'tunggal' | 'kategori';
  onPilih?: (b: ButirPohon) => void;
}

/** Bagian dari keseluruhan untuk banyak butir, mis. anggaran per unit. Luas petak = nilai. */
export function PetaPohon({ data, warna = 'tunggal', onPilih, height = 260, format, loading, emptyLabel = 'Belum ada data', className, 'aria-label': label = 'Peta proporsi' }: PetaPohonProps) {
  const tip = useTip();
  const ref = React.useRef<HTMLUListElement>(null);
  const [lebar, setLebar] = React.useState(600);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const baca = () => el.clientWidth && setLebar(el.clientWidth);
    baca();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(baca);
    ro.observe(el);
    return () => ro.disconnect();
  }, [loading]);
  if (loading) return <Skeleton className={className} style={{ height, width: '100%' }} />;
  const urut = data.filter((d) => d.nilai > 0).sort((a, b) => b.nilai - a.nilai);
  if (!urut.length) return <Kosong className={className}>{emptyLabel}</Kosong>;
  const total = urut.reduce((a, d) => a + d.nilai, 0);
  const petak = susunPetak(urut.map((d) => d.nilai), lebar, height);
  const persen = (d: ButirPohon) => `${formatNumber((d.nilai / total) * 100, { maximumFractionDigits: 1 })}%`;
  return (
    <div className={cn('u-pohon-peta', className)} ref={tip.ref}>
      <ul ref={ref} style={{ height }} aria-label={label}>
        {urut.map((d, i) => {
          const p = petak[i]!;
          const isi = <Tip judul={d.label} baris={[{ label: 'Nilai', nilai: fmt(d.nilai, format) }, { label: 'Bagian', nilai: persen(d) }, ...(d.keterangan ? [{ label: d.keterangan }] : [])]} />;
          const c = d.warna ?? (warna === 'kategori' ? chartColor(i) : 'var(--u-primary)');
          const kuat = warna === 'kategori' || d.warna ? 22 : 10 + (d.nilai / urut[0]!.nilai) * 26;
          const Elemen = onPilih ? 'button' : 'div';
          return (
            <li key={d.label} style={{ left: `${(p.x / lebar) * 100}%`, top: p.y, width: `${(p.w / lebar) * 100}%`, height: p.h }}>
              <Elemen
                {...(onPilih ? { type: 'button' as const, onClick: () => onPilih(d) } : {})}
                className="u-pohon-petak"
                data-kecil={dataFlag(p.w < 72 || p.h < 44)}
                aria-label={onPilih ? `${d.label}: ${fmt(d.nilai, format)} (${persen(d)})` : undefined}
                style={{ '--petak': c, '--kuat': `${kuat.toFixed(0)}%` } as React.CSSProperties}
                onPointerEnter={(e: React.PointerEvent) => tip.show(e, isi)}
                onPointerLeave={tip.hide}
                onFocus={(e: React.FocusEvent) => tip.show(e, isi)}
                onBlur={tip.hide}
              >
                <span>{d.label}</span>
                <b>{fmt(d.nilai, format)}</b>
              </Elemen>
            </li>
          );
        })}
      </ul>
      {tip.el}
    </div>
  );
}

// ================================================================ BaganGantt
export interface TugasGantt {
  id: string;
  label: string;
  /** 'YYYY-MM-DD'. Mulai = selesai digambar sebagai tonggak. */
  mulai: string;
  selesai: string;
  /** 0–100. */
  progres?: number;
  grup?: string;
  nada?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  keterangan?: string;
}

export interface BaganGanttProps {
  tugas: TugasGantt[];
  skala?: 'pekan' | 'bulan';
  /** Garis hari ini 'YYYY-MM-DD'; null menyembunyikannya. */
  hariIni?: string | null;
  onPilih?: (t: TugasGantt) => void;
  className?: string;
  'aria-label'?: string;
}

/** Jadwal berbentuk batang waktu: tahapan kegiatan, tenggat, dan kemajuannya. Kolom nama tetap terlihat saat digulir. */
export function BaganGantt({ tugas, skala = 'bulan', hariIni, onPilih, className, 'aria-label': label = 'Jadwal kegiatan' }: BaganGanttProps) {
  // Tanggal hari ini dibaca setelah tampil supaya hasil render server dan peramban sama.
  const [kini, setKini] = React.useState<number | null>(hariIni ? keHari(hariIni) : null);
  React.useEffect(() => setKini(hariIni === null ? null : keHari(hariIni ?? new Date())), [hariIni]);
  if (!tugas.length) return <Kosong className={className}>Belum ada kegiatan</Kosong>;
  let a = Math.min(...tugas.map((t) => keHari(t.mulai)));
  let z = Math.max(...tugas.map((t) => keHari(t.selesai)));
  const kolom: Array<{ mulai: number; teks: string }> = [];
  if (skala === 'pekan') {
    a -= (new Date(a * HARI).getUTCDay() + 6) % 7;
    z += 6 - ((new Date(z * HARI).getUTCDay() + 6) % 7);
    for (let h = a; h <= z; h += 7) {
      const d = new Date(h * HARI);
      kolom.push({ mulai: h, teks: `${d.getUTCDate()} ${BULAN[d.getUTCMonth()]}` });
    }
  } else {
    const d0 = new Date(a * HARI);
    const d1 = new Date(z * HARI);
    a = Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth(), 1) / HARI;
    z = Date.UTC(d1.getUTCFullYear(), d1.getUTCMonth() + 1, 0) / HARI;
    for (let y = d0.getUTCFullYear(), m = d0.getUTCMonth(); Date.UTC(y, m, 1) / HARI <= z; m++) {
      const d = new Date(Date.UTC(y, m, 1));
      kolom.push({ mulai: d.getTime() / HARI, teks: `${BULAN[d.getUTCMonth()]}${d.getUTCMonth() === 0 || !kolom.length ? ` ${d.getUTCFullYear()}` : ''}` });
    }
  }
  const lebar = z - a + 1;
  const kiri = (h: number) => `${((h - a) / lebar) * 100}%`;
  const grup = [...new Set(tugas.map((t) => t.grup ?? ''))];
  const rentang = (t: TugasGantt) => {
    const akhir = formatDate(t.selesai, 'medium');
    if (t.mulai === t.selesai) return akhir;
    // Bulan dan tahun yang sama ditulis sekali: "10–28 Agu 2026", "31 Agu–18 Des 2026".
    const [tgl, bln, thn] = formatDate(t.mulai, 'medium').split(' ');
    const samaTahun = t.mulai.slice(0, 4) === t.selesai.slice(0, 4);
    return `${samaTahun && t.mulai.slice(0, 7) === t.selesai.slice(0, 7) ? tgl : samaTahun ? `${tgl} ${bln}` : `${tgl} ${bln} ${thn}`}–${akhir}`;
  };
  return (
    <div className={cn('u-gantt', className)} role="region" aria-label={label} tabIndex={0} style={{ '--kolom': kolom.length } as React.CSSProperties} data-skala={skala}>
      <div className="u-gantt-isi">
        <div className="u-gantt-kepala" aria-hidden>
          <span className="u-gantt-nama">Kegiatan</span>
          <span className="u-gantt-lajur">
            {kolom.map((k, i) => (
              <span key={k.mulai} style={{ left: kiri(k.mulai), width: `${(((kolom[i + 1]?.mulai ?? z + 1) - k.mulai) / lebar) * 100}%` }}>
                {k.teks}
              </span>
            ))}
          </span>
        </div>
        {kini != null && kini >= a && kini <= z && (
          <span className="u-gantt-kini" aria-hidden>
            <i style={{ left: kiri(kini + 0.5) }}>
              <span>Hari ini</span>
            </i>
          </span>
        )}
        {grup.map((g) => (
          <section key={g} aria-label={g || undefined}>
            {g && <h4 className="u-gantt-grup">{g}</h4>}
            <ul>
              {tugas
                .filter((t) => (t.grup ?? '') === g)
                .map((t) => {
                  const m = keHari(t.mulai);
                  const s = Math.max(m, keHari(t.selesai));
                  const tonggak = m === s;
                  const nama = (
                    <>
                      <span className="u-gantt-label">{t.label}</span>
                      <span className="u-gantt-ket">
                        {t.keterangan ?? rentang(t)}
                        {t.progres != null && `, ${Math.round(t.progres)}%`}
                      </span>
                    </>
                  );
                  return (
                    <li key={t.id} className="u-gantt-baris" data-nada={t.nada ?? 'primary'}>
                      {onPilih ? (
                        <button type="button" className="u-gantt-nama" onClick={() => onPilih(t)}>
                          {nama}
                        </button>
                      ) : (
                        <span className="u-gantt-nama">{nama}</span>
                      )}
                      <span className="u-gantt-lajur" aria-hidden>
                        {tonggak ? (
                          <span className="u-gantt-tonggak" style={{ left: kiri(m + 0.5) }} title={rentang(t)} />
                        ) : (
                          <span className="u-gantt-batang" style={{ left: kiri(m), width: `${((s - m + 1) / lebar) * 100}%` }} title={rentang(t)}>
                            {t.progres != null && <i style={{ width: `${Math.min(100, Math.max(0, t.progres))}%` }} />}
                          </span>
                        )}
                      </span>
                    </li>
                  );
                })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
