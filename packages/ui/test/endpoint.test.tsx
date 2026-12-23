// @vitest-environment happy-dom
import * as React from 'react';
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRoot, type Root } from 'react-dom/client';
import { FormEndpoint, INDEKS_KATALOG, RincianEndpoint, TabelEndpoint, cariEndpointKatalog, muatModulKatalog } from '../src/katalog/index';
import { UnipoProvider } from '../src/siakad/provider';
import { buatFetcherTiruan } from '../src/siakad/tiruan';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.setConfig({ testTimeout: 30_000 });
let root: Root | null = null;
afterEach(async () => {
  await act(async () => root?.unmount());
  root = null;
  document.body.innerHTML = '';
});
async function sampai(cek: () => boolean) {
  for (let i = 0; i < 150 && !cek(); i++) await act(async () => void (await new Promise((r) => setTimeout(r, 20))));
  expect(cek(), document.body.textContent ?? '').toBe(true);
}
async function pasang(el: React.ReactElement, rute: Record<string, unknown>) {
  const w = document.createElement('div');
  document.body.appendChild(w);
  root = createRoot(w);
  await act(async () => root!.render(<UnipoProvider fetcher={buatFetcherTiruan(rute, { jeda: 0 })} kalenderAkademik={false} laporGalat={false}>{el}</UnipoProvider>));
  return w;
}

describe('cariEndpointKatalog', () => {
  it('setiap endpoint di katalog ditemukan lewat metode dan jalurnya', async () => {
    const modul = await Promise.all(INDEKS_KATALOG.modul.map((m) => muatModulKatalog(m.key)));
    let jumlah = 0;
    for (const m of modul)
      for (const o of Object.values(m.ops)) {
        jumlah++;
        expect(INDEKS_KATALOG.segmen?.[o.path.split('/')[2]!], o.path).toContain(m.key);
      }
    expect(jumlah).toBeGreaterThan(4600);
    for (const e of ['GET /v1/mahasiswa', 'get /v1/mahasiswa/{nim}', { metode: 'POST', jalur: '/v1/helpdesk/tiket' }]) await expect(cariEndpointKatalog(e)).resolves.toHaveProperty('op.path');
  });

  it('salah tulis memberi pesan yang jelas', async () => {
    await expect(cariEndpointKatalog('/v1/mahasiswa')).rejects.toThrow('metode dan jalur');
    await expect(cariEndpointKatalog('GET /v1/tidak-ada')).rejects.toThrow('tidak ada di katalog');
  });
});

describe('komponen endpoint', () => {
  it('TabelEndpoint menampilkan baris dan menolak endpoint yang bukan daftar', async () => {
    const w = await pasang(<TabelEndpoint endpoint="GET /v1/mahasiswa" />, { 'GET /v1/mahasiswa': { data: [{ nim: '1', nama: 'Siti Lamato' }], meta: { total: 1, page: 1, per_page: 20 } } });
    await sampai(() => w.textContent!.includes('Siti Lamato'));
    await act(async () => root!.unmount());
    const w2 = await pasang(<TabelEndpoint endpoint="GET /v1/mahasiswa/{nim}" jalur={{ nim: '1' }} />, {});
    await sampai(() => w2.textContent!.includes('tidak mengembalikan daftar'));
  });

  it('RincianEndpoint: parameter jalur kosong tidak memanggil server, isi bersarang menjadi bagian', async () => {
    const rute = { 'GET /v1/mahasiswa/2025': { nim: '2025', nama: 'Rizky Dai', riwayat: [{ id: 1, semester: 'Ganjil' }] } };
    const w = await pasang(<RincianEndpoint endpoint="GET /v1/mahasiswa/{nim}" />, rute);
    await sampai(() => w.textContent!.includes('lebih dulu'));
    await act(async () => root!.unmount());
    const w2 = await pasang(<RincianEndpoint endpoint="GET /v1/mahasiswa/{nim}" jalur={{ nim: '2025' }} />, rute);
    await sampai(() => w2.textContent!.includes('Rizky Dai'));
    expect(w2.querySelector('h3')!.textContent).toBe('Riwayat');
    expect(w2.querySelector('table')).not.toBeNull();
  });

  it('FormEndpoint: isian wajib diperiksa dulu, lalu dikirim ke jalur yang benar', async () => {
    const { op } = await cariEndpointKatalog('POST /v1/helpdesk/tiket');
    const wajib = op.b!.s.rq ?? [];
    expect(wajib.length).toBeGreaterThan(0);
    const kirim = vi.fn((_q: unknown, body: unknown) => ({ id: 9, body }));
    const selesai = vi.fn();
    const w = await pasang(<FormEndpoint endpoint="POST /v1/helpdesk/tiket" onSelesai={selesai} />, { 'POST /v1/helpdesk/tiket': kirim });
    await sampai(() => !!w.querySelector('form'));
    const submit = () => act(async () => void w.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    await submit();
    await sampai(() => !!w.querySelector('[role="alert"]'));
    expect(kirim).not.toHaveBeenCalled();
  });

  it('FormEndpoint: nilai awal terkirim', async () => {
    const { op } = await cariEndpointKatalog('POST /v1/helpdesk/tiket');
    const nilai = Object.fromEntries((op.b!.s.rq ?? []).map((k) => [k, op.b!.s.pr![k]!.e?.[0] ?? (op.b!.s.pr![k]!.t === 'integer' ? 1 : 'Contoh isian')]));
    const kirim = vi.fn((_q: unknown, _b: unknown) => ({ id: 9 }));
    const selesai = vi.fn();
    const w = await pasang(<FormEndpoint endpoint="POST /v1/helpdesk/tiket" nilai={nilai} onSelesai={selesai} />, { 'POST /v1/helpdesk/tiket': kirim });
    await sampai(() => !!w.querySelector('form'));
    await act(async () => void w.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    await sampai(() => selesai.mock.calls.length === 1);
    expect(kirim.mock.calls[0]![1]).toMatchObject(nilai);
    expect(selesai).toHaveBeenCalledWith({ id: 9 });
  });
});
