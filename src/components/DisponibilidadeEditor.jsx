import { useEffect, useState, useCallback } from 'react'
import { Button, Badge } from './ui'
import { useToast } from '../contexts/ToastContext'
import {
  DIAS_SEMANA,
  getMinhaDisponibilidade,
  salvarDisponibilidade,
} from '../services/disponibilidadeService'
import styles from './DisponibilidadeEditor.module.css'

// Grade no estilo "Google Agenda": colunas = dias, linhas = faixas de 30 min.
const HORA_INICIO = 6 // 06:00
const HORA_FIM = 21 // 21:00
const SLOT_MIN = 30
const N_SLOTS = ((HORA_FIM - HORA_INICIO) * 60) / SLOT_MIN

/** Índice do slot (0..N) -> "HH:MM". */
function slotParaHora(idx) {
  const total = HORA_INICIO * 60 + idx * SLOT_MIN
  const h = String(Math.floor(total / 60)).padStart(2, '0')
  const m = String(total % 60).padStart(2, '0')
  return `${h}:${m}`
}

/** "HH:MM[:SS]" -> índice do slot (arredonda para a grade). */
function horaParaSlot(valor) {
  const [h, m] = (valor || '0:0').split(':').map(Number)
  return Math.round((h * 60 + m - HORA_INICIO * 60) / SLOT_MIN)
}

/** Grade vazia: cada dia com N_SLOTS células falsas. */
function gradeVazia() {
  return Object.fromEntries(
    DIAS_SEMANA.map((d) => [d.valor, Array(N_SLOTS).fill(false)])
  )
}

/** Blocos do backend -> grade de células. */
function blocosParaGrade(blocos) {
  const grade = gradeVazia()
  for (const b of blocos) {
    const ini = Math.max(0, horaParaSlot(b.hora_inicio))
    const fim = Math.min(N_SLOTS, horaParaSlot(b.hora_fim))
    for (let i = ini; i < fim; i++) grade[b.dia_semana][i] = true
  }
  return grade
}

/** Grade -> blocos contíguos { dia_semana, hora_inicio, hora_fim }. */
function gradeParaBlocos(grade) {
  const blocos = []
  for (const d of DIAS_SEMANA) {
    const cel = grade[d.valor]
    let ini = null
    for (let i = 0; i <= N_SLOTS; i++) {
      if (i < N_SLOTS && cel[i]) {
        if (ini === null) ini = i
      } else if (ini !== null) {
        blocos.push({
          dia_semana: d.valor,
          hora_inicio: slotParaHora(ini),
          hora_fim: slotParaHora(i),
        })
        ini = null
      }
    }
  }
  return blocos
}

function serializar(grade) {
  return JSON.stringify(DIAS_SEMANA.map((d) => grade[d.valor]))
}

/** Resumo textual das faixas de um dia (ex.: "08:00–12:00, 14:00–17:00"). */
function resumoDia(cel) {
  const faixas = []
  let ini = null
  for (let i = 0; i <= N_SLOTS; i++) {
    if (i < N_SLOTS && cel[i]) {
      if (ini === null) ini = i
    } else if (ini !== null) {
      faixas.push(`${slotParaHora(ini)}–${slotParaHora(i)}`)
      ini = null
    }
  }
  return faixas
}

export default function DisponibilidadeEditor() {
  const toast = useToast()
  const [grade, setGrade] = useState(gradeVazia)
  const [loading, setLoading] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [baseline, setBaseline] = useState(() => serializar(gradeVazia()))
  // Estado da "pintura" por arrasto: modo = ligar/desligar células.
  const [pintura, setPintura] = useState(null)

  const alterado = serializar(grade) !== baseline
  // Estado salvo (baseline) por célula, para destacar o que ainda não foi salvo.
  const salvoArrays = JSON.parse(baseline)

  useEffect(() => {
    getMinhaDisponibilidade()
      .then(({ data }) => {
        const g = blocosParaGrade(data)
        setGrade(g)
        setBaseline(serializar(g))
      })
      .catch(() => toast.error('Não foi possível carregar sua disponibilidade.'))
      .finally(() => setLoading(false))
  }, [toast])

  // Solta o mouse em qualquer lugar: encerra a pintura.
  useEffect(() => {
    if (!pintura) return
    const fim = () => setPintura(null)
    window.addEventListener('mouseup', fim)
    window.addEventListener('mouseleave', fim)
    return () => {
      window.removeEventListener('mouseup', fim)
      window.removeEventListener('mouseleave', fim)
    }
  }, [pintura])

  const pintar = useCallback((dia, idx, valor) => {
    setGrade((prev) => {
      if (prev[dia][idx] === valor) return prev
      const dias = { ...prev }
      const col = prev[dia].slice()
      col[idx] = valor
      dias[dia] = col
      return dias
    })
  }, [])

  function iniciarPintura(dia, idx) {
    const valor = !grade[dia][idx]
    setPintura({ valor })
    pintar(dia, idx, valor)
  }

  function entrarCelula(dia, idx) {
    if (pintura) pintar(dia, idx, pintura.valor)
  }

  function alternar(dia, idx) {
    pintar(dia, idx, !grade[dia][idx])
  }

  function limparTudo() {
    setGrade(gradeVazia())
  }

  function restaurarBaseline() {
    const arrays = JSON.parse(baseline)
    const g = gradeVazia()
    DIAS_SEMANA.forEach((d, i) => {
      g[d.valor] = arrays[i].slice()
    })
    setGrade(g)
  }

  async function salvar() {
    setSalvando(true)
    try {
      await salvarDisponibilidade(gradeParaBlocos(grade))
      setBaseline(serializar(grade))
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

  // Marcações de hora cheia (para a régua da esquerda).
  const horasCheias = []
  for (let i = 0; i <= N_SLOTS; i++) {
    if ((HORA_INICIO * 60 + i * SLOT_MIN) % 60 === 0) {
      horasCheias.push({ idx: i, label: slotParaHora(i) })
    }
  }

  return (
    <div className={styles.wrap}>
      <p className={styles.ajuda}>
        Clique em um horário para marcá-lo como livre — ele fica{' '}
        <strong className={styles.ajudaVerde}>verde</strong>. Clique de novo
        (ou arraste) para desmarcar. Usamos isso para sugerir o melhor horário
        de reunião.
      </p>

      <div
        className={`${styles.status} ${
          alterado ? styles.statusAlterado : styles.statusOk
        }`}
        role="status"
        aria-live="polite"
      >
        {alterado ? (
          <>
            <Badge variant="warning">Não salvo</Badge>
            <span>
              Alteração não concluída — clique em “Salvar disponibilidade”
              para confirmar.
            </span>
          </>
        ) : (
          <>
            <span className={styles.statusIcone} aria-hidden="true">
              ✓
            </span>
            <span>Agenda salva. Tudo certo.</span>
          </>
        )}
      </div>

      <div
        className={styles.calendario}
        style={{ '--n-slots': N_SLOTS }}
        onMouseLeave={() => pintura && setPintura(null)}
      >
        {/* Cabeçalho: canto vazio + dias */}
        <div className={styles.cantoHeader} />
        {DIAS_SEMANA.map((d) => {
          const faixas = resumoDia(grade[d.valor])
          return (
            <div key={`h-${d.valor}`} className={styles.diaHeader}>
              <span className={styles.diaNome}>{d.curto}</span>
              <span className={styles.diaResumo}>
                {faixas.length === 0 ? '—' : `${faixas.length}x`}
              </span>
            </div>
          )
        })}

        {/* Régua de horas */}
        <div className={styles.regua}>
          {horasCheias.map((h) => (
            <span
              key={h.idx}
              className={styles.reguaHora}
              style={{ '--slot': h.idx }}
            >
              {h.label}
            </span>
          ))}
        </div>

        {/* Colunas de dias com as células */}
        {DIAS_SEMANA.map((d, di) => (
          <div
            key={`c-${d.valor}`}
            className={styles.coluna}
            role="group"
            aria-label={d.nome}
          >
            {grade[d.valor].map((ativo, idx) => {
              const horaCheia =
                (HORA_INICIO * 60 + idx * SLOT_MIN) % 60 === 0
              const salvoAtivo = !!salvoArrays[di]?.[idx]
              const pendenteAdd = ativo && !salvoAtivo
              const pendenteRem = !ativo && salvoAtivo
              const classes = [
                styles.celula,
                ativo ? styles.celulaAtiva : '',
                pendenteAdd ? styles.celulaPendente : '',
                pendenteRem ? styles.celulaRemovida : '',
                horaCheia ? styles.celulaHora : '',
              ]
                .filter(Boolean)
                .join(' ')
              return (
                <button
                  key={idx}
                  type="button"
                  className={classes}
                  aria-pressed={ativo}
                  title={`${slotParaHora(idx)} — clique para ${
                    ativo ? 'desmarcar' : 'marcar como livre'
                  }${pendenteAdd || pendenteRem ? ' (não salvo)' : ''}`}
                  aria-label={`${d.nome} ${slotParaHora(idx)} ${
                    ativo ? '(livre)' : '(indisponível)'
                  }`}
                  onMouseDown={(e) => {
                    e.preventDefault()
                    iniciarPintura(d.valor, idx)
                  }}
                  onMouseEnter={() => entrarCelula(d.valor, idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      alternar(d.valor, idx)
                    }
                  }}
                />
              )
            })}
          </div>
        ))}
      </div>

      <div className={styles.legenda}>
        <span className={styles.legendaItem}>
          <span className={`${styles.legendaCor} ${styles.legendaCorLivre}`} />
          Livre (salvo)
        </span>
        {alterado && (
          <span className={styles.legendaItem}>
            <span
              className={`${styles.legendaCor} ${styles.legendaCorPendente}`}
            />
            Não salvo
          </span>
        )}
        <span className={styles.legendaItem}>
          <span className={styles.legendaCor} />
          Indisponível
        </span>
      </div>

      <div className={styles.acoes}>
        <Button
          variant="ghost"
          onClick={limparTudo}
          disabled={salvando}
        >
          Limpar tudo
        </Button>
        {alterado && (
          <Button
            variant="secondary"
            onClick={restaurarBaseline}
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
