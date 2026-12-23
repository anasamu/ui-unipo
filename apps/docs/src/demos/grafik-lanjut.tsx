import { BaganGantt, GrafikAreaTumpuk, GrafikRadar, GrafikSebar, PetaPanas, PetaPanasKalender, PetaPohon } from 'unipo-ui';
import type { DemoMeta } from '../registry';

export const meta: DemoMeta = {
  title: 'Grafik lanjutan',
  category: 'Statistik',
  layout: 'full',
  order: 60,
  badge: 'baru',
  description: 'Area bertumpuk, sebaran, radar, peta kepadatan, kalender aktivitas, peta proporsi, dan jadwal kegiatan. Semua nilainya juga tersedia sebagai teks bagi pembaca layar.',
  importLine: "import { GrafikAreaTumpuk, GrafikSebar, GrafikRadar, PetaPanas, PetaPanasKalender, PetaPohon, BaganGantt } from 'unipo-ui';",
  demos: { Tumpuk: 'Area bertumpuk', Sebar: 'Sebaran dengan garis kecenderungan', Radar: 'Radar', Panas: 'Peta kepadatan', Kalender: 'Kalender aktivitas', Pohon: 'Peta proporsi', Gantt: 'Jadwal kegiatan' },
  props: [
    ['<GrafikAreaTumpuk mode>', "'nilai' | 'persen'", 'Jumlah atau komposisi 100 persen.'],
    ['<GrafikSebar tren>', 'boolean', 'Garis kecenderungan linear. `ukuran` pada data menjadikannya grafik gelembung.'],
    ['<GrafikRadar sumbu>', 'string[]', 'Minimal tiga aspek, satu sampai tiga seri.'],
    ['<PetaPanasKalender onPilih>', '(tanggal, nilai) => void', 'Kotak hari bisa diklik.'],
    ['<BaganGantt skala>', "'pekan' | 'bulan'", 'Mulai sama dengan selesai digambar sebagai tonggak.'],
  ],
};

export function Tumpuk() {
  return (
    <GrafikAreaTumpuk
      aria-label="Mahasiswa aktif per fakultas"
      labels={['2021', '2022', '2023', '2024', '2025', '2026']}
      series={[
        { label: 'Ilmu Komputer', values: [320, 352, 401, 438, 470, 512] },
        { label: 'Ekonomi', values: [280, 291, 300, 322, 341, 350] },
        { label: 'Hukum', values: [150, 161, 158, 170, 182, 190] },
      ]}
    />
  );
}

export function Sebar() {
  return (
    <GrafikSebar
      aria-label="Kehadiran dan nilai akhir per kelas"
      labelX="Kehadiran (%)"
      labelY="Nilai akhir"
      tren
      minX={50}
      maksX={100}
      maksY={4}
      data={[[58, 2.1], [64, 2.4], [70, 2.5], [73, 2.9], [78, 2.7], [82, 3.1], [85, 3.0], [88, 3.4], [92, 3.3], [96, 3.7]].map(([x, y], i) => ({ x: x!, y: y!, label: `Kelas ${String.fromCharCode(65 + i)}`, grup: i % 2 ? 'Reguler' : 'Karyawan' }))}
    />
  );
}

export function Radar() {
  return (
    <GrafikRadar
      aria-label="Hasil evaluasi dosen"
      sumbu={['Pedagogik', 'Profesional', 'Kepribadian', 'Sosial', 'Ketepatan waktu']}
      maks={5}
      series={[
        { label: 'Semester ini', values: [4.2, 4.5, 4.7, 4.1, 3.8] },
        { label: 'Semester lalu', values: [3.9, 4.2, 4.6, 4.0, 3.2] },
      ]}
    />
  );
}

export function Panas() {
  return (
    <PetaPanas
      aria-label="Pemakaian ruang per jam"
      angka
      baris={['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat']}
      kolom={['08', '09', '10', '11', '13', '14', '15']}
      nilai={[[8, 12, 14, 11, 9, 7, 3], [6, 10, 13, 12, 10, 8, 4], [9, 14, 15, 13, 8, 6, 2], [7, 11, 12, 10, 9, 5, 3], [5, 8, 7, null, 4, 3, 1]]}
    />
  );
}

const HARI = Array.from({ length: 150 }, (_, i) => {
  const d = new Date(Date.UTC(2026, 7, 3 + i));
  return { tanggal: d.toISOString().slice(0, 10), nilai: d.getUTCDay() === 0 ? 0 : (i * 7 + (i % 5) * 3) % 11 };
});
export function Kalender() {
  return <PetaPanasKalender aria-label="Presensi harian" satuan="kehadiran" dari="2026-08-03" sampai="2026-12-30" data={HARI} />;
}

export function Pohon() {
  return (
    <PetaPohon
      aria-label="Mahasiswa per program studi"
      data={[
        { label: 'Informatika', nilai: 512 },
        { label: 'Manajemen', nilai: 350 },
        { label: 'Ilmu Hukum', nilai: 190 },
        { label: 'Akuntansi', nilai: 168 },
        { label: 'Agroteknologi', nilai: 121 },
        { label: 'Pendidikan Guru SD', nilai: 96 },
        { label: 'Teknik Sipil', nilai: 74 },
      ]}
    />
  );
}

export function Gantt() {
  return (
    <BaganGantt
      aria-label="Kegiatan semester ganjil"
      hariIni="2026-10-20"
      tugas={[
        { id: '1', label: 'Pengisian KRS', mulai: '2026-08-10', selesai: '2026-08-28', progres: 100, nada: 'success' },
        { id: '2', label: 'Perkuliahan', mulai: '2026-08-31', selesai: '2026-12-18', progres: 45 },
        { id: '3', label: 'Ujian tengah semester', mulai: '2026-10-19', selesai: '2026-10-30', progres: 10, nada: 'warning' },
        { id: '4', label: 'Ujian akhir semester', mulai: '2026-12-21', selesai: '2027-01-08', nada: 'neutral' },
        { id: '5', label: 'Yudisium', mulai: '2027-01-20', selesai: '2027-01-20', nada: 'info' },
      ]}
    />
  );
}
