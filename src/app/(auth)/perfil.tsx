import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Tela } from '@/components/interface/Tela'
import { Avatar } from '@/components/interface/Avatar'
import { Selo } from '@/components/interface/Selo'
import { PainelInferior } from '@/components/interface/PainelInferior'
import { Botao } from '@/components/interface/Botao'
import { Cartao } from '@/components/interface/Cartao'
import { LinhaLista } from '@/components/interface/LinhaLista'
import { Aviso } from '@/components/interface/Aviso'
import { CabecalhoSecao } from '@/components/interface/CabecalhoSecao'
import { Corpo, CorpoForte, Rotulo, Pequeno, Titulo } from '@/components/interface/Tipografia'
import { ROTULOS_EXPERIENCIA, ROTULOS_OBJETIVO } from '@/constants/Rotulos'
import { Espacamentos } from '@/constants/Medidas'
import { useAutenticacao } from '@/hooks/useAutenticacao'
import { useNotificacoesNaoLidas } from '@/hooks/useNotificacoesNaoLidas'

/*
  Perfil do usuário e menu do aplicativo.

  Os dados vêm do documento users/{uid} já carregado pelo contexto de sessão,
  portanto a tela abre sem nova leitura. O perfil público (profiles/{username})
  é acessível pelo atalho "Ver meu perfil público", que é o que outras pessoas
  veem na comunidade.
*/
export default function Perfil() {
  const router = useRouter()
  const { usuarioContexto, deslogar, usuarioAutenticado } = useAutenticacao()
  // Moderadores e administradores podem acessar a moderação
  const podeModerar = usuarioContexto?.role === 'moderator' || usuarioContexto?.role === 'admin'
  const unreadCount = useNotificacoesNaoLidas()

  const [isConfirmingLogout, setIsConfirmingLogout] = useState<boolean>(false)
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  async function handleLogout(): Promise<void> {
    if (isLoggingOut) return
    setError('')
    setIsLoggingOut(true)
    try {
      await deslogar()
      // O layout público assume a navegação assim que a sessão é encerrada.
      router.replace('/')
    } catch (logoutError: unknown) {
      setError(
        logoutError instanceof Error ? logoutError.message : 'Não foi possível encerrar a sessão agora.'
      )
      setIsLoggingOut(false)
    }
  }


  return (
    <Tela>
      <Rotulo tone='primary'>Sua conta</Rotulo>
      <Titulo style={estilos.titulo}>Perfil</Titulo>

      {error !== '' && <Aviso tone='error' message={error} />}

      <Cartao style={estilos.cartaoPerfil}>
        <View style={estilos.linhaPerfil}>
          <Avatar
            size={64}
            photoURL={usuarioContexto?.photoURL}
            displayName={usuarioContexto?.displayName}
            username={usuarioContexto?.username}
          />
          <View style={estilos.textoPerfil}>
            <CorpoForte numberOfLines={2}>
              {usuarioContexto?.displayName ?? 'Estudante do LearnDev'}
            </CorpoForte>
            {usuarioContexto?.username ? (
              <Pequeno tone='muted'>{`@${usuarioContexto.username}`}</Pequeno>
            ) : null}
            <Pequeno tone='subtle' numberOfLines={1}>
              {usuarioAutenticado()?.email ?? ''}
            </Pequeno>
          </View>
        </View>

        {usuarioContexto?.bio ? (
          <Corpo tone='muted' style={estilos.bio}>
            {usuarioContexto.bio}
          </Corpo>
        ) : null}

        <View style={estilos.selos}>
          {usuarioContexto?.role === 'admin' ? (
            <Selo label='Administração' tone='accent' icon='shield-crown-outline' />
          ) : null}
          {usuarioContexto?.role === 'moderator' ? (
            <Selo label='Moderação' tone='primary' icon='shield-check-outline' />
          ) : null}
          {usuarioContexto?.emailVerified ? (
            <Selo label='E-mail confirmado' tone='success' icon='check-decagram-outline' />
          ) : null}
        </View>

        <Botao
          label='Editar perfil'
          icon='account-edit-outline'
          variant='secondary'
          onPress={() => router.push('/editarPerfil')}
          style={estilos.botaoEditar}
        />
      </Cartao>

      {(usuarioContexto?.experienceLevel || usuarioContexto?.learningGoal) && (
        <View style={estilos.secao}>
          <CabecalhoSecao eyebrow='Seu início' title='Como você começou' />
          <Cartao>
            {usuarioContexto.experienceLevel ? (
              <View style={estilos.linhaResposta}>
                <Pequeno tone='subtle'>Experiência</Pequeno>
                <Corpo>{ROTULOS_EXPERIENCIA[usuarioContexto.experienceLevel]}</Corpo>
              </View>
            ) : null}
            {usuarioContexto.learningGoal ? (
              <View style={estilos.linhaResposta}>
                <Pequeno tone='subtle'>Objetivo</Pequeno>
                <Corpo>{ROTULOS_OBJETIVO[usuarioContexto.learningGoal]}</Corpo>
              </View>
            ) : null}
          </Cartao>
        </View>
      )}

      <View style={estilos.secao}>
        <CabecalhoSecao eyebrow='Comunidade' title='Pessoas e interações' />
        <LinhaLista
          label='Notificações'
          description='Seguidores, respostas e reações às suas publicações'
          icon='bell-outline'
          {...(unreadCount > 0 ? { value: `${unreadCount} ${unreadCount === 1 ? 'nova' : 'novas'}` } : {})}
          onPress={() => router.push('/notificacoes')}
        />
        <LinhaLista
          label='Encontrar pessoas'
          description='Busque estudantes pelo username'
          icon='account-search-outline'
          onPress={() => router.push('/buscarUsuarios')}
        />
      </View>

      <View style={estilos.secao}>
        <CabecalhoSecao eyebrow='Atalhos' title='Seu aprendizado' />
        <LinhaLista
          label='Conceitos para revisar'
          description='O que apareceu com erro nas últimas atividades'
          icon='refresh-circle'
          onPress={() => router.push('/revisao')}
        />
        <LinhaLista
          label='Meu progresso'
          description='Percentual por curso e histórico de estudo'
          icon='chart-line'
          onPress={() => router.push('/progresso')}
        />
        {usuarioContexto?.username ? (
          <LinhaLista
            label='Ver meu perfil público'
            description='Como outras pessoas veem você na comunidade'
            icon='account-eye-outline'
            onPress={() => router.push({ pathname: '/usuario/[username]', params: { username: usuarioContexto.username ?? '' } })}
          />
        ) : null}
        {podeModerar && (
          <LinhaLista
            label='Painel de moderação'
            description='Denúncias abertas da comunidade'
            icon='shield-check-outline'
            onPress={() => router.push('/moderacao')}
          />
        )}
      </View>

      <View style={estilos.secao}>
        <CabecalhoSecao eyebrow='Aplicativo' title='Preferências' />
        <LinhaLista
          label='Configurações'
          description='Termos de Uso e Política de Privacidade'
          icon='cog-outline'
          onPress={() => router.push('/configuracoes')}
        />
        <LinhaLista
          label='Sobre o LearnDev'
          description='Objetivo, funcionalidades e integrantes'
          icon='information-outline'
          onPress={() => router.push('/sobre')}
        />
        <LinhaLista
          label='Sair da conta'
          icon='logout-variant'
          destructive
          hideChevron
          onPress={() => setIsConfirmingLogout(true)}
        />
      </View>

      <Pequeno tone='subtle' centered style={estilos.observacao}>
        LearnDev Mobile · mesma conta e mesmos dados do LearnDev Web
      </Pequeno>

      <PainelInferior
        visible={isConfirmingLogout}
        onClose={() => setIsConfirmingLogout(false)}
        title='Sair da conta'
        description='Você voltará para a tela de entrada. Seu progresso fica salvo no Firebase.'
      >
        <Botao
          label='Sair'
          variant='danger'
          icon='logout-variant'
          onPress={() => void handleLogout()}
          isLoading={isLoggingOut}
        />
        <Botao
          label='Continuar conectado'
          variant='ghost'
          onPress={() => setIsConfirmingLogout(false)}
          style={estilos.botaoManter}
        />
      </PainelInferior>
    </Tela>
  )
}

const estilos = StyleSheet.create({
  titulo: {
    marginTop: Espacamentos.pequeno1,
    marginBottom: Espacamentos.medio2,
  },
  cartaoPerfil: {
    paddingVertical: Espacamentos.grande1,
  },
  linhaPerfil: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.medio2,
  },
  textoPerfil: {
    flex: 1,
  },
  bio: {
    marginTop: Espacamentos.medio2,
  },
  selos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Espacamentos.pequeno1,
    marginTop: Espacamentos.medio2,
  },
  botaoEditar: {
    marginTop: Espacamentos.medio2,
  },
  secao: {
    marginTop: Espacamentos.grande2,
  },
  linhaResposta: {
    marginBottom: Espacamentos.medio1,
  },
  observacao: {
    marginTop: Espacamentos.grande2,
  },
  botaoManter: {
    marginTop: Espacamentos.pequeno2,
  },
})
