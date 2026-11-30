import { useEffect, useState } from 'react'
import { router } from 'expo-router'
import { Text, StyleSheet, View, Pressable, Alert, AppState } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'
import { Fontes } from '@/constants/Fontes'
import { useAutenticacao } from '@/hooks/useAutenticacao'
import { useUsuario } from '@/hooks/useUsuario'

export default function VerificarEmail() {

    const [verificando, setVerificando] = useState(false)
    const [reenviando, setReenviando] = useState(false)

    const { usuarioAutenticado, atualizarContexto, enviarEmailVerificacao, deslogar, deslogarContexto } = useAutenticacao()
    const { sincronizarEmailVerificado } = useUsuario()

    const email = usuarioAutenticado()?.email ?? ''

    // Confere no Firebase se o e-mail já foi confirmado
    const conferirVerificacao = async (avisar: boolean) => {
        setVerificando(true)
        try {
            await atualizarContexto()
            const usuarioAtual = usuarioAutenticado()

            if (usuarioAtual?.emailVerified) {
                await sincronizarEmailVerificado(usuarioAtual.uid)
                // O _layout raiz leva para os primeiros passos ou para a tela inicial
                router.replace('/')
            } else if (avisar) {
                Alert.alert('Confirmação de e-mail', 'Seu e-mail ainda não foi confirmado. Depois de confirmar, use este botão novamente.')
            }
        } finally {
            setVerificando(false)
        }
    }

    // Quando o usuário volta para o app (depois de abrir o link do e-mail), confere de novo
    useEffect(() => {
        const assinatura = AppState.addEventListener('change', (estado) => {
            if (estado === 'active') conferirVerificacao(false)
        })
        return () => assinatura.remove()
    }, [])

    const reenviarEmail = async () => {
        setReenviando(true)

        let retorno = await enviarEmailVerificacao()

        setReenviando(false)

        if (retorno == 'sucesso') {
            Alert.alert('Confirmação de e-mail', 'Novo e-mail de confirmação enviado. Confira também a pasta de spam.')
        } else {
            Alert.alert('Confirmação de e-mail', retorno)
        }
    }

    const sair = async () => {
        await deslogar()
        await deslogarContexto()
        router.replace('/')
    }

    return (
        <SafeAreaView style={estilos.conteiner} edges={['bottom']}>
            <StatusBar style='dark' />

            <View style={estilos.conteinerTela}>

                <MaterialDesignIcons name='email-check-outline' size={64} color={Cores.primaria} />

                <Text style={estilos.titulo}>Confirme seu e-mail</Text>

                <Text style={estilos.texto}>
                    Enviamos uma mensagem de confirmação para{'\n'}
                    <Text style={estilos.email}>{email}</Text>
                </Text>

                <Text style={estilos.textoDica}>Abra o link do e-mail e depois volte para o app.</Text>

                <Pressable
                    style={estilos.botao}
                    android_ripple={{ color: Cores.primariaForte }}
                    onPress={() => conferirVerificacao(true)}
                    disabled={verificando}
                >
                    <Text style={estilos.rotulo}>{verificando ? 'Verificando...' : 'Já confirmei meu e-mail'}</Text>
                    <MaterialDesignIcons name='refresh' size={Fontes.grande2} color={Cores.sobrePrimaria} />
                </Pressable>

                <Pressable
                    style={estilos.botaoSecundario}
                    android_ripple={{ color: Cores.borda }}
                    onPress={reenviarEmail}
                    disabled={reenviando}
                >
                    <Text style={estilos.rotuloSecundario}>{reenviando ? 'Reenviando...' : 'Reenviar e-mail'}</Text>
                    <MaterialDesignIcons name='send-outline' size={Fontes.grande2} color={Cores.texto} />
                </Pressable>

                <Pressable style={estilos.botaoSair} onPress={sair}>
                    <MaterialDesignIcons name='logout' size={Fontes.grande1} color={Cores.textoSuave} />
                    <Text style={estilos.textoSair}>Sair</Text>
                </Pressable>

            </View>
        </SafeAreaView>
    )
}

const estilos = StyleSheet.create({
    conteiner: {
        flex: 1,
        backgroundColor: Cores.fundo
    },
    conteinerTela: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 30,
    },
    titulo: {
        color: Cores.texto,
        fontFamily: Fontes.negrito,
        fontSize: Fontes.extraGrande1,
        marginTop: 15,
    },
    texto: {
        color: Cores.textoSuave,
        fontFamily: Fontes.regular,
        fontSize: Fontes.medio1,
        textAlign: 'center',
        marginTop: 10,
    },
    email: {
        color: Cores.texto,
        fontFamily: Fontes.media,
    },
    textoDica: {
        color: Cores.textoDiscreto,
        fontFamily: Fontes.regular,
        fontSize: Fontes.pequeno2,
        textAlign: 'center',
        marginTop: 10,
        marginBottom: 20,
    },
    botao: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Cores.primaria,
        height: 52,
        width: 300,
        borderRadius: 12,
        marginVertical: 5,
    },
    rotulo: {
        color: Cores.sobrePrimaria,
        fontFamily: Fontes.media,
        fontSize: Fontes.medio2,
        marginEnd: 10,
    },
    botaoSecundario: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        borderColor: Cores.borda,
        borderWidth: 1,
        height: 52,
        width: 300,
        borderRadius: 12,
        marginVertical: 5,
    },
    rotuloSecundario: {
        color: Cores.texto,
        fontFamily: Fontes.media,
        fontSize: Fontes.medio2,
        marginEnd: 10,
    },
    botaoSair: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: 20,
        padding: 10,
    },
    textoSair: {
        color: Cores.textoSuave,
        fontFamily: Fontes.media,
        fontSize: Fontes.pequeno2,
    },
})
