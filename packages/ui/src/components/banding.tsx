'use client';
import * as React from 'react';
import { Check, ChevronRight, Minus } from 'lucide-react';
import { cn, dataFlag } from '../lib/cn';
import { Badge, VisuallyHidden } from './actions';
import { CopyButton } from './code';
import { Switch } from './forms';

// ================================================================ TabelBanding
export interface KolomBanding {
  id: string;
  judul: React.ReactNode;
  keterangan?: React.ReactNode;
  /** Beri penanda pada pilihan yang disarankan. */
  utama?: string;
  aksi?: React.ReactNode;
}
export interface BarisBanding {
  label: string;
  keterangan?: string;
  grup?: string;
  /** Nilai per id kolom. `true`/`false` menjadi tanda ada/tidak. */
  nilai: Record<string, React.ReactNode | boolean>;
}

export interface TabelBandingProps {
  kolom: KolomBanding[];
  baris: BarisBanding[];
  /** Sediakan sakelar "Hanya yang berbeda". */
  saringBeda?: boolean;
  className?: string;
  'aria-label': string;
}

/** Bandingkan 2–5 pilihan berdampingan, mis. jalur masuk atau jenis beasiswa. Kolom pertama tetap terlihat saat digulir. */
export function TabelBanding({ kolom, baris, saringBeda, className, 'aria-label': label }: TabelBandingProps) {
  const [beda, setBeda] = React.useState(false);
  const sama = (b: BarisBanding) => kolom.every((k) => Object.is(b.nilai[k.id], b.nilai[kolom[0]!.id]));
  const tampil = beda ? baris.filter((b) => !sama(b)) : baris;
  const grup = [...new Set(tampil.map((b) => b.grup ?? ''))];
  const isi = (v: React.ReactNode | boolean) =>
    v === true ? (
      <span className="u-banding-tanda" data-ada="">
        <Check aria-hidden />
        <VisuallyHidden>Ada</VisuallyHidden>
      </span>
    ) : v === false || v == null ? (
      <span className="u-banding-tanda">
        <Minus aria-hidden />
        <VisuallyHidden>Tidak ada</VisuallyHidden>
      </span>
    ) : (
      v
    );
  return (
    <div className={cn('u-banding', className)}>
      {saringBeda && (
        <label className="u-banding-saring">
          <Switch size="sm" checked={beda} onCheckedChange={setBeda} />
          Hanya yang berbeda
        </label>
      )}
      <div className="u-banding-gulir" tabIndex={0} role="region" aria-label={label}>
        <table>
          <caption className="u-sr-only">{label}</caption>
          <thead>
            <tr>
              <td />
              {kolom.map((k) => (
                <th key={k.id} scope="col" data-utama={dataFlag(!!k.utama)}>
                  {k.utama && <Badge variant="primary">{k.utama}</Badge>}
                  <span className="u-banding-judul">{k.judul}</span>
                  {k.keterangan && <span className="u-banding-ket">{k.keterangan}</span>}
                  {k.aksi}
                </th>
              ))}
            </tr>
          </thead>
          {grup.map((g) => (
            <tbody key={g}>
              {g && (
                <tr className="u-banding-grup">
                  <th scope="rowgroup" colSpan={kolom.length + 1}>
                    <span>{g}</span>
                  </th>
                </tr>
              )}
              {tampil
                .filter((b) => (b.grup ?? '') === g)
                .map((b) => (
                  <tr key={b.label}>
                    <th scope="row">
                      {b.label}
                      {b.keterangan && <span className="u-banding-ket">{b.keterangan}</span>}
                    </th>
                    {kolom.map((k) => (
                      <td key={k.id} data-utama={dataFlag(!!k.utama)}>
                        {isi(b.nilai[k.id])}
                      </td>
                    ))}
                  </tr>
                ))}
            </tbody>
          ))}
          {!tampil.length && (
            <tbody>
              <tr>
                <td colSpan={kolom.length + 1}>Semua sama</td>
              </tr>
            </tbody>
          )}
        </table>
      </div>
    </div>
  );
}

// ================================================================ BandingTeks
export interface PotonganBeda {
  jenis: 'sama' | 'tambah' | 'hapus';
  teks: string;
}

function urutanBersama(a: string[], b: string[]): PotonganBeda[] {
  // Awal dan akhir yang sama dipotong dulu; sisanya dibandingkan dengan LCS.
  let awal = 0;
  while (awal < a.length && awal < b.length && a[awal] === b[awal]) awal++;
  let akhir = 0;
  while (akhir < a.length - awal && akhir < b.length - awal && a[a.length - 1 - akhir] === b[b.length - 1 - akhir]) akhir++;
  const x = a.slice(awal, a.length - akhir);
  const y = b.slice(awal, b.length - akhir);
  const hasil: PotonganBeda[] = a.slice(0, awal).map((teks) => ({ jenis: 'sama', teks }));
  if (x.length * y.length > 4_000_000) {
    // Terlalu besar untuk tabel LCS: tampilkan sebagai ganti seluruhnya.
    hasil.push(...x.map((teks): PotonganBeda => ({ jenis: 'hapus', teks })), ...y.map((teks): PotonganBeda => ({ jenis: 'tambah', teks })));
  } else {
    const L = y.length + 1;
    const t = new Uint32Array((x.length + 1) * L);
    for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) t[i * L + j] = x[i] === y[j] ? t[(i + 1) * L + j + 1]! + 1 : Math.max(t[(i + 1) * L + j]!, t[i * L + j + 1]!);
    let i = 0;
    let j = 0;
    while (i < x.length || j < y.length) {
      if (i < x.length && j < y.length && x[i] === y[j]) {
        hasil.push({ jenis: 'sama', teks: x[i++]! });
        j++;
      } else if (i < x.length && (j >= y.length || t[(i + 1) * L + j]! >= t[i * L + j + 1]!)) hasil.push({ jenis: 'hapus', teks: x[i++]! });
      else hasil.push({ jenis: 'tambah', teks: y[j++]! });
    }
  }
  return [...hasil, ...a.slice(a.length - akhir).map((teks): PotonganBeda => ({ jenis: 'sama', teks }))];
}

/** Perbedaan dua teks per kata (`kata`) atau per baris (`baris`); potongan sejenis yang bersebelahan digabung. */
export function bandingkanTeks(lama: string, baru: string, satuan: 'kata' | 'baris' = 'kata'): PotonganBeda[] {
  const pecah = (s: string) => (satuan === 'baris' ? s.split('\n') : (s.match(/\s+|[\p{L}\p{N}]+|[^\s\p{L}\p{N}]/gu) ?? []));
  const p = urutanBersama(pecah(lama), pecah(baru));
  if (satuan === 'baris') return p;
  const hasil: PotonganBeda[] = [];
  for (const x of p) {
    const l = hasil.at(-1);
    if (l?.jenis === x.jenis) l.teks += x.teks;
    else hasil.push({ ...x });
  }
  return hasil;
}

export interface BandingTeksProps {
  lama: string;
  baru: string;
  /** `sebaris`: perubahan di dalam paragraf; `baris`: per baris bernomor; `dampingan`: lama dan baru bersebelahan. */
  varian?: 'sebaris' | 'baris' | 'dampingan';
  labelLama?: string;
  labelBaru?: string;
  /** Sembunyikan baris yang tidak berubah kecuali sekian baris di sekitar perubahan (varian `baris`). */
  konteks?: number;
  className?: string;
}

const Potongan = ({ p }: { p: PotonganBeda }) =>
  p.jenis === 'tambah' ? (
    <ins>
      <VisuallyHidden>[ditambah] </VisuallyHidden>
      {p.teks}
    </ins>
  ) : p.jenis === 'hapus' ? (
    <del>
      <VisuallyHidden>[dihapus] </VisuallyHidden>
      {p.teks}
    </del>
  ) : (
    <>{p.teks}</>
  );

/** Perubahan antara dua versi teks, mis. revisi pasal aturan atau isi surat. */
export function BandingTeks({ lama, baru, varian = 'sebaris', labelLama = 'Sebelum', labelBaru = 'Sesudah', konteks, className }: BandingTeksProps) {
  const kata = React.useMemo(() => (varian === 'baris' ? [] : bandingkanTeks(lama, baru)), [lama, baru, varian]);
  const barisBeda = React.useMemo(() => (varian === 'baris' ? bandingkanTeks(lama, baru, 'baris') : []), [lama, baru, varian]);
  if (lama === baru) return <p className={cn('u-beda-sama', className)}>Tidak ada perubahan</p>;
  if (varian === 'sebaris')
    return (
      <div className={cn('u-beda', className)} data-varian="sebaris">
        {kata.map((p, i) => (
          <Potongan key={i} p={p} />
        ))}
      </div>
    );
  if (varian === 'dampingan')
    return (
      <div className={cn('u-beda-bingkai', className)}>
        <div className="u-beda-dampingan">
          {([['hapus', labelLama], ['tambah', labelBaru]] as const).map(([jenis, judul]) => (
            <section key={jenis} aria-label={judul}>
              <h4>{judul}</h4>
              <div className="u-beda">
                {kata.map((p, i) => (p.jenis === 'sama' || p.jenis === jenis ? <Potongan key={i} p={p} /> : null))}
              </div>
            </section>
          ))}
        </div>
      </div>
    );
  let l = 0;
  let b = 0;
  const baris = barisBeda.map((p) => ({ ...p, l: p.jenis === 'tambah' ? null : ++l, b: p.jenis === 'hapus' ? null : ++b }));
  const dekat = (i: number) => konteks === undefined || baris.slice(Math.max(0, i - konteks), i + konteks + 1).some((x) => x.jenis !== 'sama');
  return (
    <div className={cn('u-beda-baris', className)} tabIndex={0} role="region" aria-label={`Perubahan dari ${labelLama} ke ${labelBaru}`}>
      <table>
        <tbody>
          {baris.map((p, i) =>
            dekat(i) ? (
              <tr key={i} data-jenis={p.jenis}>
                <td className="u-beda-no">{p.l}</td>
                <td className="u-beda-no">{p.b}</td>
                <td>
                  <Potongan p={{ ...p, teks: p.teks || '\u00a0' }} />
                </td>
              </tr>
            ) : i === 0 || dekat(i - 1) ? (
              <tr key={i} data-jenis="lewat">
                <td colSpan={3}>Baris tanpa perubahan disembunyikan</td>
              </tr>
            ) : null,
          )}
        </tbody>
      </table>
    </div>
  );
}

// ================================================================ PenampilJson
export interface PenampilJsonProps {
  data: unknown;
  /** Kedalaman yang terbuka saat pertama tampil. */
  buka?: number;
  tinggiMaks?: number;
  salin?: boolean;
  className?: string;
}

const tipeJson = (v: unknown) => (v === null ? 'null' : Array.isArray(v) ? 'daftar' : typeof v);

function SimpulJson({ nama, v, dalam, buka }: { nama?: string; v: unknown; dalam: number; buka: number }) {
  const [terbuka, setTerbuka] = React.useState(dalam < buka);
  // Daftar panjang ditampilkan bertahap supaya jawaban API besar tidak membekukan halaman.
  const [batas, setBatas] = React.useState(100);
  const kunci = nama !== undefined && <span className="u-json-kunci">{nama}</span>;
  if (v === null || typeof v !== 'object')
    return (
      <div className="u-json-baris">
        {kunci}
        <span className="u-json-nilai" data-tipe={tipeJson(v)}>
          {typeof v === 'string' ? `"${v}"` : String(v)}
        </span>
      </div>
    );
  const daftar = Array.isArray(v);
  const isi = Object.entries(v);
  const ringkas = daftar ? `${isi.length} butir` : `${isi.length} isian`;
  if (!isi.length)
    return (
      <div className="u-json-baris">
        {kunci}
        <span className="u-json-nilai" data-tipe="null">
          {daftar ? '[]' : '{}'}
        </span>
      </div>
    );
  return (
    <details open={terbuka} onToggle={(e) => e.target === e.currentTarget && setTerbuka(e.currentTarget.open)}>
      <summary className="u-json-baris">
        <ChevronRight aria-hidden />
        {kunci}
        <span className="u-json-ringkas">{ringkas}</span>
      </summary>
      {terbuka && (
        <div className="u-json-anak">
          {isi.slice(0, batas).map(([k, x]) => (
            <SimpulJson key={k} nama={k} v={x} dalam={dalam + 1} buka={buka} />
          ))}
          {isi.length > batas && (
            <button type="button" className="u-json-lagi" onClick={() => setBatas(batas + 200)}>
              Tampilkan {Math.min(200, isi.length - batas)} lagi dari {isi.length - batas}
            </button>
          )}
        </div>
      )}
    </details>
  );
}

/** Lihat jawaban API atau data mentah sebagai pohon yang bisa dilipat. */
export function PenampilJson({ data, buka = 2, tinggiMaks = 420, salin = true, className }: PenampilJsonProps) {
  return (
    <div className={cn('u-json', className)}>
      {salin && <CopyButton text={JSON.stringify(data, null, 2) ?? ''} className="u-json-salin" label="Salin JSON" />}
      <div className="u-json-isi" style={{ maxHeight: tinggiMaks }} tabIndex={0} role="region" aria-label="Data JSON">
        <SimpulJson v={data} dalam={0} buka={buka} />
      </div>
    </div>
  );
}
