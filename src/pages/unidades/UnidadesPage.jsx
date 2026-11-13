import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import {
  TIPOS_UNIDADE,
  listUnidades,
  listEspecialidades,
  listTerritorios,
  enviarMapaCobertura,
  criarUnidade,
  atualizarUnidade,
  exportarUnidadesPdf,
} from '../../services/unidadesService'
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyState,
  Input,
  Modal,
} from '../../components/ui'
import { IconUnidades } from '../../components/icons'
import MapaUnidades from '../../components/MapaUnidades'
import styles from './UnidadesPage.module.css'

const TIPO_VARIANT = {
  APS: 'info',
  CAPS: 'success',
  AMBULATORIO: 'warning',
}

const FORM_VAZIO = {
  nome: '',
  tipo: 'APS',
  endereco: '',
  municipio: '',
  uf: '',
  cep: '',
  telefone: '',
  horario: '',
  maps_url: '',
  latitude: '',
  longitude: '',
  ativa: true,
  especialidades_ids: [],
  territorio: '',
  area_abrangencia: '',
}

/** Monta o endereço legível a partir dos campos disponíveis. */
function linhaEndereco(u) {
  const cidade = [u.municipio, u.uf].filter(Boolean).join('/')
  return [u.endereco, cidade].filter(Boolean).join(' — ') || 'Endereço não informado'
}

export default function UnidadesPage() {
  const { user } = useAuth()
  const podeGerenciar = user?.perfil === 'ADMIN' || user?.perfil === 'GESTOR'

  const [unidades, setUnidades] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Filtros (GEO-A3)
  const [busca, setBusca] = useState('')
  const [tipo, setTipo] = useState('')
  const [mostrarInativas, setMostrarInativas] = useState(false)
  const [mostrarMapa, setMostrarMapa] = useState(false)
  const [exportandoPdf, setExportandoPdf] = useState(false)

  async function exportarPdf() {
    setExportandoPdf(true)
    try {
      const params = {}
      if (busca) params.search = busca
      if (tipo) params.tipo = tipo
      if (!mostrarInativas) params.ativa = 'true'
      await exportarUnidadesPdf(params)
    } catch {
      setError('Não foi possível gerar o PDF.')
    } finally {
      setExportandoPdf(false)
    }
  }

  const carregar = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = {}
      if (busca) params.search = busca
      if (tipo) params.tipo = tipo
      if (!mostrarInativas) params.ativa = 'true'
      const { data } = await listUnidades(params)
      setUnidades(data.results ?? data ?? [])
    } catch {
      setError('Não foi possível carregar as unidades.')
    } finally {
      setLoading(false)
    }
  }, [busca, tipo, mostrarInativas])

  // Debounce simples da busca para não disparar a cada tecla.
  useEffect(() => {
    const t = setTimeout(carregar, 300)
    return () => clearTimeout(t)
  }, [carregar])

  // ── Modal de criação/edição (GEO-A2) ────────────────────────────────
  const [modalAberto, setModalAberto] = useState(false)
  const [editandoId, setEditandoId] = useState(null)
  const [form, setForm] = useState(FORM_VAZIO)
  const [salvando, setSalvando] = useState(false)
  const [formErro, setFormErro] = useState('')
  const [especialidades, setEspecialidades] = useState([])
  const [territorios, setTerritorios] = useState([])
  const [coberturaDe, setCoberturaDe] = useState(null) // unidade no modal de cobertura

  useEffect(() => {
    listEspecialidades()
      .then(({ data }) => setEspecialidades(data.results ?? (Array.isArray(data) ? data : [])))
      .catch(() => setEspecialidades([]))
    listTerritorios()
      .then(({ data }) => setTerritorios(data.results ?? (Array.isArray(data) ? data : [])))
      .catch(() => setTerritorios([]))
  }, [])

  function abrirNova() {
    setEditandoId(null)
    setForm(FORM_VAZIO)
    setFormErro('')
    setModalAberto(true)
  }

  function abrirEdicao(u) {
    setEditandoId(u.id)
    setForm({
      nome: u.nome ?? '',
      tipo: u.tipo ?? 'APS',
      endereco: u.endereco ?? '',
      municipio: u.municipio ?? '',
      uf: u.uf ?? '',
      cep: u.cep ?? '',
      telefone: u.telefone ?? '',
      horario: u.horario ?? '',
      maps_url: u.maps_url ?? '',
      latitude: u.latitude ?? '',
      longitude: u.longitude ?? '',
      ativa: u.ativa ?? true,
      especialidades_ids: (u.especialidades ?? []).map((e) => e.id),
      territorio: u.territorio ?? '',
      area_abrangencia: u.area_abrangencia ?? '',
    })
    setFormErro('')
    setModalAberto(true)
  }

  function alternarEspecialidade(id) {
    setForm((f) => {
      const tem = f.especialidades_ids.includes(id)
      return {
        ...f,
        especialidades_ids: tem
          ? f.especialidades_ids.filter((x) => x !== id)
          : [...f.especialidades_ids, id],
      }
    })
  }

  const setCampo = (campo) => (e) =>
    setForm((f) => ({ ...f, [campo]: e.target.value }))

  async function enviarMapa(e) {
    const arquivo = e.target.files?.[0]
    if (!arquivo || !editandoId) return
    try {
      await enviarMapaCobertura(editandoId, arquivo)
      await carregar()
      setFormErro('')
      // feedback simples; a imagem passa a aparecer na área de cobertura.
    } catch {
      setFormErro('Não foi possível enviar o mapa.')
    }
  }

  async function salvar(e) {
    e.preventDefault()
    setSalvando(true)
    setFormErro('')
    // lat/lng vazios viram null (opcionais).
    const payload = {
      ...form,
      latitude: form.latitude === '' ? null : form.latitude,
      longitude: form.longitude === '' ? null : form.longitude,
      territorio: form.territorio === '' ? null : form.territorio,
    }
    try {
      if (editandoId) {
        await atualizarUnidade(editandoId, payload)
      } else {
        await criarUnidade(payload)
      }
      setModalAberto(false)
      await carregar()
    } catch (err) {
      const dados = err?.response?.data
      setFormErro(
        dados?.maps_url?.[0] ||
          dados?.detail ||
          'Não foi possível salvar. Verifique os campos.'
      )
    } finally {
      setSalvando(false)
    }
  }

  const total = unidades.length
  const resumo = useMemo(
    () => (loading ? '' : `${total} unidade${total === 1 ? '' : 's'}`),
    [loading, total]
  )
  const comCoordenadas = useMemo(
    () => unidades.filter((u) => u.latitude != null && u.longitude != null),
    [unidades]
  )

  // Agrupa por território para render em seções. Unidades sem território caem
  // no grupo "Outras unidades", sempre por último. Se nenhuma tem território,
  // `temTerritorio` é false e a lista é renderizada sem cabeçalhos.
  const { grupos, temTerritorio } = useMemo(() => {
    const mapa = new Map()
    const SEM = '​Outras unidades' // ordena por último (prefixo invisível)
    for (const u of unidades) {
      const nome = u.territorio_detail?.nome || SEM
      if (!mapa.has(nome)) mapa.set(nome, [])
      mapa.get(nome).push(u)
    }
    const nomes = [...mapa.keys()].sort((a, b) => a.localeCompare(b, 'pt-BR'))
    return {
      grupos: nomes.map((nome) => ({
        nome: nome === SEM ? 'Outras unidades' : nome,
        chave: nome,
        unidades: mapa.get(nome),
      })),
      temTerritorio: unidades.some((u) => u.territorio_detail),
    }
  }, [unidades])

  // Contadores (resumo) da lista mostrada: por tipo + nº de territórios.
  const contagem = useMemo(() => {
    const porTipo = {}
    const terrs = new Set()
    for (const u of unidades) {
      porTipo[u.tipo] = (porTipo[u.tipo] || 0) + 1
      if (u.territorio_detail) terrs.add(u.territorio_detail.id)
    }
    return { porTipo, territorios: terrs.size }
  }, [unidades])

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Unidades de saúde</h1>
          <p className={styles.pageSubtitle}>
            Diretório da rede — endereço e localização no mapa. {resumo}
          </p>
        </div>
        <div className={styles.headerAcoes}>
          <Button variant="secondary" loading={exportandoPdf} onClick={exportarPdf}>
            Exportar PDF
          </Button>
          {podeGerenciar && <Button onClick={abrirNova}>Nova unidade</Button>}
        </div>
      </div>

      <Card>
        <CardBody>
          <div className={styles.filtros}>
            <div className={styles.filtroBusca}>
              <Input
                label="Buscar"
                placeholder="Nome, município, endereço ou território"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
            </div>
            <div className={styles.filtroCampo}>
              <label htmlFor="filtro-tipo" className={styles.filtroLabel}>
                Tipo
              </label>
              <select
                id="filtro-tipo"
                className={styles.select}
                value={tipo}
                onChange={(e) => setTipo(e.target.value)}
              >
                <option value="">Todos</option>
                {Object.entries(TIPOS_UNIDADE).map(([valor, rotulo]) => (
                  <option key={valor} value={valor}>
                    {rotulo}
                  </option>
                ))}
              </select>
            </div>
            {podeGerenciar && (
              <label className={styles.checkInativas}>
                <input
                  type="checkbox"
                  checked={mostrarInativas}
                  onChange={(e) => setMostrarInativas(e.target.checked)}
                />
                Mostrar inativas
              </label>
            )}
            <button
              type="button"
              className={styles.mapaToggle}
              aria-pressed={mostrarMapa}
              onClick={() => setMostrarMapa((v) => !v)}
            >
              <IconUnidades size={16} />
              {mostrarMapa ? 'Ocultar mapa' : 'Ver no mapa'}
            </button>
          </div>
        </CardBody>
      </Card>

      {!loading && total > 0 && (
        <div className={styles.resumoBar}>
          {Object.keys(TIPOS_UNIDADE)
            .filter((valor) => contagem.porTipo[valor])
            .map((valor) => {
              const ativo = tipo === valor
              return (
                <button
                  key={valor}
                  type="button"
                  className={`${styles.resumoChip} ${ativo ? styles.resumoChipAtivo : ''}`}
                  aria-pressed={ativo}
                  onClick={() => setTipo(ativo ? '' : valor)}
                >
                  <span className={styles.resumoNum}>{contagem.porTipo[valor]}</span>
                  {TIPOS_UNIDADE[valor]}
                </button>
              )
            })}
          {contagem.territorios > 0 && (
            <span className={styles.resumoInfo}>
              {contagem.territorios} território
              {contagem.territorios === 1 ? '' : 's'}
            </span>
          )}
        </div>
      )}

      {mostrarMapa && (
        <Card>
          <CardBody>
            <MapaUnidades
              pontos={comCoordenadas.map((u) => ({
                id: u.id,
                nome: u.nome,
                tipo: u.tipo,
                municipio: u.municipio,
                latitude: u.latitude,
                longitude: u.longitude,
                maps_url: u.maps_url,
              }))}
            />
          </CardBody>
        </Card>
      )}

      {error && (
        <div className={styles.errorBox} role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className={styles.stateMsg}>Carregando unidades...</div>
      ) : total === 0 ? (
        <EmptyState
          icon="📍"
          title="Nenhuma unidade encontrada"
          description={
            busca || tipo
              ? 'Ajuste a busca ou os filtros para encontrar unidades.'
              : 'Cadastre as unidades da rede para usá-las nos encaminhamentos e no mapa.'
          }
        >
          {podeGerenciar && !busca && !tipo && (
            <Button onClick={abrirNova}>Nova unidade</Button>
          )}
        </EmptyState>
      ) : (
        <div className={styles.grupos}>
          {grupos.map((g) => (
            <section key={g.chave} className={styles.grupo}>
              {temTerritorio && (
                <div className={styles.grupoHeader}>
                  <h2 className={styles.grupoTitulo}>{g.nome}</h2>
                  <span className={styles.grupoCount}>
                    {g.unidades.length} unidade{g.unidades.length === 1 ? '' : 's'}
                  </span>
                </div>
              )}

              <ul className={styles.grid}>
                {g.unidades.map((u) => (
                  <li key={u.id}>
                    <Card className={styles.unidadeCard}>
                      {u.mapa_cobertura && (
                        <button
                          type="button"
                          className={styles.coberturaThumb}
                          onClick={() => setCoberturaDe(u)}
                          aria-label={`Ver área de cobertura de ${u.nome}`}
                        >
                          <img
                            src={u.mapa_cobertura}
                            alt=""
                            loading="lazy"
                            className={styles.coberturaThumbImg}
                          />
                          <span className={styles.coberturaThumbLabel}>
                            🗺️ Ver área de cobertura
                          </span>
                        </button>
                      )}
                      <CardBody>
                        <div className={styles.unidadeTopo}>
                          <h3 className={styles.unidadeNome}>{u.nome}</h3>
                          <div className={styles.badges}>
                            <Badge variant={TIPO_VARIANT[u.tipo] || 'neutral'}>
                              {TIPOS_UNIDADE[u.tipo] || u.tipo}
                            </Badge>
                            {!u.ativa && <Badge variant="danger">Inativa</Badge>}
                          </div>
                        </div>

                        <p className={styles.unidadeEndereco}>
                          <IconUnidades size={16} />
                          {linhaEndereco(u)}
                        </p>

                        {(u.telefone || u.horario) && (
                          <dl className={styles.metaLista}>
                            {u.telefone && (
                              <div>
                                <dt>Telefone</dt>
                                <dd>{u.telefone}</dd>
                              </div>
                            )}
                            {u.horario && (
                              <div>
                                <dt>Horário</dt>
                                <dd>{u.horario}</dd>
                              </div>
                            )}
                          </dl>
                        )}

                        {u.especialidades?.length > 0 && (
                          <div className={styles.especialidades}>
                            {u.especialidades.map((e) => (
                              <Badge key={e.id} variant="info">
                                {e.nome}
                              </Badge>
                            ))}
                          </div>
                        )}

                        {!u.mapa_cobertura &&
                          (u.area_abrangencia || u.territorio_detail) && (
                            <button
                              type="button"
                              className={styles.coberturaBtn}
                              onClick={() => setCoberturaDe(u)}
                            >
                              🗺️ Ver área de cobertura
                            </button>
                          )}

                        {(u.maps_url || podeGerenciar) && (
                          <div className={styles.unidadeAcoes}>
                            {u.maps_url ? (
                              <a
                                className={styles.mapsLink}
                                href={u.maps_url}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                Abrir no Maps →
                              </a>
                            ) : (
                              <span />
                            )}
                            {podeGerenciar && (
                              <button
                                type="button"
                                className={styles.editarBtn}
                                onClick={() => abrirEdicao(u)}
                              >
                                Editar
                              </button>
                            )}
                          </div>
                        )}
                      </CardBody>
                    </Card>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <Modal
        open={modalAberto}
        onClose={() => setModalAberto(false)}
        title={editandoId ? 'Editar unidade' : 'Nova unidade'}
      >
        <form className={styles.form} onSubmit={salvar}>
          {formErro && (
            <div className={styles.errorBox} role="alert">
              {formErro}
            </div>
          )}

          <Input
            label="Nome"
            required
            value={form.nome}
            onChange={setCampo('nome')}
          />

          <div className={styles.formLinha}>
            <div className={styles.filtroCampo}>
              <label htmlFor="form-tipo" className={styles.filtroLabel}>
                Tipo *
              </label>
              <select
                id="form-tipo"
                className={styles.select}
                value={form.tipo}
                onChange={setCampo('tipo')}
                required
              >
                {Object.entries(TIPOS_UNIDADE).map(([valor, rotulo]) => (
                  <option key={valor} value={valor}>
                    {rotulo}
                  </option>
                ))}
              </select>
            </div>
            <label className={styles.checkInativas}>
              <input
                type="checkbox"
                checked={form.ativa}
                onChange={(e) => setForm((f) => ({ ...f, ativa: e.target.checked }))}
              />
              Ativa
            </label>
          </div>

          <Input label="Endereço" value={form.endereco} onChange={setCampo('endereco')} />

          <div className={styles.formLinha}>
            <Input label="Município" value={form.municipio} onChange={setCampo('municipio')} />
            <Input label="UF" maxLength={2} value={form.uf} onChange={setCampo('uf')} />
            <Input label="CEP" value={form.cep} onChange={setCampo('cep')} />
          </div>

          <Input
            label="Link do Maps"
            type="url"
            placeholder="https://maps.app.goo.gl/..."
            helper="Google Maps, OpenStreetMap ou Waze."
            value={form.maps_url}
            onChange={setCampo('maps_url')}
          />

          <div className={styles.formLinha}>
            <Input label="Telefone" value={form.telefone} onChange={setCampo('telefone')} />
            <Input label="Horário" value={form.horario} onChange={setCampo('horario')} />
          </div>

          <div className={styles.formLinha}>
            <Input
              label="Latitude (opcional)"
              value={form.latitude}
              onChange={setCampo('latitude')}
            />
            <Input
              label="Longitude (opcional)"
              value={form.longitude}
              onChange={setCampo('longitude')}
            />
          </div>

          {especialidades.length > 0 && (
            <div className={styles.fieldGroup}>
              <span className={styles.fieldLabel}>Especialidades atendidas</span>
              <div className={styles.espChecks}>
                {especialidades.map((e) => (
                  <label key={e.id} className={styles.espCheck}>
                    <input
                      type="checkbox"
                      checked={form.especialidades_ids.includes(e.id)}
                      onChange={() => alternarEspecialidade(e.id)}
                    />
                    {e.nome}
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className={styles.fieldGroup}>
            <label htmlFor="uni-territorio" className={styles.fieldLabel}>
              Território
            </label>
            <select
              id="uni-territorio"
              value={form.territorio}
              onChange={setCampo('territorio')}
              className={styles.select}
            >
              <option value="">Sem território</option>
              {territorios.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="uni-area" className={styles.fieldLabel}>
              Área de abrangência
            </label>
            <textarea
              id="uni-area"
              value={form.area_abrangencia}
              onChange={setCampo('area_abrangencia')}
              rows={2}
              className={styles.textareaSimple}
              placeholder="Bairros e ruas cobertos pela unidade"
            />
          </div>

          {editandoId && (
            <div className={styles.fieldGroup}>
              <span className={styles.fieldLabel}>Mapa de cobertura (PNG/JPG)</span>
              <input type="file" accept="image/*" onChange={enviarMapa} />
            </div>
          )}

          <div className={styles.formAcoes}>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setModalAberto(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" loading={salvando}>
              {editandoId ? 'Salvar' : 'Criar unidade'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!coberturaDe}
        onClose={() => setCoberturaDe(null)}
        title={`Área de cobertura — ${coberturaDe?.nome ?? ''}`}
        size="lg"
      >
        {coberturaDe?.mapa_cobertura && (
          <img
            src={coberturaDe.mapa_cobertura}
            alt={`Mapa de cobertura de ${coberturaDe.nome}`}
            className={styles.coberturaMapa}
          />
        )}
        {coberturaDe?.area_abrangencia && (
          <div className={styles.coberturaBloco}>
            <span className={styles.coberturaLabel}>Área de abrangência</span>
            <p className={styles.coberturaTexto}>{coberturaDe.area_abrangencia}</p>
          </div>
        )}
        {coberturaDe?.territorio_detail?.servicos_referencia && (
          <div className={styles.coberturaBloco}>
            <span className={styles.coberturaLabel}>
              Serviços de referência — {coberturaDe.territorio_detail.nome}
            </span>
            <p className={styles.coberturaTexto}>
              {coberturaDe.territorio_detail.servicos_referencia}
            </p>
          </div>
        )}
      </Modal>
    </div>
  )
}
