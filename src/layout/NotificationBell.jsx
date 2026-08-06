import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  listNotificacoes,
  marcarLida,
  marcarTodasLidas,
  textoNotificacao,
} from '../services/notificacoesService'
import { IconNotificacoes } from '../components/icons'
import styles from './NotificationBell.module.css'

const POLL_MS = 30000

function formatarData(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleString('pt-BR')
}

/**
 * Sino de notificações no topo (S4-04). Mostra a contagem de não lidas,
 * um dropdown com as últimas 10 e faz polling a cada 30s.
 */
export default function NotificationBell() {
  const navigate = useNavigate()
  const [aberto, setAberto] = useState(false)
  const [itens, setItens] = useState([])
  const [naoLidas, setNaoLidas] = useState(0)
  const areaRef = useRef(null)

  const carregar = useCallback(async () => {
    try {
      const [todas, naoLidasResp] = await Promise.all([
        listNotificacoes({ page: 1 }),
        listNotificacoes({ lida: false, page: 1 }),
      ])
      setItens((todas.data.results ?? []).slice(0, 10))
      setNaoLidas(naoLidasResp.data.count ?? 0)
    } catch {
      // silencioso — tenta de novo no próximo ciclo
    }
  }, [])

  useEffect(() => {
    carregar()
    const t = setInterval(carregar, POLL_MS)
    return () => clearInterval(t)
  }, [carregar])

  // Fecha ao clicar fora / Esc.
  useEffect(() => {
    if (!aberto) return
    function onClickFora(e) {
      if (areaRef.current && !areaRef.current.contains(e.target)) setAberto(false)
    }
    function onEsc(e) {
      if (e.key === 'Escape') setAberto(false)
    }
    document.addEventListener('mousedown', onClickFora)
    document.addEventListener('keydown', onEsc)
    return () => {
      document.removeEventListener('mousedown', onClickFora)
      document.removeEventListener('keydown', onEsc)
    }
  }, [aberto])

  async function abrirNotificacao(n) {
    setAberto(false)
    if (!n.lida) {
      try {
        await marcarLida(n.id)
      } catch {
        // ignora — o polling reconcilia
      }
    }
    const casoId = n.payload?.caso_id
    if (casoId) navigate(`/casos/${casoId}`)
    carregar()
  }

  async function handleMarcarTodas() {
    try {
      await marcarTodasLidas()
    } finally {
      carregar()
    }
  }

  function verTodas() {
    setAberto(false)
    navigate('/notificacoes')
  }

  return (
    <div className={styles.area} ref={areaRef}>
      <button
        type="button"
        className={styles.bell}
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-label={`Notificações${naoLidas ? `, ${naoLidas} não lidas` : ''}`}
        onClick={() => setAberto((o) => !o)}
      >
        <IconNotificacoes size={22} />
        {naoLidas > 0 && (
          <span className={styles.badge} aria-hidden="true">
            {naoLidas > 9 ? '9+' : naoLidas}
          </span>
        )}
      </button>

      {aberto && (
        <div className={styles.dropdown} role="menu">
          <div className={styles.header}>
            <span className={styles.headerTitle}>Notificações</span>
            {naoLidas > 0 && (
              <button
                type="button"
                className={styles.markAll}
                onClick={handleMarcarTodas}
              >
                Marcar todas como lidas
              </button>
            )}
          </div>

          {itens.length === 0 ? (
            <div className={styles.vazio}>Nenhuma notificação.</div>
          ) : (
            <ul className={styles.lista}>
              {itens.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    role="menuitem"
                    className={`${styles.item} ${n.lida ? '' : styles.itemNovo}`}
                    onClick={() => abrirNotificacao(n)}
                  >
                    <span className={styles.itemTexto}>{textoNotificacao(n)}</span>
                    <span className={styles.itemData}>{formatarData(n.created_at)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className={styles.footer}>
            <button type="button" className={styles.verTodas} onClick={verTodas}>
              Ver todas
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
