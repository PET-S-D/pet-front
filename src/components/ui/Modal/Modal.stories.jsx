import { useState } from 'react'
import PropTypes from 'prop-types'
import Modal from './Modal'
import Button from '../Button/Button'
import Input from '../Input/Input'

export default {
  title: 'UI/Modal',
  component: Modal,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
  },
  argTypes: {
    size: { control: 'radio', options: ['sm', 'md', 'lg'] },
    closeOnOverlay: { control: 'boolean' },
  },
}

function ModalDemo({ children, ...modalProps }) {
  const [open, setOpen] = useState(false)
  return (
    <div style={{ padding: 24 }}>
      <Button onClick={() => setOpen(true)}>Abrir modal</Button>
      <Modal {...modalProps} open={open} onClose={() => setOpen(false)}>
        {children}
      </Modal>
    </div>
  )
}

ModalDemo.propTypes = {
  children: PropTypes.node.isRequired,
}

export const Confirmation = {
  render: (args) => {
    const [open, setOpen] = useState(false)
    return (
      <div style={{ padding: 24 }}>
        <Button variant="danger" onClick={() => setOpen(true)}>
          Excluir caso
        </Button>
        <Modal
          {...args}
          open={open}
          onClose={() => setOpen(false)}
          title="Confirmar exclusão"
          size="sm"
          footer={
            <>
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button variant="danger" onClick={() => setOpen(false)}>
                Sim, excluir
              </Button>
            </>
          }
        >
          Tem certeza? Essa ação não pode ser desfeita.
        </Modal>
      </div>
    )
  },
}

export const Form = {
  render: () => (
    <ModalDemo
      title="Novo caso"
      size="md"
      footer={
        <>
          <Button variant="ghost">Cancelar</Button>
          <Button>Criar caso</Button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Input label="Nº de prontuário" placeholder="00000" required />
        <Input label="Unidade destino" placeholder="Selecionar..." required />
        <Input label="Descrição inicial" placeholder="Resumo do caso..." />
      </div>
    </ModalDemo>
  ),
}

export const LargeContent = {
  render: () => (
    <ModalDemo title="Histórico do caso" size="lg">
      <div>
        {[...Array(15)].map((_, i) => (
          <p key={i}>
            Linha {i + 1} — conteúdo de exemplo para testar scroll dentro do modal.
          </p>
        ))}
      </div>
    </ModalDemo>
  ),
}
