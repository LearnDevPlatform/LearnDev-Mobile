import { useCallback } from 'react'
import { StyleSheet, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Tela } from '@/components/interface/Tela'
import { Selo } from '@/components/interface/Selo'
import { Botao } from '@/components/interface/Botao'
import { Cartao } from '@/components/interface/Cartao'
import { BarraProgresso } from '@/components/interface/BarraProgresso'
import { CabecalhoSecao } from '@/components/interface/CabecalhoSecao'
import { TelaErro, TelaVazia, TelaCarregando } from '@/components/interface/EstadosTela'
import { Corpo, Rotulo, Pequeno, Titulo } from '@/components/interface/Tipografia'
import { LinhaAula, type IndicadorStatusAula } from '@/components/educacao/CartoesCatalogo'
import { MENSAGENS_VAZIAS } from '@/constants/Rotulos'
import { Espacamentos } from '@/constants/Medidas'
import { useAutenticacao } from '@/hooks/useAutenticacao'
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos'
import { useEducacao } from '@/hooks/useEducacao'
import { useProgresso } from '@/hooks/useProgresso'
import type {
  ProgressoCursoTipo,
  EstruturaCursoTipo,
  UltimaAulaAcessadaTipo,
  AulaTipo,
  ProgressoAulaTipo,
} from '@/types/Educacao'

/*
  Detalhe do curso: módulos, aulas e progresso do usuário.

  Combina a estrutura publicada (courses, modules, lessons) com o
  progresso individual (users/{uid}/lessonProgress), usando as mesmas funções
  de cálculo do Web para que o percentual seja idêntico nas duas plataformas.
*/
type CourseScreenData = {
  structure: EstruturaCursoTipo
  progress: ProgressoCursoTipo
  progressByLessonId: Map<string, ProgressoAulaTipo>
  lastAccessed: UltimaAulaAcessadaTipo<AulaTipo> | null
}

function getLessonStatus(progress: ProgressoAulaTipo | undefined): IndicadorStatusAula {
  if (!progress) return 'not_started'
  return progress.status === 'completed' ? 'completed' : 'in_progress'
}

export default function Curso() {
  const { getCourseStructureBySlug } = useEducacao()
  const { calculateCourseProgress, getCourseLessonProgress, getLastAccessedLesson } = useProgresso()
  const router = useRouter()
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const { usuarioContexto } = useAutenticacao()
  const uid = usuarioContexto?.id

  const loadCourse = useCallback(async (): Promise<CourseScreenData | null> => {
    if (!slug) return null
    const structure = await getCourseStructureBySlug(slug)
    if (!structure) return null

    const orderedLessons = structure.modules.flatMap((module) => module.lessons)
    const progressItems = uid ? await getCourseLessonProgress(uid, structure.course.id) : []
    const progress = calculateCourseProgress(orderedLessons, progressItems)

    return {
      structure,
      progress,
      progressByLessonId: progress.progressByLessonId,
      lastAccessed: getLastAccessedLesson(progressItems, orderedLessons),
    }
  }, [slug, uid])

  const { data, isLoading, isRefreshing, error, reload, refresh } =
    useDadosAssincronos<CourseScreenData | null>(loadCourse, [slug, uid])

  if (isLoading) return <TelaCarregando fullScreen message='Carregando o curso...' />
  if (error) return <TelaErro fullScreen message={error.message} onRetry={() => void reload()} />
  if (!data) {
    return (
      <Tela centered>
        <TelaVazia
          icon='book-off-outline'
          title='Curso não encontrado'
          message='Este curso não está publicado ou o endereço mudou.'
          actionLabel='Ver trilhas'
          onAction={() => router.replace('/trilhas')}
        />
      </Tela>
    )
  }

  const { structure, progress, progressByLessonId, lastAccessed } = data
  const orderedLessons = structure.modules.flatMap((module) => module.lessons)
  const nextLesson =
    lastAccessed?.lesson ??
    orderedLessons.find((lesson) => progressByLessonId.get(lesson.id)?.status !== 'completed') ??
    orderedLessons[0] ??
    null

  return (
    <Tela onRefresh={() => void refresh()} isRefreshing={isRefreshing} withBottomInset>
      <Rotulo tone='primary'>Curso</Rotulo>
      <Titulo style={estilos.titulo}>{structure.course.title}</Titulo>
      {structure.course.description ? (
        <Corpo tone='muted' style={estilos.descricao}>
          {structure.course.description}
        </Corpo>
      ) : null}

      <View style={estilos.selos}>
        {structure.track ? (
          <Selo label={structure.track.title} tone='primary' icon='map-marker-path' />
        ) : null}
        <Selo
          label={`${structure.lessonCount} ${structure.lessonCount === 1 ? 'aula' : 'aulas'}`}
          tone='neutral'
          icon='play-circle-outline'
        />
        <Selo
          label={`${structure.modules.length} ${structure.modules.length === 1 ? 'módulo' : 'módulos'}`}
          tone='neutral'
          icon='view-module-outline'
        />
      </View>

      {progress.totalLessons > 0 && (
        <Cartao style={estilos.cartaoProgresso}>
          <BarraProgresso
            percentage={progress.percentage}
            label={`${progress.completedLessons} de ${progress.totalLessons} aulas concluídas`}
          />
          {nextLesson && (
            <Botao
              label={progress.startedLessons > 0 ? 'Continuar estudando' : 'Começar o curso'}
              icon='play'
              onPress={() => router.push({ pathname: '/aula/[lessonId]', params: { lessonId: nextLesson.id } })}
              style={estilos.botaoContinuar}
            />
          )}
        </Cartao>
      )}

      {structure.modules.length === 0 ? (
        <TelaVazia
          icon='view-module-outline'
          title='Sem módulos publicados'
          message={MENSAGENS_VAZIAS.lessons}
        />
      ) : (
        structure.modules.map((module, moduleIndex) => (
          <View key={module.id} style={estilos.modulo}>
            <CabecalhoSecao
              eyebrow={`Módulo ${moduleIndex + 1}`}
              title={module.title}
              description={module.description}
            />
            {module.lessons.length === 0 ? (
              <Pequeno tone='subtle' style={estilos.moduloVazio}>
                Este módulo ainda não tem aulas publicadas.
              </Pequeno>
            ) : (
              module.lessons.map((lesson, lessonIndex) => (
                <LinhaAula
                  key={lesson.id}
                  lesson={lesson}
                  index={lessonIndex}
                  status={getLessonStatus(progressByLessonId.get(lesson.id))}
                  onPress={() => router.push({ pathname: '/aula/[lessonId]', params: { lessonId: lesson.id } })}
                />
              ))
            )}
          </View>
        ))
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
  },
  selos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Espacamentos.pequeno1,
    marginTop: Espacamentos.medio1,
  },
  cartaoProgresso: {
    marginTop: Espacamentos.medio2,
  },
  botaoContinuar: {
    marginTop: Espacamentos.medio2,
  },
  modulo: {
    marginTop: Espacamentos.grande2,
  },
  moduloVazio: {
    marginBottom: Espacamentos.medio1,
  },
})
