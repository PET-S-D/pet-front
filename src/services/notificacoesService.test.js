import { describe, it, expect } from 'vitest'
import { textoNotificacao } from './notificacoesService'

describe('textoNotificacao', () => {
  it('CASO_CRIADO formata o CPF do prontuário', () => {
    expect(
      textoNotificacao({ tipo: 'CASO_CRIADO', payload: { prontuario: '11144477735' } })
    ).toBe('Novo caso 111.444.777-35 encaminhado para a sua unidade.')
  })

  it('CONVIDADO usa "um caso" sem prontuário', () => {
    expect(textoNotificacao({ tipo: 'CONVIDADO' })).toBe(
      'Você foi adicionado à discussão do um caso.'
    )
  })

  it('DECISAO_CADASTRO reflete status e motivo', () => {
    expect(
      textoNotificacao({
        tipo: 'DECISAO_CADASTRO',
        payload: { alvo_nome: 'Dra. Ana', status: 'ACEITA' },
      })
    ).toBe('O cadastro de Dra. Ana foi aprovado.')
    expect(
      textoNotificacao({
        tipo: 'DECISAO_CADASTRO',
        payload: { alvo_nome: 'Dra. Ana', status: 'RECUSADA', motivo: 'sem vaga' },
      })
    ).toBe('O cadastro de Dra. Ana foi recusado. Motivo: sem vaga')
  })

  it('DECISAO_ALOCACAO concorda no feminino', () => {
    expect(
      textoNotificacao({
        tipo: 'DECISAO_ALOCACAO',
        payload: { alvo_nome: 'Dr. Luiz', status: 'ACEITA' },
      })
    ).toBe('Sua solicitação de alocação de Dr. Luiz foi aprovada.')
  })

  it('REUNIAO_AGENDADA mostra data/hora formatada', () => {
    const txt = textoNotificacao({
      tipo: 'REUNIAO_AGENDADA',
      payload: { data_hora: '2026-03-10T14:30:00-03:00' },
    })
    expect(txt).toContain('Reunião de matriciamento agendada para')
    expect(txt).toContain('10/03/2026')
  })

  it('REUNIAO_CANCELADA mostra data/hora', () => {
    const txt = textoNotificacao({
      tipo: 'REUNIAO_CANCELADA',
      payload: { data_hora: '2026-03-10T14:30:00-03:00' },
    })
    expect(txt).toContain('foi cancelada')
    expect(txt).toContain('10/03/2026')
  })

  it('tipo desconhecido tem fallback', () => {
    expect(textoNotificacao({ tipo: 'XPTO' })).toBe('Você tem uma nova notificação.')
  })
})
