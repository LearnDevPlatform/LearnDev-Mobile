import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { EspacoFinalLista, Espacamentos } from '@/constants/Medidas'
import type { ReactNode } from 'react'
import { Cores } from '@/constants/Cores'

/*
  Casca padrão das telas.

  Resolve, em um só lugar, os cuidados de experiência mobile exigidos em todas
  as telas: área segura, teclado cobrindo campos, rolagem e espaço final para o
  conteúdo não ficar embaixo da barra de abas.
*/

export interface TelaProps {
  children: ReactNode
  // false quando a tela usa a própria FlatList e controla a rolagem.
  scrollable?: boolean
  // Habilita "puxar para atualizar".
  onRefresh?: () => void
  isRefreshing?: boolean
  // Remove o preenchimento horizontal padrão.
  flush?: boolean
  // Centraliza o conteúdo verticalmente (telas de estado vazio ou carregamento).
  centered?: boolean
  contentStyle?: StyleProp<ViewStyle>
  // Respeita a área segura inferior (telas fora das abas).
  withBottomInset?: boolean
}

export function Tela({
  children,
  scrollable = true,
  onRefresh,
  isRefreshing = false,
  flush = false,
  centered = false,
  contentStyle,
  withBottomInset = false,
}: TelaProps) {
  const insets = useSafeAreaInsets()
  const bottomSpace = EspacoFinalLista + (withBottomInset ? insets.bottom : 0)

  const content: StyleProp<ViewStyle> = [
    !flush && estilos.espacamentoHorizontal,
    estilos.espacamentoVertical,
    { paddingBottom: bottomSpace },
    centered && estilos.centralizado,
    contentStyle,
  ]

  if (!scrollable) {
    return (
      <View style={[estilos.flex, estilos.flexFundo]}>
        <View style={[estilos.flex, content]}>{children}</View>
      </View>
    )
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[estilos.flex, estilos.flexFundo]}
    >
      <ScrollView
        contentContainerStyle={[content, centered && estilos.cresceCentralizado]}
        keyboardShouldPersistTaps='handled'
        keyboardDismissMode='on-drag'
        showsVerticalScrollIndicator={false}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              tintColor={Cores.primaria}
              colors={[Cores.primaria]}
            />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const estilos = StyleSheet.create({
  flex: {
    flex: 1,
  },
  espacamentoHorizontal: {
    paddingHorizontal: Espacamentos.medio2,
  },
  espacamentoVertical: {
    paddingTop: Espacamentos.medio2,
  },
  centralizado: {
    justifyContent: 'center',
  },
  cresceCentralizado: {
    flexGrow: 1,
  },
  flexFundo: {
    backgroundColor: Cores.fundo,
  },
})

export default Tela
