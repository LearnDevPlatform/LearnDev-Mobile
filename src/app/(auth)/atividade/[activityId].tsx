import { useCallback, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Tela } from '@/components/interface/Tela'
import { Selo } from '@/components/interface/Selo'
import { Botao } from '@/components/interface/Botao'
import { Cartao } from '@/components/interface/Cartao'
import { Aviso } from '@/components/interface/Aviso'
import { CartaoOpcao } from '@/components/interface/CartaoOpcao'
import { CabecalhoSecao } from '@/components/interface/CabecalhoSecao'
import { TelaErro, TelaVazia, TelaCarregando } from '@/components/interface/EstadosTela'
import { Corpo, CorpoForte, Rotulo, Pequeno, Titulo } from '@/components/interface/Tipografia'
import { ROTULOS_DIFICULDADE, MENSAGENS_VAZIAS } from '@/constants/Rotulos'
import { TamanhosIcone, Espacamentos } from '@/constants/Medidas'
import { useAutenticacao } from '@/hooks/useAutenticacao'
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos'
import { useAtividade } from '@/hooks/useAtividade'
import type {
  AtividadeTipo,
  RespostasAtividadeTipo,
  TentativaAtividadeTipo,
  RetornoAtividadeTipo,
  QuestaoAtividadeTipo,
  TentativaAtividadeEnviadaTipo,
} from '@/types/Educacao'
import { useFormatacao } from '@/hooks/useFormatacao'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'

/*
  Atividade objetiva.

  A correção e o registro da tentativa usam submitActivityAttempt, o mesmo
  serviço do Web: ele corrige localmente, grava em
  users/{uid}/activityAttempts e atualiza users/{uid}/conceptMastery na
  mesma transação — é daí que sai a recomendação de revisão.
*/
type ActivityScreenData = {
  activity: AtividadeTipo | null
  attempts: TentativaAtividadeTipo[]
}

function getQuestionState(
  question: QuestaoAtividadeTipo,
  answers: RespostasAtividadeTipo,
  feedback: RetornoAtividadeTipo | undefined,
  optionId: string | boolean
): 'default' | 'selected' | 'correct' | 'incorrect' {
  const selected = answers[question.id]
  const isSelected = selected === optionId

  if (!feedback) return isSelected ? 'selected' : 'default'
  if (isSelected) return feedback.isCorrect ? 'correct' : 'incorrect'
  if (optionId === question.correctAnswer) return 'correct'
  return 'default'
}

export default function Atividade() {
  const { formatarDataHora } = useFormatacao()
  const { getActivity, getActivityAttempts, submitActivityAttempt } = useAtividade()
  const router = useRouter()
  const { activityId } = useLocalSearchParams<{ activityId: string }>()
  const { usuarioContexto } = useAutenticacao()
  const uid = usuarioContexto?.id

  const [answers, setAnswers] = useState<RespostasAtividadeTipo>({})
  const [result, setResult] = useState<TentativaAtividadeEnviadaTipo | null>(null)
  const [submitError, setSubmitError] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)

  const loadActivity = useCallback(async (): Promise<ActivityScreenData> => {
    if (!activityId || !uid) return { activity: null, attempts: [] }
    const [activity, attempts] = await Promise.all([
      getActivity(activityId),
      getActivityAttempts(uid, activityId),
    ])
    return { activity, attempts }
  }, [activityId, uid])

  const { data, isLoading, error, reload } = useDadosAssincronos<ActivityScreenData>(loadActivity, [
    activityId,
    uid,
  ])

  if (isLoading) return <TelaCarregando fullScreen message='Carregando a atividade...' />
  if (error) return <TelaErro fullScreen message={error.message} onRetry={() => void reload()} />
  if (!data?.activity) {
    return (
      <Tela centered>
        <TelaVazia
          icon='clipboard-off-outline'
          title='Atividade não encontrada'
          message='Esta atividade não está publicada ou o endereço mudou.'
          actionLabel='Voltar'
          onAction={() => router.back()}
        />
      </Tela>
    )
  }

  const activity = data.activity
  const feedbackByQuestion = new Map((result?.feedback ?? []).map((item) => [item.questionId, item]))
  const answeredCount = activity.questions.filter((question) => answers[question.id] !== undefined).length
  const isComplete = answeredCount === activity.questions.length

  function selectAnswer(questionId: string, value: string | boolean): void {
    if (result) return
    setAnswers((current) => ({ ...current, [questionId]: value }))
  }

  async function handleSubmit(): Promise<void> {
    if (isSubmitting || !isComplete) return
    setSubmitError('')
    setIsSubmitting(true)
    try {
      const submitted = await submitActivityAttempt(activity, answers)
      setResult(submitted)
      await reload()
    } catch (attemptError: unknown) {
      setSubmitError(
        attemptError instanceof Error ? attemptError.message : 'Não foi possível enviar sua tentativa agora.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleRetry(): void {
    setAnswers({})
    setResult(null)
    setSubmitError('')
  }

  return (
    <Tela withBottomInset>
      <Rotulo tone='primary'>Atividade</Rotulo>
      <Titulo style={estilos.titulo}>{activity.title}</Titulo>
      <Corpo tone='muted' style={estilos.instrucoes}>
        {activity.instructions}
      </Corpo>

      <View style={estilos.selos}>
        <Selo
          label={`${activity.questions.length} ${activity.questions.length === 1 ? 'questão' : 'questões'}`}
          tone='primary'
          icon='help-circle-outline'
        />
        {data.attempts.length > 0 && (
          <Selo
            label={`${data.attempts.length} ${data.attempts.length === 1 ? 'tentativa' : 'tentativas'}`}
            tone='neutral'
            icon='history'
          />
        )}
      </View>

      {submitError !== '' && <Aviso tone='error' message={submitError} />}

      {result && (
        <Cartao
          style={[
            estilos.cartaoResultado,
            { borderColor: result.correctCount === result.totalQuestions ? Cores.sucesso : Cores.aviso },
          ]}
        >
          <View style={estilos.cabecalhoResultado}>
            <MaterialDesignIcons
              name={result.correctCount === result.totalQuestions ? 'trophy-outline' : 'chart-donut'}
              size={TamanhosIcone.extraGrande}
              color={result.correctCount === result.totalQuestions ? Cores.sucesso : Cores.aviso}
            />
            <View style={estilos.textoResultado}>
              <CorpoForte>{`${result.correctCount} de ${result.totalQuestions} corretas`}</CorpoForte>
              <Pequeno tone='muted'>
                {result.correctCount === result.totalQuestions
                  ? 'Todos os conceitos desta atividade ficaram registrados como dominados.'
                  : 'Os conceitos com erro entraram na sua lista de revisão.'}
              </Pequeno>
            </View>
          </View>
        </Cartao>
      )}

      {activity.questions.map((question, index) => {
        const feedback = feedbackByQuestion.get(question.id)
        return (
          <Cartao key={question.id} style={estilos.questao}>
            <View style={estilos.cabecalhoQuestao}>
              <Rotulo tone='subtle'>{`Questão ${index + 1}`}</Rotulo>
              {question.difficulty ? (
                <Selo
                  label={ROTULOS_DIFICULDADE[question.difficulty] ?? question.difficulty}
                  tone='neutral'
                />
              ) : null}
            </View>
            <CorpoForte style={estilos.enunciado}>{question.prompt}</CorpoForte>

            {question.type === 'multiple-choice' ? (
              question.options.map((option) => (
                <CartaoOpcao
                  key={option.id}
                  label={option.label}
                  state={getQuestionState(question, answers, feedback, option.id)}
                  disabled={result !== null}
                  onPress={() => selectAnswer(question.id, option.id)}
                />
              ))
            ) : (
              <>
                <CartaoOpcao
                  label='Verdadeiro'
                  state={getQuestionState(question, answers, feedback, true)}
                  disabled={result !== null}
                  onPress={() => selectAnswer(question.id, true)}
                />
                <CartaoOpcao
                  label='Falso'
                  state={getQuestionState(question, answers, feedback, false)}
                  disabled={result !== null}
                  onPress={() => selectAnswer(question.id, false)}
                />
              </>
            )}

            {feedback && (
              <View style={estilos.retorno}>
                <Aviso tone={feedback.isCorrect ? 'success' : 'warning'} message={feedback.message} />
                {!feedback.isCorrect && feedback.hint ? (
                  <Pequeno tone='muted'>{`Dica: ${feedback.hint}`}</Pequeno>
                ) : null}
              </View>
            )}
          </Cartao>
        )
      })}

      {result === null ? (
        <Botao
          label={
            isComplete
              ? 'Enviar respostas'
              : `Responda todas as questões (${answeredCount}/${activity.questions.length})`
          }
          icon='send'
          onPress={() => void handleSubmit()}
          disabled={!isComplete}
          isLoading={isSubmitting}
          style={estilos.enviar}
        />
      ) : (
        <>
          <Botao label='Nova tentativa' icon='refresh' onPress={handleRetry} style={estilos.enviar} />
          <Botao
            label='Voltar para a aula'
            variant='secondary'
            icon='book-open-variant'
            onPress={() => router.replace({ pathname: '/aula/[lessonId]', params: { lessonId: activity.lessonId } })}
            style={estilos.acaoSecundaria}
          />
        </>
      )}

      <View style={estilos.historico}>
        <CabecalhoSecao eyebrow='Histórico' title='Suas tentativas' />
        {data.attempts.length === 0 ? (
          <Pequeno tone='subtle'>{MENSAGENS_VAZIAS.attempts}</Pequeno>
        ) : (
          data.attempts.map((attempt) => (
            <Cartao key={attempt.id} style={estilos.tentativa}>
              <View style={estilos.linhaTentativa}>
                <MaterialDesignIcons
                  name='clipboard-text-clock-outline'
                  size={TamanhosIcone.medio}
                  color={Cores.textoSuave}
                />
                <View style={estilos.textoTentativa}>
                  <CorpoForte>{`${attempt.correctCount} de ${attempt.totalQuestions} corretas`}</CorpoForte>
                  <Pequeno tone='subtle'>{formatarDataHora(attempt.submittedAt)}</Pequeno>
                </View>
              </View>
            </Cartao>
          ))
        )}
      </View>
    </Tela>
  )
}

const estilos = StyleSheet.create({
  titulo: {
    marginTop: Espacamentos.pequeno1,
  },
  instrucoes: {
    marginTop: Espacamentos.pequeno2,
  },
  selos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Espacamentos.pequeno1,
    marginTop: Espacamentos.medio1,
    marginBottom: Espacamentos.medio2,
  },
  cartaoResultado: {
    marginBottom: Espacamentos.medio2,
  },
  cabecalhoResultado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.medio1,
  },
  textoResultado: {
    flex: 1,
  },
  questao: {
    marginBottom: Espacamentos.medio2,
  },
  cabecalhoQuestao: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Espacamentos.pequeno2,
  },
  enunciado: {
    marginBottom: Espacamentos.medio1,
  },
  retorno: {
    marginTop: Espacamentos.pequeno2,
  },
  enviar: {
    marginTop: Espacamentos.pequeno2,
  },
  acaoSecundaria: {
    marginTop: Espacamentos.pequeno2,
  },
  historico: {
    marginTop: Espacamentos.extraGrande1,
  },
  tentativa: {
    marginBottom: Espacamentos.pequeno2,
  },
  linhaTentativa: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.medio1,
  },
  textoTentativa: {
    flex: 1,
  },
})
