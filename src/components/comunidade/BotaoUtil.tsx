import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import { EspessurasBorda, TamanhosIcone, Raios, Espacamentos } from '@/constants/Medidas'
import { PequenoForte } from '@/components/interface/Tipografia'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'

export interface BotaoUtilProps {
  /*
    Total de marcações. Pode ser omitido quando a contagem não foi lida —
    é o caso das respostas, em que o Web também lê apenas o estado do próprio
    usuário (getReplyHelpfulStates) para não fazer uma contagem por resposta.
  */
  count?: number
  isHelpful: boolean
  isSaving?: boolean
  onToggle: () => void
  disabled?: boolean
}

/*
  Reação "Útil".

  Um toque cria ou remove o documento helpful/{uid} da publicação ou da
  resposta — a mesma estrutura do Web, em que a contagem é o número de
  documentos da subcoleção. Por isso não existe campo de contador para manter
  sincronizado.
*/
export function BotaoUtil({
  count,
  isHelpful,
  isSaving = false,
  onToggle,
  disabled = false,
}: BotaoUtilProps) {

  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={isHelpful ? 'Remover marcação de útil' : 'Marcar como útil'}
      accessibilityState={{ selected: isHelpful, disabled: disabled || isSaving, busy: isSaving }}
      disabled={disabled || isSaving}
      onPress={onToggle}
      style={({ pressed }) => [
        estilos.botao,
        {
          backgroundColor: isHelpful ? Cores.primariaSuave : Cores.superficie,
          borderColor: isHelpful ? Cores.primaria : Cores.borda,
        },
        pressed && estilos.pressionado,
      ]}
    >
      <View style={estilos.conteudo}>
        {isSaving ? (
          <ActivityIndicator size='small' color={Cores.primaria} />
        ) : (
          <MaterialDesignIcons
            name={isHelpful ? 'thumb-up' : 'thumb-up-outline'}
            size={TamanhosIcone.medio}
            color={isHelpful ? Cores.primaria : Cores.textoSuave}
          />
        )}
        <PequenoForte tone={isHelpful ? 'primary' : 'muted'}>
          {count === undefined ? 'Útil' : `Útil · ${count}`}
        </PequenoForte>
      </View>
    </Pressable>
  )
}

const estilos = StyleSheet.create({
  botao: {
    alignSelf: 'flex-start',
    minHeight: 40,
    justifyContent: 'center',
    borderRadius: Raios.circulo,
    borderWidth: EspessurasBorda.fina,
    paddingHorizontal: Espacamentos.medio1,
  },
  conteudo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.pequeno1,
  },
  pressionado: {
    opacity: 0.85,
  },
})

export default BotaoUtil
