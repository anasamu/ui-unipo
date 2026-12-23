import * as React from 'react';
import { Card, CardContent, GeserBanding, Karosel, PanelBagi, PenampilGambar } from 'unipo-ui';
import type { DemoMeta } from '../registry';

export const meta: DemoMeta = {
  title: 'Karosel, galeri, dan panel bagi',
  category: 'Tampilan data',
  layout: 'full',
  order: 61,
  badge: 'baru',
  description: 'Slide yang digeser dengan jari atau tombol, galeri foto dengan tampilan besar, dua panel dengan lebar yang bisa diatur, dan pembanding sebelum/sesudah.',
  importLine: "import { Karosel, PenampilGambar, PanelBagi, GeserBanding } from 'unipo-ui';",
  demos: { Penuh: 'Karosel satu slide', Kartu: 'Karosel kartu', Galeri: 'Galeri mosaik', GaleriPita: 'Galeri pita', Bagi: 'Dua panel', Banding: 'Sebelum dan sesudah' },
  props: [
    ['<Karosel varian>', "'penuh' | 'intip' | 'kartu'", 'Satu slide, slide berikutnya terlihat sebagian, atau beberapa kartu sejajar.'],
    ['<Karosel kontrol>', "'kaki' | 'sisi'", 'Letak tombol geser.'],
    ['<PenampilGambar varian>', "'kisi' | 'mosaik' | 'pita'", 'Susunan foto kecil. Klik membuka tampilan besar.'],
    ['<PanelBagi simpan>', 'string', 'Ingat lebar panel di perangkat pengguna dengan kunci ini.'],
    ['<GeserBanding rasio>', 'string', 'Perbandingan sisi, mis. "16 / 9".'],
  ],
  notes: ['Karosel tidak berputar sendiri: pengguna yang menentukan kapan slide berganti.'],
};

const gambar = (langit: string, bukit: string, depan: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675"><rect width="1200" height="675" fill="${langit}"/><circle cx="930" cy="170" r="62" fill="#fff" opacity=".75"/><path d="M0 430 260 270 470 400 760 220 1200 440V675H0Z" fill="${bukit}"/><path d="M0 520Q300 440 640 520T1200 500V675H0Z" fill="${depan}"/></svg>`)}`;
const FOTO = [
  { src: gambar('#bcd7e6', '#5f8a7a', '#33594c'), alt: 'Perbukitan pagi hari', keterangan: 'Lokasi KKN, pekan pertama' },
  { src: gambar('#f0d9b5', '#a8744f', '#6b4430'), alt: 'Perbukitan sore hari', keterangan: 'Lokasi KKN, pekan kedua' },
  { src: gambar('#c9d3dc', '#7b8b99', '#46525d'), alt: 'Perbukitan mendung' },
  { src: gambar('#d5e4c3', '#7c9a56', '#4b6332'), alt: 'Perbukitan hijau' },
  { src: gambar('#e3cfd6', '#8f6476', '#573a49'), alt: 'Perbukitan senja' },
  { src: gambar('#c2e0dc', '#4d8f8a', '#2c5b58'), alt: 'Perbukitan pesisir' },
];
const isi: React.CSSProperties = { width: '100%', height: '100%', objectFit: 'cover', display: 'block' };

export function Penuh() {
  return (
    <Karosel aria-label="Foto kegiatan KKN" kontrol="sisi">
      {FOTO.slice(0, 4).map((f) => (
        <img key={f.alt} src={f.src} alt={f.alt} style={{ ...isi, aspectRatio: '21 / 9' }} />
      ))}
    </Karosel>
  );
}

export function Kartu() {
  return (
    <Karosel aria-label="Pengumuman" varian="kartu" lebarKartu={260}>
      {['Pengisian KRS semester genap', 'Jadwal ujian akhir semester', 'Pendaftaran wisuda gelombang II', 'Beasiswa prestasi 2027', 'Libur akhir tahun'].map((j, i) => (
        <Card key={j}>
          <CardContent>
            <b>{j}</b>
            <p style={{ margin: 0, color: 'var(--u-muted-foreground)' }}>{12 + i * 3} Januari 2027</p>
          </CardContent>
        </Card>
      ))}
    </Karosel>
  );
}

export function Galeri() {
  return <PenampilGambar gambar={FOTO} varian="mosaik" maks={5} />;
}
export function GaleriPita() {
  return <PenampilGambar gambar={FOTO} varian="pita" />;
}

export function Bagi() {
  return (
    <PanelBagi awal={35} tinggi={260} aria-label="Ubah lebar daftar surat">
      <div style={{ padding: '1rem' }}>
        <b>Surat masuk</b>
        <p>Undangan rapat senat</p>
        <p>Permohonan data akreditasi</p>
      </div>
      <div style={{ padding: '1rem' }}>
        <b>Undangan rapat senat</b>
        <p>Rapat dilaksanakan pada Senin, 11 Januari 2027 pukul 09.00 WITA di ruang sidang rektorat.</p>
      </div>
    </PanelBagi>
  );
}

export function Banding() {
  return <GeserBanding labelSebelum="Pekan 1" labelSesudah="Pekan 2" sebelum={<img src={FOTO[0]!.src} alt="Lokasi pada pekan 1" style={isi} />} sesudah={<img src={FOTO[1]!.src} alt="Lokasi pada pekan 2" style={isi} />} />;
}
