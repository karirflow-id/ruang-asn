import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { RouterProvider, createMemoryHistory } from "@tanstack/react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ExamScreen } from "../components/exam-screen";
import { bacaRiwayat, bacaSesi, simpanSesi, statusPaket, tambahRiwayat, type Riwayat } from "../lib/penyimpanan";
import { ResultView } from "../components/result-view";
import { siapkanPaket, type Paket } from "../lib/ujian";
import { buatStaticRouter } from "../static-router";

async function buka(path: string) {
  const router = buatStaticRouter(createMemoryHistory({ initialEntries: [path] }));
  await router.load();
  render(<RouterProvider router={router as never} />);
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
beforeEach(() => window.localStorage.clear());

describe("Halaman RUANG ASN", () => {
  it("mengarahkan dukungan hanya ke SociaBuzz, tanpa Saweria", async () => {
    await buka("/dukung");
    const tombol = await screen.findByRole("link", { name: "Dukung RUANG ASN" });
    expect(tombol).toHaveAttribute("href", "https://sociabuzz.com/ruang_asn/tribe");
    expect(tombol).toHaveAttribute("target", "_blank");
    expect(tombol).toHaveAttribute("rel", "noopener noreferrer");
    expect(document.body.textContent).not.toMatch(/saweria/i);
    expect(document.querySelector('a[href*="saweria" i]')).toBeNull();
  });

  it("tidak memasang widget melayang walau berpindah halaman", async () => {
    await buka("/");
    await screen.findByRole("link", { name: "Dukung RUANG ASN" });
    cleanup();
    await buka("/tentang");
    await screen.findAllByText(/bukan bagian dari BKN/);
    expect(document.querySelectorAll('script[src*="sociabuzz"]').length).toBe(0);
    expect(document.getElementById("btnModal")).toBeNull();
  });

  it("menu utama hanya Beranda, Simulasi CAT, Tentang Kami, dan Dukung Kami", async () => {
    await buka("/");
    await screen.findByRole("link", { name: "Dukung RUANG ASN" });
    const menu = Array.from(document.querySelectorAll(".site-header a")).map((a) => a.textContent?.trim());
    expect(menu).toEqual(["RUANG ASN", "Beranda", "Simulasi CAT", "Tentang Kami", "Dukung Kami"]);
    expect(document.querySelector('a[href*="materi"], a[href*="info-cpns"]')).toBeNull();
  });

  it("menampilkan disclaimer independen dari BKN", async () => {
    await buka("/tentang");
    expect((await screen.findAllByText(/bukan bagian dari BKN atau instansi pemerintah/)).length).toBeGreaterThan(0);
  });

  it("menampilkan sembilan Try Out lalu lima Prediksi SKD", async () => {
    await buka("/simulasi");
    expect(await screen.findByRole("heading", { name: "TRY OUT" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "PREDIKSI SKD" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Try Out 9" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Prediksi SKD 5" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Lihat Petunjuk" })).toHaveLength(14);
    expect(screen.getAllByText("Belum dikerjakan")).toHaveLength(14);
    expect(screen.queryByText("Belum tersedia")).toBeNull();
  });

  it("menandai paket yang sudah dikerjakan, sedang dikerjakan, dan belum dikerjakan", async () => {
    const hasil = { total: 300, maksimal: 550 } as Riwayat["hasil"];
    tambahRiwayat({ id: "r1", paketId: "tryout-02", namaPaket: "Tryout 2", selesai: Date.now(), lamaDetik: 60, jawaban: {}, urutan: [], hasil });
    simpanSesi("prediksi-03", { mulai: Date.now(), jawaban: {}, ragu: [], aktif: 0, urutan: [] });
    expect(statusPaket("tryout-02")).toBe("selesai");
    expect(statusPaket("prediksi-03")).toBe("berjalan");
    expect(statusPaket("tryout-01")).toBe("belum");
    await buka("/simulasi");
    expect(await screen.findByText("1 dari 14 paket sudah dikerjakan")).toBeInTheDocument();
    expect(screen.getAllByText("Sudah dikerjakan")).toHaveLength(1);
    expect(screen.getAllByText("Sedang dikerjakan")).toHaveLength(1);
    expect(screen.getAllByText("Belum dikerjakan")).toHaveLength(12);
    expect(document.querySelector('[data-status="selesai"]')).toHaveTextContent("Prediksi SKD 2");
    expect(document.querySelector(".history-list")).toHaveTextContent("Prediksi SKD 2");
    expect(bacaRiwayat()[0]?.namaPaket).toBe("Tryout 2");
    expect(document.querySelector('[data-status="berjalan"]')).toHaveTextContent("Try Out 4");
  });

  it("menampilkan petunjuk paket dan mengizinkan ujian dimulai setelah bank soal dimuat", async () => {
    await buka("/simulasi/tryout-01");
    expect(await screen.findByRole("heading", { name: "Prediksi SKD 1" })).toBeInTheDocument();
    expect(screen.getByText(/110 soal \(TWK 30 · TIU 35 · TKP 45\) dalam satu sesi selama 100 menit/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Mulai Ujian/ })).toBeInTheDocument();
  });

  it("memulai ujian paket yang tersedia dengan hitung mundur sesuai durasinya", async () => {
    await buka("/simulasi/prediksi-03/ujian");
    expect(await screen.findByRole("timer")).toHaveTextContent(/01:(30:00|29:5\d)/);
    expect(screen.getByText("0 dari 100 soal dijawab")).toBeInTheDocument();
    expect(bacaSesi("prediksi-03")).not.toBeNull();
  });

  it.each([
    [1, 110, 100, 45], [2, 110, 100, 45], [3, 110, 100, 45],
    [4, 100, 90, 35], [5, 100, 90, 35], [6, 100, 90, 35],
  ])("menampilkan format yang ditetapkan pada petunjuk Tryout %i", async (nomor, jumlahSoal, durasiMenit, tkp) => {
    await buka(`/simulasi/tryout-0${nomor}`);
    expect(await screen.findByText(`Ujian terdiri dari ${jumlahSoal} soal (TWK 30 · TIU 35 · TKP ${tkp}) dalam satu sesi selama ${durasiMenit} menit.`)).toBeInTheDocument();
  });

  it.each([
    [1, 110, 100, 45], [2, 110, 100, 45],
    [3, 100, 90, 35], [4, 100, 90, 35], [5, 100, 90, 35],
    [6, 100, 90, 35], [7, 100, 90, 35], [8, 100, 90, 35],
  ])("menampilkan format yang dikonfirmasi pada petunjuk Prediksi %i", async (nomor, jumlahSoal, durasiMenit, tkp) => {
    await buka(`/simulasi/prediksi-0${nomor}`);
    expect(await screen.findByText(`Ujian terdiri dari ${jumlahSoal} soal (TWK 30 · TIU 35 · TKP ${tkp}) dalam satu sesi selama ${durasiMenit} menit.`)).toBeInTheDocument();
  });
});

const opsi = ["A", "B", "C", "D", "E"].map((kode) => ({ kode, teks: `Opsi uji ${kode}` }));
// Data khusus pengujian; bukan bank soal.
const paketUji: Paket = siapkanPaket(
  { id: "uji", nama: "Paket uji", deskripsi: "", durasiMenit: 10, jumlahSoal: 3 },
  {
    soal: [
      { nomor: 1, kategori: "TWK", pertanyaan: "Pertanyaan uji satu", opsi, kunci: "A", pembahasan: "Pembahasan uji satu" },
      { nomor: 2, kategori: "TIU", pertanyaan: "Pertanyaan uji dua", opsi, kunci: "B", pembahasan: "Pembahasan uji dua" },
      { nomor: 3, kategori: "TKP", pertanyaan: "Pertanyaan uji tiga", opsi: opsi.map((item, i) => ({ ...item, skor: i + 1 })) },
    ],
  },
);

describe("Sesi ujian terpadu", () => {
  it("membiarkan peserta pindah bebas antar kategori, menyimpan jawaban, dan meminta konfirmasi", () => {
    const onSelesai = vi.fn();
    render(<ExamScreen paket={paketUji} onSelesai={onSelesai} />);
    fireEvent.click(screen.getByRole("button", { name: /^Soal 3,/ }));
    expect(screen.getByText("Pertanyaan uji tiga")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/Opsi uji E/));
    expect(bacaSesi("uji")?.jawaban).toEqual({ "uji-003": "E" });
    fireEvent.click(screen.getByRole("button", { name: /Tandai ragu-ragu/ }));
    expect(screen.getByRole("button", { name: "Soal 3, ditandai ragu-ragu" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Akhiri Ujian" }));
    expect(onSelesai).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Ya, Akhiri Ujian" }));
    expect(onSelesai).toHaveBeenCalledTimes(1);
    expect(bacaRiwayat()[0]?.hasil.kategori.TKP.skor).toBe(5);
    expect(bacaSesi("uji")).toBeNull();
  });

  it("tidak mengulang waktu saat pindah kategori dan berakhir otomatis ketika waktu habis", () => {
    vi.useFakeTimers();
    const onSelesai = vi.fn();
    render(<ExamScreen paket={paketUji} onSelesai={onSelesai} />);
    act(() => void vi.advanceTimersByTime(60_000));
    expect(screen.getByRole("timer")).toHaveTextContent("00:09:00");
    fireEvent.click(screen.getByRole("button", { name: /^Soal 2,/ }));
    act(() => void vi.advanceTimersByTime(1000));
    expect(screen.getByRole("timer")).toHaveTextContent("00:08:59");
    act(() => void vi.advanceTimersByTime(9 * 60_000));
    expect(onSelesai).toHaveBeenCalledTimes(1);
    expect(bacaRiwayat()).toHaveLength(1);
  });

  it("melanjutkan sesi tersimpan: jawaban, tanda ragu, posisi soal, dan waktu berjalan", () => {
    vi.useFakeTimers();
    const pertama = render(<ExamScreen paket={paketUji} onSelesai={() => undefined} />);
    fireEvent.click(screen.getByRole("button", { name: /^Kategori TIU,/ }));
    expect(screen.getByText("Pertanyaan uji dua")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/Opsi uji D/));
    fireEvent.click(screen.getByRole("button", { name: /Tandai ragu-ragu/ }));
    act(() => void vi.advanceTimersByTime(4 * 60_000));
    pertama.unmount();

    render(<ExamScreen paket={paketUji} onSelesai={() => undefined} />);
    expect(screen.getByText("Pertanyaan uji dua")).toBeInTheDocument();
    expect(screen.getByLabelText(/Opsi uji D/)).toBeChecked();
    expect(screen.getByRole("button", { name: "Soal 2, ditandai ragu-ragu" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Soal 1, belum dijawab" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Kategori TIU, 1 dari 1 dijawab" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("timer")).toHaveTextContent("00:06:00");
  });

  it("langsung mengakhiri ujian bila sesi tersimpan dibuka setelah waktunya habis", () => {
    simpanSesi("uji", { mulai: Date.now() - 11 * 60_000, jawaban: { "uji-001": "A" }, ragu: [], aktif: 0, urutan: [] });
    const onSelesai = vi.fn();
    render(<ExamScreen paket={paketUji} onSelesai={onSelesai} />);
    expect(onSelesai).toHaveBeenCalledTimes(1);
    expect(bacaRiwayat()[0]?.hasil.benar).toBe(1);
    expect(bacaSesi("uji")).toBeNull();
  });

  it("mengabaikan sesi tersimpan yang rusak dan jawaban yang tidak cocok dengan bank soal", () => {
    window.localStorage.setItem("ruangasn:v2:sesi:uji", JSON.stringify({ mulai: "kemarin", jawaban: [] }));
    expect(bacaSesi("uji")).toBeNull();
    simpanSesi("uji", { mulai: Date.now(), jawaban: { "uji-001": "Z", "soal-lain": "A", "uji-002": "B" }, ragu: ["soal-lain"], aktif: 0, urutan: [] });
    render(<ExamScreen paket={paketUji} onSelesai={() => undefined} />);
    expect(screen.getByRole("button", { name: "Soal 1, belum dijawab" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Soal 2, sudah dijawab" })).toBeInTheDocument();
    expect(screen.getByText("1 dari 3 soal dijawab")).toBeInTheDocument();
  });

  it("menampilkan skor, jumlah benar/salah/kosong, dan soal salah beserta pembahasannya", () => {
    render(<ExamScreen paket={paketUji} onSelesai={() => undefined} />);
    fireEvent.click(screen.getByLabelText(/Opsi uji C/));
    fireEvent.click(screen.getByRole("button", { name: /^Soal 3,/ }));
    fireEvent.click(screen.getByLabelText(/Opsi uji E/));
    fireEvent.click(screen.getByRole("button", { name: "Akhiri Ujian" }));
    fireEvent.click(screen.getByRole("button", { name: "Ya, Akhiri Ujian" }));
    cleanup();

    const entri = bacaRiwayat()[0];
    if (!entri) throw new Error("riwayat kosong");
    expect(entri.hasil).toMatchObject({ total: 5, benar: 0, salah: 1, kosong: 1 });
    render(<ResultView paket={paketUji} entri={entri} />);
    expect(screen.getByText("Pertanyaan uji satu")).toBeInTheDocument();
    expect(screen.getByText("Pembahasan uji satu")).toBeInTheDocument();
    expect(screen.getByText("A. Opsi uji A")).toBeInTheDocument();
    expect(screen.getByText("Pembahasan uji dua")).toBeInTheDocument();
    // TKP dengan bobot tertinggi tidak masuk daftar tinjauan.
    expect(screen.queryByText("Pertanyaan uji tiga")).toBeNull();
  });
});
