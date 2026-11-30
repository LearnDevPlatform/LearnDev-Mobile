import { useState } from 'react'
import { router } from 'expo-router'
import { Text, StyleSheet, TextInput, Pressable, Image, Alert, View, ScrollView } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'
import { Fontes } from '@/constants/Fontes'
import { useAutenticacao } from '@/hooks/useAutenticacao'

export default function Login() {

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [senhaVisivel, setSenhaVisivel] = useState(false)
  const [carregando, setCarregando] = useState(false)

  const { validarUsuario } = useAutenticacao()

  const verificarUsuario = async () => {

    if (!email.trim() || !senha) {
      Alert.alert(
        'Campos obrigatórios',
        'Por favor, informe um e-mail e senha.'
      )
      return
    }

    setCarregando(true)

    // Valida o usuário no Authentication
    let retorno = await validarUsuario(email.trim(), senha)

    setCarregando(false)

    // Em caso de sucesso, o contexto recebe o usuário e o _layout raiz faz o redirecionamento
    if (retorno != 'sucesso') {
      Alert.alert(
        'Falha de autenticação',
        retorno,
        [{ text: 'OK' }],
        { cancelable: false } // Impede fechar tocando fora (Apenas Android)
      )
    }
  }

  const abrirNovoUsuario = () => {
    router.push('/novoUsuario')
  }

  const abrirRecuperarSenha = () => {
    router.push('/recuperarSenha')
  }

  const abrirSobre = () => {
    router.push('/sobre')
  }

  return (
    <SafeAreaView style={estilos.conteiner}>
      <StatusBar style='dark' />

      <ScrollView contentContainerStyle={estilos.conteinerTela} keyboardShouldPersistTaps='handled'>

        <Image
          style={estilos.logo}
          source={require('@/assets/images/icon.png')}
        />

        <Text style={estilos.titulo}>LearnDev</Text>
        <Text style={estilos.subTitulo}>Use a mesma conta do LearnDev Web.</Text>

        <TextInput
          style={estilos.campo}
          placeholder='E-mail'
          placeholderTextColor={Cores.textoDiscreto}
          value={email}
          onChangeText={(valor) => setEmail(valor)}
          keyboardType='email-address'
          autoCapitalize='none'
        />

        <View style={estilos.campoSenha}>
          <TextInput
            style={estilos.campoTextoSenha}
            placeholder='Senha'
            placeholderTextColor={Cores.textoDiscreto}
            value={senha}
            onChangeText={(valor) => setSenha(valor)}
            secureTextEntry={!senhaVisivel}
            autoCapitalize='none'
          />
          <Pressable onPress={() => setSenhaVisivel(!senhaVisivel)} hitSlop={8}>
            <MaterialDesignIcons name={senhaVisivel ? 'eye-off-outline' : 'eye-outline'} size={22} color={Cores.textoSuave} />
          </Pressable>
        </View>

        <Pressable style={estilos.linkSenha} onPress={abrirRecuperarSenha}>
          <Text style={estilos.textoLink}>Esqueci minha senha</Text>
        </Pressable>

        <Pressable
          style={estilos.botao}
          android_ripple={{ color: Cores.primariaForte }}
          onPress={verificarUsuario}
          disabled={carregando}
        >
          <Text style={estilos.rotulo}>{carregando ? 'Entrando...' : 'Entrar'}</Text>
          <MaterialDesignIcons name='login-variant' size={Fontes.extraGrande1} color={Cores.sobrePrimaria} />
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            estilos.botaoNovoUsuario,
            ({ opacity: pressed ? 0.5 : 1 })
          ]}
          onPress={abrirNovoUsuario}
        >
          <MaterialDesignIcons name='account-plus-outline' size={Fontes.extraGrande1} color={Cores.primaria} />
          <Text style={estilos.textoLink}>Criar conta</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            estilos.botaoSobre,
            ({ opacity: pressed ? 0.5 : 1 })
          ]}
          onPress={abrirSobre}
        >
          <MaterialDesignIcons name='information-outline' size={Fontes.grande2} color={Cores.textoSuave} />
          <Text style={estilos.textoSobre}>Sobre o LearnDev</Text>
        </Pressable>

      </ScrollView>
    </SafeAreaView>
  )
}

const estilos = StyleSheet.create({
  conteiner: {
    flex: 1,
    backgroundColor: Cores.fundo,
  },
  conteinerTela: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 30,
  },
  logo: {
    height: 110,
    width: 110,
    borderRadius: 24,
  },
  titulo: {
    fontFamily: Fontes.negrito,
    fontSize: Fontes.extraGrande2,
    color: Cores.texto,
    marginTop: 15,
  },
  subTitulo: {
    fontFamily: Fontes.regular,
    fontSize: Fontes.pequeno2,
    color: Cores.textoSuave,
    marginBottom: 20,
  },
  campo: {
    backgroundColor: Cores.superficie,
    borderColor: Cores.borda,
    borderWidth: 1,
    color: Cores.texto,
    fontFamily: Fontes.regular,
    fontSize: Fontes.medio2,
    height: 52,
    width: 300,
    marginVertical: 5,
    paddingHorizontal: 15,
    borderRadius: 12,
  },
  campoSenha: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Cores.superficie,
    borderColor: Cores.borda,
    borderWidth: 1,
    height: 52,
    width: 300,
    marginVertical: 5,
    paddingHorizontal: 15,
    borderRadius: 12,
  },
  campoTextoSenha: {
    flex: 1,
    color: Cores.texto,
    fontFamily: Fontes.regular,
    fontSize: Fontes.medio2,
  },
  linkSenha: {
    alignSelf: 'flex-end',
    marginEnd: 45,
    paddingVertical: 8,
  },
  textoLink: {
    color: Cores.primaria,
    fontFamily: Fontes.media,
    fontSize: Fontes.pequeno2,
  },
  botao: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Cores.primaria,
    height: 52,
    width: 300,
    borderRadius: 12,
    marginVertical: 10,
  },
  rotulo: {
    color: Cores.sobrePrimaria,
    fontFamily: Fontes.media,
    fontSize: Fontes.medio2,
    marginEnd: 10,
  },
  botaoNovoUsuario: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
  },
  botaoSobre: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 20,
    padding: 10,
  },
  textoSobre: {
    color: Cores.textoSuave,
    fontFamily: Fontes.media,
    fontSize: Fontes.pequeno2,
  },
})
