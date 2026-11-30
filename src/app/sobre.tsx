import { Text, StyleSheet, View, Image, ScrollView } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'
import { Fontes } from '@/constants/Fontes'
import { NomeIconeTipo } from '@/types/Comum'

// Integrantes do grupo (foto e nome completo)
const integrantes = [
    {
        nome: 'André Monteiro Paiva',
        funcao: 'Desenvolvedor web e mobile da plataforma.',
        foto: require('@/assets/images/equipe/andre.jpg')
    },
    {
        nome: 'Guilherme Marques dos Santos',
        funcao: 'Desenvolvedor web e mobile da plataforma.',
        foto: require('@/assets/images/equipe/guilherme.jpg')
    }
]

// Principais funcionalidades do aplicativo
const funcionalidades: { icone: NomeIconeTipo, titulo: string }[] = [
    { icone: 'map-marker-path', titulo: 'Trilhas, cursos e aulas' },
    { icone: 'gesture-tap-button', titulo: 'Aulas interativas' },
    { icone: 'clipboard-check-outline', titulo: 'Atividades com correção imediata' },
    { icone: 'code-braces', titulo: 'Exercícios práticos' },
    { icone: 'chart-line', titulo: 'Progresso e revisão' },
    { icone: 'account-group-outline', titulo: 'Comunidade moderada' },
    { icone: 'bell-outline', titulo: 'Perfis, seguidores e notificações' },
]

export default function Sobre() {

    return (
        <SafeAreaView style={estilos.conteiner} edges={['bottom']}>
            <StatusBar style='dark' />

            <ScrollView contentContainerStyle={estilos.conteinerTela}>

                {/* Resumo do projeto */}
                <View style={estilos.cartao}>
                    <Text style={estilos.subTitulo}>Sobre o projeto</Text>
                    <Text style={estilos.paragrafo}>
                        O LearnDev é uma plataforma educacional para quem está começando a programar.
                        O conteúdo é organizado em trilhas, cursos, módulos e aulas, com atividades,
                        exercícios práticos e acompanhamento do progresso.
                    </Text>
                    <Text style={estilos.paragrafo}>
                        O aplicativo usa o mesmo Firebase e a mesma conta do LearnDev Web: o que o
                        estudante faz no celular aparece no navegador, e o contrário também.
                    </Text>
                </View>

                <View style={estilos.cartao}>
                    <Text style={estilos.subTitulo}>Principais funcionalidades</Text>
                    {funcionalidades.map((item) => (
                        <View key={item.titulo} style={estilos.linha}>
                            <MaterialDesignIcons name={item.icone} size={Fontes.grande2} color={Cores.primaria} />
                            <Text style={estilos.textoLinha}>{item.titulo}</Text>
                        </View>
                    ))}
                </View>

                {/* Integrantes do grupo */}
                <View style={estilos.cartao}>
                    <Text style={estilos.subTitulo}>Integrantes do grupo</Text>
                    {integrantes.map((integrante) => (
                        <View key={integrante.nome} style={estilos.integrante}>
                            <Image style={estilos.foto} source={integrante.foto} />
                            <View style={estilos.dadosIntegrante}>
                                <Text style={estilos.nome}>{integrante.nome}</Text>
                                <Text style={estilos.funcao}>{integrante.funcao}</Text>
                            </View>
                        </View>
                    ))}
                </View>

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
        padding: 20,
        gap: 16,
    },
    cartao: {
        backgroundColor: Cores.superficie,
        borderColor: Cores.borda,
        borderWidth: 1,
        borderRadius: 16,
        padding: 20,
    },
    subTitulo: {
        color: Cores.primaria,
        fontFamily: Fontes.negrito,
        fontSize: Fontes.grande1,
        marginBottom: 10,
    },
    paragrafo: {
        color: Cores.textoSuave,
        fontFamily: Fontes.regular,
        fontSize: Fontes.medio1,
        lineHeight: 23,
        marginBottom: 8,
    },
    linha: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 8,
    },
    textoLinha: {
        color: Cores.texto,
        fontFamily: Fontes.media,
        fontSize: Fontes.medio1,
    },
    integrante: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 15,
        paddingVertical: 10,
    },
    foto: {
        height: 80,
        width: 80,
        objectFit: 'cover',
        borderRadius: 100,
    },
    dadosIntegrante: {
        flex: 1,
    },
    nome: {
        color: Cores.texto,
        fontFamily: Fontes.negrito,
        fontSize: Fontes.medio2,
    },
    funcao: {
        color: Cores.textoSuave,
        fontFamily: Fontes.regular,
        fontSize: Fontes.pequeno2,
        marginTop: 2,
    },
})
