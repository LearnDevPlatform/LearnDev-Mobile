import type { NomeIconeTipo } from '@/types/Comum'
import { Pressable, StyleSheet, View } from 'react-native'
import { EspessurasBorda, AreaToque, TamanhosIcone, Raios, Espacamentos } from '@/constants/Medidas'
import { Corpo, Pequeno } from '@/components/interface/Tipografia'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'

export interface LinhaListaProps {
  label: string
  description?: string
  icon?: NomeIconeTipo
  onPress: () => void
  // Aplica cor de alerta ao texto e ao ícone (ex.: sair da conta).
  destructive?: boolean
  // Texto à direita, antes da seta.
  value?: string
  // Oculta a seta (para linhas que não navegam).
  hideChevron?: boolean
}

// Linha de menu usada em Perfil e Configurações.
export function LinhaLista({
  label,
  description,
  icon,
  onPress,
  destructive = false,
  value,
  hideChevron = false,
}: LinhaListaProps) {
  const accent = destructive ? Cores.perigo : Cores.primaria

  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={label}
      accessibilityHint={description}
      onPress={onPress}
      style={({ pressed }) => [
        estilos.linha,
        { backgroundColor: Cores.superficie, borderColor: Cores.borda },
        pressed && estilos.pressionado,
      ]}
    >
      {icon && (
        <View
          style={[
            estilos.caixaIcone,
            { backgroundColor: destructive ? Cores.perigoSuave : Cores.primariaSuave },
          ]}
        >
          <MaterialDesignIcons name={icon} size={TamanhosIcone.medio} color={accent} />
        </View>
      )}
      <View style={estilos.textos}>
        <Corpo tone={destructive ? 'danger' : 'default'}>{label}</Corpo>
        {description && <Pequeno tone='muted'>{description}</Pequeno>}
      </View>
      {value && <Pequeno tone='subtle'>{value}</Pequeno>}
      {!hideChevron && (
        <MaterialDesignIcons name='chevron-right' size={TamanhosIcone.medio} color={Cores.textoDiscreto} />
      )}
    </Pressable>
  )
}

const estilos = StyleSheet.create({
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.medio1,
    minHeight: AreaToque.campo,
    borderRadius: Raios.medio,
    borderWidth: EspessurasBorda.fina,
    paddingHorizontal: Espacamentos.medio1,
    paddingVertical: Espacamentos.pequeno2,
    marginBottom: Espacamentos.pequeno2,
  },
  caixaIcone: {
    width: 36,
    height: 36,
    borderRadius: Raios.pequeno,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textos: {
    flex: 1,
  },
  pressionado: {
    opacity: 0.9,
  },
})

export default LinhaLista
