import { Image, StyleSheet, View, Text } from 'react-native'
import { Raios } from '@/constants/Medidas'
import { Fontes } from '@/constants/Fontes'
import { useUsuario } from '@/hooks/useUsuario'
import { Cores } from '@/constants/Cores'

export interface AvatarProps {
  // URL da foto (photoURL do Firestore). Vazio cai para as iniciais.
  photoURL?: string
  displayName?: string
  username?: string
  size?: number
}

/*
  Foto de perfil com recuo para as iniciais.

  As iniciais são calculadas por getAvatarInitials, a mesma função usada pelo
  Web, para o mesmo usuário aparecer igual nas duas plataformas.
*/
export function Avatar({ photoURL, displayName, username, size = 44 }: AvatarProps) {
  const { obterIniciaisAvatar } = useUsuario()
  const dimension = { width: size, height: size, borderRadius: Raios.circulo }

  if (photoURL) {
    return (
      <Image
        accessibilityIgnoresInvertColors
        accessibilityLabel={displayName ? `Foto de ${displayName}` : 'Foto de perfil'}
        source={{ uri: photoURL }}
        style={[dimension, { backgroundColor: Cores.superficieSuave }]}
      />
    )
  }

  return (
    <View style={[estilos.alternativo, dimension, { backgroundColor: Cores.primariaSuave }]}>
      <Text style={[estilos.iniciais, { color: Cores.primaria, fontSize: Math.round(size * 0.38) }]}>
        {obterIniciaisAvatar(displayName, username ?? '')}
      </Text>
    </View>
  )
}

const estilos = StyleSheet.create({
  alternativo: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iniciais: {
    fontFamily: Fontes.negrito,
  },
})

export default Avatar
