import type { Timestamp } from 'firebase/firestore'
import type { DocumentoFirestoreTipo, DocumentoComDatasTipo } from '@/types/Comum'
import type { PerfilPublicoTipo } from '@/types/Usuario'

export type CategoriaNotificacaoTipo =
  'new_follower' | 'followed_user_post' | 'post_reply' | 'helpful_post' | 'helpful_reply'

export type OrigemNotificacaoPerfilTipo = {
  kind: 'profile'
}

export type OrigemNotificacaoPublicacaoTipo = {
  kind: 'post'
  postId: string
}

export type OrigemNotificacaoRespostaTipo = {
  kind: 'reply'
  postId: string
  replyId: string
}

type NotificationBase = DocumentoFirestoreTipo &
  DocumentoComDatasTipo & {
    actorUid: string
    read: boolean
    readAt?: Timestamp
  }

export type NotificacaoNovoSeguidorTipo = NotificationBase & {
  type: 'new_follower'
  source: OrigemNotificacaoPerfilTipo
}

export type NotificacaoPublicacaoSeguidoTipo = NotificationBase & {
  type: 'followed_user_post'
  source: OrigemNotificacaoPublicacaoTipo
}

export type NotificacaoRespostaPublicacaoTipo = NotificationBase & {
  type: 'post_reply'
  source: OrigemNotificacaoRespostaTipo
}

export type NotificacaoPublicacaoUtilTipo = NotificationBase & {
  type: 'helpful_post'
  source: OrigemNotificacaoPublicacaoTipo
}

export type NotificacaoRespostaUtilTipo = NotificationBase & {
  type: 'helpful_reply'
  source: OrigemNotificacaoRespostaTipo
}

export type NotificacaoTipo =
  | NotificacaoNovoSeguidorTipo
  | NotificacaoPublicacaoSeguidoTipo
  | NotificacaoRespostaPublicacaoTipo
  | NotificacaoPublicacaoUtilTipo
  | NotificacaoRespostaUtilTipo

export type ItemListaNotificacaoTipo = {
  notification: NotificacaoTipo
  actor: PerfilPublicoTipo | null
}

export type EventoNotificacaoSocialTipo = 'follow' | 'post' | 'reply' | 'helpful_post' | 'helpful_reply'

export type DadosNotificacaoSocialTipo =
  | { event: 'follow'; targetUid: string }
  | { event: 'post'; postId: string }
  | { event: 'reply'; postId: string; replyId: string }
  | { event: 'helpful_post'; postId: string }
  | { event: 'helpful_reply'; postId: string; replyId: string }
