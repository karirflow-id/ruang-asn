/** Alamat gambar soal: jalur relatif terhadap folder public/, berlaku di pratinjau maupun GitHub Pages. */
export function alamatAset(jalur: string): string {
  if (/^(https?:|data:|\/)/.test(jalur)) return jalur;
  return `${import.meta.env.BASE_URL}${jalur.replace(/^\.\//, "")}`;
}
