import { useState } from 'react'
import { router } from 'expo-router'
import { Text, StyleSheet, View, TextInput, Pressable, Alert, ScrollView, Linking } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { UsuarioTipo } from '@/types/Usuario'
import { Cores } from '@/constants/Cores'
import { Fontes } from '@/constants/Fontes'
import { enderecoWeb } from '@/services/Firebase'
import { useAutenticacao } from '@/hooks/useAutenticacao'
import { useUsuario } from '@/hooks/useUsuario'

export default function NovoUsuario() {

    const [nome, setNome] = useState('')
    const [username, setUsername] = useState('')
    const [email, setEmail] = useState('')
    const [senha, setSenha] = useState('')
    const [confirmacaoSenha, setConfirmacaoSenha] = useState('')
    const [aceiteTermos, setAceiteTermos] = useState(false)
    const [carregando, setCarregando] = useState(false)

    // Cria os objetos de autenticação e de usuário
    const autenticacao = useAutenticacao()
    const { criarUsuario, verificarDisponibilidadeUsername } = useUsuario()

    // Confere os campos antes de enviar (retorna a mensagem do primeiro erro encontrado)
    const validarCampos = (): string => {
        if (nome.trim().length < 2) return 'Informe um nome com pelo menos 2 caracteres.'
        if (!/^[a-z0-9_]{3,20}$/.test(username.trim().toLowerCase())) return 'O nome de usuário deve ter de 3 a 20 caracteres: letras, números ou underscore.'
        if (!email.includes('@')) return 'Informe um e-mail válido.'
        if (senha.length < 6) return 'A senha precisa ter pelo menos 6 caracteres.'
        if (senha !== confirmacaoSenha) return 'As senhas não coincidem.'
        if (!aceiteTermos) return 'Você precisa aceitar os Termos de Uso e a Política de Privacidade.'
        return ''
    }

    const salvar = async () => {

        const erro = validarCampos()

        if (erro) {
            Alert.alert('Erro no Cadastro', erro)
            return
        }

        setCarregando(true)

        try {
            const usernameNormalizado = username.trim().toLowerCase()

            // Confere se o nome de usuário ainda está livre
            const disponivel = await verificarDisponibilidadeUsername(usernameNormalizado)

            if (!disponivel) {
                Alert.alert('Novo usuário', 'Esse nome de usuário já está em uso. Escolha outro.')
                return
            }

            // Cria a autenticação do usuário (Authentication)
            let retorno = await autenticacao.criarAutenticacaoUsuario(nome.trim(), email.trim(), senha)

            if (retorno != 'sucesso') {
                Alert.alert('Novo usuário', retorno, [{ text: 'OK' }], { cancelable: false })
                return
            }

            const usuarioFirebase = autenticacao.usuarioAutenticado()

            if (!usuarioFirebase) {
                Alert.alert('Novo usuário', 'Não foi possível identificar a conta criada.')
                return
            }

            const usuario: UsuarioTipo = {
                id: usuarioFirebase.uid,
                displayName: nome.trim(),
                username: usernameNormalizado
            }

            // Grava o usuário no Firestore
            let retornoUsuario = await criarUsuario(usuario)

            if (retornoUsuario == 'sucesso') {
                // Envia o e-mail de confirmação (se falhar, a próxima tela permite reenviar)
                await autenticacao.enviarEmailVerificacao()
                await autenticacao.atualizarContexto()
                router.replace('/verificarEmail')
            } else {
                // Sem os dados no Firestore a conta não funciona, então a autenticação criada é desfeita
                await autenticacao.excluirAutenticacaoUsuario()
                Alert.alert('Novo usuário', `Falha ao salvar dados do perfil: ${retornoUsuario}`)
            }
        } finally {
            setCarregando(false)
        }
    }

    const cancelar = () => {
        router.back()
    }

    // Os termos e a política ficam publicados no LearnDev Web
    const abrirDocumento = (caminho: string) => {
        Linking.openURL(`${enderecoWeb}${caminho}`)
    }

    return (
        <SafeAreaView style={estilos.conteiner} edges={['bottom']}>
            <StatusBar style='dark' />

            <ScrollView contentContainerStyle={estilos.conteinerTela} keyboardShouldPersistTaps='handled'>

                <Text style={estilos.titulo}>Novo usuário</Text>

                <TextInput
                    style={estilos.campo}
                    placeholder='Nome completo'
                    placeholderTextColor={Cores.textoDiscreto}
                    value={nome}
                    onChangeText={(valor) => setNome(valor)}
                />

                <TextInput
                    style={estilos.campo}
                    placeholder='Nome de usuário (ex.: exemplo_dev)'
                    placeholderTextColor={Cores.textoDiscreto}
                    value={username}
                    onChangeText={(valor) => setUsername(valor)}
                    autoCapitalize='none'
                />

                <TextInput
                    style={estilos.campo}
                    placeholder='E-mail'
                    placeholderTextColor={Cores.textoDiscreto}
                    value={email}
                    onChangeText={(valor) => setEmail(valor)}
                    keyboardType='email-address'
                    autoCapitalize='none'
                />

                <TextInput
                    style={estilos.campo}
                    placeholder='Senha'
                    placeholderTextColor={Cores.textoDiscreto}
                    value={senha}
                    onChangeText={(valor) => setSenha(valor)}
                    secureTextEntry
                />

                <TextInput
                    style={estilos.campo}
                    placeholder='Confirmar senha'
                    placeholderTextColor={Cores.textoDiscreto}
                    value={confirmacaoSenha}
                    onChangeText={(valor) => setConfirmacaoSenha(valor)}
                    secureTextEntry
                />

                <Pressable style={estilos.aceite} onPress={() => setAceiteTermos(!aceiteTermos)}>
                    <MaterialDesignIcons
                        name={aceiteTermos ? 'checkbox-marked' : 'checkbox-blank-outline'}
                        size={Fontes.extraGrande1}
                        color={Cores.primaria}
                    />
                    <Text style={estilos.textoAceite}>
                        Li e aceito os{' '}
                        <Text style={estilos.link} onPress={() => abrirDocumento('/termos')}>Termos de Uso</Text>
                        {' '}e a{' '}
                        <Text style={estilos.link} onPress={() => abrirDocumento('/privacidade')}>Política de Privacidade</Text>.
                    </Text>
                </Pressable>

                <Pressable
                    style={estilos.botao}
                    android_ripple={{ color: Cores.primariaForte }}
                    onPress={salvar}
                    disabled={carregando}
                >
                    <Text style={estilos.rotulo}>{carregando ? 'Salvando...' : 'Salvar'}</Text>
                    <MaterialDesignIcons name='database-plus' size={Fontes.extraGrande1} color={Cores.sobrePrimaria} />
                </Pressable>

                <Pressable
                    style={estilos.botaoCancelar}
                    android_ripple={{ color: Cores.borda }}
                    onPress={cancelar}
                >
                    <Text style={estilos.rotuloCancelar}>Cancelar</Text>
                    <MaterialDesignIcons name='cancel' size={Fontes.extraGrande1} color={Cores.textoSuave} />
                </Pressable>

            </ScrollView>
        </SafeAreaView>
    )
}

const estilos = StyleSheet.create({
    conteiner: {
        flex: 1,
        backgroundColor: Cores.fundo
    },
    conteinerTela: {
        flexGrow: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 20,
    },
    titulo: {
        color: Cores.texto,
        fontFamily: Fontes.negrito,
        fontSize: Fontes.extraGrande1,
        marginVertical: 20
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
    aceite: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        width: 300,
        marginVertical: 10,
    },
    textoAceite: {
        flex: 1,
        color: Cores.textoSuave,
        fontFamily: Fontes.regular,
        fontSize: Fontes.pequeno2,
    },
    link: {
        color: Cores.primaria,
        fontFamily: Fontes.media,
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
    botaoCancelar: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        borderColor: Cores.borda,
        borderWidth: 1,
        height: 52,
        width: 300,
        borderRadius: 12,
    },
    rotuloCancelar: {
        color: Cores.textoSuave,
        fontFamily: Fontes.media,
        fontSize: Fontes.medio2,
        marginEnd: 10,
    },
})
