'use client';
import * as React from 'react';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import { cn, dataFlag } from '../lib/cn';
import { gerakRingkas } from '../lib/seret';
import { useWadahPortal } from '../lib/wadah-portal';
import { Button, VisuallyHidden } from './actions';

// ================================================================ Karosel
export interface KaroselProps {
  /** Satu elemen per slide. */
  children: React.ReactNode;
  /**
   * `penuh`: satu slide selebar wadah; `intip`: slide berikutnya terlihat sebagian; `kartu`: beberapa kartu sejajar,
   * jumlahnya mengikuti lebar wadah.
   */
  varian?: 'penuh' | 'intip' | 'kartu';
  /** Lebar kartu (px) untuk varian `kartu`. */
  lebarKartu?: number;
  /** Letak tombol: `kaki` (bawaan) atau `sisi` (di atas gambar, untuk `penuh`). */
  kontrol?: 'kaki' | 'sisi';
  className?: string;
  'aria-label': string;
}

/** Karosel dari gulir bawaan peramban + scroll snap. Tidak berputar sendiri. */
export function Karosel({ children, varian = 'penuh', lebarKartu = 280, kontrol = 'kaki', className, 'aria-label': label }: KaroselProps) {
  const slides = React.Children.toArray(children);
  const n = slides.length;
  const jalur = React.useRef<HTMLDivElement>(null);
  const mundurRef = React.useRef<HTMLButtonElement>(null);
  const majuRef = React.useRef<HTMLButtonElement>(null);
  const [aktif, setAktif] = React.useState(0);
  const [ujung, setUjung] = React.useState({ awal: true, akhir: n < 2 });
  const [umum, setUmum] = React.useState('');
  const siap = React.useRef(false);

  React.useEffect(() => {
    const el = jalur.current;
    if (!el) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const baca = () => {
      const maks = el.scrollWidth - el.clientWidth;
      const x = Math.abs(el.scrollLeft);
      const awal = x <= 2;
      const akhir = x >= maks - 2;
      setUjung((u) => (u.awal === awal && u.akhir === akhir ? u : { awal, akhir }));
      const anak = Array.from(el.children) as HTMLElement[];
      const dasar = anak[0]?.offsetLeft ?? 0;
      let i = 0;
      anak.forEach((a, j) => {
        if (Math.abs(a.offsetLeft - dasar) <= x + 4) i = j;
      });
      setAktif(akhir && maks > 2 && varian === 'penuh' ? n - 1 : i);
      return i;
    };
    const gulir = () => {
      const i = baca();
      clearTimeout(t);
      t = setTimeout(() => siap.current && setUmum(`Slide ${i + 1} dari ${n}`), 250);
      siap.current = true;
    };
    baca();
    el.addEventListener('scroll', gulir, { passive: true });
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(baca);
    ro?.observe(el);
    return () => {
      clearTimeout(t);
      el.removeEventListener('scroll', gulir);
      ro?.disconnect();
    };
  }, [n, varian]);

  // Tombol yang menjadi nonaktif kehilangan fokus: pindahkan ke tombol pasangannya.
  const fokusTombol = React.useRef<'mundur' | 'maju' | null>(null);
  React.useEffect(() => {
    if (fokusTombol.current === 'maju' && ujung.akhir) mundurRef.current?.focus();
    if (fokusTombol.current === 'mundur' && ujung.awal) majuRef.current?.focus();
  }, [ujung]);

  const ke = (i: number) => {
    const el = jalur.current;
    const s = el?.children[Math.max(0, Math.min(n - 1, i))] as HTMLElement | undefined;
    if (!el || !s) return;
    el.scrollTo({ left: s.offsetLeft - (el.children[0] as HTMLElement).offsetLeft, behavior: gerakRingkas() ? 'auto' : 'smooth' });
  };
  if (!n) return null;
  const tombol = (arah: 'mundur' | 'maju') => (
    <Button
      ref={(arah === 'mundur' ? mundurRef : majuRef) as React.Ref<HTMLButtonElement>}
      variant="outline"
      size="sm"
      iconOnly
      className="u-karosel-panah"
      data-arah={arah}
      aria-label={arah === 'mundur' ? 'Slide sebelumnya' : 'Slide berikutnya'}
      disabled={arah === 'mundur' ? ujung.awal : ujung.akhir}
      onFocus={() => (fokusTombol.current = arah)}
      onBlur={(e) => !e.currentTarget.disabled && (fokusTombol.current = null)}
      onClick={() => ke(aktif + (arah === 'maju' ? 1 : -1))}
    >
      {arah === 'mundur' ? <ChevronLeft /> : <ChevronRight />}
    </Button>
  );
  return (
    <section className={cn('u-karosel', className)} data-varian={varian} data-kontrol={kontrol} aria-roledescription="karosel" aria-label={label} style={{ '--kartu': `${lebarKartu}px` } as React.CSSProperties}>
      <div ref={jalur} className="u-karosel-jalur" tabIndex={0} role="group" aria-label="Slide">
        {slides.map((s, i) => (
          <div key={i} className="u-karosel-slide" role="group" aria-roledescription="slide" aria-label={`${i + 1} dari ${n}`}>
            {s}
          </div>
        ))}
      </div>
      {n > 1 && !(ujung.awal && ujung.akhir) && (
        <div className="u-karosel-kontrol">
          {tombol('mundur')}
          {n <= 12 && varian !== 'kartu' ? (
            <div className="u-karosel-titik" role="group" aria-label="Pilih slide">
              {slides.map((_, i) => (
                <button key={i} type="button" aria-label={`Ke slide ${i + 1}`} aria-current={i === aktif ? 'true' : undefined} onClick={() => ke(i)} />
              ))}
            </div>
          ) : (
            <span className="u-karosel-angka">
              {aktif + 1} / {n}
            </span>
          )}
          {tombol('maju')}
        </div>
      )}
      <VisuallyHidden role="status">{umum}</VisuallyHidden>
    </section>
  );
}

// ================================================================ PenampilGambar
export interface GambarPenampil {
  src: string;
  /** Versi kecil untuk kisi. */
  kecil?: string;
  alt: string;
  keterangan?: React.ReactNode;
}

export interface PenampilGambarProps {
  gambar: GambarPenampil[];
  /** `kisi`: petak sama besar; `mosaik`: gambar pertama besar; `pita`: satu baris yang bisa digeser. */
  varian?: 'kisi' | 'mosaik' | 'pita';
  /** Jumlah petak yang tampil; sisanya menjadi "+n" di petak terakhir. */
  maks?: number;
  className?: string;
}

/** Galeri foto yang bisa diperbesar: panah kiri/kanan berpindah, tombol perbesar, geser untuk melihat bagian gambar. */
export function PenampilGambar({ gambar, varian = 'kisi', maks = 8, className }: PenampilGambarProps) {
  const [buka, setBuka] = React.useState<number | null>(null);
  const [besar, setBesar] = React.useState(false);
  const wadah = useWadahPortal();
  const terakhir = React.useRef(0);
  if (buka !== null) terakhir.current = buka;
  const n = gambar.length;
  if (!n) return null;
  const tampil = gambar.slice(0, maks);
  const g = gambar[Math.min(terakhir.current, n - 1)]!;
  const ke = (i: number) => {
    setBesar(false);
    setBuka((i + n) % n);
  };
  return (
    <>
      <ul className={cn('u-foto', className)} data-varian={varian}>
        {tampil.map((f, i) => {
          const sisa = i === tampil.length - 1 ? n - tampil.length : 0;
          return (
            <li key={i}>
              <button type="button" onClick={() => ke(i)} aria-label={sisa ? `Lihat ${sisa} foto lainnya` : `Perbesar: ${f.alt}`}>
                <img src={f.kecil ?? f.src} alt={f.alt} loading="lazy" decoding="async" />
                {sisa > 0 && <span className="u-foto-sisa">+{sisa}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <BaseDialog.Root open={buka !== null} onOpenChange={(o) => !o && (setBuka(null), setBesar(false))}>
        <BaseDialog.Portal container={wadah}>
          <BaseDialog.Backdrop className="u-foto-latar" />
          <BaseDialog.Popup
            className="u-foto-penampil"
            onKeyDown={(e) => {
              if (n < 2 || besar) return;
              if (e.key === 'ArrowRight') ke(terakhir.current + 1);
              if (e.key === 'ArrowLeft') ke(terakhir.current - 1);
            }}
          >
            <header className="u-foto-kepala">
              <BaseDialog.Title className="u-foto-judul">{g.keterangan ?? g.alt}</BaseDialog.Title>
              {n > 1 && (
                <span className="u-foto-angka" role="status">
                  {terakhir.current + 1} / {n}
                </span>
              )}
              <button type="button" className="u-foto-tombol" onClick={() => setBesar(!besar)} aria-label={besar ? 'Pas di layar' : 'Ukuran asli'} aria-pressed={besar}>
                {besar ? <ZoomOut /> : <ZoomIn />}
              </button>
              <BaseDialog.Close className="u-foto-tombol" aria-label="Tutup">
                <X />
              </BaseDialog.Close>
            </header>
            <div className="u-foto-bidang" data-besar={dataFlag(besar)} tabIndex={besar ? 0 : undefined}>
              <img key={g.src} src={g.src} alt={g.alt} />
            </div>
            {n > 1 && !besar && (
              <>
                <button type="button" className="u-foto-tombol" data-sisi="kiri" onClick={() => ke(terakhir.current - 1)} aria-label="Foto sebelumnya">
                  <ChevronLeft />
                </button>
                <button type="button" className="u-foto-tombol" data-sisi="kanan" onClick={() => ke(terakhir.current + 1)} aria-label="Foto berikutnya">
                  <ChevronRight />
                </button>
              </>
            )}
          </BaseDialog.Popup>
        </BaseDialog.Portal>
      </BaseDialog.Root>
    </>
  );
}
