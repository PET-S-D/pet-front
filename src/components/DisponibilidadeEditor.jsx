import { useEffect, useState } from 'react'
import { Button } from './ui'
import { useToast } from '../contexts/ToastContext'
import {
  DIAS_SEMANA,
  getMinhaDisponibilidade,
  salvarDisponibilidade,
} from '../services/disponibilidadeService'
import styles from './DisponibilidadeEditor.module.css'

const BLOCO_PADRAO = { hora_inicio: '08:00', hora_fim: '12:00' }

/** Normaliza "HH:MM:SS" (vindo do backend) para "HH:MM". */
function hhmm(valor) {
  return (valor || '').slice(0, 5)
}

/** Serializa o mapa de dias para comparar estado salvo x atual. */
function serializar(mapa) {
  return JSON.stringify(
    DIAS_SEMANA.map((d) => [d.valor, mapa[d.valor]])
  )
}

/**
 * Editor da tabela de disponibilidade semanal do profissional.
 * Cada dia tem 0+ faixas de horário (início–fim), adicionáveis/removíveis.
 * Salvar substitui toda a tabela no backend.
 */
export default function DisponibilidadeEditor() {
  const toast = useToast()
  // Mapa dia_semana -> array de { hora_inicio, hora_fim }
  const [porDia, setPorDia] = useState(() =>
    Object.fromEntries(DIAS_SEMANA.map((d) => [d.valor, []]))
  )
  const [loading, setLoading] = useState(true)
  const [salvando, setSalvando] = useState(false)
  // Snapshot do estado salvo no backend, para saber se há alterações pendentes.
  const [baseline, setBaseline] = useState(() =>
    serializar(Object.fromEntries(DIAS_SEMANA.map((d) => [d.valor, []])))
  )

  const alterado = serializar(porDia) !== baseline

  useEffect(() => {
    getMinhaDisponibilidade()
      .then(({ data }) => {
        const mapa = Object.fromEntries(DIAS_SEMANA.map((d) => [d.valor, []]))
        for (const b of data) {
          mapa[b.dia_semana].push({
            hora_inicio: hhmm(b.hora_inicio),
            hora_fim: hhmm(b.hora_fim),
          })
        }
        setPorDia(mapa)
        setBaseline(serializar(mapa))
      })
      .catch(() => toast.error('Não foi possível carregar sua disponibilidade.'))
      .finally(() => setLoading(false))
  }, [toast])

  function descartar() {
    const mapa = Object.fromEntries(
      DIAS_SEMANA.map((d) => [d.valor, []])
    )
    for (const [valor, faixas] of JSON.parse(baseline)) {
      mapa[valor] = faixas.map((b) => ({ ...b }))
    }
    setPorDia(mapa)
  }

  function adicionar(dia) {
    setPorDia((prev) => ({ ...prev, [dia]: [...prev[dia], { ...BLOCO_PADRAO }] }))
  }

  function remover(dia, idx) {
    setPorDia((prev) => ({
      ...prev,
      [dia]: prev[dia].filter((_, i) => i !== idx),
    }))
  }

  function alterar(dia, idx, campo, valor) {
    setPorDia((prev) => ({
      ...prev,
      [dia]: prev[dia].map((b, i) => (i === idx ? { ...b, [campo]: valor } : b)),
    }))
  }

  async function salvar() {
    // Valida faixas (fim > início) antes de enviar.
    const blocos = []
    for (const d of DIAS_SEMANA) {
      for (const b of porDia[d.valor]) {
        if (b.hora_fim <= b.hora_inicio) {
          toast.error(`Em ${d.nome}, o fim deve ser maior que o início.`)
          return
        }
        blocos.push({
          dia_semana: d.valor,
          hora_inicio: b.hora_inicio,
          hora_fim: b.hora_fim,
        })
      }
    }
    setSalvando(true)
    try {
      await salvarDisponibilidade(blocos)
      setBaseline(serializar(porDia))
      toast.success('Disponibilidade salva.')
    } catch {
      toast.error('Não foi possível salvar a disponibilidade.')
    } finally {
      setSalvando(false)
    }
  }

  if (loading) {
    return <div className={styles.estado}>Carregando disponibilidade...</div>
  }

  return (
    <div className={styles.wrap}>
      <p className={styles.ajuda}>
        Informe os horários em que você costuma estar livre. Usamos isso para
        sugerir o melhor horário de reunião entre as equipes.
      </p>

      <div
        className={`${styles.status} ${
          alterado ? styles.statusAlterado : styles.statusOk
        }`}
        role="status"
        aria-live="polite"
      >
        <span className={styles.statusIcone} aria-hidden="true">
          {alterado ? '●' : '✓'}
        </span>
        <span>
          {alterado
            ? 'Alterações não salvas — clique em “Salvar disponibilidade”.'
            : 'Agenda salva. Tudo certo.'}
        </span>
      </div>

      <div className={styles.dias}>
        {DIAS_SEMANA.map((d) => (
          <div key={d.valor} className={styles.dia}>
            <div className={styles.diaHeader}>
              <span className={styles.diaNome}>{d.nome}</span>
              <button
                type="button"
                className={styles.addBtn}
                onClick={() => adicionar(d.valor)}
              >
                + horário
              </button>
            </div>

            {porDia[d.valor].length === 0 ? (
              <span className={styles.semHorario}>Indisponível</span>
            ) : (
              <ul className={styles.faixas}>
                {porDia[d.valor].map((b, idx) => (
                  <li key={idx} className={styles.faixa}>
                    <input
                      type="time"
                      value={b.hora_inicio}
                      onChange={(e) =>
                        alterar(d.valor, idx, 'hora_inicio', e.target.value)
                      }
                      className={styles.time}
                      aria-label={`${d.nome} — início`}
                    />
                    <span className={styles.ate}>até</span>
                    <input
                      type="time"
                      value={b.hora_fim}
                      onChange={(e) =>
                        alterar(d.valor, idx, 'hora_fim', e.target.value)
                      }
                      className={styles.time}
                      aria-label={`${d.nome} — fim`}
                    />
                    <button
                      type="button"
                      className={styles.remBtn}
                      onClick={() => remover(d.valor, idx)}
                      aria-label="Remover horário"
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      <div className={styles.acoes}>
        {alterado && (
          <Button
            variant="secondary"
            onClick={descartar}
            disabled={salvando}
          >
            Descartar alterações
          </Button>
        )}
        <Button onClick={salvar} loading={salvando} disabled={!alterado}>
          Salvar disponibilidade
        </Button>
      </div>
    </div>
  )
}
