import type { NomeIconeTipo } from '@/types/Comum'
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { AreaToque, Raios, Espacamentos, TamanhosIcone, EspessurasBorda } from '@/constants/Medidas'
import { Fontes } from '@/constants/Fontes'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'

export type VarianteBotaoTipo = 'primary' | 'secondary' | 'ghost' | 'danger'
export type TamanhoBotaoTipo = 'regular' | 'small'

export interface BotaoProps {
  label: string
  onPress: () => void
  variant?: VarianteBotaoTipo
  size?: TamanhoBotaoTipo
  // Nome do ícone (MaterialCommunityIcons) exibido antes do texto.
  icon?: NomeIconeTipo
  // Mostra indicador de carregamento e bloqueia o toque.
  isLoading?: boolean
  disabled?: boolean
  // Ocupa toda a largura disponível.
  fullWidth?: boolean
  style?: StyleProp<ViewStyle>
  accessibilityHint?: string
}

export function Botao({
  label,
  onPress,
  variant = 'primary',
  size = 'regular',
  icon,
  isLoading = false,
  disabled = false,
  fullWidth = true,
  style,
  accessibilityHint,
}: BotaoProps) {
  const isBlocked = disabled || isLoading

  const background: Record<VarianteBotaoTipo, string> = {
    primary: Cores.primaria,
    secondary: Cores.superficie,
    ghost: 'transparent',
    danger: Cores.perigoSuave,
  }

  const foreground: Record<VarianteBotaoTipo, string> = {
    primary: Cores.sobrePrimaria,
    secondary: Cores.texto,
    ghost: Cores.textoSuave,
    danger: Cores.textoPerigo,
  }

  const borderColor: Record<VarianteBotaoTipo, string> = {
    primary: Cores.primaria,
    secondary: Cores.borda,
    ghost: 'transparent',
    danger: Cores.perigo,
  }

  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isBlocked, busy: isLoading }}
      disabled={isBlocked}
      onPress={onPress}
      style={({ pressed }) => [
        estilos.base,
        size === 'small' ? estilos.pequeno : estilos.regular,
        fullWidth ? estilos.larguraCheio : estilos.larguraAuto,
        {
          backgroundColor: background[variant],
          borderColor: borderColor[variant],
        },
        pressed && estilos.pressionado,
        isBlocked && estilos.bloqueado,
        style,
      ]}
    >
      <View style={estilos.conteudo}>
        {isLoading ? (
          <ActivityIndicator color={foreground[variant]} size='small' />
        ) : icon ? (
          <MaterialDesignIcons
            name={icon}
            size={size === 'small' ? TamanhosIcone.pequeno : TamanhosIcone.medio}
            color={foreground[variant]}
          />
        ) : null}
        <Text numberOfLines={1} style={[estilos.rotulo, { color: foreground[variant] }]}>
          {label}
        </Text>
      </View>
    </Pressable>
  )
}

const estilos = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Raios.medio,
    borderWidth: EspessurasBorda.fina,
    paddingHorizontal: Espacamentos.grande1,
  },
  regular: {
    minHeight: AreaToque.botao,
  },
  pequeno: {
    minHeight: AreaToque.botaoPequeno,
    paddingHorizontal: Espacamentos.medio2,
  },
  larguraCheio: {
    alignSelf: 'stretch',
  },
  larguraAuto: {
    alignSelf: 'flex-start',
  },
  conteudo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.pequeno2,
  },
  rotulo: {
    fontFamily: Fontes.media,
    fontSize: Fontes.medio2,
    lineHeight: 24,
    textAlign: 'center',
  },
  pressionado: {
    opacity: 0.85,
  },
  bloqueado: {
    opacity: 0.5,
  },
})

export default Botao
