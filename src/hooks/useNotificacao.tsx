import {
  Timestamp,
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type DocumentSnapshot,
  type Firestore,
} from 'firebase/firestore'
import { autenticacao, bancoDados, enderecoWeb } from '@/services/Firebase'
import type {
  NotificacaoPublicacaoSeguidoTipo,
  NotificacaoPublicacaoUtilTipo,
  NotificacaoRespostaUtilTipo,
  NotificacaoTipo,
  NotificacaoNovoSeguidorTipo,
  CategoriaNotificacaoTipo,
  NotificacaoRespostaPublicacaoTipo,
  DadosNotificacaoSocialTipo,
} from '@/types/Notificacao'

/*
  Notificações em users/{uid}/notifications/{id} — portado do LearnDev Web.

  O aplicativo só LÊ as notificações e as marca como lidas. A criação é feita
  exclusivamente pelo servidor do Web (Firebase Admin), como exigem as regras
  (allow create: if false).
*/

const NOTIFICATIONS_LIMIT = 30
const NOTIFICATION_BATCH_SIZE = 400

/*
  Aviso interno de "as notificações mudaram". No Web isso é um evento do
  window; no React Native não existe window.dispatchEvent, então usamos
  uma lista simples de ouvintes com o mesmo papel (atualizar o contador).
*/
type NotificationsListener = () => void
const notificationsListeners = new Set<NotificationsListener>()

export function subscribeToNotificationsUpdates(listener: NotificationsListener): () => void {
  notificationsListeners.add(listener)
  return () => {
    notificationsListeners.delete(listener)
  }
}

function dispatchNotificationsUpdated(): void {
  notificationsListeners.forEach((listener) => listener())
}

function requireFirestore(): Firestore {
  if (!bancoDados) throw new Error('A configuração do Firebase ainda não está disponível.')
  return bancoDados
}

function requireAuthenticatedUser(): { firestore: Firestore; uid: string } {
  const firestore = requireFirestore()
  const uid = autenticacao?.currentUser?.uid
  if (!uid) throw new Error('Entre na sua conta para acessar as notificações.')
  return { firestore, uid }
}

function safeDocumentId(value: string, label: string): string {
  const id = value.trim()
  if (!id || id.includes('/')) throw new Error(`${label} é inválido.`)
  return id
}

function isDocumentData(value: unknown): value is DocumentData {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readText(data: DocumentData, field: string): string | undefined {
  const value: unknown = data[field]
  return typeof value === 'string' ? value : undefined
}

function readTimestamp(data: DocumentData, field: string): Timestamp | undefined {
  const value: unknown = data[field]
  return value instanceof Timestamp ? value : undefined
}

function isNotificationType(value: unknown): value is CategoriaNotificacaoTipo {
  return (
    value === 'new_follower' ||
    value === 'followed_user_post' ||
    value === 'post_reply' ||
    value === 'helpful_post' ||
    value === 'helpful_reply'
  )
}

function mapNotification(snapshot: DocumentSnapshot<DocumentData>): NotificacaoTipo | null {
  if (!snapshot.exists()) return null
  const data = snapshot.data()
  const type: unknown = data.type
  const actorUid = readText(data, 'actorUid')
  const source: unknown = data.source
  if (!isNotificationType(type) || !actorUid || typeof data.read !== 'boolean' || !isDocumentData(source))
    return null

  const createdAt = readTimestamp(data, 'createdAt')
  const readAt = readTimestamp(data, 'readAt')

  const common = {
    id: snapshot.id,
    actorUid,
    read: data.read,
    ...(createdAt ? { createdAt } : {}),
    ...(readAt ? { readAt } : {}),
  }
  const sourceKind: unknown = source.kind

  if (type === 'new_follower' && sourceKind === 'profile') {
    return { ...common, type, source: { kind: 'profile' } } satisfies NotificacaoNovoSeguidorTipo
  }

  const postId = readText(source, 'postId')
  if (!postId) return null
  if ((type === 'followed_user_post' || type === 'helpful_post') && sourceKind === 'post') {
    return type === 'followed_user_post'
      ? ({ ...common, type, source: { kind: 'post', postId } } satisfies NotificacaoPublicacaoSeguidoTipo)
      : ({ ...common, type, source: { kind: 'post', postId } } satisfies NotificacaoPublicacaoUtilTipo)
  }

  const replyId = readText(source, 'replyId')
  if (!replyId || sourceKind !== 'reply') return null
  return type === 'post_reply'
    ? ({
        ...common,
        type,
        source: { kind: 'reply', postId, replyId },
      } satisfies NotificacaoRespostaPublicacaoTipo)
    : type === 'helpful_reply'
      ? ({
          ...common,
          type,
          source: { kind: 'reply', postId, replyId },
        } satisfies NotificacaoRespostaUtilTipo)
      : null
}

function isDefined<T>(value: T | null): value is T {
  return value !== null
}

// Obtém até 30 notificações do usuário autenticado, em ordem cronológica decrescente.
export async function getNotifications(): Promise<NotificacaoTipo[]> {
  const { firestore, uid } = requireAuthenticatedUser()
  const snapshot = await getDocs(
    query(
      collection(firestore, 'users', uid, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(NOTIFICATIONS_LIMIT)
    )
  )
  return snapshot.docs.map(mapNotification).filter(isDefined)
}

// Calcula notificações não lidas sem manter um contador mutável no perfil do usuário.
export async function getUnreadNotificationCount(): Promise<number> {
  const { firestore, uid } = requireAuthenticatedUser()
  const snapshot = await getCountFromServer(
    query(collection(firestore, 'users', uid, 'notifications'), where('read', '==', false))
  )
  return snapshot.data().count
}

// Marca uma notificação própria como lida somente se ela ainda não tiver sido lida.
export async function markNotificationAsRead(notificationId: string): Promise<boolean> {
  const { firestore, uid } = requireAuthenticatedUser()
  const reference = doc(
    firestore,
    'users',
    uid,
    'notifications',
    safeDocumentId(notificationId, 'A notificação')
  )
  const snapshot = await getDoc(reference)
  const notification = mapNotification(snapshot)
  if (!notification || notification.read) return false

  await updateDoc(reference, { read: true, readAt: serverTimestamp() })
  dispatchNotificationsUpdated()
  return true
}

// Marca todas as notificações não lidas da conta atual como lidas em lotes seguros.
export async function markAllNotificationsAsRead(): Promise<number> {
  const { firestore, uid } = requireAuthenticatedUser()
  const snapshot = await getDocs(
    query(collection(firestore, 'users', uid, 'notifications'), where('read', '==', false))
  )
  const references = snapshot.docs.map((item) => item.ref)

  for (let index = 0; index < references.length; index += NOTIFICATION_BATCH_SIZE) {
    const batch = writeBatch(firestore)
    references.slice(index, index + NOTIFICATION_BATCH_SIZE).forEach((reference) => {
      batch.update(reference, { read: true, readAt: serverTimestamp() })
    })
    await batch.commit()
  }

  if (references.length > 0) dispatchNotificationsUpdated()
  return references.length
}

/*
  Pede ao servidor do Web que gere as notificações de um evento social.

  API: POST {EXPO_PUBLIC_WEB_APP_URL}/api/notifications/process-social-event
  - Enviado: Authorization: Bearer <ID token> e o corpo JSON SocialNotificationPayload
    ({ event: 'follow', targetUid }, { event: 'post', postId },
    { event: 'reply', postId, replyId }, { event: 'helpful_post', postId } ou
    { event: 'helpful_reply', postId, replyId }).
  - O servidor confere o evento no Firestore antes de criar qualquer notificação.
  - Erros são isolados de propósito: a ação principal (seguir, publicar,
    responder, marcar "Útil") já foi gravada, então uma falha aqui só significa
    que a notificação não será criada. A função devolve false e não lança.
*/
export async function processSocialNotification(payload: DadosNotificacaoSocialTipo): Promise<boolean> {
  const user = autenticacao?.currentUser
  if (!user) return false

  try {
    const idToken = await user.getIdToken()
    const response = await fetch(`${enderecoWeb}/api/notifications/process-social-event`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
    return response.ok
  } catch {
    return false
  }
}

// Custom Hook: Notificações do usuário no Firestore.
// As funções ficam declaradas fora do hook para manter a mesma referência entre renderizações.
export function useNotificacao() {
  return {
    subscribeToNotificationsUpdates,
    getNotifications,
    getUnreadNotificationCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    processSocialNotification,
  }
}
