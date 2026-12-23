'use client';
import * as React from 'react';
import { Check, Circle, Eraser, Eye, EyeOff, Minus, Plus, Undo2 } from 'lucide-react';
import { cn, dataFlag } from '../lib/cn';
import { Button, VisuallyHidden } from './actions';
import { Input, InputGroup, type InputProps } from './forms';

// ================================================================ IsianSandi
export interface AturanSandi {
  label: string;
  uji: (sandi: string) => boolean;
}

/** Aturan bawaan: panjang lebih penting daripada campuran simbol. */
export const ATURAN_SANDI: AturanSandi[] = [
  { label: 'Paling sedikit 10 karakter', uji: (s) => s.length >= 10 },
  { label: 'Ada huruf', uji: (s) => /\p{L}/u.test(s) },
  { label: 'Ada angka', uji: (s) => /\d/.test(s) },
];

export interface IsianSandiProps extends Omit<InputProps, 'type' | 'value' | 'onChange' | 'onValueChange' | 'defaultValue' | 'className'> {
  className?: string;
  value: string;
  onValueChange: (v: string) => void;
  /** `baru` untuk membuat kata sandi (peramban menawarkan sandi kuat), `masuk` untuk halaman masuk. */
  jenis?: 'masuk' | 'baru';
  /** Daftar aturan yang dicentang selama mengetik. Untuk `baru` bawaannya `ATURAN_SANDI`; `[]` menyembunyikan. */
  aturan?: AturanSandi[];
}

/** Isian kata sandi dengan tombol lihat, peringatan Caps Lock, dan aturan yang tercentang selama mengetik. */
export function IsianSandi({ value, onValueChange, jenis = 'masuk', aturan = jenis === 'baru' ? ATURAN_SANDI : [], size, className, disabled, ...props }: IsianSandiProps) {
  const [lihat, setLihat] = React.useState(false);
  const [caps, setCaps] = React.useState(false);
  const id = React.useId();
  const cekCaps = (e: React.KeyboardEvent) => setCaps(e.getModifierState?.('CapsLock') ?? false);
  return (
    <div className={cn('u-sandi', className)}>
      <InputGroup
        size={size}
        end={
          <Button variant="ghost" size="xs" iconOnly aria-label={lihat ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'} aria-pressed={lihat} disabled={disabled} onClick={() => setLihat(!lihat)}>
            {lihat ? <EyeOff /> : <Eye />}
          </Button>
        }
      >
        <Input
          size={size}
          type={lihat ? 'text' : 'password'}
          autoComplete={jenis === 'baru' ? 'new-password' : 'current-password'}
          autoCapitalize="none"
          spellCheck={false}
          disabled={disabled}
          {...props}
          {...(aturan.length ? { 'aria-describedby': cn(props['aria-describedby'], id) } : {})}
          value={value}
          onChange={(e) => onValueChange((e.target as HTMLInputElement).value)}
          onKeyDown={cekCaps}
          onKeyUp={cekCaps}
          onBlur={(e) => {
            setCaps(false);
            props.onBlur?.(e);
          }}
        />
      </InputGroup>
      <p className="u-sandi-caps" role="status">
        {caps && 'Caps Lock menyala'}
      </p>
      {aturan.length > 0 && (
        <ul className="u-sandi-aturan" id={id}>
          {aturan.map((a) => {
            const ok = a.uji(value);
            return (
              <li key={a.label} data-ok={dataFlag(ok)}>
                {ok ? <Check aria-hidden /> : <Circle aria-hidden />}
                {a.label}
                <VisuallyHidden>{ok ? ' (terpenuhi)' : ' (belum)'}</VisuallyHidden>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// ================================================================ IsianPola
/** Pola siap pakai. `0` = angka, `A` = huruf, `*` = huruf atau angka; karakter lain ditulis otomatis. */
export const POLA_ISIAN = {
  nik: '0000 0000 0000 0000',
  npwp: '00.000.000.0-000.000',
  nidn: '0000000000',
  nuptk: '0000 0000 0000 0000',
  telepon: '0000-0000-00000',
  kodePos: '00000',
} as const;
export type NamaPolaIsian = keyof typeof POLA_ISIAN;

const cocokPola = (p: string, c: string) => (p === '0' ? /\d/.test(c) : p === 'A' ? /[a-z]/i.test(c) : p === '*' ? /[a-z0-9]/i.test(c) : false);
const slotPola = (p: string) => p === '0' || p === 'A' || p === '*';

/** Ambil karakter yang sah saja dari ketikan atau tempelan. */
export function bersihkanPola(teks: string, pola: string): string {
  const slot = [...pola].filter(slotPola);
  let hasil = '';
  for (const c of teks) {
    const s = slot[hasil.length];
    if (s === undefined) break;
    if (cocokPola(s, c)) hasil += s === 'A' ? c.toUpperCase() : c;
  }
  return hasil;
}

/** Susun nilai polos menjadi tampilan berpola, mis. NPWP. */
export function tampilkanPola(nilai: string, pola: string): string {
  let hasil = '';
  let i = 0;
  for (const p of pola) {
    if (i >= nilai.length) break;
    hasil += slotPola(p) ? nilai[i++] : p;
  }
  return hasil;
}

export interface IsianPolaProps extends Omit<InputProps, 'value' | 'onChange' | 'onValueChange' | 'defaultValue' | 'maxLength' | 'className'> {
  className?: string;
  /** Nama pola siap pakai atau pola sendiri, mis. "AA 0000 AA". */
  pola: NamaPolaIsian | (string & {});
  /** Nilai polos tanpa pemisah. */
  value: string;
  onValueChange: (nilai: string, lengkap: boolean) => void;
}

/** Isian dengan pemisah otomatis (NIK, NPWP, telepon). Nilai yang dikirim tetap polos tanpa pemisah. */
export function IsianPola({ pola, value, onValueChange, ...props }: IsianPolaProps) {
  const p: string = Object.hasOwn(POLA_ISIAN, pola) ? POLA_ISIAN[pola as NamaPolaIsian] : pola;
  const ref = React.useRef<HTMLInputElement>(null);
  const kursor = React.useRef<number | null>(null);
  const penuh = [...p].filter(slotPola).length;
  const tampil = tampilkanPola(value, p);
  // Kursor dipulihkan menurut jumlah karakter isi di kirinya, jadi menyunting di tengah tidak melompat ke akhir.
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (kursor.current === null || !el) return;
    let sisa = kursor.current;
    let pos = 0;
    while (pos < tampil.length && sisa > 0) if (slotPola(p[pos++]!)) sisa--;
    kursor.current = null;
    if (document.activeElement === el) el.setSelectionRange(pos, pos);
  });
  return (
    <Input
      ref={ref}
      inputMode={/[A*]/.test(p) ? 'text' : 'numeric'}
      autoComplete="off"
      placeholder={p.replace(/[0A*]/g, '_')}
      {...props}
      className={cn('u-isian-pola', props.className)}
      value={tampil}
      onChange={(e) => {
        const el = e.target as HTMLInputElement;
        const baru = bersihkanPola(el.value, p);
        kursor.current = bersihkanPola(el.value.slice(0, el.selectionStart ?? el.value.length), p).length;
        onValueChange(baru, baru.length === penuh);
      }}
      onKeyDown={(e) => {
        props.onKeyDown?.(e);
        // Backspace tepat setelah pemisah menghapus karakter isi di depannya.
        const el = e.currentTarget as HTMLInputElement;
        const s = el.selectionStart ?? 0;
        if (e.key !== 'Backspace' || s === 0 || s !== el.selectionEnd || slotPola(p[s - 1] ?? '0')) return;
        e.preventDefault();
        const n = [...p.slice(0, s)].filter(slotPola).length;
        if (n === 0) return;
        kursor.current = n - 1;
        const baru = bersihkanPola(value.slice(0, n - 1) + value.slice(n), p);
        onValueChange(baru, baru.length === penuh);
      }}
    />
  );
}

// ================================================================ TandaTangan
type Goresan = Array<[number, number]>;

export interface TandaTanganProps {
  /** Dipanggil tiap goresan selesai: PNG berlatar transparan, atau null bila dikosongkan. */
  onUbah: (png: Blob | null) => void;
  tinggi?: number;
  /** Warna tinta pada berkas hasil. Bawaan hitam supaya jelas di atas kertas. */
  tinta?: string;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
}

function lukis(ctx: CanvasRenderingContext2D, goresan: Goresan[], warna: string, skala: number, dx = 0, dy = 0) {
  ctx.lineWidth = 2.25 * skala;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = warna;
  ctx.fillStyle = warna;
  for (const g of goresan) {
    const t = g.map(([x, y]) => [(x - dx) * skala, (y - dy) * skala] as const);
    ctx.beginPath();
    if (t.length < 2) {
      ctx.arc(t[0]![0], t[0]![1], 1.5 * skala, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.moveTo(t[0]![0], t[0]![1]);
    for (let i = 1; i < t.length - 1; i++) ctx.quadraticCurveTo(t[i]![0], t[i]![1], (t[i]![0] + t[i + 1]![0]) / 2, (t[i]![1] + t[i + 1]![1]) / 2);
    ctx.lineTo(t.at(-1)![0], t.at(-1)![1]);
    ctx.stroke();
  }
}

/**
 * Bidang tanda tangan (jari, pena, tetikus). Hasil dipotong pas goresan. Karena menggambar tidak bisa dilakukan dengan
 * papan ketik, sediakan juga pilihan unggah berkas di formulir yang sama.
 */
export function TandaTangan({ onUbah, tinggi = 180, tinta = '#111827', disabled, className, 'aria-label': label = 'Bidang tanda tangan' }: TandaTanganProps) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const [goresan, setGoresan] = React.useState<Goresan[]>([]);
  const kini = React.useRef<Goresan | null>(null);
  const gambar = React.useCallback(() => {
    const c = ref.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const s = window.devicePixelRatio || 1;
    c.width = Math.round(c.clientWidth * s);
    c.height = Math.round(c.clientHeight * s);
    lukis(ctx, kini.current ? [...goresan, kini.current] : goresan, getComputedStyle(c).color, s);
  }, [goresan]);
  React.useEffect(() => {
    gambar();
    const c = ref.current;
    if (!c || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(gambar);
    ro.observe(c);
    return () => ro.disconnect();
  }, [gambar]);

  const kirim = (g: Goresan[]) => {
    setGoresan(g);
    if (!g.length) return onUbah(null);
    const xs = g.flat().map((t) => t[0]);
    const ys = g.flat().map((t) => t[1]);
    const x0 = Math.min(...xs) - 6;
    const y0 = Math.min(...ys) - 6;
    const c = document.createElement('canvas');
    c.width = Math.ceil((Math.max(...xs) + 6 - x0) * 3);
    c.height = Math.ceil((Math.max(...ys) + 6 - y0) * 3);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    lukis(ctx, g, tinta, 3, x0, y0);
    c.toBlob((b) => onUbah(b), 'image/png');
  };
  const titik = (e: { clientX: number; clientY: number }): [number, number] => {
    const r = ref.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const selesai = () => {
    const g = kini.current;
    kini.current = null;
    if (g) kirim([...goresan, g]);
  };
  return (
    <div className={cn('u-ttd', className)} data-disabled={dataFlag(disabled)}>
      <div className="u-ttd-bidang" style={{ height: tinggi }}>
        <canvas
          ref={ref}
          role="img"
          aria-label={`${label}, ${goresan.length ? 'sudah diisi' : 'kosong'}`}
          onPointerDown={(e) => {
            if (disabled || e.button !== 0 || kini.current) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            kini.current = [titik(e)];
            gambar();
          }}
          onPointerMove={(e) => {
            if (!kini.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
            const n = e.nativeEvent;
            const semua = n.getCoalescedEvents?.() ?? [];
            kini.current.push(...(semua.length ? semua : [n]).map(titik));
            gambar();
          }}
          onPointerUp={selesai}
          onPointerCancel={selesai}
        />
        {!goresan.length && <span className="u-ttd-petunjuk">Tanda tangan di sini</span>}
      </div>
      <div className="u-ttd-aksi">
        <Button variant="ghost" size="sm" disabled={disabled || !goresan.length} onClick={() => kirim(goresan.slice(0, -1))}>
          <Undo2 /> Urungkan
        </Button>
        <Button variant="ghost" size="sm" disabled={disabled || !goresan.length} onClick={() => kirim([])}>
          <Eraser /> Hapus
        </Button>
      </div>
    </div>
  );
}

// ================================================================ PotongGambar
export interface AreaPotong {
  /** Pecahan 0–1 dari gambar asli. */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PotongGambarProps {
  /** URL gambar atau `URL.createObjectURL(berkas)`. */
  src: string;
  /** Perbandingan lebar/tinggi hasil, mis. 1, 3/4, 16/9. */
  rasio?: number;
  bentuk?: 'persegi' | 'bulat';
  onUbah: (area: AreaPotong) => void;
  maksPerbesar?: number;
  className?: string;
}

/** Atur bagian gambar yang dipakai: geser gambar, perbesar dengan penggeser. Lanjutkan dengan `hasilPotong` untuk berkasnya. */
export function PotongGambar({ src, rasio = 1, bentuk = 'persegi', onUbah, maksPerbesar = 4, className }: PotongGambarProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [asli, setAsli] = React.useState<number | null>(null);
  const [skala, setSkala] = React.useState(1);
  const [pusat, setPusat] = React.useState({ x: 0.5, y: 0.5 });
  const [galat, setGalat] = React.useState(false);
  const idKet = React.useId();
  const kirim = React.useRef(onUbah);
  kirim.current = onUbah;
  React.useEffect(() => {
    setAsli(null);
    setGalat(false);
    setSkala(1);
    setPusat({ x: 0.5, y: 0.5 });
  }, [src]);
  // Bagian gambar yang tampil, sebagai pecahan gambar.
  const w = asli ? Math.min(1, rasio / asli) / skala : 1;
  const h = asli ? Math.min(1, asli / rasio) / skala : 1;
  const jepit = (v: number, s: number) => Math.min(1 - s / 2, Math.max(s / 2, v));
  const x = jepit(pusat.x, w);
  const y = jepit(pusat.y, h);
  React.useEffect(() => {
    if (asli) kirim.current({ x: x - w / 2, y: y - h / 2, w, h });
  }, [asli, x, y, w, h]);
  const geser = (dx: number, dy: number) => setPusat({ x: jepit(x + dx, w), y: jepit(y + dy, h) });
  const zum = (s: number) => setSkala(Math.min(maksPerbesar, Math.max(1, Math.round(s * 100) / 100)));
  return (
    <div className={cn('u-potong', className)}>
      <div
        ref={ref}
        className="u-potong-bingkai"
        data-bentuk={bentuk}
        style={{ aspectRatio: rasio }}
        tabIndex={0}
        role="group"
        aria-label="Atur bagian gambar"
        aria-describedby={idKet}
        onPointerDown={(e) => e.button === 0 && e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (!asli || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const r = e.currentTarget.getBoundingClientRect();
          geser((-e.movementX / r.width) * w, (-e.movementY / r.height) * h);
        }}
        onKeyDown={(e) => {
          const g = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[e.key];
          if (g) (e.preventDefault(), geser(g[0]! * w, g[1]! * h));
          else if (e.key === '+' || e.key === '=') zum(skala + 0.1);
          else if (e.key === '-') zum(skala - 0.1);
        }}
      >
        {galat ? (
          <p role="alert">Gambar tidak bisa dibuka</p>
        ) : (
          <img
            src={src}
            alt=""
            draggable={false}
            onLoad={(e) => setAsli(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight || 1)}
            onError={() => setGalat(true)}
            style={asli ? { width: `${100 / w}%`, height: `${100 / h}%`, left: `${(-(x - w / 2) / w) * 100}%`, top: `${(-(y - h / 2) / h) * 100}%` } : { opacity: 0 }}
          />
        )}
      </div>
      <VisuallyHidden id={idKet}>Tekan panah untuk menggeser, plus atau minus untuk mengubah ukuran.</VisuallyHidden>
      <div className="u-potong-zum">
        <Button variant="ghost" size="sm" iconOnly aria-label="Perkecil" disabled={skala <= 1} onClick={() => zum(skala - 0.25)}>
          <Minus />
        </Button>
        <input type="range" min={1} max={maksPerbesar} step={0.01} value={skala} onChange={(e) => zum(Number(e.target.value))} aria-label="Perbesar gambar" aria-valuetext={`${Math.round(skala * 100)}%`} />
        <Button variant="ghost" size="sm" iconOnly aria-label="Perbesar" disabled={skala >= maksPerbesar} onClick={() => zum(skala + 0.25)}>
          <Plus />
        </Button>
      </div>
    </div>
  );
}

/** Buat berkas dari area `PotongGambar`. Gambar dari domain lain perlu izin CORS. */
export async function hasilPotong(src: string, area: AreaPotong, opsi: { lebar?: number; tipe?: 'image/jpeg' | 'image/png' | 'image/webp'; mutu?: number } = {}): Promise<Blob> {
  const { lebar = 800, tipe = 'image/jpeg', mutu = 0.9 } = opsi;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = src;
  await img.decode();
  const sw = area.w * img.naturalWidth;
  const sh = area.h * img.naturalHeight;
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.min(lebar, Math.round(sw)));
  c.height = Math.max(1, Math.round((c.width * sh) / sw));
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Peramban tidak mendukung pemotongan gambar.');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, area.x * img.naturalWidth, area.y * img.naturalHeight, sw, sh, 0, 0, c.width, c.height);
  return new Promise((ok, gagal) => c.toBlob((b) => (b ? ok(b) : gagal(new Error('Gambar gagal dipotong.'))), tipe, mutu));
}
