// @vitest-environment happy-dom
import * as React from 'react';
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BaganGantt,
  BandingTeks,
  DaftarUrut,
  DaftarVirtual,
  GeserBanding,
  GrafikAreaTumpuk,
  GrafikRadar,
  GrafikSebar,
  HitungMundur,
  IsianPola,
  IsianSandi,
  Karosel,
  Komentar,
  PanelBagi,
  PapanKanban,
  PenampilJson,
  PetaPanas,
  PetaPanasKalender,
  PetaPohon,
  PindahDaftar,
  PotongGambar,
  TabelBanding,
  TurPanduan,
  bacaWita,
  bandingkanTeks,
  bersihkanPola,
  pindahUrutan,
  susunPetak,
  tampilkanPola,
  terapkanPindah,
  POLA_ISIAN,
} from '../src/index';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | null = null;
afterEach(async () => {
  await act(async () => root?.unmount());
  root = null;
  document.body.innerHTML = '';
  vi.useRealTimers();
});
async function pasang(el: React.ReactElement) {
  const w = document.createElement('div');
  document.body.appendChild(w);
  root = createRoot(w);
  await act(async () => root!.render(el));
  return w;
}
const tekan = (el: Element, key: string) => act(async () => void el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })));

describe('urutan dan papan', () => {
  it('pindahUrutan memindah satu butir tanpa mengubah larik asal', () => {
    const a = ['a', 'b', 'c', 'd'];
    expect(pindahUrutan(a, 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(pindahUrutan(a, 3, 0)).toEqual(['d', 'a', 'b', 'c']);
    expect(a).toEqual(['a', 'b', 'c', 'd']);
  });

  it('terapkanPindah menaruh kartu di posisi tujuan', () => {
    const d = [{ id: '1', k: 'x' }, { id: '2', k: 'y' }, { id: '3', k: 'y' }];
    const jalan = (indeks: number) => terapkanPindah(d, { id: '1', dari: 'x', ke: 'y', indeks }, (i) => i.id, (i) => i.k, (i, k) => ({ ...i, k })).filter((i) => i.k === 'y').map((i) => i.id);
    expect(jalan(0)).toEqual(['1', '2', '3']);
    expect(jalan(1)).toEqual(['2', '1', '3']);
    expect(jalan(2)).toEqual(['2', '3', '1']);
  });

  it('DaftarUrut: panah bawah memindah butir dan fokus ikut pindah', async () => {
    function Uji() {
      const [d, setD] = React.useState(['Satu', 'Dua', 'Tiga']);
      return <DaftarUrut items={d} itemKey={(x) => x} itemLabel={(x) => x} onUrut={setD} aria-label="Uji">{(x) => <b>{x}</b>}</DaftarUrut>;
    }
    const w = await pasang(<Uji />);
    await tekan(w.querySelector('.u-urut-pegangan')!, 'ArrowDown');
    expect([...w.querySelectorAll('li b')].map((b) => b.textContent)).toEqual(['Dua', 'Satu', 'Tiga']);
    expect(document.activeElement?.closest('li')?.textContent).toContain('Satu');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Ubah urutan Satu, posisi 2 dari 3');
  });

  it('PapanKanban: panah kanan melewati kolom terlarang', async () => {
    const onPindah = vi.fn();
    const w = await pasang(
      <PapanKanban
        kolom={[{ id: 'a', judul: 'Baru' }, { id: 'b', judul: 'Tertutup' }, { id: 'c', judul: 'Selesai' }]}
        items={[{ id: '1', k: 'a' }]}
        itemKey={(i) => i.id}
        itemLabel={() => 'Kartu'}
        itemKolom={(i) => i.k}
        boleh={(_i, ke) => ke !== 'b'}
        onPindah={onPindah}
        aria-label="Uji"
      >
        {() => 'isi'}
      </PapanKanban>,
    );
    await tekan(w.querySelector('.u-urut-pegangan')!, 'ArrowRight');
    expect(onPindah).toHaveBeenCalledWith({ id: '1', dari: 'a', ke: 'c', indeks: 0 });
  });

  it('PindahDaftar: menambah butir bertanda dan menahan bila melebihi batas', async () => {
    const onValueChange = vi.fn();
    const w = await pasang(<PindahDaftar items={['a', 'b', 'c']} value={['a']} onValueChange={onValueChange} itemKey={(x) => x} itemToString={(x) => x} maks={2} />);
    const kiri = w.querySelector('.u-pindah-sisi')!;
    const centang = [...kiri.querySelectorAll<HTMLElement>('.u-pindah-daftar [role="checkbox"]')];
    const tambah = w.querySelector<HTMLButtonElement>('.u-pindah-tombol button')!;
    expect(tambah.disabled).toBe(true);
    await act(async () => centang[0]!.click());
    await act(async () => tambah.click());
    expect(onValueChange).toHaveBeenCalledWith(['a', 'b']);
    // Properti value belum berubah (terkendali), jadi menandai dua butir melebihi batas 2.
    await act(async () => centang[0]!.click());
    await act(async () => centang[1]!.click());
    expect(tambah.disabled).toBe(true);
    expect(w.querySelector('.u-pindah-info')!.textContent).toContain('Paling banyak 2');
  });

  it('PanelBagi: pemisah dapat diatur dengan papan ketik dan berhenti di batas', async () => {
    const onUkuran = vi.fn();
    const w = await pasang(<PanelBagi awal={75} maks={80} onUkuran={onUkuran}>{['kiri', 'kanan']}</PanelBagi>);
    const p = w.querySelector('[role="separator"]')!;
    await tekan(p, 'ArrowRight');
    await tekan(p, 'ArrowRight');
    expect(onUkuran.mock.calls.map((c) => c[0])).toEqual([80, 80]);
    expect(p.getAttribute('aria-valuenow')).toBe('80');
  });
});

describe('perhitungan grafik', () => {
  it('susunPetak: luas sebanding nilai dan tidak keluar bidang', () => {
    const n = [60, 25, 10, 5];
    const p = susunPetak(n, 400, 200);
    p.forEach((x, i) => {
      expect(x.w * x.h).toBeCloseTo((n[i]! / 100) * 400 * 200, 3);
      expect(x.x + x.w).toBeLessThanOrEqual(400.001);
      expect(x.y + x.h).toBeLessThanOrEqual(200.001);
    });
  });

  it('PetaPanasKalender: satu kotak per hari, Senin di baris pertama', () => {
    const h = renderToStaticMarkup(<PetaPanasKalender dari="2026-09-01" sampai="2026-09-30" data={[{ tanggal: '2026-09-07', nilai: 3 }]} />);
    expect(h.match(/class="u-panas-kotak"/g)).toHaveLength(30);
    // 7 September 2026 adalah Senin.
    expect(h).toMatch(/data-tingkat="5"[^>]*7 September 2026[^>]*grid-row:2/);
  });

  it('BaganGantt: rentang bulan penuh dan tonggak satu hari', () => {
    const h = renderToStaticMarkup(<BaganGantt hariIni={null} tugas={[{ id: 'a', label: 'Isi KRS', mulai: '2026-08-10', selesai: '2026-08-20' }, { id: 'b', label: 'Yudisium', mulai: '2026-12-05', selesai: '2026-12-05' }]} />);
    expect(h).toContain('Agu 2026');
    expect(h).toContain('u-gantt-tonggak');
    expect(h).not.toContain('Hari ini');
  });

  it('data kosong tampil sebagai keterangan, bukan grafik rusak', () => {
    for (const el of [<GrafikAreaTumpuk labels={[]} series={[]} />, <GrafikSebar data={[]} labelX="x" labelY="y" />, <GrafikRadar sumbu={['a']} series={[]} />, <PetaPanas baris={[]} kolom={[]} nilai={[]} />, <PetaPohon data={[{ label: 'nol', nilai: 0 }]} />]) expect(renderToStaticMarkup(el)).toContain('Belum ada data');
  });

  it('nilai tetap terbaca tanpa melihat gambar', () => {
    expect(renderToStaticMarkup(<GrafikRadar sumbu={['A', 'B', 'C']} series={[{ label: 'Nilai', values: [1, null, 3] }]} />)).toMatch(/<th scope="row">B<\/th><td>–<\/td>/);
    expect(renderToStaticMarkup(<GrafikSebar data={[{ x: 80, y: 3.5, label: 'Kelas A' }]} labelX="Kehadiran" labelY="Nilai" />)).toContain('Kelas A: Kehadiran 80, Nilai 3,5');
  });
});

describe('isian', () => {
  it('pola: pemisah ditulis otomatis, karakter tidak sah dibuang', () => {
    expect(tampilkanPola('091234567890123', POLA_ISIAN.npwp)).toBe('09.123.456.7-890.123');
    expect(bersihkanPola('NPWP: 09.123.456.7-890.123 xx', POLA_ISIAN.npwp)).toBe('091234567890123');
    expect(bersihkanPola('dm 1234 ab', 'AA 0000 AA')).toBe('DM1234AB');
    expect(tampilkanPola('', POLA_ISIAN.nik)).toBe('');
  });

  it('IsianPola mengirim nilai polos dan tanda lengkap', async () => {
    const f = vi.fn();
    const w = await pasang(<IsianPola pola="kodePos" value="9626" onValueChange={f} />);
    const el = w.querySelector('input')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, '96266');
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(f).toHaveBeenCalledWith('96266', true);
  });

  it('IsianSandi: aturan tercentang dan sandi bisa dilihat', async () => {
    const w = await pasang(<IsianSandi jenis="baru" value="rahasia" onValueChange={() => {}} />);
    expect(w.querySelectorAll('[data-ok]')).toHaveLength(1);
    expect(w.querySelector('input')!.autocomplete).toBe('new-password');
    await act(async () => w.querySelector<HTMLButtonElement>('button')!.click());
    expect(w.querySelector('input')!.type).toBe('text');
  });
});

describe('pembanding', () => {
  it('bandingkanTeks: gabungan potongan membentuk kembali kedua teks', () => {
    const a = 'Pasal 3: mahasiswa wajib hadir 75 persen.';
    const b = 'Pasal 3: mahasiswa aktif wajib hadir 80 persen.';
    const p = bandingkanTeks(a, b);
    expect(p.filter((x) => x.jenis !== 'tambah').map((x) => x.teks).join('')).toBe(a);
    expect(p.filter((x) => x.jenis !== 'hapus').map((x) => x.teks).join('')).toBe(b);
    expect(p.some((x) => x.jenis === 'hapus' && x.teks === '75')).toBe(true);
  });

  it('BandingTeks baris: konteks menyembunyikan baris jauh', () => {
    const lama = Array.from({ length: 20 }, (_, i) => `baris ${i}`);
    const h = renderToStaticMarkup(<BandingTeks varian="baris" konteks={1} lama={lama.join('\n')} baru={lama.map((x, i) => (i === 10 ? 'diubah' : x)).join('\n')} />);
    expect(h).toContain('diubah');
    expect(h).toContain('baris 9');
    expect(h).not.toContain('baris 3<');
    expect(h.match(/disembunyikan/g)).toHaveLength(2);
  });

  it('TabelBanding: ada/tidak tertulis untuk pembaca layar', () => {
    const h = renderToStaticMarkup(<TabelBanding aria-label="Uji" kolom={[{ id: 'a', judul: 'A' }, { id: 'b', judul: 'B' }]} baris={[{ label: 'Bebas UKT', nilai: { a: true, b: false } }]} />);
    expect(h).toContain('>Ada<');
    expect(h).toContain('>Tidak ada<');
  });

  it('PenampilJson: daftar panjang ditampilkan bertahap', () => {
    const h = renderToStaticMarkup(<PenampilJson data={Array.from({ length: 450 }, (_, i) => i)} />);
    expect(h.match(/data-tipe="number"/g)).toHaveLength(100);
    expect(h).toContain('Tampilkan 200 lagi dari 350');
  });
});

describe('daftar panjang, komentar, hitung mundur, tur', () => {
  it('DaftarVirtual hanya membuat baris yang terlihat', () => {
    const h = renderToStaticMarkup(<DaftarVirtual aria-label="Uji" tinggi={200} perkiraan={40} items={Array.from({ length: 5000 }, (_, i) => i)} itemKey={(i) => i}>{(i) => <span>{i}</span>}</DaftarVirtual>);
    expect(h.match(/role="listitem"/g)!.length).toBeLessThan(20);
    expect(h).toContain('height:200000px');
    expect(h).toContain('aria-setsize="5000"');
  });

  it('Komentar: tulisan tidak hilang bila gagal dikirim', async () => {
    const w = await pasang(<Komentar items={[]} onKirim={() => Promise.reject(new Error('Server sibuk'))} />);
    const t = w.querySelector('textarea')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(t, 'Mohon diperiksa');
      t.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => w.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(w.querySelector('[role="alert"]')!.textContent).toBe('Server sibuk');
    expect(w.querySelector('textarea')!.value).toBe('Mohon diperiksa');
  });

  it('bacaWita: waktu tanpa zona dianggap WITA, tanggal saja sampai akhir hari', () => {
    expect(bacaWita('2026-08-20 16:00')).toBe(Date.parse('2026-08-20T08:00:00Z'));
    expect(bacaWita('2026-08-20')).toBe(Date.parse('2026-08-20T15:59:59Z'));
    expect(bacaWita('2026-08-20T16:00:00Z')).toBe(Date.parse('2026-08-20T16:00:00Z'));
  });

  it('HitungMundur: onSelesai sekali saat habis, tidak bila sudah lewat sejak awal', async () => {
    vi.useFakeTimers({ now: Date.parse('2026-08-20T08:00:00Z') });
    const f = vi.fn();
    const w = await pasang(<HitungMundur sampai="2026-08-20T16:00:03" onSelesai={f} />);
    expect(w.textContent).toContain('03 detik');
    await act(async () => void vi.advanceTimersByTime(4000));
    expect(w.textContent).toBe('Waktu sudah habis');
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('TurPanduan melewati sasaran yang tidak ada dan bisa diselesaikan', async () => {
    const tutup = vi.fn();
    const langkah = [{ sasaran: '#tidak-ada', judul: 'Lewat', isi: '' }, { sasaran: '#ada', judul: 'Isi KRS', isi: 'Mulai dari sini.' }];
    await pasang(<><button id="ada">KRS</button><TurPanduan buka langkah={langkah} onTutup={tutup} /></>);
    const d = document.querySelector('.u-tur')!;
    expect(d.textContent).toContain('Isi KRS');
    await act(async () => [...d.querySelectorAll('button')].find((b) => b.textContent === 'Selesai')!.click());
    expect(tutup).toHaveBeenCalledWith(true);
  });

  it('Karosel, GeserBanding, dan PotongGambar punya nama dan kontrol papan ketik', () => {
    const h = renderToStaticMarkup(<><Karosel aria-label="Pengumuman"><p>1</p><p>2</p></Karosel><GeserBanding sebelum="a" sesudah="b" /><PotongGambar src="x.png" onUbah={() => {}} /></>);
    expect(h).toContain('aria-roledescription="karosel"');
    expect(h).toContain('aria-label="2 dari 2"');
    expect(h).toContain('aria-label="Bandingkan sebelum dan sesudah"');
    expect(h).toContain('aria-label="Perbesar gambar"');
  });
});
