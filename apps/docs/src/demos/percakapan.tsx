import * as React from 'react';
import { DaftarVirtual, GulirMuat, HitungMundur, Komentar, type ButirKomentar } from 'unipo-ui';
import type { DemoMeta } from '../registry';

export const meta: DemoMeta = {
  title: 'Komentar, hitung mundur, daftar panjang',
  category: 'Tampilan data',
  layout: 'narrow',
  order: 63,
  badge: 'baru',
  description: 'Percakapan bertingkat, sisa waktu sampai batas akhir, serta daftar ribuan baris yang tetap ringan.',
  importLine: "import { Komentar, HitungMundur, DaftarVirtual, GulirMuat } from 'unipo-ui';",
  demos: { Utas: 'Komentar dengan balasan', Mundur: 'Hitung mundur', Virtual: 'Daftar 5.000 baris', Muat: 'Muat saat digulir' },
  props: [
    ['<Komentar onKirim>', '(isi, induk) => Promise<void>', 'Bila gagal, tulisan pengguna tetap ada dan pesannya tampil.'],
    ['<HitungMundur sampai>', 'string', 'Waktu tanpa zona dianggap WITA.'],
    ['<DaftarVirtual perkiraan>', 'number', 'Perkiraan tinggi baris; tinggi sebenarnya diukur sendiri.'],
    ['<GulirMuat otomatis>', 'number', 'Berapa kali memuat sendiri sebelum berganti tombol.'],
  ],
};

const lalu = (menit: number) => new Date(Date.now() - menit * 60_000).toISOString();
export function Utas() {
  const [d, setD] = React.useState<ButirKomentar[]>(() => [
    {
      id: '1',
      nama: 'Dewi Gobel',
      peran: 'Pembimbing',
      waktu: lalu(180),
      isi: 'Tambahkan sumber data pada Bab 2, lalu perjelas batas penelitian.',
      balasan: [{ id: '2', nama: 'Rizky Saputra', waktu: lalu(45), isi: 'Sudah saya tambahkan di halaman 14.' }],
    },
  ]);
  return (
    <Komentar
      items={d}
      onKirim={(isi, induk) => {
        const baru = { id: String(Date.now()), nama: 'Rizky Saputra', waktu: new Date().toISOString(), isi };
        setD((s) => (induk ? s.map((k) => (k.id === induk ? { ...k, balasan: [...(k.balasan ?? []), baru] } : k)) : [...s, baru]));
      }}
    />
  );
}

export function Mundur() {
  const [sampai] = React.useState(() => new Date(Date.now() + 2 * 864e5 + 5 * 36e5).toISOString());
  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <HitungMundur sampai={sampai} label="Pengisian KRS ditutup dalam" />
      <HitungMundur sampai={sampai} varian="teks" label="Sisa waktu" />
    </div>
  );
}

const BANYAK = Array.from({ length: 5000 }, (_, i) => `Catatan aktivitas ke-${(i + 1).toLocaleString('id-ID')}`);
export function Virtual() {
  return (
    <DaftarVirtual aria-label="Catatan aktivitas" items={BANYAK} itemKey={(_, i) => i} tinggi={280} perkiraan={44}>
      {(x) => <div style={{ padding: '0.625rem 1rem', borderBottom: '1px solid var(--u-border)' }}>{x}</div>}
    </DaftarVirtual>
  );
}

export function Muat() {
  const [n, setN] = React.useState(5);
  const [memuat, setMemuat] = React.useState(false);
  return (
    <GulirMuat
      adaLagi={n < 15}
      memuat={memuat}
      otomatis={0}
      ringkasan={`Menampilkan ${n} dari 15`}
      onMuat={() => {
        setMemuat(true);
        setTimeout(() => {
          setN((x) => x + 5);
          setMemuat(false);
        }, 500);
      }}
    >
      <ul style={{ margin: 0, paddingInlineStart: '1.25rem' }}>
        {BANYAK.slice(0, n).map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </GulirMuat>
  );
}
