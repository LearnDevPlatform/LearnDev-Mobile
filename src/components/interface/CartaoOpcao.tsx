import { Pressable, StyleSheet, View } from 'react-native'
import { EspessurasBorda, TamanhosIcone, Raios, Espacamentos } from '@/constants/Medidas'
import { Corpo, CorpoForte, Pequeno } from '@/components/interface/Tipografia'
import { BlocoCodigo } from '@/components/interface/BlocoCodigo'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'

export type EstadoCartaoOpcaoTipo = 'default' | 'selected' | 'correct' | 'incorrect'

export interface CartaoOpcaoProps {
  label: string
  description?: string
  // Trecho de código exibido dentro da alternativa.
  code?: string
  state?: EstadoCartaoOpcaoTipo
  onPress?: () => void
  disabled?: boolean
  // true renderiza caixa de seleção; false, círculo de rádio.
  multiple?: boolean
}

/*
  Alternativa selecionável.

  Usada no onboarding, nas questões objetivas das atividades e nos passos
  interativos das aulas. A área de toque cobre todo o cartão, respeitando a
  recomendação de alvo mínimo para dedos.
*/
export function CartaoOpcao({
  label,
  description,
  code,
  state = 'default',
  onPress,
  disabled = false,
  multiple = false,
}: CartaoOpcaoProps) {

  const borderByState: Record<EstadoCartaoOpcaoTipo, string> = {
    default: Cores.borda,
    selected: Cores.primaria,
    correct: Cores.sucesso,
    incorrect: Cores.perigo,
  }

  const backgroundByState: Record<EstadoCartaoOpcaoTipo, string> = {
    default: Cores.superficie,
    selected: Cores.primariaSuave,
    correct: Cores.sucessoSuave,
    incorrect: Cores.perigoSuave,
  }

  const markerColor = state === 'default' ? Cores.textoDiscreto : borderByState[state]
  const markerIcon =
    state === 'correct' ? 'check' : state === 'incorrect' ? 'close' : multiple ? 'check' : 'circle'

  return (
    <Pressable
      accessibilityRole={multiple ? 'checkbox' : 'radio'}
      accessibilityLabel={label}
      accessibilityState={{ checked: state !== 'default', disabled }}
      disabled={disabled || !onPress}
      onPress={onPress}
      style={({ pressed }) => [
        estilos.conteiner,
        { borderColor: borderByState[state], backgroundColor: backgroundByState[state] },
        pressed && estilos.pressionado,
      ]}
    >
      <View
        style={[
          estilos.marcador,
          multiple ? estilos.quadradoMarcador : estilos.redondoMarcador,
          { borderColor: markerColor, backgroundColor: state === 'default' ? 'transparent' : markerColor },
        ]}
      >
        {state !== 'default' && (
          <MaterialDesignIcons name={markerIcon} size={TamanhosIcone.pequeno - 2} color={Cores.superficie} />
        )}
      </View>
      <View style={estilos.conteudo}>
        <CorpoForte>{label}</CorpoForte>
        {description && (
          <Pequeno tone='muted' style={estilos.descricao}>
            {description}
          </Pequeno>
        )}
        {code && <BlocoCodigo code={code} />}
      </View>
    </Pressable>
  )
}

export interface OpcaoSimplesProps {
  label: string
  selected: boolean
  onPress: () => void
}

// Variante compacta para listas de escolha simples (ex.: motivo da denúncia).
export function OpcaoSimples({ label, selected, onPress }: OpcaoSimplesProps) {
  return (
    <Pressable
      accessibilityRole='radio'
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [
        estilos.simples,
        {
          borderColor: selected ? Cores.primaria : Cores.borda,
          backgroundColor: selected ? Cores.primariaSuave : Cores.superficie,
        },
        pressed && estilos.pressionado,
      ]}
    >
      <MaterialDesignIcons
        name={selected ? 'radiobox-marked' : 'radiobox-blank'}
        size={TamanhosIcone.medio}
        color={selected ? Cores.primaria : Cores.textoDiscreto}
      />
      <Corpo style={estilos.rotuloSimples}>{label}</Corpo>
    </Pressable>
  )
}

const estilos = StyleSheet.create({
  conteiner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Espacamentos.medio1,
    borderRadius: Raios.medio,
    borderWidth: EspessurasBorda.fina,
    padding: Espacamentos.medio1,
    marginBottom: Espacamentos.pequeno2,
    minHeight: 56,
  },
  marcador: {
    width: 22,
    height: 22,
    borderWidth: EspessurasBorda.grossa,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  redondoMarcador: {
    borderRadius: Raios.circulo,
  },
  quadradoMarcador: {
    borderRadius: 6,
  },
  conteudo: {
    flex: 1,
  },
  descricao: {
    marginTop: 2,
  },
  pressionado: {
    opacity: 0.9,
  },
  simples: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.pequeno2,
    borderRadius: Raios.medio,
    borderWidth: EspessurasBorda.fina,
    paddingHorizontal: Espacamentos.medio1,
    paddingVertical: Espacamentos.medio1,
    marginBottom: Espacamentos.pequeno2,
    minHeight: 48,
  },
  rotuloSimples: {
    flex: 1,
  },
})
