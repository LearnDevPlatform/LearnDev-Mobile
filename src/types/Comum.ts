import type { ComponentProps } from 'react'
import type { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import type { Timestamp } from 'firebase/firestore'

export type Anulavel<T> = T | null

export type DocumentoFirestoreTipo = {
  id: string
}

export type DocumentoComDatasTipo = {
  createdAt?: Timestamp
  updatedAt?: Timestamp
}

// Nomes dos ícones do pacote @react-native-vector-icons/material-design-icons
export type NomeIconeTipo = ComponentProps<typeof MaterialDesignIcons>['name']
