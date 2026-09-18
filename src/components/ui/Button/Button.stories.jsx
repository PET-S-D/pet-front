import Button from './Button'

export default {
  title: 'UI/Button',
  component: Button,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'radio',
      options: ['primary', 'secondary', 'ghost', 'danger'],
    },
    size: { control: 'radio', options: ['sm', 'md', 'lg'] },
    block: { control: 'boolean' },
    loading: { control: 'boolean' },
    disabled: { control: 'boolean' },
    onClick: { action: 'clicked' },
  },
  args: {
    children: 'Salvar caso',
    variant: 'primary',
    size: 'md',
  },
}

export const Primary = {}

export const Secondary = { args: { variant: 'secondary', children: 'Cancelar' } }

export const Ghost = { args: { variant: 'ghost', children: 'Ver mais' } }

export const Danger = {
  args: { variant: 'danger', children: 'Excluir caso' },
}

export const Loading = { args: { loading: true, children: 'Salvando...' } }

export const Disabled = { args: { disabled: true } }

export const FullWidth = { args: { block: true, children: 'Entrar' } }

export const AllSizes = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      <Button {...args} size="sm">
        Small
      </Button>
      <Button {...args} size="md">
        Medium
      </Button>
      <Button {...args} size="lg">
        Large
      </Button>
    </div>
  ),
}

export const AllVariants = {
  render: () => (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      <Button variant="primary">Primary</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="danger">Danger</Button>
    </div>
  ),
}
