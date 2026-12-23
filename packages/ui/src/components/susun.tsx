'use client';
import * as React from 'react';
import { ArrowDown, ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUp, ArrowUpToLine, Ellipsis, GripVertical, Search } from 'lucide-react';
import { cn, dataFlag } from '../lib/cn';
import { useAnimasiPindah, useSeret, useUmumkan } from '../lib/seret';
import { Badge, Button, VisuallyHidden, type BadgeVariant } from './actions';
import { Checkbox, Input, InputGroup } from './forms';
import { Menu, type MenuEntry } from './overlays';

/** Salinan daftar dengan satu butir dipindah dari indeks `dari` ke `ke`. */
export function pindahUrutan<T>(items: readonly T[], dari: number, ke: number): T[] {
  const baru = [...items];
  const [x] = baru.splice(dari, 1);
  if (x !== undefined) baru.splice(Math.max(0, Math.min(baru.length, ke)), 0, x);
  return baru;
}

// ================================================================ DaftarUrut
export interface DaftarUrutProps<T> {
  items: T[];
  itemKey: (item: T) => string;
  /** Nama butir untuk pembaca layar dan menu, mis. judul. */
  itemLabel: (item: T) => string;
  /** Dipanggil dengan urutan baru. */
  onUrut: (items: T[], pindah: { dari: number; ke: number }) => void;
  children: (item: T, indeks: number) => React.ReactNode;
  /** `kartu`: tiap butir berbingkai; `baris`: satu bingkai dengan garis pemisah; `polos`: tanpa bingkai. */
  varian?: 'kartu' | 'baris' | 'polos';
  /** Tampilkan nomor urut. */
  nomor?: boolean;
  disabled?: boolean;
  className?: string;
  'aria-label': string;
}

/**
 * Daftar yang urutannya bisa diubah: seret pegangan (tetikus atau sentuh), panah atas/bawah pada pegangan, atau menu
 * di kanan baris. Escape membatalkan seretan.
 */
export function DaftarUrut<T>({ items, itemKey, itemLabel, onUrut, children, varian = 'kartu', nomor, disabled, className, 'aria-label': label }: DaftarUrutProps<T>) {
  const ref = React.useRef<HTMLOListElement>(null);
  const idKet = React.useId();
  const [pesan, umumkan] = useUmumkan();
  const kunci = items.map(itemKey);
  const fokus = React.useRef<string | null>(null);
  useAnimasiPindah(ref, kunci.join('\u0000'));

  const pindah = (dari: number, ke: number) => {
    if (ke < 0 || ke >= items.length || dari === ke) return;
    onUrut(pindahUrutan(items, dari, ke), { dari, ke });
    umumkan(`${itemLabel(items[dari]!)} dipindah ke posisi ${ke + 1} dari ${items.length}.`);
  };
  const { mulai, keadaan } = useSeret<number>({
    sasaran: (_x, y, k) => {
      const el = ref.current;
      if (!el) return null;
      const atas = el.getBoundingClientRect().top;
      const i = kunci.indexOf(k);
      // Titik tengah dari tata letak (offsetTop), bukan posisi yang sedang beranimasi.
      let ke = Array.from(el.children as HTMLCollectionOf<HTMLElement>).findIndex((b) => y - atas < b.offsetTop + b.offsetHeight / 2);
      if (ke < 0) ke = items.length;
      return ke > i ? ke - 1 : ke;
    },
    onLepas: (k, ke) => pindah(kunci.indexOf(k), ke),
    onBatal: (k) => umumkan(`${itemLabel(items[kunci.indexOf(k)]!)} kembali ke tempat semula.`),
  });
  React.useLayoutEffect(() => {
    if (!fokus.current) return;
    const el = ref.current?.querySelector<HTMLElement>(`[data-kunci="${CSS.escape(fokus.current)}"]`);
    fokus.current = null;
    el?.scrollIntoView({ block: 'nearest' });
    el?.querySelector<HTMLElement>('.u-urut-pegangan')?.focus({ preventScroll: true });
  });

  const dariSeret = keadaan ? kunci.indexOf(keadaan.kunci) : -1;
  const ke = keadaan?.sasaran;
  return (
    <>
      <ol ref={ref} className={cn('u-urut', className)} data-varian={varian} aria-label={label}>
        {items.map((it, i) => {
          const k = kunci[i]!;
          const jatuh = ke == null || ke === dariSeret || i !== ke ? undefined : ke < dariSeret ? 'atas' : 'bawah';
          return (
            <li key={k} data-kunci={k} className="u-urut-item" data-jatuh={jatuh}>
              <button
                type="button"
                className="u-urut-pegangan"
                aria-label={`Ubah urutan ${itemLabel(it)}, posisi ${i + 1} dari ${items.length}`}
                aria-describedby={idKet}
                disabled={disabled}
                onPointerDown={(e) => mulai(e, k, e.currentTarget.parentElement)}
                onKeyDown={(e) => {
                  const ke = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : null;
                  if (ke === null) return;
                  e.preventDefault();
                  fokus.current = k;
                  pindah(i, ke);
                }}
              >
                <GripVertical aria-hidden />
              </button>
              {nomor && <span className="u-urut-nomor">{i + 1}</span>}
              <div className="u-urut-isi">{children(it, i)}</div>
              <Menu
                trigger={
                  <Button variant="ghost" size="sm" iconOnly aria-label={`Pindahkan ${itemLabel(it)}`} disabled={disabled}>
                    <Ellipsis />
                  </Button>
                }
                items={[
                  { label: 'Ke atas', icon: <ArrowUp />, disabled: i === 0, onSelect: () => pindah(i, i - 1) },
                  { label: 'Ke bawah', icon: <ArrowDown />, disabled: i === items.length - 1, onSelect: () => pindah(i, i + 1) },
                  { label: 'Paling atas', icon: <ArrowUpToLine />, disabled: i === 0, onSelect: () => pindah(i, 0) },
                  { label: 'Paling bawah', icon: <ArrowDownToLine />, disabled: i === items.length - 1, onSelect: () => pindah(i, items.length - 1) },
                ]}
              />
            </li>
          );
        })}
      </ol>
      <VisuallyHidden id={idKet}>Tekan panah atas atau bawah untuk memindahkan.</VisuallyHidden>
      <VisuallyHidden role="status">{pesan}</VisuallyHidden>
    </>
  );
}

// ================================================================ PapanKanban
export interface KolomPapan {
  id: string;
  judul: string;
  nada?: BadgeVariant;
  /** Batas jumlah kartu; hitungan menjadi peringatan bila terlampaui. */
  batas?: number;
}

export interface PindahKartu {
  id: string;
  dari: string;
  ke: string;
  /** Posisi di kolom tujuan (0 = paling atas). */
  indeks: number;
}

export interface PapanKanbanProps<T> {
  kolom: KolomPapan[];
  items: T[];
  itemKey: (item: T) => string;
  itemLabel: (item: T) => string;
  /** Kolom tempat butir berada. */
  itemKolom: (item: T) => string;
  onPindah: (p: PindahKartu) => void;
  /** Larang pemindahan tertentu, mis. dari "Selesai" kembali ke "Baru". */
  boleh?: (item: T, ke: string) => boolean;
  children: (item: T) => React.ReactNode;
  onItemClick?: (item: T) => void;
  /** Isi kaki kolom, mis. tombol tambah. */
  kakiKolom?: (kolom: KolomPapan) => React.ReactNode;
  /** `rapat` untuk kartu pendek dan banyak kolom. */
  kerapatan?: 'normal' | 'rapat';
  kosong?: React.ReactNode;
  disabled?: boolean;
  className?: string;
  'aria-label': string;
}

/**
 * Papan bertahap (kanban): kartu diseret antar kolom, atau dipindah dengan panah pada pegangan dan menu kartu.
 * Di layar sempit kolom digeser mendatar satu per satu. Urutan `items` = urutan kartu di kolomnya.
 */
export function PapanKanban<T>({ kolom, items, itemKey, itemLabel, itemKolom, onPindah, boleh, children, onItemClick, kakiKolom, kerapatan = 'normal', kosong = 'Belum ada kartu', disabled, className, 'aria-label': label }: PapanKanbanProps<T>) {
  const ref = React.useRef<HTMLDivElement>(null);
  const idKet = React.useId();
  const [pesan, umumkan] = useUmumkan();
  const fokus = React.useRef<string | null>(null);
  const isi = new Map(kolom.map((k) => [k.id, items.filter((it) => itemKolom(it) === k.id)]));
  const cari = (kunci: string) => items.find((it) => itemKey(it) === kunci);
  useAnimasiPindah(ref, items.map((it) => `${itemKolom(it)}:${itemKey(it)}`).join('\u0000'));

  const pindah = (it: T, ke: string, indeks: number) => {
    const dari = itemKolom(it);
    if (ke !== dari && boleh && !boleh(it, ke)) return;
    const tujuan = isi.get(ke) ?? [];
    if (ke === dari && tujuan.indexOf(it) === indeks) return;
    onPindah({ id: itemKey(it), dari, ke, indeks });
    umumkan(`${itemLabel(it)} dipindah ke ${kolom.find((k) => k.id === ke)?.judul}, posisi ${indeks + 1}.`);
  };
  const { mulai, keadaan } = useSeret<{ kolom: string; indeks: number }>({
    sasaran: (x, y, kunci) => {
      const kol = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-kolom]');
      const it = cari(kunci);
      if (!kol || !it || !ref.current?.contains(kol)) return null;
      const id = kol.dataset.kolom!;
      if (id !== itemKolom(it) && boleh && !boleh(it, id)) return null;
      const lain = Array.from(kol.querySelectorAll<HTMLElement>('[data-kunci]')).filter((b) => b.dataset.kunci !== kunci);
      const i = lain.findIndex((b) => {
        const r = b.getBoundingClientRect();
        return y < r.top + r.height / 2;
      });
      return { kolom: id, indeks: i < 0 ? lain.length : i };
    },
    onLepas: (kunci, s) => {
      const it = cari(kunci);
      if (it) pindah(it, s.kolom, s.indeks);
    },
    onBatal: (kunci) => {
      const it = cari(kunci);
      if (it) umumkan(`${itemLabel(it)} kembali ke tempat semula.`);
    },
  });
  React.useLayoutEffect(() => {
    if (!fokus.current) return;
    const el = ref.current?.querySelector<HTMLElement>(`[data-kunci="${CSS.escape(fokus.current)}"]`);
    fokus.current = null;
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    el?.querySelector<HTMLElement>('.u-urut-pegangan')?.focus({ preventScroll: true });
  });

  return (
    <>
      <div ref={ref} className={cn('u-papan', className)} data-kerapatan={kerapatan} role="group" aria-label={label}>
        {kolom.map((k, ik) => {
          const kartu = isi.get(k.id)!;
          const sasaran = keadaan?.sasaran?.kolom === k.id ? keadaan.sasaran : null;
          const lain = sasaran ? kartu.filter((it) => itemKey(it) !== keadaan!.kunci) : [];
          const asal = keadaan ? cari(keadaan.kunci) : undefined;
          const terlarang = asal && itemKolom(asal) !== k.id && boleh ? !boleh(asal, k.id) : false;
          return (
            <section key={k.id} className="u-papan-kolom" data-kolom={k.id} data-sasaran={dataFlag(!!sasaran)} data-terlarang={dataFlag(terlarang)} aria-label={`${k.judul}, ${kartu.length} kartu`}>
              <header className="u-papan-kepala">
                <span className="u-papan-judul">{k.judul}</span>
                <Badge variant={k.batas && kartu.length > k.batas ? 'warning' : (k.nada ?? 'neutral')}>{k.batas ? `${kartu.length}/${k.batas}` : kartu.length}</Badge>
              </header>
              <ol className="u-papan-isi">
                {kartu.map((it, i) => {
                  const kunci = itemKey(it);
                  const iLain = lain.indexOf(it);
                  const jatuh = !sasaran || iLain < 0 ? undefined : sasaran.indeks === iLain ? 'atas' : sasaran.indeks === lain.length && iLain === lain.length - 1 ? 'bawah' : undefined;
                  const tetangga = (geser: number) => kolom.slice(geser < 0 ? 0 : ik + 1, geser < 0 ? ik : undefined)[geser < 0 ? 'findLast' : 'find']((x) => !boleh || boleh(it, x.id));
                  const keSamping = (geser: number) => {
                    const t = tetangga(geser);
                    if (t) pindah(it, t.id, Math.min(i, isi.get(t.id)!.length));
                  };
                  const menu: MenuEntry[] = [
                    { label: 'Ke atas', icon: <ArrowUp />, disabled: i === 0, onSelect: () => pindah(it, k.id, i - 1) },
                    { label: 'Ke bawah', icon: <ArrowDown />, disabled: i === kartu.length - 1, onSelect: () => pindah(it, k.id, i + 1) },
                    { type: 'separator' },
                    { type: 'label', label: 'Pindah ke kolom' },
                    ...kolom.filter((x) => x.id !== k.id).map((x): MenuEntry => ({ label: x.judul, disabled: boleh ? !boleh(it, x.id) : false, onSelect: () => pindah(it, x.id, 0) })),
                  ];
                  return (
                    <li
                      key={kunci}
                      data-kunci={kunci}
                      className="u-papan-kartu"
                      data-jatuh={jatuh}
                      data-klik={dataFlag(!!onItemClick)}
                      onPointerDown={(e) => {
                        // Tetikus boleh menyeret dari badan kartu; sentuh hanya dari pegangan supaya papan tetap bisa digulir.
                        if (disabled || e.pointerType !== 'mouse' || (e.target as Element).closest('a,button,input,textarea,select,[role="menu"]')) return;
                        mulai(e, kunci, e.currentTarget, 6);
                      }}
                    >
                      <div className="u-papan-kartu-isi">
                        {onItemClick ? (
                          <button type="button" className="u-papan-buka" onClick={() => onItemClick(it)}>
                            <VisuallyHidden>Buka {itemLabel(it)}</VisuallyHidden>
                          </button>
                        ) : null}
                        {children(it)}
                      </div>
                      <div className="u-papan-kartu-aksi">
                        <button
                          type="button"
                          className="u-urut-pegangan"
                          aria-label={`Pindahkan ${itemLabel(it)}`}
                          aria-describedby={idKet}
                          disabled={disabled}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            mulai(e, kunci, e.currentTarget.closest<HTMLElement>('[data-kunci]'));
                          }}
                          onKeyDown={(e) => {
                            const aksi = { ArrowUp: () => i > 0 && pindah(it, k.id, i - 1), ArrowDown: () => i < kartu.length - 1 && pindah(it, k.id, i + 1), ArrowLeft: () => keSamping(-1), ArrowRight: () => keSamping(1) }[e.key];
                            if (!aksi) return;
                            e.preventDefault();
                            fokus.current = kunci;
                            aksi();
                          }}
                        >
                          <GripVertical aria-hidden />
                        </button>
                        <Menu
                          trigger={
                            <Button variant="ghost" size="sm" iconOnly aria-label={`Aksi ${itemLabel(it)}`} disabled={disabled}>
                              <Ellipsis />
                            </Button>
                          }
                          items={menu}
                        />
                      </div>
                    </li>
                  );
                })}
              </ol>
              {!kartu.length && <p className="u-papan-kosong">{kosong}</p>}
              {kakiKolom && <footer className="u-papan-kaki">{kakiKolom(k)}</footer>}
            </section>
          );
        })}
      </div>
      <VisuallyHidden id={idKet}>Tekan panah atas atau bawah untuk mengubah urutan, kiri atau kanan untuk pindah kolom.</VisuallyHidden>
      <VisuallyHidden role="status">{pesan}</VisuallyHidden>
    </>
  );
}

/** Terapkan hasil `onPindah` ke daftar butir: ubah kolomnya lalu taruh di posisi tujuan. */
export function terapkanPindah<T>(items: readonly T[], p: PindahKartu, itemKey: (item: T) => string, itemKolom: (item: T) => string, ubahKolom: (item: T, ke: string) => T): T[] {
  const it = items.find((x) => itemKey(x) === p.id);
  if (!it) return [...items];
  const sisa = items.filter((x) => x !== it);
  const tujuan = sisa.filter((x) => itemKolom(x) === p.ke);
  const sesudah = tujuan[p.indeks];
  const at = sesudah !== undefined ? sisa.indexOf(sesudah) : tujuan.length ? sisa.indexOf(tujuan.at(-1)!) + 1 : sisa.length;
  return [...sisa.slice(0, at), ubahKolom(it, p.ke), ...sisa.slice(at)];
}

// ================================================================ PindahDaftar
export interface PindahDaftarProps<T> {
  items: T[];
  /** Kunci butir yang sudah dipilih (daftar kanan). */
  value: string[];
  onValueChange: (value: string[]) => void;
  itemKey: (item: T) => string;
  itemToString: (item: T) => string;
  renderItem?: (item: T) => React.ReactNode;
  judulKiri?: string;
  judulKanan?: string;
  maks?: number;
  disabled?: boolean;
  tinggi?: number;
  className?: string;
}

function SisiDaftar<T>({ judul, items, tanda, setTanda, itemKey, itemToString, renderItem, disabled, tinggi, kosong }: Pick<PindahDaftarProps<T>, 'items' | 'itemKey' | 'itemToString' | 'renderItem' | 'disabled' | 'tinggi'> & { judul: string; tanda: Set<string>; setTanda: (s: Set<string>) => void; kosong: string }) {
  const [q, setQ] = React.useState('');
  const tampil = q.trim() ? items.filter((it) => itemToString(it).toLowerCase().includes(q.trim().toLowerCase())) : items;
  const dipilih = tampil.filter((it) => tanda.has(itemKey(it))).length;
  const semua = tampil.length > 0 && dipilih === tampil.length;
  const ubah = (kunci: string[], pilih: boolean) => {
    const s = new Set(tanda);
    kunci.forEach((k) => (pilih ? s.add(k) : s.delete(k)));
    setTanda(s);
  };
  return (
    <section className="u-pindah-sisi" aria-label={judul}>
      <header className="u-pindah-kepala">
        <label>
          <Checkbox checked={semua} indeterminate={dipilih > 0 && !semua} disabled={disabled || !tampil.length} onCheckedChange={(v) => ubah(tampil.map(itemKey), v === true)} aria-label={`Tandai semua di ${judul}`} />
          <span>{judul}</span>
        </label>
        <span className="u-pindah-jumlah">{dipilih ? `${dipilih} dari ${items.length} ditandai` : `${items.length} butir`}</span>
      </header>
      <div className="u-pindah-cari">
        <InputGroup size="sm" start={<Search />}>
          <Input size="sm" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari" aria-label={`Cari di ${judul}`} disabled={disabled} />
        </InputGroup>
      </div>
      <ul className="u-pindah-daftar" style={{ height: tinggi }}>
        {tampil.map((it) => {
          const k = itemKey(it);
          return (
            <li key={k}>
              <label className="u-pindah-butir">
                <Checkbox checked={tanda.has(k)} disabled={disabled} onCheckedChange={(v) => ubah([k], v === true)} />
                <span>{renderItem ? renderItem(it) : itemToString(it)}</span>
              </label>
            </li>
          );
        })}
        {!tampil.length && <li className="u-pindah-kosong">{q ? 'Tidak ada yang cocok' : kosong}</li>}
      </ul>
    </section>
  );
}

/** Dua daftar bersebelahan untuk memilih banyak butir: tandai lalu pindahkan. Bertumpuk di wadah sempit. */
export function PindahDaftar<T>({ items, value, onValueChange, itemKey, itemToString, renderItem, judulKiri = 'Tersedia', judulKanan = 'Terpilih', maks, disabled, tinggi = 240, className }: PindahDaftarProps<T>) {
  const [kiri, setKiri] = React.useState<Set<string>>(new Set());
  const [kanan, setKanan] = React.useState<Set<string>>(new Set());
  const [pesan, umumkan] = useUmumkan();
  const pilih = new Set(value);
  const peta = new Map(items.map((it) => [itemKey(it), it]));
  const sumber = items.filter((it) => !pilih.has(itemKey(it)));
  const hasil = value.map((k) => peta.get(k)).filter((it): it is T => it !== undefined);
  const tambah = sumber.map(itemKey).filter((k) => kiri.has(k));
  const lepas = value.filter((k) => kanan.has(k));
  const lebih = maks !== undefined && value.length + tambah.length > maks;
  const dasar = { itemKey, itemToString, renderItem, disabled, tinggi };
  return (
    <div className={cn('u-pindah', className)}>
      <div className="u-pindah-tata">
        <SisiDaftar {...dasar} judul={judulKiri} items={sumber} tanda={kiri} setTanda={setKiri} kosong="Semua sudah dipilih" />
        <div className="u-pindah-tombol">
          <Button
            variant="outline"
            size="sm"
            disabled={disabled || !tambah.length || lebih}
            onClick={() => {
              onValueChange([...value, ...tambah]);
              setKiri(new Set());
              umumkan(`${tambah.length} butir ditambahkan.`);
            }}
          >
            Tambah <ArrowRight />
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={disabled || !lepas.length}
            onClick={() => {
              onValueChange(value.filter((k) => !kanan.has(k)));
              setKanan(new Set());
              umumkan(`${lepas.length} butir dikeluarkan.`);
            }}
          >
            <ArrowLeft /> Keluarkan
          </Button>
        </div>
        <SisiDaftar {...dasar} judul={judulKanan} items={hasil} tanda={kanan} setTanda={setKanan} kosong="Belum ada yang dipilih" />
      </div>
      {maks !== undefined && (
        <p className="u-pindah-info" data-tone={lebih ? 'danger' : undefined}>
          {lebih ? `Paling banyak ${maks} butir. Kurangi ${value.length + tambah.length - maks} tanda.` : `${value.length} dari paling banyak ${maks} dipilih`}
        </p>
      )}
      <VisuallyHidden role="status">{pesan}</VisuallyHidden>
    </div>
  );
}
