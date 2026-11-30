import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { EspessurasBorda, Raios, Espacamentos } from '@/constants/Medidas'
import { Fontes } from '@/constants/Fontes'
import { Rotulo } from '@/components/interface/Tipografia'
import { Cores } from '@/constants/Cores'

export interface BlocoCodigoProps {
  code: string
  // Rótulo acima do bloco (ex.: 'Exemplo', 'Pseudocódigo').
  caption?: string
}

/*
  Bloco de código com fonte monoespaçada e rolagem horizontal.

  A rolagem horizontal é essencial no mobile: linhas de código não devem ser
  quebradas, porque a indentação faz parte do conteúdo da aula.
*/
export function BlocoCodigo({ code, caption }: BlocoCodigoProps) {

  return (
    <View style={estilos.conteiner}>
      {caption && (
        <Rotulo tone='subtle' style={estilos.legenda}>
          {caption}
        </Rotulo>
      )}
      <View
        style={[estilos.conteiner2, { backgroundColor: Cores.superficieSuave, borderColor: Cores.borda }]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={estilos.conteudo}
        >
          <Text selectable style={estilos.codigo}>
            {code}
          </Text>
        </ScrollView>
      </View>
    </View>
  )
}

const estilos = StyleSheet.create({
  conteiner: {
    marginTop: Espacamentos.medio1,
  },
  legenda: {
    marginBottom: Espacamentos.pequeno1,
  },
  conteiner2: {
    borderRadius: Raios.medio,
    borderWidth: EspessurasBorda.fina,
  },
  conteudo: {
    padding: Espacamentos.medio1,
  },
  codigo: {
    fontFamily: Fontes.mono,
    fontSize: Fontes.pequeno2,
    lineHeight: 23,
    color: Cores.texto,
  },
})

export default BlocoCodigo
