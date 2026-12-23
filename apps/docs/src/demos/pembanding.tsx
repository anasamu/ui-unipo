import { BandingTeks, Button, PenampilJson, TabelBanding } from 'unipo-ui';
import type { DemoMeta } from '../registry';

export const meta: DemoMeta = {
  title: 'Pembanding dan penampil data',
  category: 'Tampilan data',
  layout: 'full',
  order: 62,
  badge: 'baru',
  description: 'Membandingkan beberapa pilihan berdampingan, melihat perubahan naskah, dan membaca data mentah.',
  importLine: "import { TabelBanding, BandingTeks, PenampilJson } from 'unipo-ui';",
  demos: { Tabel: 'Bandingkan pilihan', Teks: 'Perubahan naskah', Dampingan: 'Naskah bersebelahan', Baris: 'Perubahan per baris', Json: 'Data mentah' },
  props: [
    ['<TabelBanding saringBeda>', 'boolean', 'Sakelar untuk menampilkan hanya baris yang berbeda.'],
    ['<BandingTeks varian>', "'sebaris' | 'baris' | 'dampingan'", 'Perubahan di dalam paragraf, per baris bernomor, atau bersebelahan.'],
    ['<BandingTeks konteks>', 'number', 'Jumlah baris sama yang tetap tampil di sekitar perubahan.'],
    ['<PenampilJson buka>', 'number', 'Kedalaman yang terbuka saat pertama tampil.'],
  ],
};

export function Tabel() {
  return (
    <TabelBanding
      aria-label="Perbandingan jalur masuk"
      saringBeda
      kolom={[
        { id: 'prestasi', judul: 'Prestasi', aksi: <Button size="sm" variant="outline">Pilih</Button> },
        { id: 'reguler', judul: 'Reguler', utama: 'Paling banyak dipilih', aksi: <Button size="sm">Pilih</Button> },
        { id: 'rpl', judul: 'RPL', aksi: <Button size="sm" variant="outline">Pilih</Button> },
      ]}
      baris={[
        { label: 'Ujian tulis', nilai: { prestasi: false, reguler: true, rpl: false } },
        { label: 'Wawancara', nilai: { prestasi: true, reguler: true, rpl: true } },
        { label: 'Pengakuan SKS', nilai: { prestasi: false, reguler: false, rpl: true } },
        { label: 'Lama seleksi', nilai: { prestasi: '7 hari', reguler: '14 hari', rpl: '30 hari' } },
      ]}
    />
  );
}

const LAMA = 'Mahasiswa wajib hadir paling sedikit 75 persen dari jumlah pertemuan.\nMahasiswa yang sakit melampirkan surat dokter.\nNilai diumumkan paling lambat 14 hari setelah ujian.';
const BARU = 'Mahasiswa aktif wajib hadir paling sedikit 80 persen dari jumlah pertemuan.\nMahasiswa yang sakit melampirkan surat dokter.\nNilai diumumkan paling lambat 7 hari setelah ujian.';
export function Teks() {
  return <BandingTeks lama={LAMA} baru={BARU} />;
}
export function Dampingan() {
  return <BandingTeks varian="dampingan" lama={LAMA} baru={BARU} labelLama="Edisi 2025" labelBaru="Edisi 2026" />;
}
export function Baris() {
  return <BandingTeks varian="baris" lama={LAMA} baru={BARU} />;
}
export function Json() {
  return <PenampilJson data={{ data: [{ nim: '2155201101', nama: 'Siti Rahmawati', aktif: true, ipk: 3.62, wali: null }], meta: { page: 1, per_page: 20, total: 1 } }} buka={3} />;
}
