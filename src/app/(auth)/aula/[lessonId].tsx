import { useCallback, useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Tela } from '@/components/interface/Tela'
import { Selo, Etiqueta } from '@/components/interface/Selo'
import { Botao } from '@/components/interface/Botao'
import { Cartao } from '@/components/interface/Cartao'
import { Aviso } from '@/components/interface/Aviso'
import { BarraProgresso } from '@/components/interface/BarraProgresso'
import { CabecalhoSecao } from '@/components/interface/CabecalhoSecao'
import { TelaErro, TelaVazia, TelaCarregando } from '@/components/interface/EstadosTela'
import { Corpo, CorpoForte, Rotulo, Pequeno, Titulo } from '@/components/interface/Tipografia'
import { ConteudoAula, SecoesAula } from '@/components/educacao/SecoesAula'
import { EtapaInterativa } from '@/components/educacao/EtapaInterativa'
import { TamanhosIcone, Espacamentos } from '@/constants/Medidas'
import { useAutenticacao } from '@/hooks/useAutenticacao'
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos'
import { useEducacao } from '@/hooks/useEducacao'
import { useAulaInterativa } from '@/hooks/useAulaInterativa'
import { useProgresso } from '@/hooks/useProgresso'
import type { EtapaAulaInterativaTipo, EstadoProgressoAulaTipo, DadosTelaAulaTipo } from '@/types/Educacao'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'

/*
  Tela da aula.

  Duas formas de conteúdo, as mesmas do Web:

  1. Aulas com steps → sequência interativa, um passo por tela. O avanço grava
     currentStep e completedSteps em users/{uid}/lessonProgress/{lessonId}
     por markInteractiveLessonStep; ao concluir o último passo, o documento
     passa a status: 'completed'.
  2. Aulas sem steps → conteúdo textual e seções. A abertura registra acesso
     com markLessonStarted, igual ao Web.

  No fim aparecem as atividades objetivas e os exercícios práticos vinculados,
  além da navegação para a aula anterior e a seguinte.
*/
type LessonScreenData = {
  view: DadosTelaAulaTipo
  progress: EstadoProgressoAulaTipo
}

export default function Aula() {
  const { getLessonViewData } = useEducacao()
  const { getInteractiveSteps } = useAulaInterativa()
  const { markInteractiveLessonStep, markLessonStarted, normalizeInteractiveLessonProgress } = useProgresso()
  const router = useRouter()
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>()
  const { usuarioContexto } = useAutenticacao()
  const uid = usuarioContexto?.id

  const [currentStep, setCurrentStep] = useState<number>(0)
  const [completedSteps, setCompletedSteps] = useState<number>(0)
  const [isSavingStep, setIsSavingStep] = useState<boolean>(false)
  const [stepError, setStepError] = useState<string>('')

  const loadLesson = useCallback(async (): Promise<LessonScreenData | null> => {
    if (!lessonId || !uid) return null

    const view = await getLessonViewData(lessonId)
    if (!view) return null

    // Registrar o acesso é o que mantém "última aula acessada" e o progresso do
    // curso em sincronia com o Web.
    const progress = await markLessonStarted(uid, view.lesson)
    return { view, progress }
  }, [lessonId, uid])

  const { data, isLoading, error, reload } = useDadosAssincronos<LessonScreenData | null>(loadLesson, [
    lessonId,
    uid,
  ])

  // Sincroniza o passo atual com o que veio do Firestore.
  useEffect(() => {
    if (!data) return
    const normalized = normalizeInteractiveLessonProgress(
      {
        status: data.progress.status,
        ...(data.progress.currentStep === undefined ? {} : { currentStep: data.progress.currentStep }),
        ...(data.progress.completedSteps === undefined
          ? {}
          : { completedSteps: data.progress.completedSteps }),
      },
      data.view.lesson
    )
    setCurrentStep(normalized.currentStep)
    setCompletedSteps(normalized.completedSteps)
  }, [data])

  if (isLoading) return <TelaCarregando fullScreen message='Abrindo a aula...' />
  if (error) return <TelaErro fullScreen message={error.message} onRetry={() => void reload()} />
  if (!data) {
    return (
      <Tela centered>
        <TelaVazia
          icon='book-off-outline'
          title='Aula não encontrada'
          message='Esta aula não está publicada ou o endereço mudou.'
          actionLabel='Voltar'
          onAction={() => router.back()}
        />
      </Tela>
    )
  }

  const { lesson, course, concepts, activities, practicalExercises, previousLesson, nextLesson } = data.view
  const steps: EtapaAulaInterativaTipo[] = getInteractiveSteps(lesson)
  const hasSteps = steps.length > 0
  const isLessonCompleted = hasSteps ? completedSteps >= steps.length : data.progress.status === 'completed'
  const activeStep = hasSteps && !isLessonCompleted ? steps[Math.min(currentStep, steps.length - 1)] : null

  async function advanceStep(): Promise<void> {
    if (!uid || !hasSteps || isSavingStep) return
    setStepError('')
    setIsSavingStep(true)

    const stepIndex = Math.min(currentStep, steps.length - 1)
    const nextCompleted = Math.max(completedSteps, stepIndex + 1)
    const nextCurrent = Math.min(stepIndex + 1, steps.length - 1)

    try {
      const saved = await markInteractiveLessonStep(uid, lesson, {
        currentStep: nextCurrent,
        completedSteps: nextCompleted,
      })
      setCurrentStep(saved.currentStep ?? nextCurrent)
      setCompletedSteps(saved.completedSteps ?? nextCompleted)
    } catch (saveError: unknown) {
      setStepError(
        saveError instanceof Error ? saveError.message : 'Não foi possível salvar seu progresso agora.'
      )
    } finally {
      setIsSavingStep(false)
    }
  }

  function restartLesson(): void {
    setCurrentStep(0)
  }

  return (
    <Tela withBottomInset>
      <Rotulo tone='primary'>{course ? course.title : 'Aula'}</Rotulo>
      <Titulo style={estilos.titulo}>{lesson.title}</Titulo>
      {lesson.description ? (
        <Corpo tone='muted' style={estilos.descricao}>
          {lesson.description}
        </Corpo>
      ) : null}

      <View style={estilos.selos}>
        {lesson.estimatedMinutes ? (
          <Selo label={`${lesson.estimatedMinutes} min`} tone='neutral' icon='clock-outline' />
        ) : null}
        {isLessonCompleted ? <Selo label='Concluída' tone='success' icon='check-circle-outline' /> : null}
        {hasSteps ? <Selo label={`${steps.length} passos`} tone='primary' icon='stairs' /> : null}
      </View>

      {concepts.length > 0 && (
        <View style={estilos.conceitos}>
          <Rotulo tone='subtle' style={estilos.rotuloConceitos}>
            Conceitos desta aula
          </Rotulo>
          <View style={estilos.linhaOpcao}>
            {concepts.map((concept) => (
              <Etiqueta key={concept.id} label={concept.name} />
            ))}
          </View>
        </View>
      )}

      {lesson.objectives && lesson.objectives.length > 0 && (
        <Cartao style={estilos.objetivos}>
          <CorpoForte>O que você vai aprender</CorpoForte>
          {lesson.objectives.map((objective, index) => (
            <View key={`objective-${index}`} style={estilos.linhaObjetivo}>
              <MaterialDesignIcons name='target' size={TamanhosIcone.pequeno} color={Cores.primaria} />
              <Corpo tone='muted' style={estilos.textoObjetivo}>
                {objective}
              </Corpo>
            </View>
          ))}
        </Cartao>
      )}

      {hasSteps && (
        <View style={estilos.progressoEtapa}>
          <BarraProgresso
            percentage={Math.round((completedSteps / steps.length) * 100)}
            label={`${completedSteps} de ${steps.length} passos`}
          />
        </View>
      )}

      {stepError !== '' && <Aviso tone='error' message={stepError} />}

      {activeStep ? (
        <Cartao style={estilos.cartaoEtapa}>
          <EtapaInterativa
            step={activeStep}
            position={Math.min(currentStep, steps.length - 1) + 1}
            total={steps.length}
            advanceLabel={currentStep >= steps.length - 1 ? 'Concluir aula' : 'Próximo passo'}
            isSaving={isSavingStep}
            onAdvance={() => void advanceStep()}
          />
        </Cartao>
      ) : hasSteps ? (
        <Cartao style={[estilos.cartaoEtapa, estilos.cartaoEtapaSucesso]}>
          <View style={estilos.cabecalhoConcluido}>
            <MaterialDesignIcons
              name='trophy-outline'
              size={TamanhosIcone.extraGrande}
              color={Cores.sucesso}
            />
            <CorpoForte tone='success'>Aula concluída</CorpoForte>
          </View>
          <Corpo tone='muted' style={estilos.descricao}>
            Seu progresso já está salvo e aparece também no LearnDev Web. Você pode rever os passos quando
            quiser.
          </Corpo>
          <Botao
            label='Rever os passos'
            variant='secondary'
            icon='replay'
            onPress={restartLesson}
            style={estilos.acaoConcluido}
          />
        </Cartao>
      ) : (
        <View style={estilos.conteudoTexto}>
          <ConteudoAula content={lesson.content} />
          <SecoesAula sections={lesson.sections} />
        </View>
      )}

      {lesson.video ? (
        <Cartao style={estilos.secao}>
          <View style={estilos.cabecalhoConcluido}>
            <MaterialDesignIcons name='youtube' size={TamanhosIcone.medio} color={Cores.perigo} />
            <CorpoForte>{lesson.video.title ?? 'Vídeo complementar'}</CorpoForte>
          </View>
          {lesson.video.channelName ? <Pequeno tone='muted'>{lesson.video.channelName}</Pequeno> : null}
          <Pequeno tone='subtle' style={estilos.notaVideo}>
            Este material complementar é hospedado no YouTube e pode ser assistido pelo navegador.
          </Pequeno>
        </Cartao>
      ) : null}

      {activities.length > 0 && (
        <View style={estilos.secao}>
          <CabecalhoSecao eyebrow='Atividades' title='Verifique o que aprendeu' />
          {activities.map((activity) => (
            <Cartao
              key={activity.id}
              onPress={() => router.push({ pathname: '/atividade/[activityId]', params: { activityId: activity.id } })}
              accessibilityLabel={`Atividade ${activity.title}`}
              style={estilos.cartaoLink}
            >
              <View style={estilos.linhaLink}>
                <MaterialDesignIcons
                  name='clipboard-check-outline'
                  size={TamanhosIcone.grande}
                  color={Cores.primaria}
                />
                <View style={estilos.textoLink}>
                  <CorpoForte numberOfLines={2}>{activity.title}</CorpoForte>
                  {activity.description ? (
                    <Pequeno tone='muted' numberOfLines={2}>
                      {activity.description}
                    </Pequeno>
                  ) : null}
                </View>
                <MaterialDesignIcons
                  name='chevron-right'
                  size={TamanhosIcone.medio}
                  color={Cores.textoDiscreto}
                />
              </View>
            </Cartao>
          ))}
        </View>
      )}

      {practicalExercises.length > 0 && (
        <View style={estilos.secao}>
          <CabecalhoSecao eyebrow='Prática' title='Exercícios de pseudocódigo' />
          {practicalExercises.map((exercise) => (
            <Cartao
              key={exercise.id}
              onPress={() => router.push({ pathname: '/pratica/[exerciseId]', params: { exerciseId: exercise.id } })}
              accessibilityLabel={`Prática ${exercise.title}`}
              style={estilos.cartaoLink}
            >
              <View style={estilos.linhaLink}>
                <MaterialDesignIcons name='code-braces' size={TamanhosIcone.grande} color={Cores.destaque} />
                <View style={estilos.textoLink}>
                  <CorpoForte numberOfLines={2}>{exercise.title}</CorpoForte>
                  {exercise.description ? (
                    <Pequeno tone='muted' numberOfLines={2}>
                      {exercise.description}
                    </Pequeno>
                  ) : null}
                </View>
                <MaterialDesignIcons
                  name='chevron-right'
                  size={TamanhosIcone.medio}
                  color={Cores.textoDiscreto}
                />
              </View>
            </Cartao>
          ))}
        </View>
      )}

      <View style={estilos.navegacao}>
        {previousLesson && (
          <Botao
            label='Aula anterior'
            variant='secondary'
            icon='arrow-left'
            onPress={() => router.replace({ pathname: '/aula/[lessonId]', params: { lessonId: previousLesson.id } })}
          />
        )}
        {nextLesson && (
          <Botao
            label='Próxima aula'
            icon='arrow-right'
            onPress={() => router.replace({ pathname: '/aula/[lessonId]', params: { lessonId: nextLesson.id } })}
            style={previousLesson ? estilos.espacoNavegacao : undefined}
          />
        )}
      </View>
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
  conceitos: {
    marginTop: Espacamentos.medio2,
  },
  rotuloConceitos: {
    marginBottom: Espacamentos.pequeno1,
  },
  linhaOpcao: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Espacamentos.pequeno1,
  },
  objetivos: {
    marginTop: Espacamentos.medio2,
  },
  linhaObjetivo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Espacamentos.pequeno2,
    marginTop: Espacamentos.pequeno2,
  },
  textoObjetivo: {
    flex: 1,
  },
  progressoEtapa: {
    marginTop: Espacamentos.grande1,
    marginBottom: Espacamentos.medio1,
  },
  cartaoEtapa: {
    marginTop: Espacamentos.pequeno2,
    paddingVertical: Espacamentos.grande1,
  },
  cabecalhoConcluido: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.pequeno2,
  },
  acaoConcluido: {
    marginTop: Espacamentos.medio2,
  },
  conteudoTexto: {
    marginTop: Espacamentos.pequeno2,
  },
  secao: {
    marginTop: Espacamentos.grande2,
  },
  notaVideo: {
    marginTop: Espacamentos.pequeno2,
  },
  cartaoLink: {
    marginBottom: Espacamentos.pequeno2,
  },
  linhaLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.medio1,
  },
  textoLink: {
    flex: 1,
  },
  navegacao: {
    marginTop: Espacamentos.extraGrande1,
  },
  espacoNavegacao: {
    marginTop: Espacamentos.pequeno2,
  },
  cartaoEtapaSucesso: {
    borderColor: Cores.sucesso,
  },
})
