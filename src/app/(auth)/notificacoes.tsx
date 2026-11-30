import { useCallback, useEffect, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Tela } from '@/components/interface/Tela'
import { Avatar } from '@/components/interface/Avatar'
import { Botao } from '@/components/interface/Botao'
import { Aviso } from '@/components/interface/Aviso'
import { TelaVazia, TelaErro, TelaCarregando } from '@/components/interface/EstadosTela'
import { Corpo, CorpoForte, Rotulo, Pequeno, Titulo } from '@/components/interface/Tipografia'
import { EspessurasBorda, Raios, Espacamentos } from '@/constants/Medidas'
import { useComunidade } from '@/hooks/useComunidade'
import { useNotificacao } from '@/hooks/useNotificacao'
import type { NotificacaoTipo, ItemListaNotificacaoTipo } from '@/types/Notificacao'
import type { PerfilPublicoTipo } from '@/types/Usuario'
import { useFormatacao } from '@/hooks/useFormatacao'
import { Cores } from '@/constants/Cores'

type NotificationsState = {
  loading: boolean
  error: string
  entries: ItemListaNotificacaoTipo[]
  unreadCount: number
}

const INITIAL_STATE: NotificationsState = { loading: true, error: '', entries: [], unreadCount: 0 }

function markedAsRead(notification: NotificacaoTipo): NotificacaoTipo {
  return { ...notification, read: true }
}

function notificationText(notification: NotificacaoTipo, actor: PerfilPublicoTipo | null): string {
  const name = actor?.displayName ?? 'Uma pessoa'
  switch (notification.type) {
    case 'new_follower':
      return `${name} começou a seguir você.`
    case 'followed_user_post':
      return `${name} publicou algo novo na comunidade.`
    case 'post_reply':
      return `${name} respondeu à sua publicação.`
    case 'helpful_post':
      return `${name} marcou sua publicação como útil.`
    case 'helpful_reply':
      return `${name} marcou sua resposta como útil.`
  }
}

/*
  Notificações da comunidade — equivalente à página de notificações do Web.
  Lê users/{uid}/notifications; abrir uma notificação a marca como lida.
*/
export default function Notificacoes() {
  const { formatarDataHora } = useFormatacao()
  const { getPublicProfilesByUids } = useComunidade()
  const { getNotifications, getUnreadNotificationCount, markAllNotificationsAsRead, markNotificationAsRead } =
    useNotificacao()
  const router = useRouter()
  const [state, setState] = useState<NotificationsState>(INITIAL_STATE)
  const [isMarkingAll, setIsMarkingAll] = useState<boolean>(false)
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false)

  const loadNotifications = useCallback(async (): Promise<void> => {
    try {
      const [notifications, unreadCount] = await Promise.all([
        getNotifications(),
        getUnreadNotificationCount(),
      ])
      let actors = new Map<string, PerfilPublicoTipo>()
      try {
        actors = await getPublicProfilesByUids(notifications.map((notification) => notification.actorUid))
      } catch {
        // A notificação permanece disponível mesmo se o perfil público do ator não puder ser carregado.
      }
      setState({
        loading: false,
        error: '',
        unreadCount,
        entries: notifications.map((notification) => ({
          notification,
          actor: actors.get(notification.actorUid) ?? null,
        })),
      })
    } catch {
      setState({
        ...INITIAL_STATE,
        loading: false,
        error: 'Não foi possível carregar suas notificações agora. Tente novamente.',
      })
    }
  }, [])

  useEffect(() => {
    void loadNotifications()
  }, [loadNotifications])

  async function handleRefresh(): Promise<void> {
    setIsRefreshing(true)
    await loadNotifications()
    setIsRefreshing(false)
  }

  function handleOpen({ notification, actor }: ItemListaNotificacaoTipo): void {
    if (!notification.read) {
      void markNotificationAsRead(notification.id)
        .then((changed) => {
          if (!changed) return
          setState((current) => ({
            ...current,
            unreadCount: Math.max(0, current.unreadCount - 1),
            entries: current.entries.map((entry) =>
              entry.notification.id === notification.id
                ? { ...entry, notification: markedAsRead(entry.notification) }
                : entry
            ),
          }))
        })
        .catch(() => {
          // A navegação continua disponível; a próxima leitura sincroniza o estado.
        })
    }

    if (notification.type === 'new_follower') {
      if (actor) router.push({ pathname: '/usuario/[username]', params: { username: actor.username } })
      return
    }
    router.push({ pathname: '/publicacao/[postId]', params: { postId: notification.source.postId } })
  }

  async function handleMarkAllAsRead(): Promise<void> {
    if (isMarkingAll || state.unreadCount === 0) return
    setIsMarkingAll(true)
    try {
      await markAllNotificationsAsRead()
      setState((current) => ({
        ...current,
        unreadCount: 0,
        entries: current.entries.map((entry) => ({
          ...entry,
          notification: markedAsRead(entry.notification),
        })),
      }))
    } catch {
      setState((current) => ({
        ...current,
        error: 'Não foi possível marcar todas as notificações como lidas agora.',
      }))
    } finally {
      setIsMarkingAll(false)
    }
  }

  if (state.loading) return <TelaCarregando fullScreen message='Carregando notificações...' />
  if (state.error !== '' && state.entries.length === 0) {
    return <TelaErro fullScreen message={state.error} onRetry={() => void loadNotifications()} />
  }

  return (
    <Tela withBottomInset onRefresh={() => void handleRefresh()} isRefreshing={isRefreshing}>
      <Rotulo tone='primary'>Conta</Rotulo>
      <Titulo style={estilos.titulo}>Notificações</Titulo>
      <Corpo tone='muted' style={estilos.introducao}>
        Acompanhe interações relevantes da comunidade.
      </Corpo>

      {state.unreadCount > 0 && (
        <Botao
          label={isMarkingAll ? 'Marcando...' : 'Marcar todas como lidas'}
          icon='check-all'
          variant='secondary'
          onPress={() => void handleMarkAllAsRead()}
          isLoading={isMarkingAll}
          style={estilos.todasMarcar}
        />
      )}

      {state.error !== '' && <Aviso tone='warning' message={state.error} />}

      {state.entries.length === 0 ? (
        <TelaVazia
          icon='bell-outline'
          title='Você não tem notificações.'
          message='Quando houver novas interações na comunidade, elas aparecerão aqui.'
        />
      ) : (
        state.entries.map((entry) => {
          const { notification, actor } = entry
          return (
            <Pressable
              key={notification.id}
              accessibilityRole='button'
              accessibilityLabel={notificationText(notification, actor)}
              onPress={() => handleOpen(entry)}
              style={({ pressed }) => [
                estilos.item,
                {
                  backgroundColor: notification.read ? Cores.superficie : Cores.primariaSuave,
                  borderColor: notification.read ? Cores.borda : Cores.primaria,
                },
                pressed && estilos.pressionado,
              ]}
            >
              <Avatar
                size={44}
                photoURL={actor?.photoURL}
                displayName={actor?.displayName}
                username={actor?.username}
              />
              <View style={estilos.textoItem}>
                <CorpoForte>{notificationText(notification, actor)}</CorpoForte>
                {actor ? <Pequeno tone='primary'>{`@${actor.username}`}</Pequeno> : null}
                <Pequeno tone='subtle' style={estilos.data}>
                  {formatarDataHora(notification.createdAt)}
                </Pequeno>
              </View>
              {!notification.read && (
                <View
                  accessibilityLabel='Não lida'
                  style={estilos.ponto}
                />
              )}
            </Pressable>
          )
        })
      )}
    </Tela>
  )
}

const estilos = StyleSheet.create({
  titulo: {
    marginTop: Espacamentos.pequeno1,
  },
  introducao: {
    marginTop: Espacamentos.pequeno2,
    marginBottom: Espacamentos.grande1,
  },
  todasMarcar: {
    marginBottom: Espacamentos.medio2,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Espacamentos.medio1,
    borderRadius: Raios.medio,
    borderWidth: EspessurasBorda.fina,
    padding: Espacamentos.medio1,
    marginBottom: Espacamentos.pequeno2,
  },
  textoItem: {
    flex: 1,
  },
  data: {
    marginTop: Espacamentos.pequeno1,
  },
  ponto: {
    width: 10,
    height: 10,
    borderRadius: Raios.circulo,
    marginTop: Espacamentos.pequeno1,
    backgroundColor: Cores.primaria,
  },
  pressionado: {
    opacity: 0.9,
  },
})
