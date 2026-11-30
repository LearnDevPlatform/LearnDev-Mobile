import { useCallback } from 'react'
import { StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Tela } from '@/components/interface/Tela'
import { Selo } from '@/components/interface/Selo'
import { Botao } from '@/components/interface/Botao'
import { Cartao } from '@/components/interface/Cartao'
import { TelaErro, TelaVazia, TelaCarregando } from '@/components/interface/EstadosTela'
import { Corpo, CorpoForte, Rotulo, Pequeno, Titulo } from '@/components/interface/Tipografia'
import { MENSAGENS_VAZIAS } from '@/constants/Rotulos'
import { TamanhosIcone, Espacamentos } from '@/constants/Medidas'
import { useAutenticacao } from '@/hooks/useAutenticacao'
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos'
import { type ConceptNeedingReview, useAtividade } from '@/hooks/useAtividade'
import { useEducacao } from '@/hooks/useEducacao'
import type { AulaTipo } from '@/types/Educacao'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'

/*
  Conceitos recomendados para revisão.

  A lista vem de users/{uid}/conceptMastery, onde needsReview é marcado pelo
  próprio envio de atividades (mesma lógica do Web). Para cada conceito, o campo
  lastLessonId indica a aula em que ele apareceu por último — é o atalho
  natural para revisar.
*/
type ReviewItem = {
  concept: ConceptNeedingReview
  lesson: AulaTipo | null
}

export default function Revisao() {
  const { getConceptsNeedingReview } = useAtividade()
  const { getLessonById } = useEducacao()
  const router = useRouter()
  const { usuarioContexto } = useAutenticacao()
  const uid = usuarioContexto?.id

  const loadReview = useCallback(async (): Promise<ReviewItem[]> => {
    if (!uid) return []
    const concepts = await getConceptsNeedingReview(uid)

    // Uma leitura por aula referenciada, evitando repetir a mesma aula.
    const lessonIds = [...new Set(concepts.map((concept) => concept.mastery.lastLessonId).filter(Boolean))]
    const lessons = await Promise.all(lessonIds.map((lessonId) => getLessonById(lessonId)))
    const lessonsById = new Map<string, AulaTipo>()
    lessons.forEach((lesson) => {
      if (lesson) lessonsById.set(lesson.id, lesson)
    })

    return concepts.map((concept) => ({
      concept,
      lesson: lessonsById.get(concept.mastery.lastLessonId) ?? null,
    }))
  }, [uid])

  const { data, isLoading, isRefreshing, error, reload, refresh } = useDadosAssincronos<ReviewItem[]>(
    loadReview,
    [uid],
    { enabled: Boolean(uid) }
  )

  if (isLoading) return <TelaCarregando fullScreen message='Verificando seus conceitos...' />
  if (error) return <TelaErro fullScreen message={error.message} onRetry={() => void reload()} />

  const items = data ?? []

  return (
    <Tela onRefresh={() => void refresh()} isRefreshing={isRefreshing} withBottomInset>
      <Rotulo tone='primary'>Revisão</Rotulo>
      <Titulo style={estilos.titulo}>Conceitos para revisar</Titulo>
      <Corpo tone='muted' style={estilos.introducao}>
        Estes conceitos tiveram erros nas últimas atividades. Revisar a aula de origem costuma ser o caminho
        mais curto.
      </Corpo>

      {items.length === 0 ? (
        <TelaVazia icon='check-decagram-outline' title='Nada pendente' message={MENSAGENS_VAZIAS.review} />
      ) : (
        items.map(({ concept, lesson }) => (
          <Cartao key={concept.id} style={estilos.cartao}>
            <View style={estilos.cabecalho}>
              <MaterialDesignIcons name='refresh-circle' size={TamanhosIcone.grande} color={Cores.aviso} />
              <View style={estilos.textoCabecalho}>
                <CorpoForte>{concept.name}</CorpoForte>
                {concept.description ? (
                  <Pequeno tone='muted' numberOfLines={3}>
                    {concept.description}
                  </Pequeno>
                ) : null}
              </View>
            </View>

            <View style={estilos.selos}>
              <Selo label={`${concept.mastery.correctAnswers} acertos`} tone='success' icon='check' />
              <Selo label={`${concept.mastery.incorrectAnswers} erros`} tone='warning' icon='close' />
            </View>

            {lesson && (
              <Botao
                label={`Revisar: ${lesson.title}`}
                variant='secondary'
                icon='book-open-variant'
                onPress={() => router.push({ pathname: '/aula/[lessonId]', params: { lessonId: lesson.id } })}
                style={estilos.acao}
              />
            )}
          </Cartao>
        ))
      )}
    </Tela>
  )
}

const estilos = StyleSheet.create({
  titulo: {
    marginTop: Espacamentos.pequeno1,
  },
  introducao: {
    marginTop: Espacamentos.pequeno2,
    marginBottom: Espacamentos.grande1,
  },
  cartao: {
    marginBottom: Espacamentos.medio1,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Espacamentos.medio1,
  },
  textoCabecalho: {
    flex: 1,
  },
  selos: {
    flexDirection: 'row',
    gap: Espacamentos.pequeno1,
    marginTop: Espacamentos.medio1,
  },
  acao: {
    marginTop: Espacamentos.medio2,
  },
})
