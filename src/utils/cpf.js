/** Utilidades de CPF (identificador do caso). */

/** Só os dígitos. */
export function digitosCpf(valor) {
  return (valor || '').replace(/\D/g, '').slice(0, 11)
}

/** Formata como 000.000.000-00 (parcial enquanto digita). */
export function formatarCpf(valor) {
  // Prontuário anonimizado (ex.: "ANON-123") não é CPF: mostra como está.
  if (/[a-zA-Z]/.test(valor || '')) return valor
  const d = digitosCpf(valor)
  if (d.length <= 3) return d
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`
}

/** Valida CPF (11 dígitos + dígitos verificadores). */
export function cpfValido(valor) {
  const cpf = digitosCpf(valor)
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false
  const dv = (base) => {
    let soma = 0
    for (let i = 0; i < base.length; i++) {
      soma += Number(base[i]) * (base.length + 1 - i)
    }
    const r = (soma * 10) % 11
    return r === 10 ? '0' : String(r)
  }
  return cpf[9] === dv(cpf.slice(0, 9)) && cpf[10] === dv(cpf.slice(0, 10))
}
