import Input from './Input'

export default {
  title: 'UI/Input',
  component: Input,
  tags: ['autodocs'],
  args: {
    label: 'Usuário',
    placeholder: 'Digite seu usuário',
  },
  argTypes: {
    type: {
      control: 'select',
      options: ['text', 'email', 'password', 'number', 'tel', 'url'],
    },
    required: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
}

export const Default = {}

export const WithHelper = {
  args: {
    label: 'Nº de prontuário',
    placeholder: '00000',
    helper: 'Número usado para identificar o paciente sem expor dados pessoais',
  },
}

export const WithError = {
  args: {
    label: 'E-mail',
    type: 'email',
    value: 'mariah@invalido',
    error: 'Informe um e-mail válido',
  },
}

export const Required = {
  args: { label: 'Senha', type: 'password', required: true, placeholder: '••••••••' },
}

export const Disabled = {
  args: { label: 'Unidade', value: 'UBS Central', disabled: true },
}

export const FullForm = {
  render: () => (
    <form style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 360 }}>
      <Input label="Usuário" placeholder="seu.usuario" required />
      <Input label="Senha" type="password" placeholder="••••••••" required />
      <Input
        label="E-mail"
        type="email"
        placeholder="voce@exemplo.com"
        helper="Usado apenas para notificações"
      />
    </form>
  ),
}
