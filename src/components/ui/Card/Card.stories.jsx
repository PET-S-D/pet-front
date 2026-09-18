import Card, { CardHeader, CardBody, CardFooter } from './Card'
import Button from '../Button/Button'
import Badge from '../Badge/Badge'

export default {
  title: 'UI/Card',
  component: Card,
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'radio', options: ['default', 'elevated', 'outlined'] },
    padded: { control: 'boolean' },
  },
}

const ContainerStyle = { maxWidth: 480 }

export const Simple = {
  args: { variant: 'default', padded: true },
  render: (args) => (
    <div style={ContainerStyle}>
      <Card {...args}>
        Um Card simples com conteúdo direto.
      </Card>
    </div>
  ),
}

export const WithHeaderAndFooter = {
  render: () => (
    <div style={ContainerStyle}>
      <Card variant="elevated">
        <CardHeader title="Caso #1042" action={<Badge caseState="EM_DISCUSSAO" />} />
        <CardBody>
          <p style={{ margin: 0 }}>
            Paciente encaminhado pela UBS Central para avaliação do CAPS II.
            Discussão iniciada com a equipe especializada.
          </p>
        </CardBody>
        <CardFooter>
          <Button variant="ghost">Recusar</Button>
          <Button>Abrir discussão</Button>
        </CardFooter>
      </Card>
    </div>
  ),
}

export const Outlined = {
  args: { variant: 'outlined', padded: true },
  render: (args) => (
    <div style={ContainerStyle}>
      <Card {...args}>Card com borda, sem sombra. Útil em listas densas.</Card>
    </div>
  ),
}

export const Grid = {
  render: () => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
        gap: 16,
      }}
    >
      {[1, 2, 3, 4].map((n) => (
        <Card key={n} variant="elevated">
          <CardHeader
            title={`Caso #100${n}`}
            action={<Badge caseState={n % 2 ? 'ABERTO' : 'ENCERRADO'} />}
          />
          <CardBody>Conteúdo do caso resumido aqui.</CardBody>
        </Card>
      ))}
    </div>
  ),
}
