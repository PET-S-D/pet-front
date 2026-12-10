import LegalLayout from './LegalLayout'
import styles from './Legal.module.css'

export default function PrivacidadePage() {
  return (
    <LegalLayout titulo="Política de Privacidade" atualizado="dezembro de 2026">
      <p>
        Esta Política descreve como a plataforma <strong>Matrici@mente</strong>{' '}
        trata dados pessoais no apoio ao matriciamento em saúde mental, em
        conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018 —
        LGPD).
      </p>

      <div className={styles.destaque}>
        A plataforma trata <strong>dados pessoais sensíveis</strong> (dados de
        saúde e identificação do paciente, incluindo CPF). O acesso é restrito a
        profissionais autorizados e todo acesso a um caso é registrado.
      </div>

      <h2>1. Dados tratados</h2>
      <ul>
        <li>
          <strong>Do paciente:</strong> CPF (identificador do caso) e informações
          clínicas necessárias à discussão do caso.
        </li>
        <li>
          <strong>Dos profissionais:</strong> nome, e-mail, perfil de acesso,
          unidade de vínculo e disponibilidade declarada.
        </li>
        <li>
          <strong>De uso:</strong> registros de acesso aos casos (auditoria),
          comentários, mensagens e reuniões.
        </li>
      </ul>

      <h2>2. Finalidade e base legal</h2>
      <p>
        Os dados são tratados para viabilizar o matriciamento — encaminhamento,
        discussão e acompanhamento de casos entre a Atenção Primária e serviços
        especializados. A base legal inclui a execução de políticas públicas de
        saúde e a tutela da saúde, nos termos da LGPD (arts. 7º e 11).
      </p>

      <h2>3. Compartilhamento</h2>
      <p>
        Os dados do caso são acessíveis apenas aos profissionais envolvidos
        (equipe que abriu o caso, equipe especializada de destino e convidados da
        discussão) e à gestão, no limite de suas atribuições. Não há
        compartilhamento com terceiros para fins comerciais.
      </p>

      <h2>4. Retenção e eliminação</h2>
      <p>
        Os dados são mantidos pelo período necessário ao acompanhamento e às
        obrigações legais. Após o encerramento, aplica-se política de retenção e
        anonimização dos dados sensíveis.
      </p>

      <h2>5. Segurança</h2>
      <p>
        Adotam-se controles de acesso por perfil, autenticação, criptografia em
        trânsito (HTTPS) e registro de auditoria de acessos aos casos.
      </p>

      <h2>6. Direitos do titular</h2>
      <p>
        O titular pode solicitar confirmação de tratamento, acesso, correção,
        anonimização, portabilidade e informações sobre o compartilhamento de
        seus dados, nos termos da LGPD.
      </p>

      <h2>7. Encarregado (DPO)</h2>
      <p>
        Encarregado pelo Tratamento de Dados Pessoais:{' '}
        <strong>[definir nome e e-mail do DPO]</strong>. Solicitações relativas a
        dados pessoais podem ser encaminhadas a esse contato.
      </p>
    </LegalLayout>
  )
}
