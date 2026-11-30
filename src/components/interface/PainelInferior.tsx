import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { TamanhosIcone, Raios, Espacamentos } from '@/constants/Medidas'
import { TituloSecao, Pequeno } from '@/components/interface/Tipografia'
import type { ReactNode } from 'react'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'

export interface PainelInferiorProps {
  visible: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
}

/*
  Painel que sobe pela base da tela.

  Padrão mobile para ações secundárias (denunciar, confirmar remoção, escolher
  foto), no lugar dos diálogos centrais usados no Web. Fecha ao toque na área
  escurecida e no botão de fechar, e sobe com o teclado quando há campos.
*/
export function PainelInferior({ visible, onClose, title, description, children }: PainelInferiorProps) {
  const insets = useSafeAreaInsets()

  return (
    <Modal visible={visible} transparent animationType='slide' onRequestClose={onClose} statusBarTranslucent>
      <View style={estilos.fundo}>
        <Pressable
          accessibilityLabel='Fechar'
          accessibilityRole='button'
          style={estilos.tocavelFundo}
          onPress={onClose}
        />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View
            style={[
              estilos.painel,
              { backgroundColor: Cores.superficie, paddingBottom: Espacamentos.grande1 + insets.bottom },
            ]}
          >
            <View style={estilos.cabecalho}>
              <View style={estilos.textoCabecalho}>
                <TituloSecao>{title}</TituloSecao>
                {description && (
                  <Pequeno tone='muted' style={estilos.descricao}>
                    {description}
                  </Pequeno>
                )}
              </View>
              <Pressable accessibilityRole='button' accessibilityLabel='Fechar' hitSlop={8} onPress={onClose}>
                <MaterialDesignIcons name='close' size={TamanhosIcone.grande} color={Cores.textoSuave} />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps='handled' showsVerticalScrollIndicator={false}>
              {children}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  )
}

const estilos = StyleSheet.create({
  fundo: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: Cores.sobreposicao,
  },
  tocavelFundo: {
    flex: 1,
  },
  painel: {
    borderTopLeftRadius: Raios.extraGrande,
    borderTopRightRadius: Raios.extraGrande,
    paddingHorizontal: Espacamentos.medio2,
    paddingTop: Espacamentos.medio2,
    maxHeight: '86%',
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Espacamentos.medio1,
    marginBottom: Espacamentos.medio1,
  },
  textoCabecalho: {
    flex: 1,
  },
  descricao: {
    marginTop: Espacamentos.pequeno1,
  },
})

export default PainelInferior
