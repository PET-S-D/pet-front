import Badge from './Badge'

export default {
  title: 'UI/Badge',
  component: Badge,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'radio',
      options: ['neutral', 'info', 'success', 'warning', 'danger'],
    },
    caseState: {
      control: 'select',
      options: [
        '',
        'ABERTO',
        'EM_DISCUSSAO',
        'AGUARDANDO_REUNIAO',
        'AGUARDANDO_COMPLEMENTO',
        'ENCERRADO',
        'RECUSADO',
      ],
    },
    withDot: { control: 'boolean' },
  },
}

export const Default = { args: { children: '12 novos', variant: 'info' } }

export const SemanticVariants = {
  render: () => (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <Badge variant="neutral">Neutro</Badge>
      <Badge variant="info">Info</Badge>
      <Badge variant="success">Sucesso</Badge>
      <Badge variant="warning">Aviso</Badge>
      <Badge variant="danger">Erro</Badge>
    </div>
  ),
}

export const WithDot = {
  render: () => (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <Badge variant="success" withDot>
        Online
      </Badge>
      <Badge variant="warning" withDot>
        Pendente
      </Badge>
      <Badge variant="danger" withDot>
        Offline
      </Badge>
    </div>
  ),
}

export const CaseStates = {
  render: () => (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', maxWidth: 600 }}>
      <Badge caseState="ABERTO" />
      <Badge caseState="EM_DISCUSSAO" />
      <Badge caseState="AGUARDANDO_REUNIAO" />
      <Badge caseState="AGUARDANDO_COMPLEMENTO" />
      <Badge caseState="ENCERRADO" />
      <Badge caseState="RECUSADO" />
    </div>
  ),
}
