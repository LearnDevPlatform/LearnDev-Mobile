import type { NomeIconeTipo } from '@/types/Comum'
import { useEffect, useMemo, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { TamanhosIcone, Espacamentos } from '@/constants/Medidas'
import { Botao } from '@/components/interface/Botao'
import { Cartao } from '@/components/interface/Cartao'
import { BlocoCodigo } from '@/components/interface/BlocoCodigo'
import { Aviso } from '@/components/interface/Aviso'
import { CartaoOpcao } from '@/components/interface/CartaoOpcao'
import { CampoTexto } from '@/components/interface/CampoTexto'
import { Corpo, CorpoForte, Rotulo, Pequeno, Subtitulo } from '@/components/interface/Tipografia'
import { EditorOrdemEtapas } from '@/components/educacao/EditorOrdemEtapas'
import { useAulaInterativa } from '@/hooks/useAulaInterativa'
import type {
  EtapaAulaInterativaTipo,
  RespostaEtapaInterativaTipo,
  ResultadoEtapaInterativaTipo,
} from '@/types/Educacao'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'

/*
  Um passo da aula interativa.

  A correção é feita localmente por evaluateInteractiveStep — exatamente a
  mesma função que o Web usa, copiada sem alterações. O componente cuida apenas
  da interação: coletar a resposta, mostrar o resultado e liberar o avanço.

  O passo de explicação não tem resposta: basta continuar.
*/

export interface EtapaInterativaProps {
  step: EtapaAulaInterativaTipo
  // Posição do passo (base 1) e total, para orientação do usuário.
  position: number
  total: number
  // Chamado quando o usuário conclui o passo e quer seguir.
  onAdvance: () => void
  // Rótulo do botão de avanço (muda no último passo).
  advanceLabel: string
  // Bloqueia a interação enquanto o progresso está sendo gravado.
  isSaving?: boolean
}

function getInitialOrder(step: EtapaAulaInterativaTipo): string[] {
  return step.type === 'order_code' ? step.items.map((item) => item.id) : []
}

export function EtapaInterativa({
  step,
  position,
  total,
  onAdvance,
  advanceLabel,
  isSaving = false,
}: EtapaInterativaProps) {
  const { evaluateInteractiveStep } = useAulaInterativa()
  const [selectedOptionId, setSelectedOptionId] = useState<string>('')
  const [textAnswer, setTextAnswer] = useState<string>('')
  const [order, setOrder] = useState<string[]>(() => getInitialOrder(step))
  const [result, setResult] = useState<ResultadoEtapaInterativaTipo | null>(null)
  const [validationError, setValidationError] = useState<string>('')
  const [isHintVisible, setIsHintVisible] = useState<boolean>(false)

  // Cada passo começa com o estado limpo.
  useEffect(() => {
    setSelectedOptionId('')
    setTextAnswer('')
    setOrder(getInitialOrder(step))
    setResult(null)
    setValidationError('')
    setIsHintVisible(false)
  }, [step])

  const isExplanation = step.type === 'explanation'
  const isOptionStep =
    step.type === 'choose_code' ||
    step.type === 'predict_output' ||
    step.type === 'find_error' ||
    step.type === 'choose_output'
  const isTextStep = step.type === 'fill_code' || step.type === 'complete_line' || step.type === 'write_code'
  const isOrderStep = step.type === 'order_code'

  const answer = useMemo<RespostaEtapaInterativaTipo>(() => {
    if (isOrderStep) return { orderedStepIds: order }
    if (isOptionStep) return selectedOptionId
    return textAnswer
  }, [isOptionStep, isOrderStep, order, selectedOptionId, textAnswer])

  const canVerify = isOptionStep
    ? selectedOptionId !== ''
    : isTextStep
      ? textAnswer.trim() !== ''
      : isOrderStep

  function handleVerify(): void {
    setValidationError('')
    try {
      setResult(evaluateInteractiveStep(step, answer))
    } catch (evaluationError: unknown) {
      setResult(null)
      setValidationError(
        evaluationError instanceof Error
          ? evaluationError.message
          : 'Não foi possível verificar sua resposta.'
      )
    }
  }

  function handleRetry(): void {
    setResult(null)
    setValidationError('')
  }

  const stepIcon: Record<EtapaAulaInterativaTipo['type'], NomeIconeTipo> = {
    explanation: 'book-open-variant',
    choose_code: 'code-tags-check',
    predict_output: 'crystal-ball',
    fill_code: 'form-textbox',
    order_code: 'sort-variant',
    find_error: 'bug-outline',
    choose_output: 'monitor-eye',
    write_code: 'keyboard-outline',
    complete_line: 'text-box-edit-outline',
  }

  const stepKindLabel: Record<EtapaAulaInterativaTipo['type'], string> = {
    explanation: 'Explicação',
    choose_code: 'Escolha o código',
    predict_output: 'Preveja a saída',
    fill_code: 'Complete o código',
    order_code: 'Organize as linhas',
    find_error: 'Encontre o erro',
    choose_output: 'Escolha a saída',
    write_code: 'Escreva o código',
    complete_line: 'Complete a linha',
  }

  return (
    <View>
      <View style={estilos.cabecalho}>
        <MaterialDesignIcons name={stepIcon[step.type]} size={TamanhosIcone.medio} color={Cores.primaria} />
        <Rotulo tone='primary'>{`Passo ${position} de ${total} · ${stepKindLabel[step.type]}`}</Rotulo>
      </View>

      <Subtitulo style={estilos.titulo}>{step.title}</Subtitulo>

      {isExplanation ? (
        <Corpo style={estilos.paragrafo}>{step.content}</Corpo>
      ) : (
        <Corpo style={estilos.paragrafo}>{step.prompt}</Corpo>
      )}

      {step.code ? <BlocoCodigo caption='Código' code={step.code} /> : null}

      {isOptionStep && (
        <View style={estilos.areaResposta}>
          {step.options.map((option) => {
            const isSelected = selectedOptionId === option.id
            const isAnswered = result !== null
            const state = !isAnswered
              ? isSelected
                ? 'selected'
                : 'default'
              : isSelected
                ? result.isCorrect
                  ? 'correct'
                  : 'incorrect'
                : option.id === step.correctAnswer && !result.isCorrect
                  ? 'correct'
                  : 'default'

            return (
              <CartaoOpcao
                key={option.id}
                label={option.label}
                code={option.code}
                state={state}
                disabled={isAnswered}
                onPress={() => setSelectedOptionId(option.id)}
              />
            )
          })}
        </View>
      )}

      {isTextStep && (
        <View style={estilos.areaResposta}>
          <CampoTexto
            label='Sua resposta'
            value={textAnswer}
            onChangeText={setTextAnswer}
            placeholder={step.placeholder ?? 'Escreva sua resposta'}
            multiline={step.type === 'write_code'}
            numberOfLines={step.type === 'write_code' ? 6 : 2}
            monospace
            autoCapitalize='none'
            editable={result === null}
            maxLength={2000}
          />
        </View>
      )}

      {isOrderStep && (
        <View style={estilos.areaResposta}>
          <EditorOrdemEtapas
            items={step.items}
            order={order}
            onChange={setOrder}
            disabled={result !== null}
          />
        </View>
      )}

      {validationError !== '' && <Aviso tone='error' message={validationError} />}

      {result && (
        <Cartao
          style={[estilos.cartaoResultado, { borderColor: result.isCorrect ? Cores.sucesso : Cores.aviso }]}
        >
          <View style={estilos.cabecalhoResultado}>
            <MaterialDesignIcons
              name={result.isCorrect ? 'check-circle-outline' : 'information-outline'}
              size={TamanhosIcone.medio}
              color={result.isCorrect ? Cores.sucesso : Cores.aviso}
            />
            <CorpoForte tone={result.isCorrect ? 'success' : 'warning'}>
              {result.isCorrect ? 'Resposta correta' : 'Vamos revisar'}
            </CorpoForte>
          </View>
          <Corpo tone='muted' style={estilos.paragrafo}>
            {result.message}
          </Corpo>
          {!result.isCorrect && result.hint ? (
            isHintVisible ? (
              <Pequeno tone='muted' style={estilos.dica}>{`Dica: ${result.hint}`}</Pequeno>
            ) : (
              <Botao
                label='Ver dica'
                variant='secondary'
                size='small'
                icon='lightbulb-outline'
                fullWidth={false}
                onPress={() => setIsHintVisible(true)}
                style={estilos.botaoDica}
              />
            )
          ) : null}
        </Cartao>
      )}

      <View style={estilos.acoes}>
        {isExplanation ? (
          <Botao label={advanceLabel} icon='arrow-right' onPress={onAdvance} isLoading={isSaving} />
        ) : result === null ? (
          <Botao label='Verificar resposta' icon='check' onPress={handleVerify} disabled={!canVerify} />
        ) : result.isCorrect ? (
          <Botao label={advanceLabel} icon='arrow-right' onPress={onAdvance} isLoading={isSaving} />
        ) : (
          <>
            <Botao label='Tentar novamente' icon='refresh' onPress={handleRetry} />
            <Botao
              label={advanceLabel}
              variant='ghost'
              onPress={onAdvance}
              isLoading={isSaving}
              style={estilos.acaoSecundaria}
            />
          </>
        )}
      </View>
    </View>
  )
}

const estilos = StyleSheet.create({
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.pequeno2,
    marginBottom: Espacamentos.pequeno2,
  },
  titulo: {
    marginBottom: Espacamentos.pequeno1,
  },
  paragrafo: {
    marginTop: Espacamentos.pequeno2,
  },
  areaResposta: {
    marginTop: Espacamentos.medio2,
  },
  cartaoResultado: {
    marginTop: Espacamentos.medio1,
  },
  cabecalhoResultado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.pequeno2,
  },
  dica: {
    marginTop: Espacamentos.pequeno2,
  },
  botaoDica: {
    marginTop: Espacamentos.medio1,
  },
  acoes: {
    marginTop: Espacamentos.grande1,
  },
  acaoSecundaria: {
    marginTop: Espacamentos.pequeno2,
  },
})

export default EtapaInterativa
