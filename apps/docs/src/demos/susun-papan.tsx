import * as React from 'react';
import { Badge, DaftarUrut, PapanKanban, PindahDaftar, terapkanPindah } from 'unipo-ui';
import type { DemoMeta } from '../registry';

export const meta: DemoMeta = {
  title: 'Susun, papan, dan pindah daftar',
  category: 'Tampilan data',
  layout: 'full',
  order: 60,
  badge: 'baru',
  description: 'Mengurutkan daftar, memindahkan kartu antar tahap, dan memilih dari daftar panjang. Semuanya bisa dengan tetikus, sentuhan, atau papan ketik (fokus ke pegangan, lalu tombol panah).',
  importLine: "import { DaftarUrut, PapanKanban, PindahDaftar, terapkanPindah } from 'unipo-ui';",
  demos: { Papan: 'Papan tahap pengajuan', Urut: 'Daftar yang bisa diurutkan', UrutBaris: 'Daftar urut dalam satu bingkai', Pindah: 'Pilih mata kuliah dengan batas jumlah' },
  props: [
    ['<PapanKanban onPindah>', '(p: PindahKartu) => void', 'Berisi id, kolom asal, kolom tujuan, dan posisi. Terapkan ke data dengan terapkanPindah().'],
    ['<PapanKanban boleh>', '(item, ke) => boolean', 'Larang pemindahan tertentu. Kolom terlarang tidak menerima kartu dan dilewati tombol panah.'],
    ['<DaftarUrut onUrut>', '(items, pindah) => void', 'Urutan baru, siap disimpan.'],
    ['<DaftarUrut varian>', "'kartu' | 'baris' | 'polos'", 'Bingkai per butir, satu bingkai bersama, atau tanpa bingkai.'],
    ['<PindahDaftar maks>', 'number', 'Batas jumlah yang boleh dipilih.'],
  ],
  notes: ['Pemindahan diumumkan ke pembaca layar, dan animasinya mengikuti pengaturan "kurangi gerakan" perangkat.'],
};

interface Ajuan { id: string; judul: string; unit: string; tahap: string }
const AJUAN: Ajuan[] = [
  { id: 'a1', judul: 'Surat keterangan aktif kuliah', unit: 'Informatika', tahap: 'baru' },
  { id: 'a2', judul: 'Peminjaman aula rektorat', unit: 'BEM', tahap: 'baru' },
  { id: 'a3', judul: 'Legalisir ijazah', unit: 'Alumni', tahap: 'proses' },
  { id: 'a4', judul: 'Cuti akademik', unit: 'Manajemen', tahap: 'proses' },
  { id: 'a5', judul: 'Pindah kelas', unit: 'Akuntansi', tahap: 'proses' },
  { id: 'a6', judul: 'Transkrip sementara', unit: 'Ilmu Hukum', tahap: 'selesai' },
];

export function Papan() {
  const [d, setD] = React.useState(AJUAN);
  return (
    <PapanKanban
      aria-label="Tahap pengajuan"
      kolom={[
        { id: 'baru', judul: 'Baru', nada: 'info' },
        { id: 'proses', judul: 'Diproses', nada: 'warning', batas: 3 },
        { id: 'selesai', judul: 'Selesai', nada: 'success' },
      ]}
      items={d}
      itemKey={(x) => x.id}
      itemLabel={(x) => x.judul}
      itemKolom={(x) => x.tahap}
      boleh={(x, ke) => !(x.tahap === 'selesai' && ke === 'baru')}
      onPindah={(p) => setD((s) => terapkanPindah(s, p, (x) => x.id, (x) => x.tahap, (x, tahap) => ({ ...x, tahap })))}
    >
      {(x) => (
        <>
          <b>{x.judul}</b>
          <small style={{ display: 'block', color: 'var(--u-muted-foreground)' }}>{x.unit}</small>
        </>
      )}
    </PapanKanban>
  );
}

const LANGKAH = ['Isi KRS', 'Persetujuan dosen wali', 'Bayar UKT', 'Cetak kartu studi'];
export function Urut() {
  const [d, setD] = React.useState(LANGKAH);
  return (
    <DaftarUrut aria-label="Langkah registrasi" items={d} itemKey={(x) => x} itemLabel={(x) => x} onUrut={setD} nomor>
      {(x) => x}
    </DaftarUrut>
  );
}

export function UrutBaris() {
  const [d, setD] = React.useState(LANGKAH);
  return (
    <DaftarUrut aria-label="Langkah registrasi" varian="baris" items={d} itemKey={(x) => x} itemLabel={(x) => x} onUrut={setD}>
      {(x) => x}
    </DaftarUrut>
  );
}

const MK = [
  { kode: 'IF201', nama: 'Struktur Data', sks: 3 },
  { kode: 'IF202', nama: 'Basis Data', sks: 3 },
  { kode: 'IF203', nama: 'Jaringan Komputer', sks: 3 },
  { kode: 'IF204', nama: 'Statistika', sks: 2 },
  { kode: 'IF205', nama: 'Interaksi Manusia dan Komputer', sks: 2 },
  { kode: 'IF206', nama: 'Rekayasa Perangkat Lunak', sks: 3 },
];
export function Pindah() {
  const [v, setV] = React.useState(['IF202']);
  return (
    <PindahDaftar
      items={MK}
      value={v}
      onValueChange={setV}
      itemKey={(x) => x.kode}
      itemToString={(x) => `${x.kode} ${x.nama}`}
      renderItem={(x) => (
        <>
          {x.nama} <Badge variant="neutral">{x.sks} SKS</Badge>
        </>
      )}
      judulKiri="Mata kuliah tersedia"
      judulKanan="Diambil"
      maks={4}
    />
  );
}
