import api from './api'

/**
 * Serviço de relatórios do gestor (Sprint 9).
 *
 * Todos os endpoints são restritos a GESTOR/ADMIN no backend (403 caso
 * contrário) e aceitam os filtros opcionais `de`, `ate` e `unidade`.
 */

/** Monta o objeto de params removendo campos vazios. */
function montarParams({ de = '', ate = '', unidade = '', municipio = '' } = {}) {
  const params = {}
  if (de) params.de = de
  if (ate) params.ate = ate
  if (unidade) params.unidade = unidade
  if (municipio) params.municipio = municipio
  return params
}

/** Resumo geral: totais por estado, por unidade e tempo médio. */
export function getResumo(filtros = {}) {
  return api.get('/relatorios/resumo/', { params: montarParams(filtros) })
}

/** Série temporal de casos por mês (total e encerrados). */
export function getTemporal(filtros = {}) {
  return api.get('/relatorios/temporal/', { params: montarParams(filtros) })
}

/** Produtividade por profissional especializado. */
export function getProdutividade(filtros = {}) {
  return api.get('/relatorios/produtividade/', { params: montarParams(filtros) })
}

/** Distribuição geográfica: casos por município e por unidade (GEO-B5). */
export function getGeografico(filtros = {}) {
  return api.get('/relatorios/geografico/', { params: montarParams(filtros) })
}

/** Carga por unidade (heatmap): casos ativos por unidade e estado. */
export function getCargaUnidades(filtros = {}) {
  return api.get('/relatorios/carga-unidades/', { params: montarParams(filtros) })
}

/**
 * Baixa o relatório de casos como arquivo (csv ou xlsx). Faz o GET com
 * `responseType: 'blob'` e dispara o download no navegador criando uma
 * URL temporária e um <a download> que é clicado e removido em seguida.
 */
export async function exportarCasos(formato = 'csv', filtros = {}) {
  const params = { ...montarParams(filtros), formato }
  const { data } = await api.get('/relatorios/casos/export/', {
    params,
    responseType: 'blob',
  })

  baixarBlob(data, `relatorio-casos.${formato}`)
}

/** Baixa o relatório executivo de indicadores em PDF (S9-06). */
export async function exportarRelatorioPdf(filtros = {}) {
  const { data } = await api.get('/relatorios/export-pdf/', {
    params: montarParams(filtros),
    responseType: 'blob',
  })
  baixarBlob(data, 'relatorio-executivo-matricimente.pdf')
}

/** Dispara o download de um blob criando um <a download> temporário. */
function baixarBlob(data, nomeArquivo) {
  const url = window.URL.createObjectURL(new Blob([data]))
  const link = document.createElement('a')
  link.href = url
  link.download = nomeArquivo
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}
