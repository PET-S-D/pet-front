import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../contexts/AuthContext'
import { listUsers, toggleActive, PERFIS, getPerfisLabel } from '../../../services/usersService'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Input,
} from '../../../components/ui'
import UserFormModal from './UserFormModal'
import styles from './UsersPage.module.css'

export default function UsersPage() {
  const navigate = useNavigate()
  const { user: authUser } = useAuth()

  // Auth guard — só ADMIN pode acessar
  useEffect(() => {
    if (authUser && authUser.perfil !== 'ADMIN') {
      navigate('/dashboard', { replace: true })
    }
  }, [authUser, navigate])

  const authReady = !!authUser && authUser.perfil === 'ADMIN'

  // filters = estado dos inputs do form (não dispara fetch)
  // appliedFilters = filtros efetivamente aplicados (dispara fetch via useCallback)
  const [filters, setFilters] = useState({ search: '', perfil: '', is_active: '' })
  const [appliedFilters, setAppliedFilters] = useState({ search: '', perfil: '', is_active: '' })

  const [users, setUsers] = useState([])
  const [pagination, setPagination] = useState({ page: 1, count: 0, totalPages: 1 })
  const [listLoading, setListLoading] = useState(false)
  const [listError, setListError] = useState('')

  const fetchUsers = useCallback(
    async (page = 1) => {
      setListLoading(true)
      setListError('')
      try {
        const { data } = await listUsers({ ...appliedFilters, page })
        setUsers(data.results ?? [])
        const pageSize = data.results?.length || 10
        const totalPages = Math.ceil((data.count ?? 0) / pageSize) || 1
        setPagination({ page, count: data.count ?? 0, totalPages })
      } catch {
        setListError('Erro ao carregar usuários.')
      } finally {
        setListLoading(false)
      }
    },
    [appliedFilters]
  )

  useEffect(() => {
    if (authReady) fetchUsers(1)
  }, [authReady, fetchUsers])

  function handleFilterChange(e) {
    setFilters((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  function handleFilterSubmit(e) {
    e.preventDefault()
    setAppliedFilters({ ...filters }) // dispara fetchUsers via useCallback dep
  }

  // Modal
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState(null)

  function openCreate() {
    setSelectedUser(null)
    setModalOpen(true)
  }

  function openEdit(user) {
    setSelectedUser(user)
    setModalOpen(true)
  }

  function handleModalSuccess() {
    setModalOpen(false)
    // criar: volta p/ página 1 (novo usuário pode estar lá)
    // editar: mantém página atual
    const targetPage = selectedUser ? pagination.page : 1
    fetchUsers(targetPage)
  }

  // Toggle ativo/inativo
  const [togglingId, setTogglingId] = useState(null)

  async function handleToggle(user) {
    setTogglingId(user.id)
    try {
      await toggleActive(user.id, !user.is_active)
      fetchUsers(pagination.page)
    } catch {
      // silencia — estado volta ao normal no fetchUsers
    } finally {
      setTogglingId(null)
    }
  }

  if (!authReady) return null

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Gestão de usuários</h1>
          <p className={styles.pageSubtitle}>{pagination.count} usuário(s) cadastrado(s)</p>
        </div>
        <Button onClick={openCreate}>+ Novo usuário</Button>
      </div>

      <Card>
        <CardBody>
          <form onSubmit={handleFilterSubmit} className={styles.filters}>
            <Input
              name="search"
              value={filters.search}
              onChange={handleFilterChange}
              placeholder="Buscar por nome, e-mail ou usuário..."
              aria-label="Buscar usuários"
            />
            <select
              name="perfil"
              value={filters.perfil}
              onChange={handleFilterChange}
              className={styles.select}
              aria-label="Filtrar por perfil"
            >
              <option value="">Todos os perfis</option>
              {PERFIS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
            <select
              name="is_active"
              value={filters.is_active}
              onChange={handleFilterChange}
              className={styles.select}
              aria-label="Filtrar por status"
            >
              <option value="">Todos os status</option>
              <option value="true">Ativos</option>
              <option value="false">Inativos</option>
            </select>
            <Button type="submit" variant="secondary" size="md">
              Filtrar
            </Button>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Usuários" />
        <CardBody>
          {listError && (
            <div className={styles.errorBox} role="alert">
              {listError}
            </div>
          )}

          {listLoading ? (
            <div className={styles.loadingRow}>Carregando usuários...</div>
          ) : users.length === 0 ? (
            <EmptyState
              icon="👥"
              title="Nenhum usuário encontrado"
              description="Ajuste a busca e os filtros ou cadastre um novo profissional."
            />
          ) : (
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>E-mail</th>
                    <th>Usuário</th>
                    <th>Perfil</th>
                    <th>Status</th>
                    <th aria-label="Ações" />
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>{u.first_name} {u.last_name}</td>
                      <td className={styles.cellMuted}>{u.email}</td>
                      <td className={styles.cellMuted}>{u.username}</td>
                      <td>
                        <Badge variant="info">{getPerfisLabel(u.perfil)}</Badge>
                      </td>
                      <td>
                        <Badge variant={u.is_active ? 'success' : 'neutral'} withDot>
                          {u.is_active ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </td>
                      <td>
                        <div className={styles.actions}>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(u)}
                          >
                            Editar
                          </Button>
                          <Button
                            variant={u.is_active ? 'danger' : 'secondary'}
                            size="sm"
                            loading={togglingId === u.id}
                            onClick={() => handleToggle(u)}
                          >
                            {u.is_active ? 'Desativar' : 'Ativar'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {pagination.totalPages > 1 && (
            <div className={styles.pagination}>
              <Button
                variant="ghost"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => fetchUsers(pagination.page - 1)}
              >
                ← Anterior
              </Button>
              <span className={styles.paginationInfo}>
                Página {pagination.page} de {pagination.totalPages}
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchUsers(pagination.page + 1)}
              >
                Próxima →
              </Button>
            </div>
          )}
        </CardBody>
      </Card>

      <UserFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        user={selectedUser}
        onSuccess={handleModalSuccess}
      />
    </div>
  )
}
