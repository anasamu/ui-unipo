'use client';
import * as React from 'react';
import { ContextMenu as BaseContextMenu } from '@base-ui/react/context-menu';
import { Popover as BasePopover } from '@base-ui/react/popover';
import { PreviewCard as BasePreviewCard } from '@base-ui/react/preview-card';
import { ChevronDown, X } from 'lucide-react';
import { cn } from '../lib/cn';
import { gerakRingkas } from '../lib/seret';
import { useWadahPortal } from '../lib/wadah-portal';
import { Button, ButtonGroup, type ButtonProps } from './actions';
import { Menu, type MenuEntry } from './overlays';

// ================================================================ MenuKonteks
export interface MenuKonteksProps {
  /** Area yang membuka menu saat diklik kanan, ditekan lama (sentuh), atau Shift+F10. */
  children: React.ReactElement;
  items: MenuEntry[];
}

/**
 * Menu klik kanan. Selalu sediakan jalan lain ke aksi yang sama (tombol atau menu baris), karena klik kanan tidak
 * terlihat oleh pengguna.
 */
export function MenuKonteks({ children, items }: MenuKonteksProps) {
  const wadah = useWadahPortal();
  return (
    <BaseContextMenu.Root>
      <BaseContextMenu.Trigger render={children} />
      <BaseContextMenu.Portal container={wadah}>
        <BaseContextMenu.Positioner className="u-popup-positioner">
          <BaseContextMenu.Popup className="u-menu">
            {items.map((it, i) => {
              if (it.type === 'separator') return <BaseContextMenu.Separator key={i} className="u-menu-separator" />;
              if (it.type === 'label')
                return (
                  <div key={i} className="u-menu-label">
                    {it.label}
                  </div>
                );
              const isi = (
                <>
                  {it.icon}
                  <span>{it.label}</span>
                  {it.shortcut && <span className="u-menu-shortcut">{it.shortcut}</span>}
                </>
              );
              return it.href ? (
                <BaseContextMenu.LinkItem key={i} href={it.href} className="u-menu-item">
                  {isi}
                </BaseContextMenu.LinkItem>
              ) : (
                <BaseContextMenu.Item key={i} className="u-menu-item" onClick={it.onSelect} disabled={it.disabled} data-variant={it.destructive ? 'destructive' : undefined}>
                  {isi}
                </BaseContextMenu.Item>
              );
            })}
          </BaseContextMenu.Popup>
        </BaseContextMenu.Positioner>
      </BaseContextMenu.Portal>
    </BaseContextMenu.Root>
  );
}

// ================================================================ KartuIntip
export interface KartuIntipProps {
  /** Tautan pemicu. Isi kartu hanya pelengkap: halaman tujuan harus memuat informasi yang sama. */
  href: string;
  label: React.ReactNode;
  children: React.ReactNode;
  side?: 'top' | 'bottom' | 'left' | 'right';
  lebar?: number;
  className?: string;
}

/** Ringkasan yang muncul saat tautan disorot atau difokus, mis. profil dosen atau mata kuliah. */
export function KartuIntip({ href, label, children, side = 'bottom', lebar = 300, className }: KartuIntipProps) {
  const wadah = useWadahPortal();
  return (
    <BasePreviewCard.Root>
      <BasePreviewCard.Trigger href={href} className={cn('u-intip-tautan', className)}>
        {label}
      </BasePreviewCard.Trigger>
      <BasePreviewCard.Portal container={wadah}>
        <BasePreviewCard.Positioner className="u-popup-positioner" side={side} align="start" sideOffset={8}>
          <BasePreviewCard.Popup className="u-intip" style={{ width: `min(${lebar}px, calc(100vw - 2rem))` }}>
            {children}
          </BasePreviewCard.Popup>
        </BasePreviewCard.Positioner>
      </BasePreviewCard.Portal>
    </BasePreviewCard.Root>
  );
}

// ================================================================ TombolPisah
export interface TombolPisahProps extends Pick<ButtonProps, 'variant' | 'size' | 'loading' | 'disabled' | 'onClick' | 'className'> {
  children: React.ReactNode;
  /** Aksi lain yang sekerabat, mis. "Simpan sebagai draf". */
  items: MenuEntry[];
  labelMenu?: string;
}

/** Tombol aksi utama dengan menu aksi sekerabat di sebelahnya. */
export function TombolPisah({ children, items, labelMenu = 'Pilihan lain', variant = 'primary', size, loading, disabled, onClick, className }: TombolPisahProps) {
  return (
    <ButtonGroup className={cn('u-tombol-pisah', className)} data-variant={variant}>
      <Button variant={variant} size={size} loading={loading} disabled={disabled} onClick={onClick}>
        {children}
      </Button>
      <Menu
        trigger={
          <Button variant={variant} size={size} iconOnly aria-label={labelMenu} disabled={disabled || loading}>
            <ChevronDown />
          </Button>
        }
        items={items}
      />
    </ButtonGroup>
  );
}

// ================================================================ TurPanduan
export interface LangkahTur {
  /** Selector CSS atau ref elemen yang diterangkan. Langkah dilewati bila elemennya tidak ada di halaman. */
  sasaran: string | React.RefObject<HTMLElement | null>;
  judul: string;
  isi: React.ReactNode;
  sisi?: 'top' | 'bottom' | 'left' | 'right';
}

export interface TurPanduanProps {
  langkah: LangkahTur[];
  buka: boolean;
  /** `selesai` true bila sampai langkah terakhir, false bila dilewati. */
  onTutup: (selesai: boolean) => void;
  /** `sorot`: halaman diredupkan kecuali sasaran; `ringkas`: hanya kartu dan bingkai. */
  varian?: 'sorot' | 'ringkas';
}

const elemenTur = (s: LangkahTur['sasaran'] | undefined) => (!s ? null : typeof s === 'string' ? document.querySelector<HTMLElement>(s) : s.current);

/**
 * Tur pengenalan fitur: kartu menempel pada elemen yang diterangkan, langkah demi langkah. Buka dari tombol "Bantuan"
 * atau tawaran yang bisa ditolak, jangan langsung saat halaman dimuat.
 */
export function TurPanduan({ langkah, buka, onTutup, varian = 'sorot' }: TurPanduanProps) {
  const [i, setI] = React.useState(0);
  const [el, setEl] = React.useState<HTMLElement | null>(null);
  const [kotak, setKotak] = React.useState<DOMRect | null>(null);
  const utama = React.useRef<HTMLButtonElement>(null);
  const wadah = useWadahPortal();
  const tutup = React.useRef(onTutup);
  tutup.current = onTutup;

  const cari = (dari: number, arah: 1 | -1) => {
    for (let k = dari; k >= 0 && k < langkah.length; k += arah) if (elemenTur(langkah[k]?.sasaran)) return k;
    return -1;
  };
  const langkahRef = React.useRef(cari);
  langkahRef.current = cari;

  React.useEffect(() => {
    if (!buka) return void setEl(null);
    const k = langkahRef.current(0, 1);
    if (k < 0) return tutup.current(false);
    setI(k);
  }, [buka]);

  React.useEffect(() => {
    if (!buka) return;
    const e = elemenTur(langkah[i]?.sasaran);
    if (!e) return;
    e.scrollIntoView({ block: 'center', inline: 'nearest', behavior: gerakRingkas() ? 'auto' : 'smooth' });
    setEl(e);
    let b = 0;
    const ukur = () => {
      const r = e.getBoundingClientRect();
      setKotak((l) => (l && l.x === r.x && l.y === r.y && l.width === r.width && l.height === r.height ? l : r));
      b = requestAnimationFrame(ukur);
    };
    ukur();
    return () => cancelAnimationFrame(b);
  }, [buka, i, langkah]);

  if (!buka || !el || !langkah[i]) return null;
  const l = langkah[i]!;
  const maju = cari(i + 1, 1);
  const mundur = cari(i - 1, -1);
  const akhiri = (selesai: boolean) => {
    // Fokus kembali ke fitur yang terakhir diterangkan.
    const f = el.matches('a,button,input,select,textarea,[tabindex]') ? el : el.querySelector<HTMLElement>('a,button,input,select,textarea,[tabindex]');
    onTutup(selesai);
    f?.focus({ preventScroll: true });
  };
  return (
    <>
      {kotak && <div className="u-tur-sorot" data-varian={varian} aria-hidden style={{ left: kotak.x - 6, top: kotak.y - 6, width: kotak.width + 12, height: kotak.height + 12 }} />}
      <BasePopover.Root open onOpenChange={(o, d) => !o && d.reason === 'escape-key' && akhiri(false)}>
        <BasePopover.Portal container={wadah}>
          <BasePopover.Positioner className="u-popup-positioner u-tur-posisi" anchor={el} side={l.sisi ?? 'bottom'} sideOffset={14} collisionPadding={12}>
            <BasePopover.Popup className="u-tur" initialFocus={utama} finalFocus={false}>
              <div className="u-tur-kepala">
                <BasePopover.Title className="u-tur-judul">{l.judul}</BasePopover.Title>
                <Button variant="ghost" size="sm" iconOnly aria-label="Tutup tur" onClick={() => akhiri(false)}>
                  <X />
                </Button>
              </div>
              <BasePopover.Description render={<div />} className="u-tur-isi">
                {l.isi}
              </BasePopover.Description>
              <div className="u-tur-kaki">
                <span className="u-tur-angka" role="status">
                  Langkah {i + 1} dari {langkah.length}
                </span>
                {mundur >= 0 && (
                  <Button variant="outline" size="sm" onClick={() => setI(mundur)}>
                    Kembali
                  </Button>
                )}
                <Button ref={utama as React.Ref<HTMLButtonElement>} size="sm" onClick={() => (maju >= 0 ? setI(maju) : akhiri(true))}>
                  {maju >= 0 ? 'Lanjut' : 'Selesai'}
                </Button>
              </div>
            </BasePopover.Popup>
          </BasePopover.Positioner>
        </BasePopover.Portal>
      </BasePopover.Root>
    </>
  );
}

/** Ingat di peramban apakah tur sudah dilihat: `const [perlu, tandai] = useTurSekali('krs-2026');` */
export function useTurSekali(kunci: string): [boolean, () => void] {
  const nama = `u-tur:${kunci}`;
  const [perlu, setPerlu] = React.useState(false);
  React.useEffect(() => {
    try {
      setPerlu(localStorage.getItem(nama) === null);
    } catch {
      setPerlu(false);
    }
  }, [nama]);
  return [
    perlu,
    () => {
      setPerlu(false);
      try {
        localStorage.setItem(nama, '1');
      } catch {
        // Penyimpanan diblokir: tur bisa ditawarkan lagi di kunjungan berikutnya.
      }
    },
  ];
}
