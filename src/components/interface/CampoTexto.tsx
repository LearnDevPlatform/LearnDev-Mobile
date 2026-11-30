import { useState } from 'react'
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native'
import { EspessurasBorda, AreaToque, TamanhosIcone, Raios, Espacamentos } from '@/constants/Medidas'
import { Fontes } from '@/constants/Fontes'
import { Pequeno, PequenoForte } from '@/components/interface/Tipografia'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'

/*
  Campo de texto com rótulo, mensagem de erro e contador.

  Aplica os ajustes de teclado esperados no mobile: tipo de teclado por
  conteúdo, desativação de correção automática em e-mail e username, e botão
  para revelar a senha.
*/

export interface CampoTextoProps {
  label: string
  value: string
  onChangeText: (value: string) => void
  placeholder?: string
  // Mensagem de erro; quando presente, destaca a borda.
  error?: string
  // Texto de apoio exibido abaixo do campo.
  hint?: string
  autoComplete?: TextInputProps['autoComplete']
  keyboardType?: KeyboardTypeOptions
  // Campo de senha, com botão de exibir/ocultar.
  secure?: boolean
  autoCapitalize?: TextInputProps['autoCapitalize']
  multiline?: boolean
  // Número de linhas visíveis quando multiline.
  numberOfLines?: number
  maxLength?: number
  // Mostra "usados/limite" abaixo do campo.
  showCounter?: boolean
  editable?: boolean
  // Fonte monoespaçada, usada em respostas de código e pseudocódigo.
  monospace?: boolean
  returnKeyType?: TextInputProps['returnKeyType']
  onSubmitEditing?: () => void
  textContentType?: TextInputProps['textContentType']
  style?: StyleProp<ViewStyle>
}

export function CampoTexto({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  hint,
  autoComplete,
  keyboardType = 'default',
  secure = false,
  autoCapitalize = 'sentences',
  multiline = false,
  numberOfLines = 4,
  maxLength,
  showCounter = false,
  editable = true,
  monospace = false,
  returnKeyType,
  onSubmitEditing,
  textContentType,
  style,
}: CampoTextoProps) {
  const [isFocused, setIsFocused] = useState<boolean>(false)
  const [isSecureVisible, setIsSecureVisible] = useState<boolean>(false)

  const borderColor = error ? Cores.perigo : isFocused ? Cores.primaria : Cores.borda

  return (
    <View style={[estilos.conteiner, style]}>
      <PequenoForte tone='muted' style={estilos.rotulo}>
        {label}
      </PequenoForte>
      <View
        style={[
          estilos.campo,
          multiline && estilos.multilinhaCampo,
          { backgroundColor: editable ? Cores.superficie : Cores.superficieSuave, borderColor },
        ]}
      >
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={Cores.textoDiscreto}
          autoCapitalize={autoCapitalize}
          autoCorrect={!secure && autoCapitalize !== 'none'}
          autoComplete={autoComplete}
          keyboardType={keyboardType}
          secureTextEntry={secure && !isSecureVisible}
          multiline={multiline}
          numberOfLines={multiline ? numberOfLines : 1}
          maxLength={maxLength}
          editable={editable}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          textContentType={textContentType}
          textAlignVertical={multiline ? 'top' : 'center'}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          style={[
            estilos.entrada,
            monospace && estilos.monoEntrada,
            multiline && { minHeight: numberOfLines * 22 },
            { color: Cores.texto },
          ]}
        />
        {secure && (
          <Pressable
            accessibilityRole='button'
            accessibilityLabel={isSecureVisible ? 'Ocultar senha' : 'Mostrar senha'}
            hitSlop={8}
            onPress={() => setIsSecureVisible((visible) => !visible)}
            style={estilos.alternarSeguro}
          >
            <MaterialDesignIcons
              name={isSecureVisible ? 'eye-off-outline' : 'eye-outline'}
              size={TamanhosIcone.medio}
              color={Cores.textoDiscreto}
            />
          </Pressable>
        )}
      </View>
      <View style={estilos.rodape}>
        <View style={estilos.textoRodape}>
          {error ? (
            <Pequeno tone='danger'>{error}</Pequeno>
          ) : hint ? (
            <Pequeno tone='subtle'>{hint}</Pequeno>
          ) : null}
        </View>
        {showCounter && maxLength !== undefined && (
          <Pequeno tone='subtle'>{`${value.length}/${maxLength}`}</Pequeno>
        )}
      </View>
    </View>
  )
}

const estilos = StyleSheet.create({
  conteiner: {
    marginBottom: Espacamentos.medio1,
  },
  rotulo: {
    marginBottom: Espacamentos.pequeno1,
  },
  campo: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: AreaToque.campo,
    borderRadius: Raios.medio,
    borderWidth: EspessurasBorda.fina,
    paddingHorizontal: Espacamentos.medio1,
  },
  multilinhaCampo: {
    alignItems: 'flex-start',
    paddingVertical: Espacamentos.medio1,
  },
  entrada: {
    flex: 1,
    fontFamily: Fontes.regular,
    fontSize: Fontes.medio1,
    lineHeight: 23,
    paddingVertical: Espacamentos.pequeno2,
  },
  monoEntrada: {
    fontFamily: Fontes.mono,
    fontSize: Fontes.pequeno2,
    lineHeight: 23,
  },
  alternarSeguro: {
    paddingHorizontal: Espacamentos.pequeno1,
    paddingVertical: Espacamentos.pequeno2,
  },
  rodape: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Espacamentos.pequeno1,
    minHeight: 18,
  },
  textoRodape: {
    flex: 1,
    paddingRight: Espacamentos.pequeno2,
  },
})

export default CampoTexto
