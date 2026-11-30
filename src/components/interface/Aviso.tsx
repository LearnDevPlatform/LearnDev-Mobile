import type { NomeIconeTipo } from '@/types/Comum'
import { StyleSheet, View } from 'react-native'
import { EspessurasBorda, TamanhosIcone, Raios, Espacamentos } from '@/constants/Medidas'
import { Pequeno } from '@/components/interface/Tipografia'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'

export type TomAvisoTipo = 'info' | 'success' | 'error' | 'warning'

export interface AvisoProps {
  message: string
  tone?: TomAvisoTipo
  // Ícone alternativo ao padrão do tom.
  icon?: NomeIconeTipo
}

const DEFAULT_ICONS: Readonly<Record<TomAvisoTipo, NomeIconeTipo>> = {
  info: 'information-outline',
  success: 'check-circle-outline',
  error: 'alert-circle-outline',
  warning: 'alert-outline',
}

// Faixa de mensagem usada para erros, confirmações e avisos de configuração.
export function Aviso({ message, tone = 'info', icon }: AvisoProps) {

  const background: Record<TomAvisoTipo, string> = {
    info: Cores.primariaSuave,
    success: Cores.sucessoSuave,
    error: Cores.perigoSuave,
    warning: Cores.avisoSuave,
  }

  const accent: Record<TomAvisoTipo, string> = {
    info: Cores.primaria,
    success: Cores.sucesso,
    error: Cores.perigo,
    warning: Cores.aviso,
  }

  const textTone =
    tone === 'success' ? 'success' : tone === 'error' ? 'danger' : tone === 'warning' ? 'warning' : 'primary'

  return (
    <View
      accessibilityRole={tone === 'error' ? 'alert' : 'text'}
      accessibilityLiveRegion={tone === 'error' ? 'polite' : 'none'}
      style={[estilos.conteiner, { backgroundColor: background[tone], borderColor: accent[tone] }]}
    >
      <MaterialDesignIcons
        name={icon ?? DEFAULT_ICONS[tone]}
        size={TamanhosIcone.medio}
        color={accent[tone]}
      />
      <Pequeno tone={textTone} style={estilos.mensagem}>
        {message}
      </Pequeno>
    </View>
  )
}

const estilos = StyleSheet.create({
  conteiner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Espacamentos.pequeno2,
    borderRadius: Raios.medio,
    borderWidth: EspessurasBorda.fina,
    paddingVertical: Espacamentos.medio1,
    paddingHorizontal: Espacamentos.medio1,
    marginBottom: Espacamentos.medio1,
  },
  mensagem: {
    flex: 1,
  },
})

export default Aviso
