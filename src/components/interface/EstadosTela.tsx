import type { NomeIconeTipo } from '@/types/Comum'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { TamanhosIcone, Raios, Espacamentos } from '@/constants/Medidas'
import { Corpo, TituloSecao, Pequeno } from '@/components/interface/Tipografia'
import { Botao } from '@/components/interface/Botao'
import { Tela } from '@/components/interface/Tela'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'

/*
  Estados de carregamento, erro e vazio.

  Toda leitura do Firestore no aplicativo passa por um destes três estados,
  para que nenhuma tela fique em branco sem explicação.
*/

export interface TelaCarregandoProps {
  message?: string
  // Ocupa a tela inteira, centralizado.
  fullScreen?: boolean
}

export function TelaCarregando({ message = 'Carregando...', fullScreen = false }: TelaCarregandoProps) {
  const content = (
    <View style={estilos.blocoCentro}>
      <ActivityIndicator color={Cores.primaria} size='large' />
      <Pequeno tone='muted' centered style={estilos.textoEspacado}>
        {message}
      </Pequeno>
    </View>
  )

  if (!fullScreen) return content
  return (
    <Tela centered scrollable={false}>
      {content}
    </Tela>
  )
}

export interface TelaErroProps {
  message: string
  onRetry?: () => void
  retryLabel?: string
  fullScreen?: boolean
}

export function TelaErro({
  message,
  onRetry,
  retryLabel = 'Tentar novamente',
  fullScreen = false,
}: TelaErroProps) {
  const content = (
    <View style={estilos.blocoCentro}>
      <View style={[estilos.circuloIcone, estilos.circuloIconePerigoSuave]}>
        <MaterialDesignIcons
          name='alert-circle-outline'
          size={TamanhosIcone.extraGrande}
          color={Cores.perigo}
        />
      </View>
      <TituloSecao centered style={estilos.textoEspacado}>
        Algo não funcionou
      </TituloSecao>
      <Corpo tone='muted' centered style={estilos.textoEspacado}>
        {message}
      </Corpo>
      {onRetry && (
        <Botao
          label={retryLabel}
          icon='refresh'
          variant='secondary'
          fullWidth={false}
          onPress={onRetry}
          style={estilos.acao}
        />
      )}
    </View>
  )

  if (!fullScreen) return content
  return (
    <Tela centered scrollable={false}>
      {content}
    </Tela>
  )
}

export interface TelaVaziaProps {
  title: string
  message: string
  icon?: NomeIconeTipo
  actionLabel?: string
  onAction?: () => void
}

export function TelaVazia({ title, message, icon = 'inbox-outline', actionLabel, onAction }: TelaVaziaProps) {
  return (
    <View style={estilos.blocoCentro}>
      <View style={[estilos.circuloIcone, estilos.circuloIconePrimariaSuave]}>
        <MaterialDesignIcons name={icon} size={TamanhosIcone.extraGrande} color={Cores.primaria} />
      </View>
      <TituloSecao centered style={estilos.textoEspacado}>
        {title}
      </TituloSecao>
      <Corpo tone='muted' centered style={estilos.textoEspacado}>
        {message}
      </Corpo>
      {actionLabel && onAction && (
        <Botao
          label={actionLabel}
          variant='secondary'
          fullWidth={false}
          onPress={onAction}
          style={estilos.acao}
        />
      )}
    </View>
  )
}

const estilos = StyleSheet.create({
  blocoCentro: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Espacamentos.extraGrande1,
    paddingHorizontal: Espacamentos.medio2,
  },
  circuloIcone: {
    width: 72,
    height: 72,
    borderRadius: Raios.circulo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoEspacado: {
    marginTop: Espacamentos.medio1,
  },
  acao: {
    marginTop: Espacamentos.grande1,
  },
  circuloIconePrimariaSuave: {
    backgroundColor: Cores.primariaSuave,
  },
  circuloIconePerigoSuave: {
    backgroundColor: Cores.perigoSuave,
  },
})
