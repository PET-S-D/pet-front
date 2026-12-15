import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Modal, Button } from '../../components/ui'
import { useToast } from '../../contexts/ToastContext'
import {
  criarReuniao,
  getSugestoesHorario,
  checarHorario,
} from '../../services/reunioesService'
import { listUnidades, TIPOS_UNIDADE } from '../../services/unidadesService'
import styles from './AgendarReuniaoModal.module.css'

const DURACOES = [30, 45, 60, 90]

/** ISO -> valor de <input type="datetime-local"> no fuso local. */
function paraInputLocal(iso) {
  const d = new Date(iso)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(
    d.getHours()
  )}:${p(d.getMinutes())}`
}

/** ISO -> rótulo curto "seg, 10/11 09:00". */
function rotuloSlot(iso) {
  return new Date(iso).toLocaleString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const EMPTY_FORM = {
  modalidade: 'ONLINE',
  data_hora: '',
  duracao_minutos: 30,
  link: '',
  // Endereço detalhado (presencial) — combinado em uma string no envio.
  unidade_ponto: '', // id da unidade escolhida como ponto de encontro
  unidade_nome: '', // nome da unidade (entra no endereço)
  local_maps_url: '', // link do Maps da unidade escolhida
  logradouro: '',
  complemento: '',
  bairro: '',
  referencia: '',
  pauta: '',
}

/** Monta o endereço final a partir dos campos detalhados. */
function montarEndereco(f) {
  const linha1 = [f.logradouro.trim(), f.complemento.trim()]
    .filter(Boolean)
    .join(' - ')
  let texto = [linha1, f.bairro.trim()].filter(Boolean).join(' · ')
  if (f.referencia.trim()) texto += ` (ref.: ${f.referencia.trim()})`
  // Prefixa o nome da unidade quando escolhida como ponto de encontro.
  if (f.unidade_nome) texto = texto ? `${f.unidade_nome} — ${texto}` : f.unidade_nome
  return texto
}

/** Extrai a mensagem de erro do backend (string ou {non_field_errors:[...]}). */
function mensagemErroBackend(data, fallback) {
  if (!data) return fallback
  if (typeof data === 'string') return data
  if (Array.isArray(data.non_field_errors)) return data.non_field_errors[0]
  if (typeof data.detail === 'string') return data.detail
  const first = Object.values(data)[0]
  if (Array.isArray(first)) return first[0]
  if (typeof first === 'string') return first
  return fallback
}

export default function AgendarReuniaoModal({ open, onClose, casoId, onSuccess }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [unidades, setUnidades] = useState([])
  const [buscaUnidade, setBuscaUnidade] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [campoErro, setCampoErro] = useState('') // 'link' | 'logradouro' | ''
  const [loading, setLoading] = useState(false)
  const [sugestoes, setSugestoes] = useState([])
  const [avisoNeg, setAvisoNeg] = useState([]) // nomes fora da disponibilidade
  const toast = useToast()

  useEffect(() => {
    if (!open) return
    setForm(EMPTY_FORM)
    setBuscaUnidade('')
    setFieldError('')
    setCampoErro('')
    setAvisoNeg([])
    listUnidades({ ativa: 'true' })
      .then(({ data }) => setUnidades(data.results ?? data ?? []))
      .catch(() => setUnidades([]))
  }, [open])

  // Sugestões de horário ideal (fase 2): recalcula ao abrir e ao mudar duração.
  useEffect(() => {
    if (!open) return
    getSugestoesHorario(casoId, form.duracao_minutos)
      .then(({ data }) => setSugestoes(data.sugestoes ?? []))
      .catch(() => setSugestoes([]))
  }, [open, casoId, form.duracao_minutos])

  // Aviso de negociação: checa o horário escolhido com debounce.
  useEffect(() => {
    if (!open || !form.data_hora) {
      setAvisoNeg([])
      return undefined
    }
    const quando = new Date(form.data_hora)
    if (Number.isNaN(quando.getTime())) return undefined
    const t = setTimeout(() => {
      checarHorario(casoId, quando.toISOString(), form.duracao_minutos)
        .then(({ data }) => setAvisoNeg(data.fora_disponibilidade ?? []))
        .catch(() => setAvisoNeg([]))
    }, 400)
    return () => clearTimeout(t)
  }, [open, casoId, form.data_hora, form.duracao_minutos])

  /** Escolhe/desmarca uma unidade como ponto de encontro. */
  function selecionarUnidade(u) {
    setForm((prev) => {
      // Clicar na já selecionada desmarca (volta ao preenchimento manual).
      if (String(prev.unidade_ponto) === String(u.id)) {
        return { ...prev, unidade_ponto: '', unidade_nome: '', local_maps_url: '' }
      }
      return {
        ...prev,
        unidade_ponto: String(u.id),
        unidade_nome: u.nome,
        local_maps_url: u.maps_url || '',
        logradouro: u.endereco || prev.logradouro,
        bairro: u.municipio || prev.bairro,
      }
    })
    setCampoErro('')
  }

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    if (name === 'data_hora') setFieldError('')
    if (name === campoErro) setCampoErro('')
  }

  async function handleSubmit(e) {
    e.preventDefault()

    if (!form.data_hora) {
      setFieldError('Informe a data e a hora da reunião.')
      return
    }
    const quando = new Date(form.data_hora)
    if (Number.isNaN(quando.getTime())) {
      setFieldError('Data e hora inválidas.')
      return
    }
    if (quando.getTime() <= Date.now()) {
      setFieldError('A reunião deve ser agendada para um horário futuro.')
      return
    }

    const online = form.modalidade === 'ONLINE'
    const endereco = online ? '' : montarEndereco(form)
    if (online && !form.link.trim()) {
      setCampoErro('link')
      toast.error('Informe o link da reunião online para continuar.')
      return
    }
    if (!online && !form.logradouro.trim()) {
      setCampoErro('logradouro')
      toast.error('Informe o endereço (logradouro e número) da reunião presencial.')
      return
    }

    setLoading(true)
    try {
      await criarReuniao({
        caso: casoId,
        modalidade: form.modalidade,
        data_hora: quando.toISOString(),
        duracao_minutos: Number(form.duracao_minutos),
        link: online ? form.link.trim() : '',
        endereco,
        local_maps_url: online ? '' : form.local_maps_url || '',
        pauta: form.pauta.trim() || undefined,
      })
      toast.success('Reunião agendada com sucesso.')
      onSuccess()
    } catch (err) {
      toast.error(
        mensagemErroBackend(err.response?.data, 'Não foi possível agendar a reunião.')
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Agendar reunião"
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button form="reuniao-form" type="submit" loading={loading}>
            Agendar
          </Button>
        </>
      }
    >
      <form
        id="reuniao-form"
        onSubmit={handleSubmit}
        className={styles.form}
        noValidate
      >
        <div className={styles.fieldGroup}>
          <span className={styles.fieldLabel}>Modalidade</span>
          <div className={styles.toggle} role="radiogroup" aria-label="Modalidade">
            {[
              { valor: 'ONLINE', rotulo: 'Online' },
              { valor: 'PRESENCIAL', rotulo: 'Presencial' },
            ].map((opt) => (
              <button
                key={opt.valor}
                type="button"
                role="radio"
                aria-checked={form.modalidade === opt.valor}
                className={`${styles.toggleBtn} ${
                  form.modalidade === opt.valor ? styles.toggleAtivo : ''
                }`}
                onClick={() => {
                  setForm((prev) => ({ ...prev, modalidade: opt.valor }))
                  setCampoErro('')
                }}
              >
                {opt.rotulo}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.grid2}>
          <div className={styles.fieldGroup}>
            <label htmlFor="reuniao-data" className={styles.fieldLabel}>
              Data e hora <span className={styles.required}>*</span>
            </label>
            <input
              id="reuniao-data"
              type="datetime-local"
              name="data_hora"
              value={form.data_hora}
              onChange={handleChange}
              min={paraInputLocal(new Date().toISOString())}
              className={styles.input}
            />
            {fieldError && (
              <span className={styles.fieldError} role="alert">
                {fieldError}
              </span>
            )}
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="reuniao-duracao" className={styles.fieldLabel}>
              Duração (min)
            </label>
            <select
              id="reuniao-duracao"
              name="duracao_minutos"
              value={form.duracao_minutos}
              onChange={handleChange}
              className={styles.select}
            >
              {DURACOES.map((d) => (
                <option key={d} value={d}>
                  {d} minutos
                </option>
              ))}
            </select>
          </div>
        </div>

        {sugestoes.length > 0 && (
          <div className={styles.sugestoes}>
            <span className={styles.sugestoesLabel}>
              Horários sugeridos (equipe toda livre)
            </span>
            <div className={styles.sugestoesLista}>
              {sugestoes.map((iso) => (
                <button
                  key={iso}
                  type="button"
                  className={`${styles.slotChip} ${
                    form.data_hora === paraInputLocal(iso)
                      ? styles.slotChipAtivo
                      : ''
                  }`}
                  onClick={() => {
                    setForm((prev) => ({ ...prev, data_hora: paraInputLocal(iso) }))
                    setFieldError('')
                  }}
                >
                  {rotuloSlot(iso)}
                </button>
              ))}
            </div>
          </div>
        )}

        {avisoNeg.length > 0 && (
          <div className={styles.avisoNeg} role="status">
            <span aria-hidden="true">🤝</span>
            <span>
              Fora da disponibilidade de <strong>{avisoNeg.join(', ')}</strong> —
              combine o horário com a equipe antes de confirmar.
            </span>
          </div>
        )}

        {form.modalidade === 'ONLINE' ? (
          <div className={styles.fieldGroup}>
            <label htmlFor="reuniao-link" className={styles.fieldLabel}>
              Link da reunião <span className={styles.required}>*</span>
            </label>
            <input
              id="reuniao-link"
              type="url"
              name="link"
              value={form.link}
              onChange={handleChange}
              className={`${styles.input} ${
                campoErro === 'link' ? styles.inputErro : ''
              }`}
              placeholder="https://meet..."
            />
            {campoErro === 'link' && (
              <span className={styles.fieldError} role="alert">
                Obrigatório para reunião online.
              </span>
            )}
          </div>
        ) : (
          <fieldset className={styles.enderecoBox}>
            <legend className={styles.enderecoLegenda}>Local do encontro</legend>
            <div className={styles.fieldGroup}>
              <span className={styles.fieldLabel}>
                Usar unidade do sistema (opcional)
              </span>
              <input
                type="text"
                value={buscaUnidade}
                onChange={(e) => setBuscaUnidade(e.target.value)}
                className={styles.input}
                placeholder="Buscar unidade por nome ou município..."
                aria-label="Buscar unidade"
              />
              <div className={styles.unidadeLista} role="listbox">
                {unidades
                  .filter((u) => {
                    const q = buscaUnidade.trim().toLowerCase()
                    if (!q) return true
                    return (
                      u.nome.toLowerCase().includes(q) ||
                      (u.municipio || '').toLowerCase().includes(q)
                    )
                  })
                  .map((u) => {
                    const ativo = String(form.unidade_ponto) === String(u.id)
                    return (
                      <button
                        key={u.id}
                        type="button"
                        role="option"
                        aria-selected={ativo}
                        className={`${styles.unidadeItem} ${
                          ativo ? styles.unidadeItemAtivo : ''
                        }`}
                        onClick={() => selecionarUnidade(u)}
                      >
                        <span className={styles.unidadeInfo}>
                          <span className={styles.unidadeNome}>{u.nome}</span>
                          <span className={styles.unidadeMeta}>
                            {TIPOS_UNIDADE[u.tipo] || u.tipo}
                            {u.municipio ? ` · ${u.municipio}` : ''}
                          </span>
                        </span>
                        {ativo && (
                          <span className={styles.unidadeCheck} aria-hidden="true">
                            ✓
                          </span>
                        )}
                      </button>
                    )
                  })}
                {unidades.length === 0 && (
                  <span className={styles.unidadeVazio}>
                    Nenhuma unidade cadastrada.
                  </span>
                )}
              </div>
              {form.unidade_nome && (
                <span className={styles.unidadeEscolhida}>
                  Ponto de encontro: <strong>{form.unidade_nome}</strong> — o
                  endereço abaixo foi preenchido e pode ser ajustado.
                </span>
              )}
            </div>
            <div className={styles.fieldGroup}>
              <label htmlFor="reuniao-logradouro" className={styles.fieldLabel}>
                Logradouro e número <span className={styles.required}>*</span>
              </label>
              <input
                id="reuniao-logradouro"
                type="text"
                name="logradouro"
                value={form.logradouro}
                onChange={handleChange}
                className={`${styles.input} ${
                  campoErro === 'logradouro' ? styles.inputErro : ''
                }`}
                placeholder="Ex.: Av. Fernandes Lima, 500"
              />
              {campoErro === 'logradouro' && (
                <span className={styles.fieldError} role="alert">
                  Obrigatório para reunião presencial.
                </span>
              )}
            </div>
            <div className={styles.grid2}>
              <div className={styles.fieldGroup}>
                <label htmlFor="reuniao-complemento" className={styles.fieldLabel}>
                  Complemento / sala
                </label>
                <input
                  id="reuniao-complemento"
                  type="text"
                  name="complemento"
                  value={form.complemento}
                  onChange={handleChange}
                  className={styles.input}
                  placeholder="Ex.: Bloco B, sala 3"
                />
              </div>
              <div className={styles.fieldGroup}>
                <label htmlFor="reuniao-bairro" className={styles.fieldLabel}>
                  Bairro / Município
                </label>
                <input
                  id="reuniao-bairro"
                  type="text"
                  name="bairro"
                  value={form.bairro}
                  onChange={handleChange}
                  className={styles.input}
                  placeholder="Ex.: Farol"
                />
              </div>
            </div>
            <div className={styles.fieldGroup}>
              <label htmlFor="reuniao-referencia" className={styles.fieldLabel}>
                Ponto de referência
              </label>
              <input
                id="reuniao-referencia"
                type="text"
                name="referencia"
                value={form.referencia}
                onChange={handleChange}
                className={styles.input}
                placeholder="Ex.: em frente à praça"
              />
            </div>
          </fieldset>
        )}

        <div className={styles.fieldGroup}>
          <label htmlFor="reuniao-pauta" className={styles.fieldLabel}>
            Pauta (opcional)
          </label>
          <textarea
            id="reuniao-pauta"
            name="pauta"
            value={form.pauta}
            onChange={handleChange}
            rows={3}
            className={styles.textarea}
            placeholder="Assuntos a serem discutidos na reunião..."
          />
        </div>

      </form>
    </Modal>
  )
}

AgendarReuniaoModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  casoId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
  onSuccess: PropTypes.func.isRequired,
}
