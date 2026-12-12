/** Normaliza títulos para comparar: sin tildes, sin "(Remastered)", sin " - En vivo", etc. */
export function normalizarTitulo(t: string): string {
  return normalizar(
    t
      .replace(/\(.*?\)|\[.*?\]/g, ' ')
      .replace(/\s+-\s+.*$/, ' '),
  );
}

export function normalizar(t: string): string {
  return t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
