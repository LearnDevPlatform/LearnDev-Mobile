import { StyleSheet, View } from 'react-native'
import { Raios, Espacamentos } from '@/constants/Medidas'
import { Pequeno, PequenoForte } from '@/components/interface/Tipografia'
import { Cores } from '@/constants/Cores'

export interface BarraProgressoProps {
  // Percentual de 0 a 100. null significa "sem conteúdo para medir".
  percentage: number | null
  // Texto à esquerda, acima da barra.
  label?: string
  // Oculta o percentual numérico.
  hideValue?: boolean
}

// Barra de progresso usada em cursos, aulas interativas e resumo de estudo.
export function BarraProgresso({ percentage, label, hideValue = false }: BarraProgressoProps) {
  const safePercentage = percentage === null ? 0 : Math.min(Math.max(percentage, 0), 100)
  const isComplete = safePercentage >= 100

  return (
    <View>
      {(label || !hideValue) && (
        <View style={estilos.cabecalho}>
          {label ? <Pequeno tone='muted'>{label}</Pequeno> : <View />}
          {!hideValue && (
            <PequenoForte tone={isComplete ? 'success' : 'primary'}>
              {percentage === null ? '—' : `${safePercentage}%`}
            </PequenoForte>
          )}
        </View>
      )}
      <View
        accessibilityRole='progressbar'
        accessibilityValue={{ min: 0, max: 100, now: safePercentage }}
        style={estilos.trilha}
      >
        <View
          style={[
            estilos.preenchimento,
            { width: `${safePercentage}%`, backgroundColor: isComplete ? Cores.sucesso : Cores.primaria },
          ]}
        />
      </View>
    </View>
  )
}

const estilos = StyleSheet.create({
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Espacamentos.pequeno1,
  },
  trilha: {
    height: 8,
    borderRadius: Raios.circulo,
    overflow: 'hidden',
    backgroundColor: Cores.superficieSuave,
  },
  preenchimento: {
    height: '100%',
    borderRadius: Raios.circulo,
  },
})

export default BarraProgresso
