import { useCallback } from 'react'
import { StyleSheet, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Tela } from '@/components/interface/Tela'
import { Selo } from '@/components/interface/Selo'
import { TelaErro, TelaVazia, TelaCarregando } from '@/components/interface/EstadosTela'
import { Corpo, Rotulo, Titulo } from '@/components/interface/Tipografia'
import { CartaoCurso } from '@/components/educacao/CartoesCatalogo'
import { MENSAGENS_VAZIAS } from '@/constants/Rotulos'
import { Espacamentos } from '@/constants/Medidas'
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos'
import { useEducacao } from '@/hooks/useEducacao'
import type { CatalogoTrilhaTipo } from '@/types/Educacao'

// Detalhe da trilha: descrição e cursos publicados, na ordem definida no seed.
export default function Trilha() {
  const { getTrackCatalogBySlug } = useEducacao()
  const router = useRouter()
  const { slug } = useLocalSearchParams<{ slug: string }>()

  const loadTrack = useCallback(async (): Promise<CatalogoTrilhaTipo | null> => {
    if (!slug) return null
    return getTrackCatalogBySlug(slug)
  }, [slug])

  const { data, isLoading, isRefreshing, error, reload, refresh } =
    useDadosAssincronos<CatalogoTrilhaTipo | null>(loadTrack, [slug])

  if (isLoading) return <TelaCarregando fullScreen message='Carregando a trilha...' />
  if (error) return <TelaErro fullScreen message={error.message} onRetry={() => void reload()} />
  if (!data) {
    return (
      <Tela centered>
        <TelaVazia
          icon='map-search-outline'
          title='Trilha não encontrada'
          message='Esta trilha não está publicada ou o endereço mudou.'
          actionLabel='Ver todas as trilhas'
          onAction={() => router.replace('/trilhas')}
        />
      </Tela>
    )
  }

  return (
    <Tela onRefresh={() => void refresh()} isRefreshing={isRefreshing} withBottomInset>
      <Rotulo tone='primary'>Trilha</Rotulo>
      <Titulo style={estilos.titulo}>{data.track.title}</Titulo>
      {data.track.description ? (
        <Corpo tone='muted' style={estilos.descricao}>
          {data.track.description}
        </Corpo>
      ) : null}
      <View style={estilos.linhaSelo}>
        <Selo
          label={`${data.courses.length} ${data.courses.length === 1 ? 'curso' : 'cursos'}`}
          tone='primary'
          icon='book-open-variant'
        />
      </View>

      {data.courses.length === 0 ? (
        <TelaVazia icon='book-off-outline' title='Sem cursos publicados' message={MENSAGENS_VAZIAS.courses} />
      ) : (
        <>
          {data.courses.map((course) => (
            <CartaoCurso
              key={course.id}
              course={course}
              trackTitle={data.track.title}
              onPress={() => router.push({ pathname: '/curso/[slug]', params: { slug: course.slug } })}
            />
          ))}
        </>
      )}
    </Tela>
  )
}

const estilos = StyleSheet.create({
  titulo: {
    marginTop: Espacamentos.pequeno1,
  },
  descricao: {
    marginTop: Espacamentos.pequeno2,
    marginBottom: Espacamentos.medio1,
  },
  linhaSelo: {
    marginBottom: Espacamentos.grande1,
  },
})
