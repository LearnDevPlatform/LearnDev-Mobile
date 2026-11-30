import { Pressable, StyleSheet, View } from 'react-native'
import { TamanhosIcone, Espacamentos } from '@/constants/Medidas'
import { Corpo, TituloSecao, Rotulo, PequenoForte } from '@/components/interface/Tipografia'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'

export interface CabecalhoSecaoProps {
  title: string
  // Rótulo pequeno em caixa alta acima do título.
  eyebrow?: string
  description?: string
  // Ação textual à direita (ex.: 'Ver tudo').
  actionLabel?: string
  onAction?: () => void
}

// Cabeçalho de seção usado nas telas de listagem e no início.
export function CabecalhoSecao({ title, eyebrow, description, actionLabel, onAction }: CabecalhoSecaoProps) {

  return (
    <View style={estilos.conteiner}>
      <View style={estilos.linha}>
        <View style={estilos.colunaTitulo}>
          {eyebrow && <Rotulo tone='primary'>{eyebrow}</Rotulo>}
          <TituloSecao>{title}</TituloSecao>
        </View>
        {actionLabel && onAction && (
          <Pressable
            accessibilityRole='button'
            accessibilityLabel={actionLabel}
            hitSlop={8}
            onPress={onAction}
            style={estilos.acao}
          >
            <PequenoForte tone='primary'>{actionLabel}</PequenoForte>
            <MaterialDesignIcons name='chevron-right' size={TamanhosIcone.pequeno} color={Cores.primaria} />
          </Pressable>
        )}
      </View>
      {description && (
        <Corpo tone='muted' style={estilos.descricao}>
          {description}
        </Corpo>
      )}
    </View>
  )
}

const estilos = StyleSheet.create({
  conteiner: {
    marginBottom: Espacamentos.medio1,
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Espacamentos.pequeno2,
  },
  colunaTitulo: {
    flex: 1,
    gap: Espacamentos.pequeno1,
  },
  acao: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Espacamentos.pequeno1,
  },
  descricao: {
    marginTop: Espacamentos.pequeno1,
  },
})

export default CabecalhoSecao
