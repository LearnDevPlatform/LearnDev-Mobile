import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native'
import { Fontes } from '@/constants/Fontes'
import type { ReactNode } from 'react'
import { Cores } from '@/constants/Cores'

/*
  Componentes de texto da escala tipográfica.

  Toda a interface usa estes componentes em vez de <Text> direto, garantindo
  família, tamanho, entrelinha e cor coerentes em todas as telas.
*/

export type TomTextoTipo =
  'default' | 'muted' | 'subtle' | 'primary' | 'success' | 'danger' | 'warning' | 'onPrimary'

interface BaseTextProps {
  children: ReactNode
  tone?: TomTextoTipo
  numberOfLines?: number
  style?: StyleProp<TextStyle>
  // Centraliza o texto.
  centered?: boolean
  accessibilityRole?: 'header' | 'text' | 'link'
  selectable?: boolean
}

function useToneColor(tone: TomTextoTipo): string {
  const palette: Record<TomTextoTipo, string> = {
    default: Cores.texto,
    muted: Cores.textoSuave,
    subtle: Cores.textoDiscreto,
    primary: Cores.primaria,
    success: Cores.textoSucesso,
    danger: Cores.textoPerigo,
    warning: Cores.textoAviso,
    onPrimary: Cores.sobrePrimaria,
  }
  return palette[tone]
}

function createTextComponent(baseStyle: StyleProp<TextStyle>, defaultRole?: 'header') {
  return function StyledText({
    children,
    tone = 'default',
    numberOfLines,
    style,
    centered = false,
    accessibilityRole,
    selectable,
  }: BaseTextProps) {
    const color = useToneColor(tone)
    return (
      <Text
        accessibilityRole={accessibilityRole ?? defaultRole}
        numberOfLines={numberOfLines}
        selectable={selectable}
        style={[baseStyle, { color }, centered && estilos.centralizado, style]}
      >
        {children}
      </Text>
    )
  }
}

const estilos = StyleSheet.create({
  destaque: {
    fontFamily: Fontes.negrito,
    fontSize: Fontes.extraGrande2,
    lineHeight: 40,
    letterSpacing: -0.4,
  },
  titulo: {
    fontFamily: Fontes.negrito,
    fontSize: Fontes.extraGrande1,
    lineHeight: 33,
    letterSpacing: -0.4,
  },
  cabecalho: {
    fontFamily: Fontes.negrito,
    fontSize: Fontes.grande2,
    lineHeight: 28,
  },
  subtitulo: {
    fontFamily: Fontes.media,
    fontSize: Fontes.grande1,
    lineHeight: 26,
  },
  corpo: {
    fontFamily: Fontes.regular,
    fontSize: Fontes.medio1,
    lineHeight: 23,
  },
  forteCorpo: {
    fontFamily: Fontes.media,
    fontSize: Fontes.medio1,
    lineHeight: 23,
  },
  pequeno: {
    fontFamily: Fontes.regular,
    fontSize: Fontes.pequeno2,
    lineHeight: 19,
  },
  fortePequeno: {
    fontFamily: Fontes.media,
    fontSize: Fontes.pequeno2,
    lineHeight: 19,
  },
  rotulo: {
    fontFamily: Fontes.media,
    fontSize: Fontes.pequeno1,
    lineHeight: 16,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  centralizado: {
    textAlign: 'center',
  },
})

export const TextoDestaque = createTextComponent(estilos.destaque, 'header')
export const Titulo = createTextComponent(estilos.titulo, 'header')
export const TituloSecao = createTextComponent(estilos.cabecalho, 'header')
export const Subtitulo = createTextComponent(estilos.subtitulo, 'header')
export const Corpo = createTextComponent(estilos.corpo)
export const CorpoForte = createTextComponent(estilos.forteCorpo)
export const Pequeno = createTextComponent(estilos.pequeno)
export const PequenoForte = createTextComponent(estilos.fortePequeno)
export const Rotulo = createTextComponent(estilos.rotulo)
