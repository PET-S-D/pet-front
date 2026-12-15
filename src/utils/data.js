/**
 * Formatação de datas em pt-BR, centralizada (antes duplicada em várias telas).
 * Guarda contra datas inválidas para não renderizar "Invalid Date".
 *
 * @param vazio texto devolvido quando a data é nula/ausente/inválida.
 */
export function formatarDataHora(iso, vazio = '—') {
  if (!iso) return vazio
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return vazio
  return d.toLocaleString('pt-BR')
}

/** Apenas a data (sem hora), pt-BR. */
export function formatarData(iso, vazio = '—') {
  if (!iso) return vazio
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return vazio
  return d.toLocaleDateString('pt-BR')
}
