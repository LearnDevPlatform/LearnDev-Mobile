import { useCallback } from 'react'
import { StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Tela } from '@/components/interface/Tela'
import { CabecalhoSecao } from '@/components/interface/CabecalhoSecao'
import { TelaErro, TelaVazia, TelaCarregando } from '@/components/interface/EstadosTela'
import { Corpo, Rotulo, Titulo } from '@/components/interface/Tipografia'
import { CartaoCurso, CartaoTrilha } from '@/components/educacao/CartoesCatalogo'
import { MENSAGENS_VAZIAS } from '@/constants/Rotulos'
import { Espacamentos } from '@/constants/Medidas'
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos'
import { type FullCatalogOverview, useEducacao } from '@/hooks/useEducacao'

/*
  Catálogo de trilhas e cursos.

  Lê tracks e courses — as duas coleções públicas do catálogo — pelas mesmas
  funções usadas pelo Web (getCatalogOverview), com a contagem de cursos por
  trilha calculada do mesmo jeito.
*/
export default function Trilhas() {
  const { getCatalogOverview } = useEducacao()
  const router = useRouter()

  const loadCatalog = useCallback((): Promise<FullCatalogOverview> => getCatalogOverview(), [])
  const { data, isLoading, isRefreshing, error, reload, refresh } = useDadosAssincronos<FullCatalogOverview>(
    loadCatalog,
    []
  )

  if (isLoading) return <TelaCarregando fullScreen message='Carregando as trilhas...' />
  if (error) return <TelaErro fullScreen message={error.message} onRetry={() => void reload()} />

  const tracks = data?.tracks ?? []
  const courses = data?.courses ?? []
  const coursesWithoutTrack = courses.filter((course) => !tracks.some((track) => track.id === course.trackId))

  return (
    <Tela onRefresh={() => void refresh()} isRefreshing={isRefreshing}>
      <Rotulo tone='primary'>Catálogo</Rotulo>
      <Titulo style={estilos.titulo}>Trilhas de aprendizado</Titulo>
      <Corpo tone='muted' style={estilos.introducao}>
        Comece pela lógica e avance no seu ritmo. Cada trilha reúne cursos, módulos e aulas na ordem pensada
        para quem está começando.
      </Corpo>

      {tracks.length === 0 && coursesWithoutTrack.length === 0 ? (
        <TelaVazia
          icon='map-search-outline'
          title='Sem trilhas publicadas'
          message={MENSAGENS_VAZIAS.tracks}
        />
      ) : (
        <>
          {tracks.map((track) => (
            <CartaoTrilha key={track.id} track={track} onPress={() => router.push({ pathname: '/trilha/[slug]', params: { slug: track.slug } })} />
          ))}

          {coursesWithoutTrack.length > 0 && (
            <View style={estilos.secao}>
              <CabecalhoSecao
                title='Outros cursos'
                description='Cursos publicados que ainda não estão vinculados a uma trilha.'
              />
              {coursesWithoutTrack.map((course) => (
                <CartaoCurso
                  key={course.id}
                  course={course}
                  onPress={() => router.push({ pathname: '/curso/[slug]', params: { slug: course.slug } })}
                />
              ))}
            </View>
          )}
        </>
      )}
    </Tela>
  )
}

const estilos = StyleSheet.create({
  titulo: {
    marginTop: Espacamentos.pequeno1,
  },
  introducao: {
    marginTop: Espacamentos.pequeno1,
    marginBottom: Espacamentos.grande1,
  },
  secao: {
    marginTop: Espacamentos.grande1,
  },
})
