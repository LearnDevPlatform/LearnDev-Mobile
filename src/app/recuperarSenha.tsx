import { useState } from 'react'
import { router } from 'expo-router'
import { Text, StyleSheet, View, TextInput, Pressable, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'
import { Fontes } from '@/constants/Fontes'
import { useAutenticacao } from '@/hooks/useAutenticacao'

export default function RecuperarSenha() {

    const [email, setEmail] = useState('')
    const [carregando, setCarregando] = useState(false)

    const { recuperarSenha } = useAutenticacao()

    const enviar = async () => {

        if (!email.includes('@')) {
            Alert.alert('Recuperar senha', 'Por favor, informe um e-mail válido.')
            return
        }

        setCarregando(true)

        let retorno = await recuperarSenha(email.trim())

        setCarregando(false)

        if (retorno == 'sucesso') {
            Alert.alert(
                'Recuperar senha',
                'Se houver uma conta associada a este e-mail, você receberá as instruções para redefinir a senha.',
                [{ text: 'Ok', onPress: () => router.back() }]
            )
        } else {
            Alert.alert('Recuperar senha', retorno)
        }
    }

    return (
        <SafeAreaView style={estilos.conteiner} edges={['bottom']}>
            <StatusBar style='dark' />

            <View style={estilos.conteinerTela}>

                <Text style={estilos.titulo}>Redefina sua senha</Text>
                <Text style={estilos.texto}>Informe seu e-mail e enviaremos as instruções para recuperar o acesso.</Text>

                <TextInput
                    style={estilos.campo}
                    placeholder='E-mail'
                    placeholderTextColor={Cores.textoDiscreto}
                    value={email}
                    onChangeText={(valor) => setEmail(valor)}
                    keyboardType='email-address'
                    autoCapitalize='none'
                />

                <Pressable
                    style={estilos.botao}
                    android_ripple={{ color: Cores.primariaForte }}
                    onPress={enviar}
                    disabled={carregando}
                >
                    <Text style={estilos.rotulo}>{carregando ? 'Enviando...' : 'Enviar instruções'}</Text>
                    <MaterialDesignIcons name='send-outline' size={Fontes.grande2} color={Cores.sobrePrimaria} />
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
    },
    titulo: {
        color: Cores.texto,
        fontFamily: Fontes.negrito,
        fontSize: Fontes.extraGrande1,
    },
    texto: {
        color: Cores.textoSuave,
        fontFamily: Fontes.regular,
        fontSize: Fontes.medio1,
        textAlign: 'center',
        width: 300,
        marginVertical: 15,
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
})
