import { type Timestamp } from 'firebase/firestore'
import {
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
  type DocumentData,
  type DocumentSnapshot,
  type Firestore,
} from 'firebase/firestore'
import { autenticacao, bancoDados } from '@/services/Firebase'
import type {
  TentativaPraticaTipo,
  ExercicioPraticoTipo,
  RespostaExercicioPraticoTipo,
  ResultadoExercicioPraticoTipo,
  DadosTelaExercicioPraticoTipo,
  StatusResultadoPraticaTipo,
  TentativaPraticaEnviadaTipo,
  ExercicioCompletarCodigoTipo,
  ExercicioOrdenarEtapasTipo,
  RetornoExercicioPraticoTipo,
  CategoriaExercicioPraticoTipo,
  VerificacaoPraticaEscreverCodigoTipo,
  RespostaPraticaTextoTipo,
  ExercicioEscreverCodigoTipo,
} from '@/types/Educacao'
import { getConceptsByIds, getPracticalExerciseById } from '@/hooks/useEducacao'

export const PRACTICAL_EXERCISE_TYPES: ReadonlySet<CategoriaExercicioPraticoTipo> = new Set([
  'complete_code',
  'write_code',
  'order_steps',
])
export const PRACTICE_RESULT_STATUSES: ReadonlySet<StatusResultadoPraticaTipo> = new Set([
  'correct',
  'partially_correct',
  'needs_revision',
])
export const WRITE_CODE_CHECK_TYPES: ReadonlySet<VerificacaoPraticaEscreverCodigoTipo['type']> = new Set([
  'minimum_input_operations',
  'contains_assignment',
  'contains_addition',
  'contains_division_by',
  'contains_conditional',
  'contains_else',
  'contains_output_operation',
  'contains_text',
])

function isNonEmptyText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

export function normalizeCodeForComparison(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/\s+/g, ' ')
    .trim()
}

export function normalizeCompleteCodeAnswer(value: unknown): string {
  return normalizeCodeForComparison(value)
}

function getTextResponse(response: unknown): RespostaPraticaTextoTipo {
  if (!isDocumentData(response) || !isNonEmptyText(response.text)) {
    throw new Error('Escreva sua solução antes de verificar.')
  }

  const text = response.text.trim()
  if (text.length > 3000) throw new Error('Sua solução está maior do que o limite desta prática.')
  return { kind: 'text', text }
}

function getOrderStepsResponse(
  exercise: ExercicioOrdenarEtapasTipo,
  response: unknown
): RespostaExercicioPraticoTipo {
  const expectedIds = exercise.steps.map((step) => step.id)
  const orderedStepIds = isDocumentData(response) ? response.orderedStepIds : undefined
  if (
    !Array.isArray(orderedStepIds) ||
    orderedStepIds.length !== expectedIds.length ||
    !orderedStepIds.every((stepId) => typeof stepId === 'string')
  ) {
    throw new Error('Organize todas as etapas antes de verificar.')
  }

  const submittedIds = new Set(orderedStepIds)
  if (submittedIds.size !== expectedIds.length || expectedIds.some((id) => !submittedIds.has(id))) {
    throw new Error('A ordem enviada contém etapas inválidas. Tente novamente.')
  }

  return { kind: 'ordered_steps', orderedStepIds: [...orderedStepIds] }
}

export function getValidatedPracticalResponse(
  exercise: ExercicioPraticoTipo,
  response: unknown
): RespostaExercicioPraticoTipo {
  if (!PRACTICAL_EXERCISE_TYPES.has(exercise.type)) {
    throw new Error('Esta prática está indisponível no momento.')
  }

  return exercise.type === 'order_steps'
    ? getOrderStepsResponse(exercise, response)
    : getTextResponse(response)
}

function getFeedback(
  exercise: ExercicioPraticoTipo,
  status: StatusResultadoPraticaTipo,
  missingCriteria: string[] = []
): Pick<ResultadoExercicioPraticoTipo, 'message' | 'hint' | 'explanation'> {
  const feedback: RetornoExercicioPraticoTipo = exercise.feedback
  const baseMessage =
    status === 'correct'
      ? feedback.correct
      : status === 'partially_correct'
        ? feedback.partiallyCorrect
        : feedback.needsRevision

  const missingMessage = missingCriteria.length > 0 ? ` Ainda falta: ${missingCriteria.join('; ')}.` : ''

  return {
    message: `${baseMessage || 'Revise sua solução e tente novamente.'}${missingMessage}`,
    hint: feedback.hint || 'Retome o exemplo da aula e verifique cada etapa da lógica.',
    explanation: feedback.explanation || '',
  }
}

function evaluateCompleteCode(
  exercise: ExercicioCompletarCodigoTipo,
  response: RespostaPraticaTextoTipo
): ResultadoExercicioPraticoTipo {
  const normalizedAnswer = normalizeCompleteCodeAnswer(response.text)
  const acceptedAnswers = exercise.validation.acceptedAnswers.map(normalizeCompleteCodeAnswer)
  const status: StatusResultadoPraticaTipo = acceptedAnswers.includes(normalizedAnswer)
    ? 'correct'
    : 'needs_revision'

  return {
    status,
    response,
    ...getFeedback(exercise, status),
    matchedCriteria: status === 'correct' ? ['lacuna-preenchida'] : [],
    missingCriteria: status === 'correct' ? [] : ['o trecho que completa a lacuna'],
  }
}

function evaluateOrderSteps(
  exercise: ExercicioOrdenarEtapasTipo,
  response: RespostaExercicioPraticoTipo
): ResultadoExercicioPraticoTipo {
  if (response.kind !== 'ordered_steps')
    throw new Error('A resposta desta prática não corresponde às etapas solicitadas.')
  const correctOrder = exercise.validation.correctOrder
  const isCorrect = response.orderedStepIds.every((stepId, index) => stepId === correctOrder[index])
  const status: StatusResultadoPraticaTipo = isCorrect ? 'correct' : 'needs_revision'

  return {
    status,
    response,
    ...getFeedback(exercise, status),
    matchedCriteria: isCorrect ? ['ordem-do-algoritmo'] : [],
    missingCriteria: isCorrect ? [] : ['a sequência em que cada etapa depende da anterior'],
  }
}

function countMatches(text: string, expression: RegExp): number {
  return [...text.matchAll(expression)].length
}

function checkWriteCodeCriterion(text: string, criterion: VerificacaoPraticaEscreverCodigoTipo): boolean {
  switch (criterion.type) {
    case 'minimum_input_operations':
      return countMatches(text, /\b(read|leia|ler)\b/g) >= criterion.minimum
    case 'contains_assignment':
      return /←|(?<![<>=!])=(?!=)/.test(text)
    case 'contains_addition':
      return text.includes('+')
    case 'contains_division_by':
      return new RegExp(`\\/\\s*${criterion.value}\\b`).test(text)
    case 'contains_conditional':
      return (
        (/\bif\b/.test(text) && /\bend\s*if\b/.test(text)) ||
        (/\bse\b/.test(text) && /\bfim\s*se\b|\bfimse\b/.test(text))
      )
    case 'contains_else':
      return /\b(else|senao|senão)\b/.test(text)
    case 'contains_output_operation':
      return /\b(print|escreva|mostrar|mostre)\b/.test(text)
    case 'contains_text':
      return text.includes(normalizeCodeForComparison(criterion.value))
  }
}

function evaluateWriteCode(
  exercise: ExercicioEscreverCodigoTipo,
  response: RespostaPraticaTextoTipo
): ResultadoExercicioPraticoTipo {
  const normalizedCode = normalizeCodeForComparison(response.text)
  const checks = exercise.validation.requiredChecks
  const matchedChecks = checks.filter((criterion) => checkWriteCodeCriterion(normalizedCode, criterion))
  const missingCriteria = checks
    .filter((criterion) => !matchedChecks.includes(criterion))
    .map((criterion) => criterion.message)
  const ratio = matchedChecks.length / checks.length
  const status: StatusResultadoPraticaTipo =
    ratio === 1 ? 'correct' : ratio >= 0.5 ? 'partially_correct' : 'needs_revision'

  return {
    status,
    response,
    ...getFeedback(exercise, status, missingCriteria),
    matchedCriteria: matchedChecks.map((criterion) => criterion.id),
    missingCriteria,
  }
}

export function evaluatePracticalExercise(
  exercise: ExercicioPraticoTipo,
  response: unknown
): ResultadoExercicioPraticoTipo {
  const validatedResponse = getValidatedPracticalResponse(exercise, response)

  switch (exercise.type) {
    case 'complete_code':
      if (validatedResponse.kind !== 'text')
        throw new Error('A resposta desta prática não corresponde ao código solicitado.')
      return evaluateCompleteCode(exercise, validatedResponse)
    case 'order_steps':
      return evaluateOrderSteps(exercise, validatedResponse)
    case 'write_code':
      if (validatedResponse.kind !== 'text')
        throw new Error('A resposta desta prática não corresponde ao código solicitado.')
      return evaluateWriteCode(exercise, validatedResponse)
  }
}

export function getPracticeStatusLabel(status: StatusResultadoPraticaTipo): string {
  if (status === 'correct') return 'Solução verificada'
  if (status === 'partially_correct') return 'Em desenvolvimento'
  return 'Revisão recomendada'
}
// Converte a data do Firestore em milissegundos (usado para ordenar listas)
function getTimestampMilliseconds(valor: Timestamp | Date | null | undefined): number {
  if (!valor) return 0
  const data = valor instanceof Date ? valor : valor.toDate()
  return isNaN(data.getTime()) ? 0 : data.getTime()
}

/*
  Garante que a leitura/gravação é da própria conta e devolve os dois valores
  já validados. Devolver o uid junto (em vez de só o Firestore, como no Web)
  é o que permite manter strict: true no Mobile sem repetir verificações.
*/
function requirePracticeAccess(uid: string | undefined): { firestore: Firestore; uid: string } {
  if (!bancoDados) throw new Error('A configuração do Firebase ainda não está disponível.')
  if (!uid || autenticacao?.currentUser?.uid !== uid)
    throw new Error('Sua sessão não permite acessar estas práticas.')
  return { firestore: bancoDados, uid }
}

function isDocumentData(value: unknown): value is DocumentData {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isPracticeResultStatus(value: unknown): value is StatusResultadoPraticaTipo {
  return value === 'correct' || value === 'partially_correct' || value === 'needs_revision'
}

function mapPracticalResponse(value: unknown): RespostaExercicioPraticoTipo | null {
  if (!isDocumentData(value) || typeof value.kind !== 'string') return null
  if (value.kind === 'text' && typeof value.text === 'string') return { kind: 'text', text: value.text }
  if (
    value.kind === 'ordered_steps' &&
    Array.isArray(value.orderedStepIds) &&
    value.orderedStepIds.every((stepId) => typeof stepId === 'string')
  ) {
    return { kind: 'ordered_steps', orderedStepIds: [...value.orderedStepIds] }
  }
  return null
}

function mapPracticalAttempt(snapshot: DocumentSnapshot<DocumentData>): TentativaPraticaTipo | null {
  if (!snapshot.exists()) return null
  const data = snapshot.data()
  const exerciseId = data.exerciseId
  const lessonId = data.lessonId
  const courseId = data.courseId
  const moduleId = data.moduleId
  const type = data.type
  const response = mapPracticalResponse(data.response)
  const resultStatus = data.resultStatus
  const feedback = data.feedback
  const hint = data.hint
  const conceptIds = data.conceptIds
  const validType = type === 'complete_code' || type === 'order_steps' || type === 'write_code'
  if (
    typeof exerciseId !== 'string' ||
    typeof lessonId !== 'string' ||
    typeof courseId !== 'string' ||
    typeof moduleId !== 'string' ||
    !validType ||
    !response ||
    !isPracticeResultStatus(resultStatus) ||
    typeof feedback !== 'string' ||
    typeof hint !== 'string' ||
    !Array.isArray(conceptIds) ||
    !conceptIds.every((conceptId) => typeof conceptId === 'string')
  )
    return null

  return {
    ...data,
    id: snapshot.id,
    exerciseId,
    lessonId,
    courseId,
    moduleId,
    type,
    response,
    resultStatus,
    feedback,
    hint,
    conceptIds: [...conceptIds],
  }
}

function getErrorCode(error: unknown): string | null {
  return isDocumentData(error) && typeof error.code === 'string' ? error.code : null
}

export function getPracticalExercise(exerciseId: string | undefined): Promise<ExercicioPraticoTipo | null> {
  return exerciseId ? getPracticalExerciseById(exerciseId) : Promise.resolve(null)
}

export async function getPracticalExerciseViewData(
  exerciseId: string | undefined
): Promise<DadosTelaExercicioPraticoTipo | null> {
  const exercise = await getPracticalExercise(exerciseId)
  if (!exercise) return null

  const concepts = await getConceptsByIds(exercise.conceptIds)
  return { exercise, concepts }
}

export async function submitPracticalAttempt(
  exercise: ExercicioPraticoTipo,
  response: unknown
): Promise<TentativaPraticaEnviadaTipo> {
  const { firestore, uid } = requirePracticeAccess(autenticacao?.currentUser?.uid)
  const evaluation: ResultadoExercicioPraticoTipo = evaluatePracticalExercise(exercise, response)
  const attemptReference = doc(collection(firestore, 'users', uid, 'practicalAttempts'))
  const payload: DocumentData = {
    exerciseId: exercise.id,
    lessonId: exercise.lessonId,
    courseId: exercise.courseId,
    moduleId: exercise.moduleId,
    type: exercise.type,
    response: evaluation.response,
    resultStatus: evaluation.status,
    feedback: evaluation.message,
    hint: evaluation.hint,
    conceptIds: exercise.conceptIds,
    submittedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }

  try {
    await setDoc(attemptReference, payload)
  } catch (error: unknown) {
    console.error('[Practical exercise] Falha ao registrar tentativa.', {
      code: getErrorCode(error),
      message: error instanceof Error ? error.message : String(error),
      exerciseId: exercise.id,
      attemptPath: attemptReference.path,
    })
    throw new Error('Não foi possível registrar esta prática agora. Tente novamente em alguns instantes.')
  }

  return {
    id: attemptReference.id,
    exerciseId: exercise.id,
    lessonId: exercise.lessonId,
    courseId: exercise.courseId,
    moduleId: exercise.moduleId,
    type: exercise.type,
    conceptIds: exercise.conceptIds,
    ...evaluation,
  }
}

export async function getPracticalAttempts(
  uid: string,
  exerciseId: string | undefined
): Promise<TentativaPraticaTipo[]> {
  const { firestore } = requirePracticeAccess(uid)
  if (!exerciseId) return []
  const snapshot = await getDocs(
    query(collection(firestore, 'users', uid, 'practicalAttempts'), where('exerciseId', '==', exerciseId))
  )

  return snapshot.docs
    .map(mapPracticalAttempt)
    .filter((attempt): attempt is TentativaPraticaTipo => attempt !== null)
    .sort(
      (first, second) =>
        getTimestampMilliseconds(second.submittedAt) - getTimestampMilliseconds(first.submittedAt)
    )
}

export async function getUserPracticalAttempts(uid: string): Promise<TentativaPraticaTipo[]> {
  const { firestore } = requirePracticeAccess(uid)
  const snapshot = await getDocs(collection(firestore, 'users', uid, 'practicalAttempts'))
  return snapshot.docs
    .map(mapPracticalAttempt)
    .filter((attempt): attempt is TentativaPraticaTipo => attempt !== null)
    .sort(
      (first, second) =>
        getTimestampMilliseconds(second.submittedAt) - getTimestampMilliseconds(first.submittedAt)
    )
}

// Custom Hook: Exercícios práticos: consulta e envio de tentativas no Firestore.
// As funções ficam declaradas fora do hook para manter a mesma referência entre renderizações.
export function useExercicioPratico() {
  return {
    getPracticalExercise,
    getPracticalExerciseViewData,
    submitPracticalAttempt,
    getPracticalAttempts,
    getUserPracticalAttempts,
  }
}
