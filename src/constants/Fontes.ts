import { Platform } from 'react-native'

// Nomes das fontes locais (assets/fonts) carregadas no app/_layout.tsx e tamanhos usados no app
export const Fontes = {
    regular: 'PoppinsRegular',
    media: 'PoppinsMedium',
    negrito: 'PoppinsBold',
    mono: Platform.OS === 'ios' ? 'Menlo' : 'monospace', // Fonte do sistema para os blocos de código
    pequeno1: 11,
    pequeno2: 13,
    medio1: 15,
    medio2: 16,
    grande1: 18,
    grande2: 21,
    extraGrande1: 26,
    extraGrande2: 32,
}
