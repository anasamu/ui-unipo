'use client';
import * as React from 'react';
import { Send } from 'lucide-react';
import { Button, Skeleton } from '../components/actions';
import { PenampilJson } from '../components/banding';
import { DataTable } from '../components/data-table';
import { Empty } from '../components/display';
import { PanelForm, type PanelFormProps } from '../components/formulir';
import { useToast } from '../components/overlays';
import { cn } from '../lib/cn';
import { GalatApi } from '../siakad/galat';
import { invalidateSiakad, pesanGalat, useSiakad, useSiakadQuery } from '../siakad/provider';
import { isiPath, judulOperasi, labelKolom, paramPath, pilihKolom, punyaScope } from './aturan';
import { FormulirSkema, useFormulirSkema, type FormulirSkemaProps } from './isian';
import { useEndpoint, useKatalog, type RujukanEndpoint } from './katalog';
import { FormOperasi } from './modul';
import { DetailBaris, NilaiSel } from './tampil';
import type { Baris, Operasi, Skema } from './tipe';

// Komponen untuk endpoint /api/v1 mana pun. TabelEndpoint ada di kelola.tsx karena berbagi isi dengan TabelSumber.

type Jalur = Record<string, string | number>;
const jalurKurang = (op: Operasi, jalur: Jalur | undefined) => paramPath(op.path).filter((p) => jalur?.[p] == null || jalur[p] === '');
const butirObjek = (v: unknown): v is Baris[] => Array.isArray(v) && v.length > 0 && v.every((x) => x !== null && typeof x === 'object' && !Array.isArray(x));
const objek = (v: unknown): v is Baris => v !== null && typeof v === 'object' && !Array.isArray(v);

// ================================================================ RincianEndpoint
export interface RincianEndpointProps {
  /** Endpoint GET, mis. `'GET /v1/mahasiswa/{nim}'`. */
  endpoint: RujukanEndpoint;
  jalur?: Jalur;
  query?: Record<string, string | number | boolean | undefined>;
  /** Isian yang ditampilkan dan urutannya. Bawaan semua. */
  kolom?: string[];
  sembunyi?: string[];
  /** Ganti seluruh tampilan, tetap memakai pemuatan dan galat bawaan. */
  children?: (data: Baris) => React.ReactNode;
  className?: string;
}

function TabelKecil({ nama, baris, skema }: { nama: string; baris: Baris[]; skema?: Skema }) {
  const { semua, awal } = pilihKolom(skema, baris, 5);
  return (
    <DataTable<Baris>
      rows={baris}
      rowKey={(b) => String(b.id ?? JSON.stringify(b))}
      columns={semua.map((k) => ({
        key: k,
        header: labelKolom(k),
        label: labelKolom(k),
        defaultHidden: !awal.includes(k),
        cell: (b: Baris) => <NilaiSel nama={k} value={b[k]} skema={skema?.pr?.[k]} />,
      }))}
      pagination={baris.length > 10}
      perPage={10}
      densityToggle={false}
      caption={labelKolom(nama)}
    />
  );
}

/** Rincian satu data dari endpoint mana pun. Isi bersarang tampil sebagai bagian sendiri; daftar di dalamnya menjadi tabel. */
export function RincianEndpoint({ endpoint, jalur, query, kolom, sembunyi = [], children, className }: RincianEndpointProps) {
  const e = useEndpoint(endpoint);
  const op = e.op;
  const kurang = op ? jalurKurang(op, jalur) : [];
  const siap = !!op && op.m === 'GET' && !kurang.length;
  const path = op ? isiPath(op.path, jalur ?? {}) : '';
  const q = useSiakadQuery<unknown>([`katalog:${path}`, query ?? {}], (s, signal) => s.request<unknown>({ method: 'GET', path, query: query as never, public: Boolean(op?.pub) }, { signal }), { enabled: siap });
  if (e.error) return <GalatApi error={e.error} title="Endpoint tidak dapat dimuat" />;
  if (op && op.m !== 'GET') return <Empty title="Endpoint ini mengirim data" description="Pakai FormEndpoint untuk endpoint selain GET." bordered />;
  if (kurang.length) return <Empty title={`Pilih ${kurang.map((k) => labelKolom(k).toLowerCase()).join(' dan ')} lebih dulu`} bordered />;
  if (q.error) return <GalatApi error={q.error} title="Data tidak dapat dimuat" onRetry={q.refetch} />;
  if (q.data === undefined && (q.loading || e.loading)) return <Skeleton height={200} />;
  const data = q.data;
  if (data == null) return <Empty title="Belum ada data" bordered />;
  if (Array.isArray(data)) return butirObjek(data) ? <TabelKecil nama="data" baris={data} skema={e.skemaBaris} /> : <PenampilJson data={data} />;
  if (!objek(data)) return <p className="u-rincian-nilai">{String(data)}</p>;
  if (children) return <div className={className}>{children(data)}</div>;
  const kunci = (kolom ?? Object.keys(data)).filter((k) => k in data && !sembunyi.includes(k));
  const bagian = kunci.filter((k) => butirObjek(data[k]) || (objek(data[k]) && Object.keys(data[k]).length > 0));
  const datar = kunci.filter((k) => !bagian.includes(k));
  return (
    <div className={cn('u-rincian', className)}>
      {datar.length > 0 && <DetailBaris baris={data} skema={e.skemaBaris} kolom={kolom ? datar : undefined} sembunyi={[...sembunyi, ...bagian]} />}
      {bagian.map((k) => {
        const s = e.skemaBaris?.pr?.[k];
        return (
          <section key={k}>
            <h3>{labelKolom(k)}</h3>
            {butirObjek(data[k]) ? <TabelKecil nama={k} baris={data[k]} skema={s?.i} /> : <DetailBaris baris={data[k]} skema={s} />}
          </section>
        );
      })}
    </div>
  );
}

// ================================================================ FormEndpoint
export interface FormEndpointProps
  extends Pick<FormulirSkemaProps, 'bagian' | 'sisa' | 'columns' | 'lebar' | 'render' | 'opsi' | 'label' | 'keterangan' | 'setelah' | 'query' | 'kolom' | 'sembunyi'>,
    Pick<PanelFormProps, 'open' | 'onOpenChange' | 'trigger' | 'size'> {
  /** Endpoint POST, PUT, PATCH, atau DELETE, mis. `'POST /v1/helpdesk/tiket'`. */
  endpoint: RujukanEndpoint;
  jalur?: Jalur;
  /** Data yang sudah ada (mode ubah): isian terisi dan hanya perubahan yang dikirim. */
  data?: Baris | null;
  /** Nilai awal untuk data baru. */
  nilai?: Record<string, unknown>;
  /** `sebaris` di dalam halaman, `sheet` panel samping, atau `dialog`. */
  tampilan?: 'sebaris' | 'sheet' | 'dialog';
  judul?: React.ReactNode;
  labelKirim?: React.ReactNode;
  /** Ubah isi kiriman tepat sebelum dikirim. */
  olahBody?: (body: Record<string, unknown>) => Record<string, unknown>;
  onSelesai?: (hasil: unknown) => void;
  /** Pesan setelah berhasil. */
  pesanSelesai?: string;
  className?: string;
}

/**
 * Formulir untuk endpoint tulis mana pun. Isian, tanda wajib, pilihan, dan batasnya diambil dari keterangan API; galat 422
 * dari server tampil di isian yang bersangkutan.
 */
export function FormEndpoint({ endpoint, ...props }: FormEndpointProps) {
  const e = useEndpoint(endpoint);
  if (e.loading) return props.trigger ?? (props.tampilan === 'sheet' || props.tampilan === 'dialog' ? null : <Skeleton height={240} />);
  if (e.error || !e.op) return <GalatApi error={e.error} title="Endpoint tidak dapat dimuat" />;
  if (e.op.m === 'GET') return <Empty title="Endpoint ini hanya membaca data" description="Pakai TabelEndpoint atau RincianEndpoint untuk endpoint GET." bordered />;
  return <FormEndpointDalam key={e.op.id} op={e.op} {...props} />;
}

function FormEndpointDalam({ op, jalur, data, nilai, tampilan = 'sebaris', judul, labelKirim, olahBody, onSelesai, pesanSelesai = 'Tersimpan', className, open, onOpenChange, trigger, size, sembunyi = [], ...tata }: Omit<FormEndpointProps, 'endpoint'> & { op: Operasi }) {
  const siakad = useSiakad();
  const toast = useToast();
  const { scopes } = useKatalog();
  const skema = op.b?.s;
  const form = useFormulirSkema(skema, { data: data ?? undefined, nilai });
  const [sibuk, setSibuk] = React.useState(false);
  const [galat, setGalat] = React.useState<unknown>(null);
  const [isianSalah, setIsianSalah] = React.useState(false);
  const kurang = jalurKurang(op, jalur);
  const izin = punyaScope(op, scopes);
  const nama = judul ?? judulOperasi(op);
  // Isian yang sudah ditentukan lewat jalur tidak ditanyakan lagi.
  const tutup = [...sembunyi, ...paramPath(op.path)];

  /** true = terkirim, false = ada isian yang salah; galat lain dilempar. */
  const kirim = async (): Promise<boolean> => {
    let body: Record<string, unknown> | FormData | undefined;
    if (skema) {
      const b = form.kirim();
      if (!b) return false;
      body = olahBody && !(b instanceof FormData) ? olahBody(b) : b;
    }
    try {
      const r = await siakad.request<unknown>({
        method: op.m,
        path: isiPath(op.path, jalur ?? {}),
        body: body ?? (op.m === 'POST' ? {} : undefined),
        multipart: typeof FormData !== 'undefined' && body instanceof FormData,
        public: Boolean(op.pub),
      });
      toast.add({ title: pesanSelesai, type: 'success' });
      invalidateSiakad();
      if (!data) form.reset();
      onSelesai?.(r.data);
      return true;
    } catch (e) {
      if (form.galatServer(e)) return false;
      throw e;
    }
  };

  if (kurang.length) return tampilan === 'sebaris' ? <Empty title={`Pilih ${kurang.map((k) => labelKolom(k).toLowerCase()).join(' dan ')} lebih dulu`} bordered /> : null;
  const isi = skema ? <FormulirSkema skema={skema} form={form} sembunyi={tutup} disabled={!izin} {...tata} /> : <p className="u-field-description">Tidak ada isian. Tekan tombol untuk melanjutkan.</p>;
  if (tampilan !== 'sebaris')
    return (
      <PanelForm
        open={open}
        onOpenChange={(o) => {
          onOpenChange?.(o);
          if (!o) form.reset();
        }}
        trigger={trigger}
        size={size}
        tampilan={tampilan}
        title={nama}
        berubah={form.berubah()}
        labelSimpan={labelKirim ?? 'Simpan'}
        disabled={!izin}
        className={className}
        onSimpan={async () => ((await kirim()) ? undefined : 'Periksa isian yang ditandai.')}
      >
        {isi}
      </PanelForm>
    );
  return (
    <form
      className={cn('u-form-endpoint', className)}
      noValidate
      aria-label={typeof nama === 'string' ? nama : judulOperasi(op)}
      onSubmit={(ev) => {
        ev.preventDefault();
        if (sibuk || !izin) return;
        setSibuk(true);
        setGalat(null);
        setIsianSalah(false);
        kirim()
          .then((ok) => setIsianSalah(!ok), setGalat)
          .finally(() => setSibuk(false));
      }}
    >
      {judul && <h3>{judul}</h3>}
      {isi}
      {galat ? <GalatApi error={galat} title={pesanGalat(galat)} /> : null}
      <div className="u-form-endpoint-aksi">
        {isianSalah && <p role="alert">Periksa isian yang ditandai.</p>}
        {!izin && <small>Akun Anda belum punya izin untuk mengirim data ini.</small>}
        <Button type="submit" loading={sibuk} disabled={!izin}>
          {labelKirim ?? (
            <>
              <Send /> Kirim
            </>
          )}
        </Button>
      </div>
    </form>
  );
}

// ================================================================ UjiEndpoint
/** Coba satu endpoint: isi parameter dan isian, jalankan, lalu lihat hasilnya. Untuk dokumentasi dan alat pengembang. */
export function UjiEndpoint({ endpoint, jalur, onSelesai }: { endpoint: RujukanEndpoint; jalur?: Jalur; onSelesai?: (data: unknown) => void }) {
  const e = useEndpoint(endpoint);
  if (e.loading) return <Skeleton height={240} />;
  if (e.error || !e.op) return <GalatApi error={e.error} title="Endpoint tidak dapat dimuat" />;
  return <FormOperasi key={e.op.id} op={e.op} nilaiPath={jalur} onSelesai={onSelesai} />;
}
