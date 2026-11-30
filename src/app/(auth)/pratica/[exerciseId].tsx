import type { NomeIconeTipo } from '@/types/Comum'
import { useCallback, useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Tela } from '@/components/interface/Tela'
import { Selo, Etiqueta } from '@/components/interface/Selo'
import { Botao } from '@/components/interface/Botao'
import { Cartao } from '@/components/interface/Cartao'
import { BlocoCodigo } from '@/components/interface/BlocoCodigo'
import { Aviso } from '@/components/interface/Aviso'
import { CabecalhoSecao } from '@/components/interface/CabecalhoSecao'
import { CampoTexto } from '@/components/interface/CampoTexto'
import { TelaErro, TelaVazia, TelaCarregando } from '@/components/interface/EstadosTela'
import { Corpo, CorpoForte, Rotulo, Pequeno, Titulo } from '@/components/interface/Tipografia'
import { EditorOrdemEtapas } from '@/components/educacao/EditorOrdemEtapas'
import { ROTULOS_DIFICULDADE, MENSAGENS_VAZIAS, ROTULOS_STATUS_PRATICA } from '@/constants/Rotulos'
import { TamanhosIcone, Espacamentos } from '@/constants/Medidas'
import { useAutenticacao } from '@/hooks/useAutenticacao'
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos'
import { useExercicioPratico } from '@/hooks/useExercicioPratico'
import type {
  TentativaPraticaTipo,
  DadosTelaExercicioPraticoTipo,
  StatusResultadoPraticaTipo,
  TentativaPraticaEnviadaTipo,
} from '@/types/Educacao'
import { useFormatacao } from '@/hooks/useFormatacao'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'

/*
  Exercício prático de pseudocódigo.

  Três formatos, os mesmos do Web: completar uma lacuna (complete_code),
  escrever a solução (write_code) e ordenar as etapas (order_steps).
  A avaliação é feita por submitPracticalAttempt, que reaproveita
  practicalExerciseValidation e grava em users/{uid}/practicalAttempts.
*/
type PracticeScreenData = {
  view: DadosTelaExercicioPraticoTipo | null
  attempts: TentativaPraticaTipo[]
}

const STATUS_TONE: Readonly<Record<StatusResultadoPraticaTipo, 'success' | 'warning' | 'danger'>> = {
  correct: 'success',
  partially_correct: 'warning',
  needs_revision: 'danger',
}

const STATUS_ICON: Readonly<Record<StatusResultadoPraticaTipo, NomeIconeTipo>> = {
  correct: 'check-decagram-outline',
  partially_correct: 'progress-wrench',
  needs_revision: 'lightbulb-alert-outline',
}

export default function Pratica() {
  const { formatarDataHora } = useFormatacao()
  const { getPracticalAttempts, getPracticalExerciseViewData, submitPracticalAttempt } = useExercicioPratico()
  const router = useRouter()
  const { exerciseId } = useLocalSearchParams<{ exerciseId: string }>()
  const { usuarioContexto } = useAutenticacao()
  const uid = usuarioContexto?.id

  const [answerText, setAnswerText] = useState<string>('')
  const [order, setOrder] = useState<string[]>([])
  const [result, setResult] = useState<TentativaPraticaEnviadaTipo | null>(null)
  const [submitError, setSubmitError] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [isSolutionVisible, setIsSolutionVisible] = useState<boolean>(false)

  const loadExercise = useCallback(async (): Promise<PracticeScreenData> => {
    if (!exerciseId || !uid) return { view: null, attempts: [] }
    const [view, attempts] = await Promise.all([
      getPracticalExerciseViewData(exerciseId),
      getPracticalAttempts(uid, exerciseId),
    ])
    return { view, attempts }
  }, [exerciseId, uid])

  const { data, isLoading, error, reload } = useDadosAssincronos<PracticeScreenData>(loadExercise, [
    exerciseId,
    uid,
  ])

  // Prepara a ordem inicial e o código inicial quando o exercício chega.
  useEffect(() => {
    const exercise = data?.view?.exercise
    if (!exercise) return
    if (exercise.type === 'order_steps') setOrder(exercise.steps.map((step) => step.id))
    else if (exercise.starterCode) setAnswerText(exercise.starterCode)
  }, [data])

  if (isLoading) return <TelaCarregando fullScreen message='Carregando a prática...' />
  if (error) return <TelaErro fullScreen message={error.message} onRetry={() => void reload()} />
  if (!data?.view) {
    return (
      <Tela centered>
        <TelaVazia
          icon='code-not-equal'
          title='Prática não encontrada'
          message='Este exercício não está publicado ou o endereço mudou.'
          actionLabel='Voltar'
          onAction={() => router.back()}
        />
      </Tela>
    )
  }

  const { exercise, concepts } = data.view
  const isOrderExercise = exercise.type === 'order_steps'
  const canSubmit = isOrderExercise ? order.length > 0 : answerText.trim() !== ''

  // Cor de destaque do resultado, conforme o status devolvido pela avaliação.
  function statusColor(status: StatusResultadoPraticaTipo): string {
    if (status === 'correct') return Cores.sucesso
    if (status === 'partially_correct') return Cores.aviso
    return Cores.perigo
  }

  async function handleSubmit(): Promise<void> {
    if (isSubmitting || !canSubmit) return
    setSubmitError('')
    setIsSubmitting(true)
    try {
      const response = isOrderExercise
        ? { kind: 'ordered_steps', orderedStepIds: order }
        : { kind: 'text', text: answerText }
      const submitted = await submitPracticalAttempt(exercise, response)
      setResult(submitted)
      await reload()
    } catch (attemptError: unknown) {
      setSubmitError(
        attemptError instanceof Error ? attemptError.message : 'Não foi possível registrar sua prática agora.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleRetry(): void {
    setResult(null)
    setSubmitError('')
    setIsSolutionVisible(false)
    if (isOrderExercise && exercise.type === 'order_steps') setOrder(exercise.steps.map((step) => step.id))
  }

  return (
    <Tela withBottomInset>
      <Rotulo tone='primary'>Prática</Rotulo>
      <Titulo style={estilos.titulo}>{exercise.title}</Titulo>
      <Corpo tone='muted' style={estilos.instrucoes}>
        {exercise.instructions}
      </Corpo>

      <View style={estilos.selos}>
        {exercise.difficulty ? (
          <Selo
            label={ROTULOS_DIFICULDADE[exercise.difficulty] ?? exercise.difficulty}
            tone='neutral'
            icon='speedometer'
          />
        ) : null}
        {data.attempts.length > 0 && (
          <Selo
            label={`${data.attempts.length} ${data.attempts.length === 1 ? 'tentativa' : 'tentativas'}`}
            tone='neutral'
            icon='history'
          />
        )}
      </View>

      {concepts.length > 0 && (
        <View style={estilos.linhaOpcao}>
          {concepts.map((concept) => (
            <Etiqueta key={concept.id} label={concept.name} />
          ))}
        </View>
      )}

      {submitError !== '' && <Aviso tone='error' message={submitError} />}

      <Cartao style={estilos.cartaoResposta}>
        {isOrderExercise && exercise.type === 'order_steps' ? (
          <>
            <CorpoForte>Coloque as etapas na ordem correta</CorpoForte>
            <EditorOrdemEtapas
              items={exercise.steps}
              order={order}
              onChange={setOrder}
              disabled={result !== null}
            />
          </>
        ) : (
          <>
            <CorpoForte>
              {exercise.type === 'complete_code' ? 'Complete a lacuna' : 'Escreva sua solução'}
            </CorpoForte>
            <CampoTexto
              label='Sua resposta'
              value={answerText}
              onChangeText={setAnswerText}
              placeholder={
                exercise.type === 'complete_code'
                  ? 'Trecho que completa a lacuna'
                  : 'Escreva o pseudocódigo linha por linha'
              }
              multiline={exercise.type !== 'complete_code'}
              numberOfLines={exercise.type === 'complete_code' ? 2 : 8}
              monospace
              autoCapitalize='none'
              editable={result === null}
              maxLength={3000}
              showCounter={exercise.type !== 'complete_code'}
              style={estilos.campoResposta}
            />
          </>
        )}
      </Cartao>

      {result && (
        <Cartao style={[estilos.cartaoResultado, { borderColor: statusColor(result.status) }]}>
          <View style={estilos.cabecalhoResultado}>
            <MaterialDesignIcons
              name={STATUS_ICON[result.status]}
              size={TamanhosIcone.extraGrande}
              color={statusColor(result.status)}
            />
            <View style={estilos.textoResultado}>
              <CorpoForte tone={STATUS_TONE[result.status]}>
                {ROTULOS_STATUS_PRATICA[result.status]}
              </CorpoForte>
              <Pequeno tone='muted'>{result.message}</Pequeno>
            </View>
          </View>

          {result.missingCriteria.length > 0 && (
            <View style={estilos.criterios}>
              <Rotulo tone='subtle'>Ainda falta</Rotulo>
              {result.missingCriteria.map((criterion, index) => (
                <View key={`missing-${index}`} style={estilos.linhaCriterio}>
                  <MaterialDesignIcons name='circle-small' size={TamanhosIcone.medio} color={Cores.aviso} />
                  <Pequeno tone='muted' style={estilos.textoCriterio}>
                    {criterion}
                  </Pequeno>
                </View>
              ))}
            </View>
          )}

          {result.hint ? <Pequeno tone='muted' style={estilos.dica}>{`Dica: ${result.hint}`}</Pequeno> : null}
          {result.explanation ? (
            <Pequeno tone='muted' style={estilos.dica}>
              {result.explanation}
            </Pequeno>
          ) : null}

          {isSolutionVisible ? (
            <BlocoCodigo caption='Uma solução possível' code={exercise.possibleSolution} />
          ) : (
            <Botao
              label='Ver uma solução possível'
              variant='secondary'
              size='small'
              icon='eye-outline'
              fullWidth={false}
              onPress={() => setIsSolutionVisible(true)}
              style={estilos.botaoSolucao}
            />
          )}
        </Cartao>
      )}

      {result === null ? (
        <Botao
          label='Verificar solução'
          icon='check'
          onPress={() => void handleSubmit()}
          disabled={!canSubmit}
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
            onPress={() => router.replace({ pathname: '/aula/[lessonId]', params: { lessonId: exercise.lessonId } })}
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
                  name={STATUS_ICON[attempt.resultStatus]}
                  size={TamanhosIcone.medio}
                  color={statusColor(attempt.resultStatus)}
                />
                <View style={estilos.textoTentativa}>
                  <CorpoForte>{ROTULOS_STATUS_PRATICA[attempt.resultStatus]}</CorpoForte>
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
  },
  linhaOpcao: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Espacamentos.pequeno1,
    marginTop: Espacamentos.pequeno2,
  },
  cartaoResposta: {
    marginTop: Espacamentos.medio2,
  },
  campoResposta: {
    marginTop: Espacamentos.medio1,
  },
  cartaoResultado: {
    marginTop: Espacamentos.medio2,
  },
  cabecalhoResultado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.medio1,
  },
  textoResultado: {
    flex: 1,
  },
  criterios: {
    marginTop: Espacamentos.medio1,
  },
  linhaCriterio: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  textoCriterio: {
    flex: 1,
  },
  dica: {
    marginTop: Espacamentos.pequeno2,
  },
  botaoSolucao: {
    marginTop: Espacamentos.medio1,
  },
  enviar: {
    marginTop: Espacamentos.medio2,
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
