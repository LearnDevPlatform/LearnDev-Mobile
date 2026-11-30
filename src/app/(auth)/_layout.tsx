import { Tabs, router } from 'expo-router'
import { Pressable, StyleSheet } from 'react-native'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'
import { Fontes } from '@/constants/Fontes'
import { useNotificacoesNaoLidas } from '@/hooks/useNotificacoesNaoLidas'

/*
  Grupo de telas protegidas (só para usuários logados).
  A proteção fica no _layout raiz (useSegments).
  As cinco primeiras telas aparecem na barra de abas; as outras ficam escondidas (href: null)
  e são abertas pelos botões das telas.
*/

// Botão de voltar das telas que não aparecem na barra de abas
function BotaoVoltar() {

  const voltar = () => {
    if (router.canGoBack()) {
      router.back()
    } else {
      router.replace('/inicio')
    }
  }

  return (
    <Pressable style={estilos.botaoVoltar} onPress={voltar} hitSlop={8}>
      <MaterialDesignIcons name='arrow-left' size={Fontes.extraGrande1} color={Cores.texto} />
    </Pressable>
  )
}

export default function TabsLayout() {

  // Quantidade de notificações não lidas (aparece na aba Perfil)
  const naoLidas = useNotificacoesNaoLidas()

  // Opções das telas escondidas: sem botão na barra e com o botão de voltar
  const telaEscondida = (titulo: string) => ({
    href: null,
    title: titulo,
    headerLeft: () => <BotaoVoltar />,
  })

  return (
    <Tabs
      backBehavior='history'
      screenOptions={{
        headerStyle: { backgroundColor: Cores.superficie },
        headerTintColor: Cores.texto,
        headerShadowVisible: false,
        tabBarActiveTintColor: Cores.primaria,
        tabBarInactiveTintColor: Cores.textoDiscreto,
        tabBarStyle: {
          backgroundColor: Cores.superficie,
          borderTopColor: Cores.borda,
        },
        tabBarLabelStyle: {
          fontFamily: Fontes.media,
          fontSize: Fontes.pequeno1,
        },
        sceneStyle: { backgroundColor: Cores.fundo },
      }}
    >
      <Tabs.Screen
        name='inicio'
        options={{
          title: 'Início',
          tabBarIcon: ({ color }) => (
            <MaterialDesignIcons name='home-variant-outline' size={Fontes.extraGrande1} color={color} />
          )
        }}
      />

      <Tabs.Screen
        name='trilhas'
        options={{
          title: 'Trilhas',
          tabBarIcon: ({ color }) => (
            <MaterialDesignIcons name='map-marker-path' size={Fontes.extraGrande1} color={color} />
          )
        }}
      />

      <Tabs.Screen
        name='comunidade'
        options={{
          title: 'Comunidade',
          tabBarIcon: ({ color }) => (
            <MaterialDesignIcons name='account-group-outline' size={Fontes.extraGrande1} color={color} />
          )
        }}
      />

      <Tabs.Screen
        name='progresso'
        options={{
          title: 'Progresso',
          tabBarIcon: ({ color }) => (
            <MaterialDesignIcons name='chart-line' size={Fontes.extraGrande1} color={color} />
          )
        }}
      />

      <Tabs.Screen
        name='perfil'
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color }) => (
            <MaterialDesignIcons name='account-circle-outline' size={Fontes.extraGrande1} color={color} />
          ),
          tabBarBadge: naoLidas > 0 ? (naoLidas > 9 ? '9+' : naoLidas) : undefined,
          tabBarBadgeStyle: { backgroundColor: Cores.primaria, color: Cores.sobrePrimaria },
        }}
      />

      {/* Telas que não aparecem na barra de abas */}

      {/* Primeiros passos: sem cabeçalho e sem barra, até o usuário responder */}
      <Tabs.Screen
        name='primeirosPassos'
        options={{ href: null, headerShown: false, tabBarStyle: { display: 'none' } }}
      />

      {/* O getId faz a tela abrir do zero quando muda o parâmetro (ex.: de uma aula para outra) */}
      <Tabs.Screen name='trilha/[slug]' getId={({ params }) => params?.slug} options={telaEscondida('Trilha')} />
      <Tabs.Screen name='curso/[slug]' getId={({ params }) => params?.slug} options={telaEscondida('Curso')} />
      <Tabs.Screen name='aula/[lessonId]' getId={({ params }) => params?.lessonId} options={telaEscondida('Aula')} />
      <Tabs.Screen name='atividade/[activityId]' getId={({ params }) => params?.activityId} options={telaEscondida('Atividade')} />
      <Tabs.Screen name='pratica/[exerciseId]' getId={({ params }) => params?.exerciseId} options={telaEscondida('Prática')} />
      <Tabs.Screen name='publicacao/nova' options={telaEscondida('Nova publicação')} />
      <Tabs.Screen name='publicacao/[postId]' getId={({ params }) => params?.postId} options={telaEscondida('Publicação')} />
      <Tabs.Screen name='usuario/[username]' getId={({ params }) => params?.username} options={telaEscondida('Perfil')} />
      <Tabs.Screen name='editarPerfil' options={telaEscondida('Editar perfil')} />
      <Tabs.Screen name='revisao' options={telaEscondida('Conceitos para revisar')} />
      <Tabs.Screen name='moderacao' options={telaEscondida('Moderação')} />
      <Tabs.Screen name='configuracoes' options={telaEscondida('Configurações')} />
      <Tabs.Screen name='notificacoes' options={telaEscondida('Notificações')} />
      <Tabs.Screen name='buscarUsuarios' options={telaEscondida('Pessoas')} />
    </Tabs>
  )
}

const estilos = StyleSheet.create({
  botaoVoltar: {
    paddingHorizontal: 16,
  },
})
