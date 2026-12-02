import { useCallback, useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import {
  listParticipantes,
  addParticipante,
  removerParticipante,
  participantesDisponiveis,
} from '../../services/casosService'
import { useToast } from '../../contexts/ToastContext'
import { Badge, Button, Card, CardBody, CardHeader } from '../../components/ui'
import styles from './ParticipantesCard.module.css'

const PAPEL = {
  criador: { rotulo: 'Criador (APS)', variant: 'info' },
  especialista: { rotulo: 'Especialista', variant: 'success' },
  convidado: { rotulo: 'Convidado', variant: 'neutral' },
}

const PERFIL = {
  APS: 'APS',
  ESPECIALIZADO: 'Especializado',
  GESTOR: 'Gestor',
  ADMIN: 'Admin',
}

export default function ParticipantesCard({ casoId, podeGerir }) {
  const toast = useToast()
  const [equipe, setEquipe] = useState([])
  const [convidados, setConvidados] = useState([])
  const [loading, setLoading] = useState(true)

  const [busca, setBusca] = useState('')
  const [resultados, setResultados] = useState([])
  const [buscando, setBuscando] = useState(false)
  const [salvando, setSalvando] = useState(null)

  const carregar = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await listParticipantes(casoId)
      setEquipe(data.equipe ?? [])
      setConvidados(data.convidados ?? [])
    } catch {
      setEquipe([])
      setConvidados([])
    } finally {
      setLoading(false)
    }
  }, [casoId])

  useEffect(() => {
    carregar()
  }, [carregar])

  // Busca de profissionais (debounced) quando pode gerir.
  useEffect(() => {
    if (!podeGerir) return undefined
    const termo = busca.trim()
    if (termo.length < 2) {
      setResultados([])
      return undefined
    }
    setBuscando(true)
    const t = setTimeout(() => {
      participantesDisponiveis(casoId, termo)
        .then(({ data }) => setResultados(Array.isArray(data) ? data : []))
        .catch(() => setResultados([]))
        .finally(() => setBuscando(false))
    }, 300)
    return () => clearTimeout(t)
  }, [busca, casoId, podeGerir])

  async function adicionar(usuario) {
    setSalvando(usuario.id)
    try {
      await addParticipante(casoId, usuario.id)
      setBusca('')
      setResultados([])
      await carregar()
      toast.success(`${usuario.nome} adicionado à discussão.`)
    } catch {
      toast.error('Não foi possível adicionar. Talvez já participe.')
    } finally {
      setSalvando(null)
    }
  }

  async function remover(usuario) {
    if (!window.confirm(`Remover ${usuario.nome} da discussão?`)) return
    setSalvando(usuario.id)
    try {
      await removerParticipante(casoId, usuario.id)
      await carregar()
      toast.success('Convidado removido.')
    } catch {
      toast.error('Não foi possível remover.')
    } finally {
      setSalvando(null)
    }
  }

  const total = equipe.length + convidados.length

  return (
    <Card>
      <CardHeader title={`Participantes${total ? ` (${total})` : ''}`} />
      <CardBody>
        {loading ? (
          <div className={styles.stateMsg}>Carregando participantes…</div>
        ) : (
          <>
            <ul className={styles.lista}>
              {equipe.map((u) => {
                const p = PAPEL[u.papel] || PAPEL.convidado
                return (
                  <li key={`e-${u.id}`} className={styles.item}>
                    <div className={styles.pessoa}>
                      <span className={styles.nome}>{u.nome}</span>
                      <span className={styles.perfil}>
                        {PERFIL[u.perfil] || u.perfil}
                      </span>
                    </div>
                    <Badge variant={p.variant}>{p.rotulo}</Badge>
                  </li>
                )
              })}
              {convidados.map((u) => (
                <li key={`c-${u.id}`} className={styles.item}>
                  <div className={styles.pessoa}>
                    <span className={styles.nome}>{u.nome}</span>
                    <span className={styles.perfil}>
                      {PERFIL[u.perfil] || u.perfil}
                    </span>
                  </div>
                  <div className={styles.itemAcoes}>
                    <Badge variant="neutral">Convidado</Badge>
                    {podeGerir && (
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={salvando === u.id}
                        onClick={() => remover(u)}
                      >
                        Remover
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            {podeGerir && (
              <div className={styles.adicionar}>
                <label htmlFor="add-participante" className={styles.addLabel}>
                  Adicionar à discussão
                </label>
                <input
                  id="add-participante"
                  type="text"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar profissional por nome ou e-mail…"
                  className={styles.addInput}
                  autoComplete="off"
                />
                {busca.trim().length >= 2 && (
                  <div className={styles.resultados}>
                    {buscando ? (
                      <div className={styles.resultadoVazio}>Buscando…</div>
                    ) : resultados.length === 0 ? (
                      <div className={styles.resultadoVazio}>
                        Nenhum profissional encontrado.
                      </div>
                    ) : (
                      resultados.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          className={styles.resultado}
                          disabled={salvando === u.id}
                          onClick={() => adicionar(u)}
                        >
                          <span className={styles.nome}>{u.nome}</span>
                          <span className={styles.perfil}>
                            {PERFIL[u.perfil] || u.perfil}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </CardBody>
    </Card>
  )
}

ParticipantesCard.propTypes = {
  casoId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  podeGerir: PropTypes.bool,
}
