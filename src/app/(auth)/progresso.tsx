import { useCallback } from 'react'
import { StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Tela } from '@/components/interface/Tela'
import { Botao } from '@/components/interface/Botao'
import { Cartao } from '@/components/interface/Cartao'
import { BarraProgresso } from '@/components/interface/BarraProgresso'
import { CabecalhoSecao } from '@/components/interface/CabecalhoSecao'
import { TelaErro, TelaVazia, TelaCarregando } from '@/components/interface/EstadosTela'
import { Corpo, CorpoForte, Rotulo, Pequeno, Titulo } from '@/components/interface/Tipografia'
import { MENSAGENS_VAZIAS } from '@/constants/Rotulos'
import { TamanhosIcone, Espacamentos } from '@/constants/Medidas'
import { useAutenticacao } from '@/hooks/useAutenticacao'
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos'
import { useEducacao } from '@/hooks/useEducacao'
import { useProgresso } from '@/hooks/useProgresso'
import { useAtividade } from '@/hooks/useAtividade'
import type { VisaoGeralProgressoCursoTipo, ResumoAprendizadoTipo, EstudoRecenteTipo } from '@/types/Educacao'
import type { Timestamp } from 'firebase/firestore'
import { useFormatacao } from '@/hooks/useFormatacao'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'

/*
  Progresso do estudante.

  Mostra o mesmo conjunto de indicadores do Web: resumo de estudo, progresso por
  curso, data de início e histórico recente. Todo o cálculo vem de
  progressService, sobre users/{uid}/lessonProgress e
  users/{uid}/activityAttempts.
*/
type ProgressScreenData = {
  summary: ResumoAprendizadoTipo
  courses: VisaoGeralProgressoCursoTipo[]
  studyStartDate: Timestamp | null
  recentActivity: EstudoRecenteTipo[]
}

const RECENT_ACTIVITY_LIMIT = 8

export default function Progresso() {
  const { formatarData, formatarDataHora } = useFormatacao()
  const { getCatalogOverview } = useEducacao()
  const {
    getCourseProgressOverview,
    getLearningSummary,
    getRecentStudyActivity,
    getStudyStartDate,
    getUserLessonProgress,
  } = useProgresso()
  const { getUserActivityAttempts, getUserConceptMastery } = useAtividade()
  const router = useRouter()
  const { usuarioContexto } = useAutenticacao()
  const uid = usuarioContexto?.id

  const loadProgress = useCallback(async (): Promise<ProgressScreenData> => {
    if (!uid) throw new Error('Sua sessão expirou. Entre novamente para continuar.')

    const [catalog, progressItems, activityAttempts, conceptMastery] = await Promise.all([
      getCatalogOverview({ includeLessons: true, includeActivities: true }),
      getUserLessonProgress(uid),
      getUserActivityAttempts(uid),
      getUserConceptMastery(uid),
    ])

    return {
      summary: getLearningSummary(catalog.lessons, progressItems, activityAttempts, conceptMastery),
      courses: getCourseProgressOverview(catalog.courses, catalog.lessons, progressItems).filter(
        (course) => course.progress.startedLessons > 0
      ),
      studyStartDate: getStudyStartDate(progressItems, catalog.lessons),
      recentActivity: getRecentStudyActivity({
        progressItems,
        lessons: catalog.lessons,
        activityAttempts,
        activities: catalog.activities,
      }).slice(0, RECENT_ACTIVITY_LIMIT),
    }
  }, [uid])

  const { data, isLoading, isRefreshing, error, reload, refresh } = useDadosAssincronos<ProgressScreenData>(
    loadProgress,
    [uid],
    { enabled: Boolean(uid) }
  )

  if (isLoading) return <TelaCarregando fullScreen message='Calculando seu progresso...' />
  if (error) return <TelaErro fullScreen message={error.message} onRetry={() => void reload()} />
  if (!data)
    return (
      <TelaErro
        fullScreen
        message='Não foi possível carregar seu progresso agora.'
        onRetry={() => void reload()}
      />
    )

  const overallPercentage =
    data.summary.totalLessons > 0
      ? Math.round((data.summary.completedLessons / data.summary.totalLessons) * 100)
      : null

  return (
    <Tela onRefresh={() => void refresh()} isRefreshing={isRefreshing}>
      <Rotulo tone='primary'>Acompanhamento</Rotulo>
      <Titulo style={estilos.titulo}>Seu progresso</Titulo>
      <Corpo tone='muted'>Sem comparação com outras pessoas: o que conta aqui é sua própria evolução.</Corpo>

      <Cartao style={estilos.cartaoGeral}>
        <BarraProgresso
          percentage={overallPercentage}
          label={`${data.summary.completedLessons} de ${data.summary.totalLessons} aulas publicadas`}
        />
        <View style={estilos.infoGeral}>
          <View style={estilos.itemInfo}>
            <MaterialDesignIcons
              name='clipboard-check-outline'
              size={TamanhosIcone.medio}
              color={Cores.primaria}
            />
            <Pequeno tone='muted'>{`${data.summary.activitiesPerformed} ${data.summary.activitiesPerformed === 1 ? 'atividade enviada' : 'atividades enviadas'}`}</Pequeno>
          </View>
          <View style={estilos.itemInfo}>
            <MaterialDesignIcons
              name='refresh-circle'
              size={TamanhosIcone.medio}
              color={data.summary.conceptsNeedingReview > 0 ? Cores.aviso : Cores.sucesso}
            />
            <Pequeno tone='muted'>{`${data.summary.conceptsNeedingReview} ${data.summary.conceptsNeedingReview === 1 ? 'conceito a revisar' : 'conceitos a revisar'}`}</Pequeno>
          </View>
          {data.studyStartDate && (
            <View style={estilos.itemInfo}>
              <MaterialDesignIcons
                name='calendar-start'
                size={TamanhosIcone.medio}
                color={Cores.textoSuave}
              />
              <Pequeno tone='muted'>{`Estudando desde ${formatarData(data.studyStartDate)}`}</Pequeno>
            </View>
          )}
        </View>
        {data.summary.conceptsNeedingReview > 0 && (
          <Botao
            label='Ver conceitos para revisar'
            icon='refresh'
            variant='secondary'
            onPress={() => router.push('/revisao')}
            style={estilos.botaoRevisao}
          />
        )}
      </Cartao>

      <View style={estilos.secao}>
        <CabecalhoSecao eyebrow='Por curso' title='Cursos iniciados' />
        {data.courses.length === 0 ? (
          <TelaVazia
            icon='book-clock-outline'
            title='Nada iniciado ainda'
            message={MENSAGENS_VAZIAS.progress}
            actionLabel='Ver trilhas'
            onAction={() => router.push('/trilhas')}
          />
        ) : (
          data.courses.map((course) => (
            <Cartao
              key={course.id}
              onPress={() => router.push({ pathname: '/curso/[slug]', params: { slug: course.slug } })}
              style={estilos.cartaoCurso}
            >
              <CorpoForte numberOfLines={2}>{course.title}</CorpoForte>
              <View style={estilos.progressoCurso}>
                <BarraProgresso
                  percentage={course.progress.percentage}
                  label={`${course.progress.completedLessons} de ${course.progress.totalLessons} aulas`}
                />
              </View>
              {course.lastAccessed && (
                <Pequeno tone='subtle' style={estilos.infoCurso}>
                  {`Última aula: ${course.lastAccessed.lesson.title}`}
                </Pequeno>
              )}
            </Cartao>
          ))
        )}
      </View>

      {data.recentActivity.length > 0 && (
        <View style={estilos.secao}>
          <CabecalhoSecao eyebrow='Histórico' title='Atividade recente' />
          {data.recentActivity.map((entry) => (
            <Cartao key={entry.id} style={estilos.cartaoHistorico}>
              <View style={estilos.linhaHistorico}>
                <MaterialDesignIcons
                  name={
                    entry.type === 'lesson_completed'
                      ? 'check-circle-outline'
                      : entry.type === 'activity_submitted'
                        ? 'clipboard-check-outline'
                        : 'book-open-page-variant-outline'
                  }
                  size={TamanhosIcone.medio}
                  color={entry.type === 'lesson_completed' ? Cores.sucesso : Cores.primaria}
                />
                <View style={estilos.textoHistorico}>
                  <CorpoForte numberOfLines={2}>
                    {entry.type === 'activity_submitted'
                      ? `${entry.activity?.title ?? 'Atividade'} — ${entry.attempt.correctCount}/${entry.attempt.totalQuestions}`
                      : entry.lesson.title}
                  </CorpoForte>
                  <Pequeno tone='subtle'>
                    {entry.type === 'lesson_completed'
                      ? 'Aula concluída'
                      : entry.type === 'lesson_accessed'
                        ? 'Aula acessada'
                        : 'Atividade enviada'}
                    {` · ${formatarDataHora(entry.timestamp)}`}
                  </Pequeno>
                </View>
                <Botao
                  label='Abrir'
                  variant='ghost'
                  size='small'
                  fullWidth={false}
                  onPress={() => {
                    if (entry.type === 'activity_submitted') {
                      router.push({ pathname: '/atividade/[activityId]', params: { activityId: entry.attempt.activityId } })
                      return
                    }
                    router.push({ pathname: '/aula/[lessonId]', params: { lessonId: entry.lesson.id } })
                  }}
                />
              </View>
            </Cartao>
          ))}
        </View>
      )}
    </Tela>
  )
}

const estilos = StyleSheet.create({
  titulo: {
    marginTop: Espacamentos.pequeno1,
    marginBottom: Espacamentos.pequeno1,
  },
  cartaoGeral: {
    marginTop: Espacamentos.grande1,
  },
  infoGeral: {
    marginTop: Espacamentos.medio2,
    gap: Espacamentos.pequeno2,
  },
  itemInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.pequeno2,
  },
  botaoRevisao: {
    marginTop: Espacamentos.medio2,
  },
  secao: {
    marginTop: Espacamentos.grande2,
  },
  cartaoCurso: {
    marginBottom: Espacamentos.medio1,
  },
  progressoCurso: {
    marginTop: Espacamentos.medio1,
  },
  infoCurso: {
    marginTop: Espacamentos.pequeno2,
  },
  cartaoHistorico: {
    marginBottom: Espacamentos.pequeno2,
  },
  linhaHistorico: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.medio1,
  },
  textoHistorico: {
    flex: 1,
  },
})
