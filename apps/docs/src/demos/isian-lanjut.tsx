import * as React from 'react';
import { Field, IsianPola, IsianSandi, PotongGambar, TandaTangan } from 'unipo-ui';
import type { DemoMeta } from '../registry';

export const meta: DemoMeta = {
  title: 'Isian khusus',
  category: 'Formulir',
  layout: 'narrow',
  order: 60,
  badge: 'baru',
  description: 'Kata sandi dengan aturan yang tercentang saat diketik, nomor berpola (NIK, NPWP, telepon), tanda tangan, dan pemotong foto.',
  importLine: "import { IsianSandi, IsianPola, TandaTangan, PotongGambar, hasilPotong } from 'unipo-ui';",
  demos: { Sandi: 'Kata sandi baru', Pola: 'Nomor berpola', Tanda: 'Tanda tangan', Potong: 'Potong foto profil' },
  props: [
    ['<IsianSandi jenis>', "'masuk' | 'baru'", 'Mengatur saran pengelola kata sandi dan aturan yang ditampilkan.'],
    ['<IsianPola pola>', 'NamaPolaIsian | string', 'nik, npwp, nidn, nuptk, telepon, kodePos, atau pola sendiri: 0 untuk angka, A untuk huruf.'],
    ['<IsianPola onValueChange>', '(nilai, lengkap) => void', 'Nilai polos tanpa pemisah.'],
    ['<TandaTangan onUbah>', '(png: Blob | null) => void', 'Gambar berlatar transparan setiap goresan selesai.'],
    ['<PotongGambar onUbah>', '(area: AreaPotong) => void', 'Bagian yang dipilih. hasilPotong() mengubahnya menjadi berkas.'],
  ],
};

export function Sandi() {
  const [v, setV] = React.useState('kampus');
  return (
    <Field label="Kata sandi baru">
      <IsianSandi jenis="baru" value={v} onValueChange={setV} />
    </Field>
  );
}

export function Pola() {
  const [nik, setNik] = React.useState('');
  const [npwp, setNpwp] = React.useState('091234567890123');
  const [plat, setPlat] = React.useState('DM1234AB');
  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <Field label="NIK" description="16 angka sesuai KTP">
        <IsianPola pola="nik" value={nik} onValueChange={setNik} />
      </Field>
      <Field label="NPWP">
        <IsianPola pola="npwp" value={npwp} onValueChange={setNpwp} />
      </Field>
      <Field label="Nomor kendaraan">
        <IsianPola pola="AA 0000 AA" value={plat} onValueChange={setPlat} />
      </Field>
    </div>
  );
}

export function Tanda() {
  const [ada, setAda] = React.useState(false);
  return (
    <Field label="Tanda tangan" description={ada ? 'Sudah ditandatangani' : 'Gambar dengan jari, pena, atau tetikus'}>
      <TandaTangan onUbah={(b) => setAda(!!b)} />
    </Field>
  );
}

const FOTO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600"><rect width="900" height="600" fill="#b9cbd6"/><path d="M230 600c0-150 90-210 220-210s220 60 220 210Z" fill="#33594c"/><circle cx="450" cy="250" r="110" fill="#d9a87e"/><path d="M335 240c0-90 50-130 115-130s115 40 115 130c-40-50-70-60-115-60s-75 10-115 60Z" fill="#2b2320"/></svg>')}`;
export function Potong() {
  const [a, setA] = React.useState('');
  return (
    <>
      <PotongGambar src={FOTO} bentuk="bulat" onUbah={(x) => setA(`${Math.round(x.w * 100)}% lebar foto dipakai`)} />
      <p aria-live="polite">{a}</p>
    </>
  );
}
