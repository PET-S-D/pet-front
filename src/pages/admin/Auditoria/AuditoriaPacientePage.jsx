import { useState } from 'react'
import {
  getAcessosPaciente,
  exportAcessosPacienteCsv,
} from '../../../services/casosService'
import { useToast } from '../../../contexts/ToastContext'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
} from '../../../components/ui'
import { formatarCpf, digitosCpf } from '../../../utils/cpf'
import { formatarDataHora } from '../../../utils/data'
import styles from './AuditoriaPacientePage.module.css'

const PERFIL = {
  APS: { rotulo: 'APS', variant: 'info' },
  ESPECIALIZADO: { rotulo: 'Especialista', variant: 'success' },
  GESTOR: { rotulo: 'Gestor', variant: 'warning' },
  ADMIN: { rotulo: 'Admin', variant: 'danger' },
}

export default function AuditoriaPacientePage() {
  const toast = useToast()
  const [cpf, setCpf] = useState('')
  const [loading, setLoading] = useState(false)
  const [resultado, setResultado] = useState(null)

  const digitos = digitosCpf(cpf)
  const cpfCompleto = digitos.length === 11

  async function buscar(e) {
    e.preventDefault()
    if (!cpfCompleto) {
      toast.error('Informe um CPF com 11 dígitos.')
      return
    }
    setLoading(true)
    try {
      const { data } = await getAcessosPaciente(digitos)
      setResultado(data)
    } catch (err) {
      toast.error(
        err.response?.data?.detail || 'Não foi possível consultar os acessos.'
      )
    } finally {
      setLoading(false)
    }
  }

  async function exportarCsv() {
    try {
      const { data } = await exportAcessosPacienteCsv(resultado.cpf)
      const url = URL.createObjectURL(data)
      const a = document.createElement('a')
      a.href = url
      a.download = `acessos-${resultado.cpf}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error('Não foi possível exportar o CSV.')
    }
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Auditoria de acessos por paciente</h1>
      <p className={styles.sub}>
        Consulte quem acessou os casos de um paciente (CPF). Atende ao direito
        do titular de saber quem tratou seus dados (LGPD).
      </p>

      <Card>
        <CardBody>
          <form className={styles.form} onSubmit={buscar}>
            <input
              className={styles.input}
              value={formatarCpf(cpf)}
              onChange={(e) => setCpf(digitosCpf(e.target.value))}
              placeholder="000.000.000-00"
              inputMode="numeric"
              aria-label="CPF do paciente"
            />
            <Button
              type="submit"
              variant="primary"
              loading={loading}
              disabled={!cpfCompleto}
            >
              Consultar
            </Button>
          </form>
          <p className={styles.hint}>
            Digite os 11 números do CPF do paciente. A máscara é preenchida
            automaticamente.
          </p>
        </CardBody>
      </Card>

      {resultado && (
        <Card>
          <CardHeader
            title={`Acessos — CPF ${formatarCpf(resultado.cpf)} (${resultado.casos} caso(s))`}
            action={
              resultado.acessos.length > 0 && (
                <Button variant="secondary" size="sm" onClick={exportarCsv}>
                  Exportar CSV
                </Button>
              )
            }
          />
          <CardBody>
            {resultado.acessos.length === 0 ? (
              <EmptyState title="Nenhum acesso registrado para este paciente." />
            ) : (
              <ul className={styles.lista}>
                {resultado.acessos.map((a) => {
                  const p = PERFIL[a.perfil] || { rotulo: a.perfil, variant: 'info' }
                  return (
                    <li key={a.id} className={styles.item}>
                      <div className={styles.linha}>
                        <strong>{a.usuario}</strong>
                        <Badge variant={p.variant}>{p.rotulo}</Badge>
                      </div>
                      <span className={styles.meta}>
                        caso #{a.caso_id} · {formatarDataHora(a.quando)}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardBody>
        </Card>
      )}

      {!resultado && !loading && (
        <Card>
          <CardBody>
            <EmptyState title="Informe um CPF e clique em Consultar para ver quem acessou os casos do paciente." />
          </CardBody>
        </Card>
      )}
    </div>
  )
}
