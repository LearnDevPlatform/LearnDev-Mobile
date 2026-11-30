import type { NomeIconeTipo } from '@/types/Comum'
import { Pressable, StyleSheet, View } from 'react-native'
import { EspessurasBorda, TamanhosIcone, Raios, Espacamentos } from '@/constants/Medidas'
import { Pequeno, PequenoForte } from '@/components/interface/Tipografia'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'

export type TomSeloTipo = 'neutral' | 'primary' | 'success' | 'danger' | 'warning' | 'accent'

export interface SeloProps {
  label: string
  tone?: TomSeloTipo
  icon?: NomeIconeTipo
}

// Selo compacto para status, tipo de conteúdo e dificuldade.
export function Selo({ label, tone = 'neutral', icon }: SeloProps) {

  const background: Record<TomSeloTipo, string> = {
    neutral: Cores.superficieSuave,
    primary: Cores.primariaSuave,
    success: Cores.sucessoSuave,
    danger: Cores.perigoSuave,
    warning: Cores.avisoSuave,
    accent: Cores.destaqueSuave,
  }

  const foreground: Record<TomSeloTipo, string> = {
    neutral: Cores.textoSuave,
    primary: Cores.primaria,
    success: Cores.textoSucesso,
    danger: Cores.textoPerigo,
    warning: Cores.textoAviso,
    accent: Cores.destaque,
  }

  return (
    <View style={[estilos.selo, { backgroundColor: background[tone] }]}>
      {icon && <MaterialDesignIcons name={icon} size={TamanhosIcone.pequeno} color={foreground[tone]} />}
      <PequenoForte style={{ color: foreground[tone] }}>{label}</PequenoForte>
    </View>
  )
}

export interface EtiquetaProps {
  label: string
  selected?: boolean
  onPress?: () => void
}

// Etiqueta de tag da comunidade; tocável quando recebe onPress.
export function Etiqueta({ label, selected = false, onPress }: EtiquetaProps) {
  const content = (
    <View
      style={[
        estilos.opcao,
        {
          backgroundColor: selected ? Cores.primariaSuave : Cores.superficieSuave,
          borderColor: selected ? Cores.primaria : Cores.borda,
        },
      ]}
    >
      <Pequeno tone={selected ? 'primary' : 'muted'}>{label}</Pequeno>
    </View>
  )

  if (!onPress) return content
  return (
    <Pressable accessibilityRole='button' accessibilityLabel={label} onPress={onPress} hitSlop={4}>
      {content}
    </Pressable>
  )
}

const estilos = StyleSheet.create({
  selo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.pequeno1,
    alignSelf: 'flex-start',
    borderRadius: Raios.circulo,
    paddingHorizontal: Espacamentos.pequeno2,
    paddingVertical: Espacamentos.pequeno1,
  },
  opcao: {
    alignSelf: 'flex-start',
    borderRadius: Raios.circulo,
    borderWidth: EspessurasBorda.fina,
    paddingHorizontal: Espacamentos.pequeno2,
    paddingVertical: 3,
  },
})
