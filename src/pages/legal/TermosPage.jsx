import LegalLayout from './LegalLayout'

export default function TermosPage() {
  return (
    <LegalLayout titulo="Termos de Uso" atualizado="dezembro de 2026">
      <p>
        Ao acessar a plataforma <strong>Matrici@mente</strong>, o profissional
        concorda com estes Termos de Uso.
      </p>

      <h2>1. Objeto</h2>
      <p>
        A plataforma apoia o matriciamento em saúde mental, permitindo o
        encaminhamento, a discussão e o acompanhamento de casos entre equipes da
        Atenção Primária e serviços especializados.
      </p>

      <h2>2. Acesso e credenciais</h2>
      <p>
        O acesso é restrito a profissionais autorizados. As credenciais são
        pessoais e intransferíveis; o usuário é responsável por sua guarda e por
        todas as ações realizadas em sua conta.
      </p>

      <h2>3. Uso adequado e confidencialidade</h2>
      <ul>
        <li>
          Utilizar a plataforma exclusivamente para finalidades assistenciais e
          de gestão do cuidado.
        </li>
        <li>
          Manter sigilo profissional sobre os dados acessados; não divulgar,
          copiar ou compartilhar informações de pacientes fora do contexto do
          cuidado.
        </li>
        <li>
          Registrar informações de forma verídica e necessária, evitando dados
          excessivos.
        </li>
      </ul>

      <h2>4. Auditoria</h2>
      <p>
        Todos os acessos a um caso são registrados para fins de auditoria e
        proteção dos dados sensíveis, podendo ser consultados pela gestão.
      </p>

      <h2>5. Responsabilidades</h2>
      <p>
        A plataforma é uma ferramenta de apoio e não substitui a avaliação
        clínica nem a decisão profissional. As condutas são de responsabilidade
        dos profissionais e serviços envolvidos.
      </p>

      <h2>6. Proteção de dados</h2>
      <p>
        O tratamento de dados pessoais observa a{' '}
        <a href="/privacidade">Política de Privacidade</a> e a LGPD.
      </p>
    </LegalLayout>
  )
}
