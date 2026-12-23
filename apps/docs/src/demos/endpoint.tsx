import { FormEndpoint, RincianEndpoint, TabelEndpoint, UjiEndpoint } from 'unipo-ui/katalog';
import type { DemoMeta } from '../registry';

export const meta: DemoMeta = {
  title: 'Komponen untuk endpoint mana pun',
  category: 'Terhubung SDK',
  layout: 'full',
  order: 3,
  badge: 'baru',
  description: 'Tulis metode dan jalur endpoint, lalu tabel, rincian, atau formulirnya jadi. Kolom, saringan, isian wajib, pilihan, dan pesan galat diambil dari keterangan API.',
  importLine: "import { TabelEndpoint, RincianEndpoint, FormEndpoint, UjiEndpoint } from 'unipo-ui/katalog';",
  demos: { Tabel: 'Tabel dari endpoint daftar', Rincian: 'Rincian satu data', Form: 'Formulir kirim data', Uji: 'Coba endpoint' },
  props: [
    ['endpoint', 'string | { metode, jalur }', "Mis. 'GET /v1/mahasiswa', atau hasil cariEndpoint() dari unipo-siakad-sdk/katalog."],
    ['jalur', 'Record<string, string | number>', 'Nilai {nama} di jalur, mis. { nim: "2025001" }. Selama kosong, server tidak dipanggil.'],
    ['<TabelEndpoint kolom sel query>', '', 'Pilih kolom, ganti isi sel, atau tetapkan saringan.'],
    ['<FormEndpoint tampilan>', "'sebaris' | 'sheet' | 'dialog'", 'Di dalam halaman, panel samping, atau dialog.'],
    ['<FormEndpoint data>', 'object', 'Mode ubah: isian terisi dan hanya perubahan yang dikirim.'],
  ],
  notes: ['Bungkus aplikasi dengan <UnipoProvider>. Arahkan baseUrl ke server aplikasi Anda sendiri supaya kunci API tidak pernah sampai ke browser.'],
};

export function Tabel() {
  return <TabelEndpoint endpoint="GET /v1/mahasiswa" judul="Mahasiswa" kunci="nim" perPage={10} />;
}
export function Rincian() {
  return <RincianEndpoint endpoint="GET /v1/helpdesk/tiket/{id}" jalur={{ id: 1 }} />;
}
export function Form() {
  return <FormEndpoint endpoint="POST /v1/helpdesk/tiket" labelKirim="Kirim tiket" pesanSelesai="Tiket terkirim" />;
}
export function Uji() {
  return <UjiEndpoint endpoint="GET /v1/referensi/prodi" />;
}
