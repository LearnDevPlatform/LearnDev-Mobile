import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { EspessurasBorda, Raios, Sombras, Espacamentos } from '@/constants/Medidas'
import type { ReactNode } from 'react'
import { Cores } from '@/constants/Cores'

export interface CartaoProps {
  children: ReactNode
  // Quando informado, o cartão inteiro se torna tocável.
  onPress?: () => void
  // Destaca a borda (usado em seleção e em conteúdo em andamento).
  highlighted?: boolean
  // Remove o preenchimento interno, para cartões que controlam o próprio espaçamento.
  flush?: boolean
  style?: StyleProp<ViewStyle>
  accessibilityLabel?: string
  accessibilityHint?: string
}

export function Cartao({
  children,
  onPress,
  highlighted = false,
  flush = false,
  style,
  accessibilityLabel,
  accessibilityHint,
}: CartaoProps) {

  const cardStyle: StyleProp<ViewStyle> = [
    estilos.cartao,
    !flush && estilos.espacado,
    {
      backgroundColor: Cores.superficie,
      borderColor: highlighted ? Cores.primaria : Cores.borda,
    },
    style,
  ]

  if (!onPress) return <View style={cardStyle}>{children}</View>

  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [cardStyle, pressed && estilos.pressionado]}
    >
      {children}
    </Pressable>
  )
}

const estilos = StyleSheet.create({
  cartao: {
    borderRadius: Raios.grande,
    borderWidth: EspessurasBorda.fina,
    ...Sombras.suave,
  },
  espacado: {
    padding: Espacamentos.medio2,
  },
  pressionado: {
    opacity: 0.9,
    transform: [{ scale: 0.995 }],
  },
})

export default Cartao
