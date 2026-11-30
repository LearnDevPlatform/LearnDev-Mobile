import type { NomeIconeTipo } from '@/types/Comum'
import { useCallback } from 'react'
import { StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Tela } from '@/components/interface/Tela'
import { Cartao } from '@/components/interface/Cartao'
import { Botao } from '@/components/interface/Botao'
import { Aviso } from '@/components/interface/Aviso'
import { CabecalhoSecao } from '@/components/interface/CabecalhoSecao'
import { BarraProgresso } from '@/components/interface/BarraProgresso'
import { TelaErro, TelaCarregando } from '@/components/interface/EstadosTela'
import { Corpo, CorpoForte, Rotulo, Pequeno, Titulo } from '@/components/interface/Tipografia'
import { CartaoCurso } from '@/components/educacao/CartoesCatalogo'
import { TamanhosIcone, Raios, Espacamentos } from '@/constants/Medidas'
import { useAutenticacao } from '@/hooks/useAutenticacao'
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos'
import { useEducacao } from '@/hooks/useEducacao'
import { useProgresso } from '@/hooks/useProgresso'
import { useAtividade } from '@/hooks/useAtividade'
import type {
  CursoTipo,
  AulaTipo,
  ProgressoAulaTipo,
  TentativaAtividadeTipo,
  DominioConceitoTipo,
  VisaoGeralProgressoCursoTipo,
  UltimaAulaAcessadaTipo,
  ResumoAprendizadoTipo,
} from '@/types/Educacao'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'

/*
  Início — equivalente ao painel do estudante no Web.

  Reúne, em uma leitura só, tudo que orienta a próxima ação: retomar a última
  aula, ver os cursos em andamento e conferir o resumo de estudo. Os cálculos
  usam as mesmas funções de progressService empregadas pelo Web, sobre os
  mesmos documentos do Firestore.
*/
type DashboardData = {
  summary: ResumoAprendizadoTipo
  coursesInProgress: VisaoGeralProgressoCursoTipo[]
  lastAccessed: UltimaAulaAcessadaTipo<AulaTipo> | null
  suggestedCourses: CursoTipo[]
  conceptsNeedingReview: number
}

export default function Inicio() {
  const { getCatalogOverview } = useEducacao()
  const { getCoursesInProgress, getLastAccessedLesson, getLearningSummary, getUserLessonProgress } =
    useProgresso()
  const { getUserActivityAttempts, getUserConceptMastery } = useAtividade()
  const router = useRouter()
  const { usuarioContexto } = useAutenticacao()
  const uid = usuarioContexto?.id

  const loadDashboard = useCallback(async (): Promise<DashboardData> => {
    if (!uid) throw new Error('Sua sessão expirou. Entre novamente para continuar.')

    const [catalog, progressItems, activityAttempts, conceptMastery] = await Promise.all([
      getCatalogOverview({ includeLessons: true }),
      getUserLessonProgress(uid),
      getUserActivityAttempts(uid),
      getUserConceptMastery(uid),
    ])

    const typedProgress: ProgressoAulaTipo[] = progressItems
    const typedAttempts: TentativaAtividadeTipo[] = activityAttempts
    const typedMastery: DominioConceitoTipo[] = conceptMastery

    const coursesInProgress = getCoursesInProgress(catalog.courses, catalog.lessons, typedProgress)
    const startedCourseIds = new Set(coursesInProgress.map((course) => course.id))

    return {
      summary: getLearningSummary(catalog.lessons, typedProgress, typedAttempts, typedMastery),
      coursesInProgress,
      lastAccessed: getLastAccessedLesson(typedProgress, catalog.lessons),
      suggestedCourses: catalog.courses.filter((course) => !startedCourseIds.has(course.id)).slice(0, 3),
      conceptsNeedingReview: typedMastery.filter((item) => item.needsReview === true).length,
    }
  }, [uid])

  const { data, isLoading, isRefreshing, error, reload, refresh } = useDadosAssincronos<DashboardData>(
    loadDashboard,
    [uid],
    { enabled: Boolean(uid) }
  )

  if (isLoading) return <TelaCarregando fullScreen message='Carregando seu painel...' />
  if (error) return <TelaErro fullScreen message={error.message} onRetry={() => void reload()} />
  if (!data)
    return (
      <TelaErro
        fullScreen
        message='Não foi possível carregar seu painel agora.'
        onRetry={() => void reload()}
      />
    )

  const firstName = (usuarioContexto?.displayName ?? '').trim().split(/\s+/)[0] ?? ''

  return (
    <Tela onRefresh={() => void refresh()} isRefreshing={isRefreshing}>
      <Rotulo tone='primary'>Seu painel</Rotulo>
      <Titulo style={estilos.saudacao}>{firstName ? `Olá, ${firstName}` : 'Olá'}</Titulo>
      <Corpo tone='muted'>Retome de onde parou. O que você faz aqui aparece também no LearnDev Web.</Corpo>

      <View style={estilos.gradeResumo}>
        <SummaryTile
          icon='book-check-outline'
          value={`${data.summary.completedLessons}/${data.summary.totalLessons}`}
          label='Aulas concluídas'
        />
        <SummaryTile
          icon='clipboard-check-outline'
          value={String(data.summary.activitiesPerformed)}
          label='Atividades enviadas'
        />
        <SummaryTile
          icon='refresh-circle'
          value={String(data.summary.conceptsNeedingReview)}
          label='Conceitos a revisar'
          tone={data.summary.conceptsNeedingReview > 0 ? 'warning' : 'success'}
        />
      </View>

      {data.conceptsNeedingReview > 0 && (
        <Aviso
          tone='warning'
          message={`Você tem ${data.conceptsNeedingReview} ${data.conceptsNeedingReview === 1 ? 'conceito' : 'conceitos'} marcado para revisão.`}
        />
      )}
      {data.conceptsNeedingReview > 0 && (
        <Botao
          label='Ver conceitos para revisar'
          icon='refresh'
          variant='secondary'
          onPress={() => router.push('/revisao')}
          style={estilos.botaoRevisao}
        />
      )}

      {data.lastAccessed && (
        <View style={estilos.secao}>
          <CabecalhoSecao eyebrow='Continuar' title='Última aula acessada' />
          <Cartao
            highlighted
            onPress={() => router.push({ pathname: '/aula/[lessonId]', params: { lessonId: data.lastAccessed?.lesson.id ?? '' } })}
            accessibilityLabel={`Continuar a aula ${data.lastAccessed.lesson.title}`}
          >
            <View style={estilos.linhaContinuar}>
              <View style={estilos.iconeContinuar}>
                <MaterialDesignIcons
                  name='play-circle-outline'
                  size={TamanhosIcone.grande}
                  color={Cores.primaria}
                />
              </View>
              <View style={estilos.textoContinuar}>
                <CorpoForte numberOfLines={2}>{data.lastAccessed.lesson.title}</CorpoForte>
                <Pequeno tone='muted'>
                  {data.lastAccessed.progress.status === 'completed'
                    ? 'Aula concluída — revisar'
                    : 'Em andamento'}
                </Pequeno>
              </View>
              <MaterialDesignIcons
                name='chevron-right'
                size={TamanhosIcone.medio}
                color={Cores.textoDiscreto}
              />
            </View>
            {(data.lastAccessed.lesson.steps?.length ?? 0) > 0 && (
              <View style={estilos.progressoContinuar}>
                <BarraProgresso
                  percentage={Math.round(
                    ((data.lastAccessed.progress.completedSteps ?? 0) /
                      Math.max(data.lastAccessed.lesson.steps?.length ?? 1, 1)) *
                      100
                  )}
                  label='Passos da aula'
                />
              </View>
            )}
          </Cartao>
        </View>
      )}

      {data.coursesInProgress.length > 0 && (
        <View style={estilos.secao}>
          <CabecalhoSecao
            eyebrow='Em andamento'
            title='Seus cursos'
            actionLabel='Ver progresso'
            onAction={() => router.push('/progresso')}
          />
          {data.coursesInProgress.map((course) => (
            <CartaoCurso
              key={course.id}
              course={course}
              progress={course.progress}
              onPress={() => router.push({ pathname: '/curso/[slug]', params: { slug: course.slug } })}
            />
          ))}
        </View>
      )}

      {data.suggestedCourses.length > 0 && (
        <View style={estilos.secao}>
          <CabecalhoSecao
            eyebrow='Para começar'
            title='Cursos sugeridos'
            actionLabel='Ver trilhas'
            onAction={() => router.push('/trilhas')}
          />
          {data.suggestedCourses.map((course) => (
            <CartaoCurso
              key={course.id}
              course={course}
              onPress={() => router.push({ pathname: '/curso/[slug]', params: { slug: course.slug } })}
            />
          ))}
        </View>
      )}

      {data.coursesInProgress.length === 0 && data.suggestedCourses.length === 0 && (
        <View style={estilos.secao}>
          <Cartao>
            <CorpoForte>Nenhum curso publicado ainda</CorpoForte>
            <Corpo tone='muted' style={estilos.textoVazio}>
              Assim que o conteúdo for publicado no Firebase, as trilhas e os cursos aparecem aqui
              automaticamente.
            </Corpo>
          </Cartao>
        </View>
      )}
    </Tela>
  )
}

interface SummaryTileProps {
  icon: NomeIconeTipo
  value: string
  label: string
  tone?: 'primary' | 'success' | 'warning'
}

function SummaryTile({ icon, value, label, tone = 'primary' }: SummaryTileProps) {
  const accent = tone === 'success' ? Cores.sucesso : tone === 'warning' ? Cores.aviso : Cores.primaria
  const background =
    tone === 'success' ? Cores.sucessoSuave : tone === 'warning' ? Cores.avisoSuave : Cores.primariaSuave

  return (
    <View style={estilos.bloco}>
      <View style={[estilos.iconeBloco, { backgroundColor: background }]}>
        <MaterialDesignIcons name={icon} size={TamanhosIcone.medio} color={accent} />
      </View>
      <CorpoForte>{value}</CorpoForte>
      <Pequeno tone='subtle' numberOfLines={2}>
        {label}
      </Pequeno>
    </View>
  )
}

const estilos = StyleSheet.create({
  saudacao: {
    marginTop: Espacamentos.pequeno1,
    marginBottom: Espacamentos.pequeno1,
  },
  gradeResumo: {
    flexDirection: 'row',
    gap: Espacamentos.pequeno2,
    marginTop: Espacamentos.grande1,
    marginBottom: Espacamentos.medio2,
  },
  bloco: {
    flex: 1,
    borderRadius: Raios.medio,
    borderWidth: 1,
    padding: Espacamentos.medio1,
    gap: Espacamentos.pequeno1,
    backgroundColor: Cores.superficie,
    borderColor: Cores.borda,
  },
  iconeBloco: {
    width: 32,
    height: 32,
    borderRadius: Raios.pequeno,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Espacamentos.pequeno1,
  },
  botaoRevisao: {
    marginBottom: Espacamentos.medio1,
  },
  secao: {
    marginTop: Espacamentos.grande1,
  },
  linhaContinuar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.medio1,
  },
  iconeContinuar: {
    width: 44,
    height: 44,
    borderRadius: Raios.medio,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Cores.primariaSuave,
  },
  textoContinuar: {
    flex: 1,
  },
  progressoContinuar: {
    marginTop: Espacamentos.medio1,
  },
  textoVazio: {
    marginTop: Espacamentos.pequeno1,
  },
})
