import type { DocumentData, QueryDocumentSnapshot, Timestamp } from 'firebase/firestore'
import type { DocumentoFirestoreTipo, DocumentoComDatasTipo } from '@/types/Comum'

export type CategoriaPublicacaoTipo = 'question' | 'discussion'
export type StatusPublicacaoTipo = 'published' | 'deleted'
export type StatusRespostaTipo = StatusPublicacaoTipo
export type ExclusaoConteudoTipo = 'author' | 'moderation'
export type CategoriaAlvoDenunciaTipo = 'post' | 'reply'
export type MotivoDenunciaTipo = 'spam' | 'harassment' | 'offensive' | 'dangerous' | 'other'
export type StatusDenunciaTipo = 'open' | 'resolved' | 'dismissed'
export type AcaoModeracaoTipo = 'remove' | 'dismiss'

export type PublicacaoTipo = DocumentoFirestoreTipo &
  DocumentoComDatasTipo & {
    authorUid: string
    type: CategoriaPublicacaoTipo
    title: string
    body: string
    tags: string[]
    status: StatusPublicacaoTipo
    deletedBy?: string
    deletionType?: ExclusaoConteudoTipo
    deletedAt?: Timestamp
  }

export type RespostaTipo = DocumentoFirestoreTipo &
  DocumentoComDatasTipo & {
    postId?: string
    authorUid: string
    body: string
    status: StatusRespostaTipo
    deletedBy?: string
    deletionType?: ExclusaoConteudoTipo
    deletedAt?: Timestamp
  }

export type PublicacaoCriadaTipo = {
  id: string
  authorUid: string
  type: CategoriaPublicacaoTipo
  title: string
  body: string
  tags: string[]
}

export type RespostaCriadaTipo = {
  id: string
  postId: string
  authorUid: string
  body: string
}

export type DadosPublicacaoTipo = {
  type: CategoriaPublicacaoTipo
  title: string
  body: string
  tags: string | string[]
}

export type DadosPublicacaoNormalizadosTipo = {
  type: CategoriaPublicacaoTipo
  title: string
  body: string
  tags: string[]
}

export type MarcacaoUtilTipo = DocumentoFirestoreTipo &
  DocumentoComDatasTipo & {
    uid: string
  }

export type ResumoUtilTipo = {
  count: number
  isHelpful: boolean
}

export type EstadoUtilTipo = {
  isHelpful: boolean
  isSaving: boolean
  isLoading?: boolean
}

export type AlvoDenunciaPublicacaoTipo = {
  targetType: 'post'
  postId: string
  replyId: null
}

export type AlvoDenunciaRespostaTipo = {
  targetType: 'reply'
  postId: string
  replyId: string
}

export type AlvoDenunciaTipo = AlvoDenunciaPublicacaoTipo | AlvoDenunciaRespostaTipo

export type DenunciaTipo = DocumentoFirestoreTipo &
  DocumentoComDatasTipo &
  AlvoDenunciaTipo & {
    reporterUid: string
    reason: MotivoDenunciaTipo
    details: string
    status: StatusDenunciaTipo
    reviewedAt?: Timestamp
    reviewedBy?: string
    resolutionNote?: string
  }

export type DadosDenunciaTipo = AlvoDenunciaTipo & {
  reason: MotivoDenunciaTipo
  details: string
}

export type ConteudoModeradoTipo = PublicacaoTipo | RespostaTipo

export type ContextoDenunciaModeracaoTipo = {
  content: ConteudoModeradoTipo | null
  kind: CategoriaAlvoDenunciaTipo
  unavailable: boolean
}

// Resultado local de uma decisão de moderação; não é uma nova coleção.
export type CasoModeracaoTipo = {
  reportId: string
  status: Exclude<StatusDenunciaTipo, 'open'>
  target: ConteudoModeradoTipo | null
  contentRemoved: boolean
}

export type PaginaPublicacoesTipo = {
  posts: PublicacaoTipo[]
  nextCursor: QueryDocumentSnapshot<DocumentData> | null
  hasMore: boolean
}

export type PaginaDenunciasTipo = {
  reports: DenunciaTipo[]
  nextCursor: QueryDocumentSnapshot<DocumentData> | null
  hasMore: boolean
}

export type OpcoesPaginaComunidadeTipo = {
  cursor?: QueryDocumentSnapshot<DocumentData> | null
  pageSize?: number
}
