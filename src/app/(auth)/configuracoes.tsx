import { Linking, StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Tela } from '@/components/interface/Tela'
import { Cartao } from '@/components/interface/Cartao'
import { LinhaLista } from '@/components/interface/LinhaLista'
import { CabecalhoSecao } from '@/components/interface/CabecalhoSecao'
import { Corpo, Rotulo, Pequeno, Titulo } from '@/components/interface/Tipografia'
import { enderecoWeb } from '@/services/Firebase'
import { Espacamentos } from '@/constants/Medidas'
import { useAutenticacao } from '@/hooks/useAutenticacao'

// Versões dos documentos aceitos no cadastro (as mesmas do LearnDev Web e do firestore.rules)
const VERSAO_TERMOS = '2026-09'
const VERSAO_PRIVACIDADE = '2026-09'
const ULTIMA_ATUALIZACAO_LEGAL = '4 de setembro de 2026'

// Configurações do aplicativo: documentos legais publicados no LearnDev Web e tela Sobre

export default function Configuracoes() {
  const router = useRouter()
  const { usuarioContexto } = useAutenticacao()

  // Os documentos ficam publicados no LearnDev Web
  const abrirDocumento = (caminho: string) => {
    Linking.openURL(`${enderecoWeb}${caminho}`)
  }

  return (
    <Tela withBottomInset>
      <Rotulo tone='primary'>Aplicativo</Rotulo>
      <Titulo style={estilos.titulo}>Configurações</Titulo>

      <View style={estilos.secao}>
        <CabecalhoSecao title='Documentos' description={`Última atualização: ${ULTIMA_ATUALIZACAO_LEGAL}.`} />
        <LinhaLista
          label='Termos de Uso'
          value={VERSAO_TERMOS}
          icon='file-document-outline'
          onPress={() => abrirDocumento('/termos')}
        />
        <LinhaLista
          label='Política de Privacidade'
          value={VERSAO_PRIVACIDADE}
          icon='shield-lock-outline'
          onPress={() => abrirDocumento('/privacidade')}
        />
        {usuarioContexto?.termsVersion ? (
          <Cartao style={estilos.cartaoAceito}>
            <Pequeno tone='subtle'>Versões aceitas na sua conta</Pequeno>
            <Corpo>{`Termos ${usuarioContexto.termsVersion} · Privacidade ${usuarioContexto.privacyVersion ?? '—'}`}</Corpo>
          </Cartao>
        ) : null}
      </View>

      <View style={estilos.secao}>
        <CabecalhoSecao title='Sobre' />
        <LinhaLista
          label='Sobre o LearnDev'
          description='Objetivo, funcionalidades e integrantes do grupo'
          icon='information-outline'
          onPress={() => router.push('/sobre')}
        />
      </View>
    </Tela>
  )
}

const estilos = StyleSheet.create({
  titulo: {
    marginTop: Espacamentos.pequeno1,
  },
  secao: {
    marginTop: Espacamentos.grande2,
  },
  cartaoAceito: {
    marginTop: Espacamentos.pequeno2,
  },
})
