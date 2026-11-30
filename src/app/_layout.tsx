import { useEffect } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { Stack, useRouter, useSegments } from 'expo-router'
import { useFonts } from 'expo-font'
import * as SplashScreen from 'expo-splash-screen'
import { AutenticacaoProvider } from '@/context/AutenticacaoContexto'
import { useAutenticacao } from '@/hooks/useAutenticacao' // Hook consumido internamente
import { Cores } from '@/constants/Cores'

// Impede que a Splash Screen Nativa feche automaticamente
SplashScreen.preventAutoHideAsync()

// Telas de acesso: quem já entrou é levado para dentro do app
const telasAcesso = ['index', 'novoUsuario', 'recuperarSenha']

/*
  Componente interno:
    Verifica carregamento das Fontes
    Espera o Firebase confirmar a sessão salva
    Implementa proteção de rotas
*/

function Validacoes() {

  const { usuarioContexto, emailVerificado, carregando } = useAutenticacao()
  const segments = useSegments()
  const router = useRouter()

  const [fontesCarregadas] = useFonts({
    PoppinsRegular: require('@/assets/fonts/Poppins-Regular.ttf'),
    PoppinsMedium: require('@/assets/fonts/Poppins-Medium.ttf'),
    PoppinsBold: require('@/assets/fonts/Poppins-Bold.ttf'),
  })

  // Controla o fechamento da Splash Screen Nativa
  useEffect(() => {
    if (fontesCarregadas && !carregando) {
      SplashScreen.hideAsync()
    }
  }, [fontesCarregadas, carregando])


  // Lógica de proteção de rotas (executada após o carregamento das fontes e da sessão)
  useEffect(() => {
    if (!fontesCarregadas || carregando) return

    const grupoProtegido = segments[0] === '(auth)'
    const telaAtual = segments[segments.length - 1] ?? 'index'
    const telaAcesso = !grupoProtegido && telasAcesso.includes(segments[0] ?? 'index')

    if (!usuarioContexto) {
      // Usuário não logado tentando abrir uma tela protegida: volta para o login
      if (grupoProtegido || telaAtual === 'verificarEmail') router.replace('/')

    } else if (!emailVerificado) {
      // Logado, mas ainda sem confirmar o e-mail
      if (telaAtual !== 'verificarEmail') router.replace('/verificarEmail')

    } else if (!usuarioContexto.onboardingCompleted) {
      // E-mail confirmado, falta responder os primeiros passos
      if (telaAtual !== 'primeirosPassos') router.replace('/primeirosPassos')

    } else if (telaAcesso || telaAtual === 'verificarEmail') {
      // Já está logado: redireciona para tela Inicial
      router.replace('/inicio')
    }
  }, [usuarioContexto, emailVerificado, fontesCarregadas, carregando, segments])


  // Enquanto as fontes carregam ou o Firebase confere a sessão
  if (!fontesCarregadas || carregando) {
    return null
  }

  // Tudo pronto e validado
  return (
    <>
      <StatusBar style='dark' />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: Cores.superficie },
          headerTintColor: Cores.texto,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: Cores.fundo },
          headerBackTitle: 'Voltar',
        }}
      >
        <Stack.Screen name='index' options={{ headerShown: false }} />
        <Stack.Screen name='novoUsuario' options={{ title: 'Criar conta' }} />
        <Stack.Screen name='recuperarSenha' options={{ title: 'Recuperar senha' }} />
        <Stack.Screen name='verificarEmail' options={{ title: 'Confirmar e-mail', headerBackVisible: false }} />
        <Stack.Screen name='sobre' options={{ title: 'Sobre o LearnDev' }} />
        <Stack.Screen name='(auth)' options={{ headerShown: false }} />
        <Stack.Screen name='+not-found' options={{ title: 'Tela não encontrada' }} />
      </Stack>
    </>
  )
}


export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AutenticacaoProvider>
        <Validacoes />
      </AutenticacaoProvider>
    </SafeAreaProvider>
  )
}
