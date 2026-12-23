'use client';
import * as React from 'react';
import { CornerDownRight } from 'lucide-react';
import { cn, dataFlag } from '../lib/cn';
import { formatDate, formatRelative } from '../lib/format';
import { Badge, Button } from './actions';
import { Avatar } from './display';
import { Textarea } from './forms';

// ================================================================ Komentar
export interface ButirKomentar {
  id: string;
  nama: string;
  foto?: string | null;
  peran?: string;
  /** ISO 8601. */
  waktu: string;
  isi: React.ReactNode;
  disunting?: boolean;
  /** Tandai mis. "Selesai". */
  status?: string;
  balasan?: ButirKomentar[];
}

export interface KomentarProps {
  items: ButirKomentar[];
  /** Tanpa ini komentar hanya bisa dibaca. `induk` = id komentar yang dibalas. */
  onKirim?: (isi: string, induk: string | null) => void | Promise<void>;
  /** Aksi per komentar, mis. sunting dan hapus. */
  aksi?: (k: ButirKomentar) => React.ReactNode;
  /** `alir`: garis penghubung balasan; `kartu`: tiap utas berbingkai. */
  varian?: 'alir' | 'kartu';
  maks?: number;
  placeholder?: string;
  kosong?: React.ReactNode;
  className?: string;
}

function Penulis({ onKirim, label, placeholder, maks, onBatal, fokus }: { onKirim: (isi: string) => void | Promise<void>; label: string; placeholder?: string; maks: number; onBatal?: () => void; fokus?: boolean }) {
  const [isi, setIsi] = React.useState('');
  const [kirim, setKirim] = React.useState(false);
  const [galat, setGalat] = React.useState<string | null>(null);
  const ref = React.useRef<HTMLFormElement>(null);
  React.useEffect(() => {
    if (fokus) ref.current?.querySelector('textarea')?.focus();
  }, [fokus]);
  const jalan = async () => {
    if (!isi.trim() || kirim) return;
    setKirim(true);
    setGalat(null);
    try {
      await onKirim(isi.trim());
      setIsi('');
      onBatal?.();
    } catch (e) {
      // Tulisan tetap ada supaya tidak perlu mengetik ulang.
      setGalat(e instanceof Error && e.message ? e.message : 'Komentar gagal dikirim. Coba lagi.');
    } finally {
      setKirim(false);
    }
  };
  return (
    <form
      ref={ref}
      className="u-komentar-tulis"
      onSubmit={(e) => {
        e.preventDefault();
        void jalan();
      }}
    >
      <Textarea
        aria-label={label}
        placeholder={placeholder}
        rows={onBatal ? 2 : 3}
        maxLength={maks}
        value={isi}
        onChange={(e) => setIsi((e.target as HTMLTextAreaElement).value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing) {
            e.preventDefault();
            void jalan();
          }
          if (e.key === 'Escape' && onBatal && !isi) onBatal();
        }}
      />
      {galat && (
        <p className="u-field-error" role="alert">
          {galat}
        </p>
      )}
      <div className="u-komentar-kaki">
        {isi.length > maks * 0.8 && (
          <span>
            {isi.length} / {maks}
          </span>
        )}
        {onBatal && (
          <Button variant="ghost" size="sm" onClick={onBatal}>
            Batal
          </Button>
        )}
        <Button type="submit" size="sm" loading={kirim} disabled={!isi.trim()}>
          Kirim
        </Button>
      </div>
    </form>
  );
}

/** Percakapan pada suatu berkas atau pengajuan: komentar, balasan satu tingkat, dan kotak tulis. */
export function Komentar({ items, onKirim, aksi, varian = 'alir', maks = 2000, placeholder = 'Tulis komentar', kosong = 'Belum ada komentar', className }: KomentarProps) {
  const [balas, setBalas] = React.useState<string | null>(null);
  // Waktu relatif dihitung setelah tampil supaya hasil render server dan peramban sama.
  const [kini, setKini] = React.useState<Date | null>(null);
  React.useEffect(() => {
    setKini(new Date());
    const t = setInterval(() => setKini(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  const satu = (k: ButirKomentar, induk: string) => (
    <article className="u-komentar-butir" aria-label={`Komentar ${k.nama}`}>
      <Avatar name={k.nama} src={k.foto ?? undefined} size="sm" />
      <div className="u-komentar-badan">
        <header>
          <b>{k.nama}</b>
          {k.peran && <span>{k.peran}</span>}
          <time dateTime={k.waktu} title={formatDate(k.waktu, 'full')}>
            {kini ? formatRelative(k.waktu, kini) : formatDate(k.waktu)}
          </time>
          {k.disunting && <span>disunting</span>}
          {k.status && <Badge variant="success">{k.status}</Badge>}
        </header>
        <div className="u-komentar-isi">{k.isi}</div>
        {(onKirim || aksi) && (
          <div className="u-komentar-aksi">
            {onKirim && (
              <Button variant="ghost" size="xs" onClick={() => setBalas(balas === induk ? null : induk)} aria-expanded={balas === induk} aria-label={`Balas ${k.nama}`}>
                <CornerDownRight /> Balas
              </Button>
            )}
            {aksi?.(k)}
          </div>
        )}
      </div>
    </article>
  );
  return (
    <div className={cn('u-komentar', className)} data-varian={varian}>
      {items.length ? (
        <ol>
          {items.map((k) => (
            <li key={k.id}>
              {satu(k, k.id)}
              {(k.balasan?.length || balas === k.id) && (
                <ol>
                  {k.balasan?.map((b) => <li key={b.id}>{satu(b, k.id)}</li>)}
                  {balas === k.id && onKirim && (
                    <li>
                      <Penulis fokus maks={maks} label={`Balas ${k.nama}`} placeholder={`Balas ${k.nama}`} onKirim={(isi) => onKirim(isi, k.id)} onBatal={() => setBalas(null)} />
                    </li>
                  )}
                </ol>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="u-komentar-kosong">{kosong}</p>
      )}
      {onKirim && <Penulis maks={maks} label="Tulis komentar" placeholder={placeholder} onKirim={(isi) => onKirim(isi, null)} />}
    </div>
  );
}

// ================================================================ HitungMundur
export interface HitungMundurProps {
  /** ISO 8601. Tanpa zona waktu dianggap WITA (+08:00). */
  sampai: string;
  /** `kotak`: angka besar per satuan; `teks`: satu baris, mis. di dalam pemberitahuan. */
  varian?: 'kotak' | 'teks';
  /** Berubah menjadi peringatan bila sisa waktu kurang dari ini (menit). */
  peringatan?: number;
  onSelesai?: () => void;
  selesai?: React.ReactNode;
  label?: string;
  className?: string;
}

/** 'YYYY-MM-DDTHH:mm' tanpa zona waktu dibaca sebagai WITA; tanggal saja = akhir hari itu. */
export function bacaWita(t: string): number {
  const s = t.trim().replace(' ', 'T');
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return Date.parse(`${s}T23:59:59+08:00`);
  return Date.parse(/(Z|[+-]\d{2}:?\d{2})$/i.test(s) ? s : `${s}+08:00`);
}

/** Sisa waktu menuju tenggat, mis. penutupan KRS atau batas ujian. */
export function HitungMundur({ sampai, varian = 'kotak', peringatan = 60, onSelesai, selesai = 'Waktu sudah habis', label = 'Sisa waktu', className }: HitungMundurProps) {
  const target = bacaWita(sampai);
  const [sisa, setSisa] = React.useState<number | null>(null);
  const habis = React.useRef(onSelesai);
  habis.current = onSelesai;
  React.useEffect(() => {
    if (Number.isNaN(target)) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    let jalan = false;
    const detak = () => {
      const s = Math.max(0, target - Date.now());
      setSisa(s);
      if (s > 0) {
        jalan = true;
        // Selaras dengan pergantian detik sebenarnya, jadi tidak melompat dua detik.
        t = setTimeout(detak, (s % 1000) + 5);
      } else if (jalan) habis.current?.();
    };
    detak();
    return () => clearTimeout(t);
  }, [target]);
  const d = Math.floor((sisa ?? 0) / 1000);
  const bagian = [
    { n: Math.floor(d / 86400), s: 'hari' },
    { n: Math.floor((d % 86400) / 3600), s: 'jam' },
    { n: Math.floor((d % 3600) / 60), s: 'menit' },
    { n: d % 60, s: 'detik' },
  ];
  if (Number.isNaN(target)) return null;
  if (sisa === 0)
    return (
      <span className={cn('u-mundur-habis', className)} role="status">
        {selesai}
      </span>
    );
  const mendesak = sisa !== null && sisa < peringatan * 60_000;
  const tampil = varian === 'teks' ? bagian.slice(bagian.findIndex((b) => b.n > 0) < 0 ? 3 : bagian.findIndex((b) => b.n > 0)).slice(0, 2) : bagian;
  return (
    // role="timer" tidak dibacakan tiap detik oleh pembaca layar.
    <span className={cn('u-mundur', className)} role="timer" aria-label={label} data-varian={varian} data-mendesak={dataFlag(mendesak)}>
      {tampil.map((b) => (
        <span key={b.s}>
          <b>{sisa === null ? '–' : varian === 'kotak' ? String(b.n).padStart(2, '0') : b.n}</b> {b.s}
        </span>
      ))}
    </span>
  );
}
