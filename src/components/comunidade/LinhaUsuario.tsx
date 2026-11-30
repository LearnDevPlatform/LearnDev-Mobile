import { Pressable, StyleSheet, View } from 'react-native'
import { EspessurasBorda, AreaToque, TamanhosIcone, Raios, Espacamentos } from '@/constants/Medidas'
import { Avatar } from '@/components/interface/Avatar'
import { CorpoForte, Pequeno } from '@/components/interface/Tipografia'
import type { PerfilPublicoTipo } from '@/types/Usuario'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'

export interface LinhaUsuarioProps {
  profile: PerfilPublicoTipo
  onPress: () => void
  // Texto extra abaixo do username (ex.: "começou a seguir você").
  description?: string
}

/*
  Linha com avatar, nome e @username de um perfil público.
  Usada na busca de usuários e nas listas de seguidores/seguindo.
*/
export function LinhaUsuario({ profile, onPress, description }: LinhaUsuarioProps) {

  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={`Abrir perfil de ${profile.displayName}`}
      onPress={onPress}
      style={({ pressed }) => [
        estilos.linha,
        { backgroundColor: Cores.superficie, borderColor: Cores.borda },
        pressed && estilos.pressionado,
      ]}
    >
      <Avatar
        size={44}
        photoURL={profile.photoURL}
        displayName={profile.displayName}
        username={profile.username}
      />
      <View style={estilos.textos}>
        <CorpoForte numberOfLines={1}>{profile.displayName}</CorpoForte>
        <Pequeno tone='primary' numberOfLines={1}>{`@${profile.username}`}</Pequeno>
        {description ? (
          <Pequeno tone='muted' numberOfLines={2}>
            {description}
          </Pequeno>
        ) : null}
      </View>
      <MaterialDesignIcons name='chevron-right' size={TamanhosIcone.medio} color={Cores.textoDiscreto} />
    </Pressable>
  )
}

const estilos = StyleSheet.create({
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.medio1,
    minHeight: AreaToque.campo,
    borderRadius: Raios.medio,
    borderWidth: EspessurasBorda.fina,
    paddingHorizontal: Espacamentos.medio1,
    paddingVertical: Espacamentos.pequeno2,
    marginBottom: Espacamentos.pequeno2,
  },
  textos: {
    flex: 1,
  },
  pressionado: {
    opacity: 0.9,
  },
})

export default LinhaUsuario
