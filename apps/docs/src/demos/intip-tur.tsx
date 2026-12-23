import * as React from 'react';
import { Copy, Pencil, Trash2 } from 'lucide-react';
import { Button, KartuIntip, MenuKonteks, TombolPisah, TurPanduan } from 'unipo-ui';
import type { DemoMeta } from '../registry';

export const meta: DemoMeta = {
  title: 'Menu konteks, kartu intip, dan tur',
  category: 'Overlay',
  layout: 'narrow',
  order: 60,
  badge: 'baru',
  description: 'Menu klik kanan, ringkasan saat tautan disorot, tombol dengan pilihan tambahan, dan panduan langkah demi langkah untuk halaman baru.',
  importLine: "import { MenuKonteks, KartuIntip, TombolPisah, TurPanduan, useTurSekali } from 'unipo-ui';",
  demos: { Konteks: 'Menu klik kanan', Intip: 'Kartu intip pada tautan', Pisah: 'Tombol dengan pilihan lain', Tur: 'Tur panduan' },
  props: [
    ['<MenuKonteks items>', 'MenuEntry[]', 'Butir menu yang sama dengan komponen Menu. Terbuka lewat klik kanan, tekan lama, atau Shift+F10.'],
    ['<KartuIntip href>', 'string', 'Tautan tetap berfungsi tanpa kartu, jadi isi kartu hanya pelengkap.'],
    ['<TurPanduan langkah>', 'LangkahTur[]', 'Sasaran (selector atau ref), judul, dan isi. Langkah tanpa sasaran di halaman dilewati.'],
    ['useTurSekali(kunci)', '[boolean, () => void]', 'Tampilkan tur sekali saja per perangkat.'],
  ],
  notes: ['Aksi di menu konteks harus tersedia juga di tempat lain (mis. tombol baris), karena menu klik kanan tidak terlihat.'],
};

const AKSI = [
  { label: 'Ubah', icon: <Pencil />, onSelect: () => {} },
  { label: 'Salin', icon: <Copy />, onSelect: () => {} },
  { label: 'Hapus', icon: <Trash2 />, destructive: true, onSelect: () => {} },
];

export function Konteks() {
  return (
    <MenuKonteks items={AKSI}>
      <div tabIndex={0} style={{ padding: '2rem', textAlign: 'center', border: '1px dashed var(--u-border)', borderRadius: 'var(--u-radius-lg)' }}>
        Klik kanan atau tekan lama di sini
      </div>
    </MenuKonteks>
  );
}

export function Intip() {
  return (
    <p>
      Dosen pengampu:{' '}
      <KartuIntip href="#/intip-tur" label="Dewi Gobel, M.Kom.">
        <b>Dewi Gobel, M.Kom.</b>
        <p style={{ margin: 0 }}>Informatika, Lektor. Mengampu 3 kelas semester ini.</p>
      </KartuIntip>
    </p>
  );
}

export function Pisah() {
  return (
    <TombolPisah onClick={() => {}} items={[{ label: 'Simpan sebagai draf', onSelect: () => {} }, { label: 'Simpan dan buat baru', onSelect: () => {} }]}>
      Simpan
    </TombolPisah>
  );
}

export function Tur() {
  const [buka, setBuka] = React.useState(false);
  return (
    <>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Button id="tur-krs" variant="outline">Isi KRS</Button>
        <Button id="tur-nilai" variant="outline">Lihat nilai</Button>
        <Button onClick={() => setBuka(true)}>Mulai tur</Button>
      </div>
      <TurPanduan
        buka={buka}
        onTutup={() => setBuka(false)}
        langkah={[
          { sasaran: '#tur-krs', judul: 'Isi KRS', isi: 'Pilih mata kuliah untuk semester berjalan dari sini.' },
          { sasaran: '#tur-nilai', judul: 'Lihat nilai', isi: 'Nilai muncul setelah dosen menerbitkannya.' },
        ]}
      />
    </>
  );
}
