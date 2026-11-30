import { StyleSheet, Text, View, Pressable } from 'react-native'
import { router } from 'expo-router'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Fontes } from '@/constants/Fontes'
import { useAutenticacao } from '@/hooks/useAutenticacao'
import { Cores } from '@/constants/Cores'

interface CabecalhoProps {
    titulo: string | undefined
    subTitulo?: string
    descricao?: string
}

export function Cabecalho({ titulo, subTitulo, descricao }: CabecalhoProps) {

    const { deslogar, deslogarContexto } = useAutenticacao()

    const sair = async () => {
        await deslogar()
        await deslogarContexto()
        router.replace('/')
    }

    return (
        <View style={estilos.conteiner}>
            <View style={estilos.linhaMarca}>
                <View style={estilos.marca}>
                    <MaterialDesignIcons name='code-tags' size={20} color={Cores.sobrePrimaria} />
                </View>
                <Text style={estilos.textoLogo}>
                    Learn<Text style={{ color: Cores.primaria }}>Dev</Text>
                </Text>
                <Pressable
                    style={estilos.logout}
                    onPress={sair}
                    hitSlop={8}
                >
                    <MaterialDesignIcons name='logout' size={Fontes.extraGrande1} color={Cores.textoSuave} />
                </Pressable>
            </View>

            {subTitulo && <Text style={estilos.subTitulo}>{subTitulo}</Text>}
            <Text style={estilos.texto}>{titulo}</Text>
            {descricao && <Text style={estilos.descricao}>{descricao}</Text>}
        </View>
    )
}

const estilos = StyleSheet.create({
    conteiner: {
        marginBottom: 20,
    },
    linhaMarca: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 20,
    },
    marca: {
        width: 36,
        height: 36,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Cores.primaria,
    },
    textoLogo: {
        flex: 1,
        fontFamily: Fontes.negrito,
        fontSize: Fontes.grande2,
        color: Cores.texto,
    },
    logout: {
        alignItems: 'center',
    },
    subTitulo: {
        fontFamily: Fontes.media,
        fontSize: Fontes.pequeno1,
        letterSpacing: 1.2,
        textTransform: 'uppercase',
        marginBottom: 4,
        color: Cores.primaria,
    },
    texto: {
        fontFamily: Fontes.negrito,
        fontSize: Fontes.extraGrande1,
        color: Cores.texto,
    },
    descricao: {
        fontFamily: Fontes.regular,
        fontSize: Fontes.medio1,
        lineHeight: 23,
        marginTop: 8,
        color: Cores.textoSuave,
    },
})
