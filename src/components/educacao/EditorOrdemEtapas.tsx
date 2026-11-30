import { Pressable, StyleSheet, View } from 'react-native'
import { EspessurasBorda, TamanhosIcone, Raios, Espacamentos } from '@/constants/Medidas'
import { Corpo, Pequeno } from '@/components/interface/Tipografia'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'

export type ItemOrdenavelTipo = {
  id: string
  content: string
}

export interface EditorOrdemEtapasProps {
  items: ItemOrdenavelTipo[]
  // Ordem atual, por id.
  order: string[]
  onChange: (order: string[]) => void
  disabled?: boolean
}

/*
  Editor de ordenação por botões "subir" e "descer".

  Optamos por botões em vez de arrastar e soltar por dois motivos práticos:
  funciona com leitores de tela e não conflita com a rolagem da tela em listas
  longas — problema comum de arrastar dentro de ScrollView no mobile.
*/
export function EditorOrdemEtapas({ items, order, onChange, disabled = false }: EditorOrdemEtapasProps) {
  const itemsById = new Map(items.map((item) => [item.id, item]))
  const orderedItems = order
    .map((id) => itemsById.get(id))
    .filter((item): item is ItemOrdenavelTipo => item !== undefined)

  function move(fromIndex: number, toIndex: number): void {
    if (disabled || toIndex < 0 || toIndex >= orderedItems.length) return
    const nextOrder = [...order]
    const moved = nextOrder[fromIndex]
    nextOrder.splice(fromIndex, 1)
    nextOrder.splice(toIndex, 0, moved)
    onChange(nextOrder)
  }

  return (
    <View style={estilos.conteiner}>
      {orderedItems.map((item, index) => (
        <View
          key={item.id}
          style={estilos.linha}
        >
          <View style={estilos.posicao}>
            <Pequeno tone='primary'>{index + 1}</Pequeno>
          </View>
          <Corpo style={estilos.conteudo}>{item.content}</Corpo>
          <View style={estilos.controles}>
            <Pressable
              accessibilityRole='button'
              accessibilityLabel={`Mover "${item.content}" para cima`}
              accessibilityState={{ disabled: disabled || index === 0 }}
              disabled={disabled || index === 0}
              hitSlop={6}
              onPress={() => move(index, index - 1)}
              style={estilos.botaoControle}
            >
              <MaterialDesignIcons
                name='chevron-up'
                size={TamanhosIcone.medio}
                color={disabled || index === 0 ? Cores.textoDiscreto : Cores.primaria}
              />
            </Pressable>
            <Pressable
              accessibilityRole='button'
              accessibilityLabel={`Mover "${item.content}" para baixo`}
              accessibilityState={{ disabled: disabled || index === orderedItems.length - 1 }}
              disabled={disabled || index === orderedItems.length - 1}
              hitSlop={6}
              onPress={() => move(index, index + 1)}
              style={estilos.botaoControle}
            >
              <MaterialDesignIcons
                name='chevron-down'
                size={TamanhosIcone.medio}
                color={disabled || index === orderedItems.length - 1 ? Cores.textoDiscreto : Cores.primaria}
              />
            </Pressable>
          </View>
        </View>
      ))}
    </View>
  )
}

const estilos = StyleSheet.create({
  conteiner: {
    marginTop: Espacamentos.medio1,
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.pequeno2,
    borderRadius: Raios.medio,
    borderWidth: EspessurasBorda.fina,
    paddingVertical: Espacamentos.pequeno2,
    paddingHorizontal: Espacamentos.pequeno2,
    marginBottom: Espacamentos.pequeno2,
    backgroundColor: Cores.superficie,
    borderColor: Cores.borda,
  },
  posicao: {
    width: 26,
    height: 26,
    borderRadius: Raios.circulo,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Cores.primariaSuave,
  },
  conteudo: {
    flex: 1,
  },
  controles: {
    flexDirection: 'row',
    gap: Espacamentos.pequeno1,
  },
  botaoControle: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
})

export default EditorOrdemEtapas
