import type { Timestamp } from 'firebase/firestore'
import type { DocumentoFirestoreTipo, DocumentoComDatasTipo } from '@/types/Comum'
import type { PerfilPublicoTipo } from '@/types/Usuario'

export type RelacaoSeguirTipo = DocumentoFirestoreTipo &
  DocumentoComDatasTipo & {
    followerUid: string
    targetUid: string
    createdAt?: Timestamp
  }

export type TotaisSeguidoresTipo = {
  followers: number
  following: number
}

export type ItemListaSeguidoresTipo = {
  relation: RelacaoSeguirTipo
  profile: PerfilPublicoTipo
}
