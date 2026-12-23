import * as React from 'react';

// Dasar seret-lepas dengan pointer (tetikus, sentuh, pena) untuk daftar urut dan papan.
// Butir asli yang diangkat (bukan salinan), urutan baru diterapkan sekali saat dilepas, Escape membatalkan.

/** Gerak dikurangi oleh pengaturan sistem pengguna. */
export const gerakRingkas = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Leluhur terdekat yang bisa digulir pada sumbu itu. */
function wadahGulir(el: HTMLElement, sumbu: 'x' | 'y'): HTMLElement | null {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p)[sumbu === 'y' ? 'overflowY' : 'overflowX'];
    if (/auto|scroll/.test(o) && (sumbu === 'y' ? p.scrollHeight > p.clientHeight : p.scrollWidth > p.clientWidth)) return p;
  }
  return sumbu === 'y' ? (document.scrollingElement as HTMLElement | null) : null;
}

const TEPI = 48;
const laju = (pos: number, awal: number, akhir: number) => {
  const zona = Math.min(TEPI, (akhir - awal) / 3);
  if (pos < awal + zona) return -Math.min(1.5, (awal + zona - pos) / zona);
  if (pos > akhir - zona) return Math.min(1.5, (pos - (akhir - zona)) / zona);
  return 0;
};

export interface OpsiSeret<S> {
  /** Cari tujuan dari posisi pointer. */
  sasaran: (x: number, y: number, kunci: string) => S | null;
  onLepas: (kunci: string, sasaran: S) => void;
  onBatal?: (kunci: string) => void;
}

export interface KeadaanSeret<S> {
  kunci: string;
  sasaran: S | null;
}

/**
 * Hook seret: `mulai(e, kunci, butir)` dipasang di onPointerDown pegangan. Butir mengikuti pointer lewat `translate`,
 * wadah tergulir otomatis di tepinya, dan `keadaan` memberi tahu tujuan sementara untuk menggambar penanda.
 */
export function useSeret<S>(opsi: OpsiSeret<S>) {
  const ref = React.useRef(opsi);
  ref.current = opsi;
  const [keadaan, setKeadaan] = React.useState<KeadaanSeret<S> | null>(null);
  const bersih = React.useRef<(() => void) | null>(null);
  React.useEffect(() => () => bersih.current?.(), []);

  const mulai = React.useCallback((e: React.PointerEvent<HTMLElement>, kunci: string, butir: HTMLElement | null, ambang = 0) => {
    if (e.button !== 0 || !butir || bersih.current) return;
    const id = e.pointerId;
    const pegangan = e.currentTarget;
    const x0 = e.clientX;
    const y0 = e.clientY;
    let x = x0;
    let y = y0;
    let aktif = false;
    let bingkai = 0;
    let terakhir = 0;
    let tujuan: S | null = null;
    const gy = wadahGulir(butir, 'y');
    const gx = wadahGulir(butir, 'x');
    const sy0 = gy?.scrollTop ?? 0;
    const sx0 = gx?.scrollLeft ?? 0;

    const perbarui = () => {
      butir.style.translate = `${x - x0 + (gx?.scrollLeft ?? 0) - sx0}px ${y - y0 + (gy?.scrollTop ?? 0) - sy0}px`;
      const s = ref.current.sasaran(x, y, kunci);
      if (JSON.stringify(s) !== JSON.stringify(tujuan)) {
        tujuan = s;
        setKeadaan({ kunci, sasaran: s });
      }
    };
    const gulir = (t: number) => {
      const dt = Math.min(40, t - (terakhir || t));
      terakhir = t;
      if (gy) {
        const akar = gy === document.scrollingElement;
        const r = gy.getBoundingClientRect();
        gy.scrollTop += laju(y, akar ? 0 : r.top, akar ? innerHeight : r.bottom) * dt * 0.7;
      }
      if (gx) {
        const r = gx.getBoundingClientRect();
        gx.scrollLeft += laju(x, r.left, r.right) * dt * 0.7;
      }
      perbarui();
      bingkai = requestAnimationFrame(gulir);
    };
    const angkat = () => {
      aktif = true;
      butir.setAttribute('data-diangkat', '');
      document.documentElement.setAttribute('data-u-seret', '');
      setKeadaan({ kunci, sasaran: null });
      bingkai = requestAnimationFrame(gulir);
    };
    const gerak = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      x = ev.clientX;
      y = ev.clientY;
      if (!aktif && Math.hypot(x - x0, y - y0) >= ambang) angkat();
      if (aktif) ev.preventDefault();
    };
    const selesai = (batal: boolean) => {
      bersih.current?.();
      if (!aktif) return;
      const dari = butir.getBoundingClientRect();
      butir.style.translate = '';
      if (batal || tujuan === null) {
        ref.current.onBatal?.(kunci);
        const ke = butir.getBoundingClientRect();
        if (!gerakRingkas()) butir.animate?.([{ translate: `${dari.left - ke.left}px ${dari.top - ke.top}px` }, { translate: '0 0' }], { duration: 180, easing: 'ease-out' });
      } else ref.current.onLepas(kunci, tujuan);
    };
    const lepas = (ev: PointerEvent) => ev.pointerId === id && selesai(ev.type !== 'pointerup');
    const tombol = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape' || !aktif) return;
      ev.preventDefault();
      ev.stopPropagation();
      selesai(true);
    };
    // Klik setelah menyeret tidak boleh membuka kartu.
    const klik = (ev: MouseEvent) => {
      ev.stopPropagation();
      ev.preventDefault();
    };
    bersih.current = () => {
      bersih.current = null;
      cancelAnimationFrame(bingkai);
      window.removeEventListener('pointermove', gerak);
      window.removeEventListener('pointerup', lepas);
      window.removeEventListener('pointercancel', lepas);
      window.removeEventListener('keydown', tombol, true);
      butir.removeAttribute('data-diangkat');
      document.documentElement.removeAttribute('data-u-seret');
      if (aktif) {
        window.addEventListener('click', klik, { capture: true, once: true });
        setTimeout(() => window.removeEventListener('click', klik, true), 0);
      }
      setKeadaan(null);
    };
    window.addEventListener('pointermove', gerak, { passive: false });
    window.addEventListener('pointerup', lepas);
    window.addEventListener('pointercancel', lepas);
    window.addEventListener('keydown', tombol, true);
    if (ambang === 0) {
      pegangan.setPointerCapture?.(id);
      angkat();
    }
  }, []);

  return { mulai, keadaan };
}

/** Animasikan butir `[data-kunci]` di dalam wadah dari posisi lamanya setiap kali `urutan` berubah (FLIP). */
export function useAnimasiPindah(wadah: React.RefObject<HTMLElement | null>, urutan: string) {
  const lama = React.useRef(new Map<string, DOMRect>());
  React.useLayoutEffect(() => {
    const el = wadah.current;
    if (!el) return;
    const baru = new Map<string, DOMRect>();
    const asal = el.getBoundingClientRect();
    el.querySelectorAll<HTMLElement>('[data-kunci]').forEach((b) => {
      b.getAnimations?.().forEach((a) => a.finish());
      const r = b.getBoundingClientRect();
      // Relatif terhadap wadah supaya gulir halaman di antara dua urutan tidak dihitung sebagai perpindahan.
      const rel = new DOMRect(r.x - asal.x, r.y - asal.y, r.width, r.height);
      const k = b.dataset.kunci!;
      baru.set(k, rel);
      const l = lama.current.get(k);
      if (l && (Math.abs(l.x - rel.x) > 1 || Math.abs(l.y - rel.y) > 1) && !gerakRingkas()) {
        b.animate?.([{ translate: `${l.x - rel.x}px ${l.y - rel.y}px` }, { translate: '0 0' }], { duration: 200, easing: 'cubic-bezier(0.2, 0, 0, 1)' });
      }
    });
    lama.current = baru;
  }, [wadah, urutan]);
}

/** Teks untuk pembaca layar; dikosongkan dulu supaya pesan yang sama tetap dibacakan. */
export function useUmumkan() {
  const [teks, setTeks] = React.useState('');
  const t = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(t.current), []);
  const umumkan = React.useCallback((s: string) => {
    setTeks('');
    clearTimeout(t.current);
    t.current = setTimeout(() => setTeks(s), 60);
  }, []);
  return [teks, umumkan] as const;
}
