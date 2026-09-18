import { useCallback, useEffect, useRef, useState } from 'react'
import {
  chatWsUrl,
  listMensagens,
  marcarMensagensLidas,
} from '../services/casosService'

const TYPING_TIMEOUT = 2500
const TYPING_THROTTLE = 2000
const MAX_BACKOFF = 15000

/**
 * Chat em tempo real de um caso (S5-04/05/06).
 *
 * Carrega o histórico via REST, abre o WebSocket, reconecta com backoff
 * exponencial e expõe o envio de mensagens e do evento "digitando...".
 */
export function useCasoChat(casoId, { enabled = true } = {}) {
  const [mensagens, setMensagens] = useState([])
  const [conectado, setConectado] = useState(false)
  const [digitando, setDigitando] = useState(null)

  const wsRef = useRef(null)
  const reconnectRef = useRef({ tentativas: 0, timer: null, fechadoManual: false })
  const typingTimeoutRef = useRef(null)
  const ultimoTypingRef = useRef(0)
  const conectarRef = useRef(null)

  const conectar = useCallback(() => {
    if (!enabled || !casoId) return
    const ws = new WebSocket(chatWsUrl(casoId))
    wsRef.current = ws

    ws.onopen = () => {
      setConectado(true)
      reconnectRef.current.tentativas = 0
    }

    ws.onmessage = (ev) => {
      let data
      try {
        data = JSON.parse(ev.data)
      } catch {
        return
      }
      if (data.tipo === 'mensagem') {
        setMensagens((prev) =>
          prev.some((m) => m.id === data.mensagem.id)
            ? prev
            : [...prev, data.mensagem]
        )
      } else if (data.tipo === 'typing') {
        setDigitando(data.autor_nome || 'Alguém')
        clearTimeout(typingTimeoutRef.current)
        typingTimeoutRef.current = setTimeout(() => setDigitando(null), TYPING_TIMEOUT)
      }
    }

    ws.onclose = () => {
      setConectado(false)
      if (reconnectRef.current.fechadoManual) return
      const tentativa = reconnectRef.current.tentativas++
      const delay = Math.min(1000 * 2 ** tentativa, MAX_BACKOFF)
      reconnectRef.current.timer = setTimeout(() => conectarRef.current?.(), delay)
    }

    ws.onerror = () => {
      try {
        ws.close()
      } catch {
        // ignora — onclose cuida da reconexão
      }
    }
  }, [casoId, enabled])

  useEffect(() => {
    conectarRef.current = conectar
  }, [conectar])

  useEffect(() => {
    if (!enabled || !casoId) return undefined
    let ativo = true
    const rc = reconnectRef.current
    rc.fechadoManual = false

    listMensagens(casoId)
      .then(({ data }) => {
        if (ativo) setMensagens(data ?? [])
      })
      .catch(() => {})
    marcarMensagensLidas(casoId).catch(() => {})
    conectar()

    return () => {
      ativo = false
      rc.fechadoManual = true
      clearTimeout(rc.timer)
      clearTimeout(typingTimeoutRef.current)
      try {
        wsRef.current?.close()
      } catch {
        // ignora
      }
    }
  }, [casoId, enabled, conectar])

  const enviar = useCallback((texto) => {
    const t = (texto || '').trim()
    const ws = wsRef.current
    if (!t || !ws || ws.readyState !== WebSocket.OPEN) return
    ws.send(JSON.stringify({ texto: t }))
  }, [])

  const notificarDigitando = useCallback(() => {
    const ws = wsRef.current
    if (!ws || ws.readyState !== WebSocket.OPEN) return
    const agora = Date.now()
    if (agora - ultimoTypingRef.current < TYPING_THROTTLE) return
    ultimoTypingRef.current = agora
    ws.send(JSON.stringify({ tipo: 'typing' }))
  }, [])

  return { mensagens, conectado, digitando, enviar, notificarDigitando }
}
