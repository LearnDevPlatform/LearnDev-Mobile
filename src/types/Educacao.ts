import type { DocumentoFirestoreTipo, DocumentoComDatasTipo } from '@/types/Comum'
import type { Timestamp } from 'firebase/firestore'

export type StatusPublicacaoConteudoTipo = 'published' | 'draft'
export type StatusProgressoAulaTipo = 'in_progress' | 'completed'

export type TrilhaTipo = DocumentoFirestoreTipo &
  DocumentoComDatasTipo & {
    slug: string
    title: string
    description?: string
    order?: number
    status: StatusPublicacaoConteudoTipo
  }

export type TrilhaComTotalCursosTipo = TrilhaTipo & {
  courseCount: number
}

export type CursoTipo = DocumentoFirestoreTipo &
  DocumentoComDatasTipo & {
    trackId: string
    slug: string
    title: string
    description?: string
    order?: number
    status: StatusPublicacaoConteudoTipo
    estimatedMinutes?: number
  }

export type ModuloCursoTipo = DocumentoFirestoreTipo &
  DocumentoComDatasTipo & {
    courseId: string
    title: string
    description?: string
    order?: number
    status: StatusPublicacaoConteudoTipo
  }

// Dados de aula expostos exclusivamente pela ementa pública courseCatalogs.
export type AulaCatalogoTipo = {
  id: string
  title: string
  description?: string
  order?: number
  estimatedMinutes?: number
}

// Módulo sanitizado: não contém courseId, status ou conteúdo interno de aula.
export type ModuloCatalogoCursoTipo = {
  id: string
  title: string
  description?: string
  order?: number
  lessons: AulaCatalogoTipo[]
}

// Documento público preparado pelo seed sem conteúdo, atividades ou respostas internas.
export type CatalogoCursoTipo = DocumentoFirestoreTipo &
  DocumentoComDatasTipo & {
    courseId: string
    courseSlug: string
    trackId: string
    status: 'published'
    moduleCount: number
    lessonCount: number
    modules: ModuloCatalogoCursoTipo[]
  }

export type CatalogoCursoPublicoTipo = CatalogoCursoTipo & {
  course: CursoTipo
  track: TrilhaTipo | null
  lessons: AulaCatalogoTipo[]
}

export type VisaoGeralCatalogoTipo = {
  tracks: TrilhaComTotalCursosTipo[]
  courses: CursoTipo[]
}

export type CatalogoTrilhaTipo = {
  track: TrilhaComTotalCursosTipo
  courses: CursoTipo[]
}

export type ModuloCursoComAulasTipo = ModuloCursoTipo & {
  lessons: AulaTipo[]
}

export type EstruturaCursoTipo = {
  course: CursoTipo
  track: TrilhaTipo | null
  lessons: AulaTipo[]
  lessonCount: number
  modules: ModuloCursoComAulasTipo[]
}

export type ProgressoAulaTipo = DocumentoFirestoreTipo &
  DocumentoComDatasTipo & {
    lessonId: string
    courseId: string
    moduleId: string
    status: StatusProgressoAulaTipo
    currentStep?: number
    completedSteps?: number
    legacyInteractiveCompletion?: boolean
    startedAt?: Timestamp
    completedAt?: Timestamp
    lastAccessedAt?: Timestamp
  }

// Estado retornado pelos serviços de progresso para uma aula aberta, inclusive antes de haver um documento completo.
export type EstadoProgressoAulaTipo = {
  status: StatusProgressoAulaTipo
  currentStep?: number
  completedSteps?: number
  legacyInteractiveCompletion?: boolean
}

export type ExemploAulaTipo = {
  title?: string
  content: string
}

export type DadosConteudoAulaTipo = {
  introduction?: string
  explanation?: string
  examples?: ExemploAulaTipo[]
}

type LessonSectionBase = {
  id: string
  title: string
}

export type SecaoTextoAulaTipo = LessonSectionBase & {
  type: 'text' | 'callout'
  content: string
}

export type SecaoExemploAulaTipo = LessonSectionBase & {
  type: 'example'
  label?: string
  content: string
  explanation: string
}

export type SecaoReflexaoAulaTipo = LessonSectionBase & {
  type: 'reflection'
  prompt: string
  suggestedAnswer: string
}

export type SecaoPraticaGuiadaAulaTipo = LessonSectionBase & {
  type: 'guided-practice'
  problem: string
  steps: string[]
  check: string
}

export type ErroComumAulaTipo = {
  title: string
  description: string
}

export type SecaoErrosComunsAulaTipo = LessonSectionBase & {
  type: 'common-mistakes'
  items: ErroComumAulaTipo[]
}

export type SecaoResumoAulaTipo = LessonSectionBase & {
  type: 'summary'
  items: string[]
}

export type SecaoProximosPassosAulaTipo = LessonSectionBase & {
  type: 'next-steps'
  items: string[]
}

export type SecaoAulaTipo =
  | SecaoTextoAulaTipo
  | SecaoExemploAulaTipo
  | SecaoReflexaoAulaTipo
  | SecaoPraticaGuiadaAulaTipo
  | SecaoErrosComunsAulaTipo
  | SecaoResumoAulaTipo
  | SecaoProximosPassosAulaTipo

export type VideoAulaTipo = {
  provider: 'youtube'
  videoId: string
  title?: string
  channelName?: string
  language?: string
  educationalRole?: string
}

type InteractiveStepBase = {
  id: string
  title: string
  conceptIds: string[]
  content?: string
  prompt?: string
  code?: string
}

export type EtapaExplicacaoTipo = InteractiveStepBase & {
  type: 'explanation'
  content: string
}

export type OpcaoInterativaTipo = {
  id: string
  label: string
  feedback: string
  code?: string
}

export type EtapaInterativaOpcoesBaseTipo = InteractiveStepBase & {
  prompt: string
  code?: string
  options: OpcaoInterativaTipo[]
  correctAnswer: string
  correctFeedback: string
  incorrectFeedback: string
  hint: string
}

export type EtapaEscolherCodigoTipo = EtapaInterativaOpcoesBaseTipo & {
  type: 'choose_code'
}

export type EtapaPreverSaidaTipo = EtapaInterativaOpcoesBaseTipo & {
  type: 'predict_output'
}

export type EtapaEncontrarErroTipo = EtapaInterativaOpcoesBaseTipo & {
  type: 'find_error'
}

export type EtapaEscolherSaidaTipo = EtapaInterativaOpcoesBaseTipo & {
  type: 'choose_output'
}

export type EtapaInterativaTextoBaseTipo = InteractiveStepBase & {
  prompt: string
  code?: string
  acceptedAnswers: string[]
  correctFeedback: string
  incorrectFeedback: string
  hint: string
  placeholder?: string
}

export type EtapaPreencherCodigoTipo = EtapaInterativaTextoBaseTipo & {
  type: 'fill_code'
}

export type EtapaCompletarLinhaTipo = EtapaInterativaTextoBaseTipo & {
  type: 'complete_line'
}

export type EtapaInterativaTextoTipo = EtapaPreencherCodigoTipo | EtapaCompletarLinhaTipo

export type ItemOrdenarCodigoTipo = {
  id: string
  content: string
}

export type EtapaOrdenarCodigoTipo = InteractiveStepBase & {
  type: 'order_code'
  prompt: string
  items: ItemOrdenarCodigoTipo[]
  correctOrder: string[]
  correctFeedback: string
  incorrectFeedback: string
  hint: string
}

type WriteCodeCheckBase = {
  id: string
  message: string
}

export type VerificacaoContemIfTipo = WriteCodeCheckBase & {
  type: 'contains_if'
}

export type VerificacaoComparaVariavelTipo = WriteCodeCheckBase & {
  type: 'compares_variable_to_value'
  variable: string
  operator: string
  value: string | number
}

export type VerificacaoExibeMensagemTipo = WriteCodeCheckBase & {
  type: 'logs_message'
  value: string | number
}

export type VerificacaoContadorForTipo = WriteCodeCheckBase & {
  type: 'for_counter_range'
  counter: string
  start: string | number
  end: string | number
}

export type VerificacaoExibeVariavelTipo = WriteCodeCheckBase & {
  type: 'logs_variable'
  variable: string
}

export type VerificacaoDefineFuncaoTipo = WriteCodeCheckBase & {
  type: 'defines_function'
  name: string
  parameters: string[]
}

export type VerificacaoRetornaMultiplicacaoTipo = WriteCodeCheckBase & {
  type: 'returns_multiplication'
  variable: string
  factor: string | number
}

export type VerificacaoDeclaraValorTipo = WriteCodeCheckBase & {
  type: 'declares_value'
  value: string | number
}

export type VerificacaoDeclaraSomaTipo = WriteCodeCheckBase & {
  type: 'declares_sum'
  variable: string
}

export type VerificacaoContemTrechoTipo = WriteCodeCheckBase & {
  type: 'contains_fragment'
  fragment: string
}

export type VerificacaoEscreverCodigoTipo =
  | VerificacaoContemIfTipo
  | VerificacaoComparaVariavelTipo
  | VerificacaoExibeMensagemTipo
  | VerificacaoContadorForTipo
  | VerificacaoExibeVariavelTipo
  | VerificacaoDefineFuncaoTipo
  | VerificacaoRetornaMultiplicacaoTipo
  | VerificacaoDeclaraValorTipo
  | VerificacaoDeclaraSomaTipo
  | VerificacaoContemTrechoTipo

export type EtapaEscreverCodigoTipo = InteractiveStepBase & {
  type: 'write_code'
  prompt: string
  requiredChecks?: VerificacaoEscreverCodigoTipo[]
  requiredFragments?: string[]
  correctFeedback: string
  incorrectFeedback: string
  hint: string
  placeholder?: string
}

export type EtapaAulaInterativaTipo =
  | EtapaExplicacaoTipo
  | EtapaEscolherCodigoTipo
  | EtapaPreverSaidaTipo
  | EtapaPreencherCodigoTipo
  | EtapaOrdenarCodigoTipo
  | EtapaEncontrarErroTipo
  | EtapaEscolherSaidaTipo
  | EtapaEscreverCodigoTipo
  | EtapaCompletarLinhaTipo

export type EtapaPerguntaInterativaTipo = Exclude<EtapaAulaInterativaTipo, EtapaExplicacaoTipo>

export type RespostaEtapaOrdenadaTipo = {
  orderedStepIds: string[]
}

export type RespostaEtapaInterativaTipo = string | RespostaEtapaOrdenadaTipo

export type ResultadoEtapaInterativaTipo = {
  isCorrect: boolean
  message: string
  hint?: string
}

export type ProgressoEtapaInterativaTipo = {
  currentStep: number
  completedSteps: number
}

export type ProgressoAulaInterativaNormalizadoTipo = ProgressoEtapaInterativaTipo & {
  legacyInteractiveCompletion: boolean
}

export type ProgressoAulaInterativaSalvoTipo = {
  status?: StatusProgressoAulaTipo
  currentStep?: number
  completedSteps?: number
}

// Documento interno de aula. Não confundir com CatalogLesson, que é uma ementa pública sem conteúdo.
export type AulaTipo = DocumentoFirestoreTipo &
  DocumentoComDatasTipo & {
    courseId: string
    courseSlug?: string
    moduleId: string
    slug: string
    title: string
    description?: string
    order: number
    status: StatusPublicacaoConteudoTipo
    estimatedMinutes?: number
    objectives?: string[]
    content?: DadosConteudoAulaTipo
    sections?: SecaoAulaTipo[]
    conceptIds: string[]
    video?: VideoAulaTipo
    checkpointActivity?: boolean
    steps?: EtapaAulaInterativaTipo[]
  }

export type ConceitoTipo = DocumentoFirestoreTipo &
  DocumentoComDatasTipo & {
    name: string
    description?: string
    status: StatusPublicacaoConteudoTipo
  }

export type CategoriaQuestaoAtividadeTipo = 'multiple-choice' | 'true-false'
export type DificuldadeQuestaoTipo = 'basic' | 'intermediate' | 'application'
export type ValorRespostaAtividadeTipo = string | boolean
export type RespostasAtividadeTipo = Record<string, ValorRespostaAtividadeTipo>

export type OpcaoQuestaoAtividadeTipo = {
  id: string
  label: string
  feedback: string
}

type ActivityQuestionBase = {
  id: string
  prompt: string
  conceptIds: string[]
  correctFeedback: string
  incorrectFeedback: string
  hint: string
  difficulty?: DificuldadeQuestaoTipo
}

export type QuestaoMultiplaEscolhaTipo = ActivityQuestionBase & {
  type: 'multiple-choice'
  options: OpcaoQuestaoAtividadeTipo[]
  correctAnswer: string
}

export type QuestaoVerdadeiroFalsoTipo = ActivityQuestionBase & {
  type: 'true-false'
  correctAnswer: boolean
}

export type QuestaoAtividadeTipo = QuestaoMultiplaEscolhaTipo | QuestaoVerdadeiroFalsoTipo

export type RetornoAtividadeTipo = {
  questionId: string
  isCorrect: boolean
  conceptIds: string[]
  message: string
  hint?: string
}

export type ResultadoAtividadeTipo = {
  answers: RespostasAtividadeTipo
  feedback: RetornoAtividadeTipo[]
  correctCount: number
  totalQuestions: number
}

export type AtividadeAulaTipo = DocumentoFirestoreTipo &
  DocumentoComDatasTipo & {
    lessonId: string
    courseId: string
    moduleId: string
    slug: string
    title: string
    description?: string
    type: string
    order: number
    conceptIds: string[]
    status: StatusPublicacaoConteudoTipo
  }

export type AtividadeTipo = AtividadeAulaTipo & {
  type: 'multiple-choice'
  instructions: string
  questions: QuestaoAtividadeTipo[]
}

export type TentativaAtividadeEnviadaTipo = ResultadoAtividadeTipo & {
  id: string
  activityId: string
  status: 'submitted'
}

export type CategoriaExercicioPraticoTipo = 'complete_code' | 'order_steps' | 'write_code'
export type StatusResultadoPraticaTipo = 'correct' | 'partially_correct' | 'needs_revision'

export type RetornoExercicioPraticoTipo = {
  correct: string
  partiallyCorrect: string
  needsRevision: string
  hint: string
  explanation: string
}

export type EtapaExercicioPraticoTipo = {
  id: string
  content: string
}

type PracticalExerciseBase = DocumentoFirestoreTipo &
  DocumentoComDatasTipo & {
    lessonId: string
    courseId: string
    moduleId: string
    slug: string
    title: string
    description?: string
    order: number
    conceptIds: string[]
    status: StatusPublicacaoConteudoTipo
    instructions: string
    difficulty?: DificuldadeQuestaoTipo
    starterCode?: string
    possibleSolution: string
    feedback: RetornoExercicioPraticoTipo
  }

export type ExercicioCompletarCodigoTipo = PracticalExerciseBase & {
  type: 'complete_code'
  validation: {
    acceptedAnswers: string[]
  }
}

export type ExercicioOrdenarEtapasTipo = PracticalExerciseBase & {
  type: 'order_steps'
  steps: EtapaExercicioPraticoTipo[]
  validation: {
    correctOrder: string[]
  }
}

type PracticalWriteCodeCheckBase = {
  id: string
  message: string
}

export type VerificacaoOperacoesEntradaTipo = PracticalWriteCodeCheckBase & {
  type: 'minimum_input_operations'
  minimum: number
}

export type VerificacaoContemAtribuicaoTipo = PracticalWriteCodeCheckBase & {
  type:
    | 'contains_assignment'
    | 'contains_addition'
    | 'contains_conditional'
    | 'contains_else'
    | 'contains_output_operation'
}

export type VerificacaoContemDivisaoTipo = PracticalWriteCodeCheckBase & {
  type: 'contains_division_by'
  value: string | number
}

export type VerificacaoContemTextoTipo = PracticalWriteCodeCheckBase & {
  type: 'contains_text'
  value: string
}

export type VerificacaoPraticaEscreverCodigoTipo =
  | VerificacaoOperacoesEntradaTipo
  | VerificacaoContemAtribuicaoTipo
  | VerificacaoContemDivisaoTipo
  | VerificacaoContemTextoTipo

export type ExercicioEscreverCodigoTipo = PracticalExerciseBase & {
  type: 'write_code'
  validation: {
    requiredChecks: VerificacaoPraticaEscreverCodigoTipo[]
  }
}

export type ExercicioPraticoTipo =
  ExercicioCompletarCodigoTipo | ExercicioOrdenarEtapasTipo | ExercicioEscreverCodigoTipo

export type RespostaPraticaTextoTipo = {
  kind: 'text'
  text: string
}

export type RespostaPraticaEtapasOrdenadasTipo = {
  kind: 'ordered_steps'
  orderedStepIds: string[]
}

export type RespostaExercicioPraticoTipo = RespostaPraticaTextoTipo | RespostaPraticaEtapasOrdenadasTipo

export type ResultadoExercicioPraticoTipo = {
  status: StatusResultadoPraticaTipo
  response: RespostaExercicioPraticoTipo
  message: string
  hint: string
  explanation: string
  matchedCriteria: string[]
  missingCriteria: string[]
}

export type TentativaPraticaTipo = DocumentoFirestoreTipo &
  DocumentoComDatasTipo & {
    exerciseId: string
    lessonId: string
    courseId: string
    moduleId: string
    type: CategoriaExercicioPraticoTipo
    response: RespostaExercicioPraticoTipo
    resultStatus: StatusResultadoPraticaTipo
    feedback: string
    hint: string
    conceptIds: string[]
    submittedAt?: Timestamp
  }

export type TentativaPraticaEnviadaTipo = ResultadoExercicioPraticoTipo & {
  id: string
  exerciseId: string
  lessonId: string
  courseId: string
  moduleId: string
  type: CategoriaExercicioPraticoTipo
  conceptIds: string[]
}

export type DadosTelaExercicioPraticoTipo = {
  exercise: ExercicioPraticoTipo
  concepts: ConceitoTipo[]
}

export type TentativaAtividadeTipo = DocumentoFirestoreTipo &
  DocumentoComDatasTipo & {
    activityId: string
    lessonId: string
    courseId: string
    moduleId: string
    status: 'submitted'
    answers: RespostasAtividadeTipo
    correctCount: number
    totalQuestions: number
    submittedAt?: Timestamp
  }

export type DominioConceitoTipo = DocumentoFirestoreTipo &
  DocumentoComDatasTipo & {
    conceptId: string
    correctAnswers: number
    incorrectAnswers: number
    needsReview: boolean
    lastLessonId: string
  }

export type DadosTelaAulaTipo = {
  lesson: AulaTipo
  course: CursoTipo | null
  concepts: ConceitoTipo[]
  activities: AtividadeAulaTipo[]
  practicalExercises: ExercicioPraticoTipo[]
  previousLesson: AulaTipo | null
  nextLesson: AulaTipo | null
}

export type ProgressoCursoTipo = {
  totalLessons: number
  completedLessons: number
  startedLessons: number
  percentage: number | null
  isCompleted: boolean
  progressByLessonId: Map<string, ProgressoAulaTipo>
}

export type UltimaAulaAcessadaTipo<TLesson extends DocumentoFirestoreTipo = AulaCatalogoTipo> = {
  lesson: TLesson
  progress: ProgressoAulaTipo
}

export type UltimaAulaCursoAcessadaTipo = UltimaAulaAcessadaTipo<AulaCatalogoTipo>

export type VisaoGeralProgressoCursoTipo = CursoTipo & {
  progress: ProgressoCursoTipo
  lastAccessed: UltimaAulaAcessadaTipo<AulaTipo> | null
}

export type ResumoAprendizadoTipo = {
  completedLessons: number
  totalLessons: number
  activitiesPerformed: number
  conceptsNeedingReview: number
}

export type EstudoAulaConcluidaTipo = {
  id: string
  type: 'lesson_completed'
  lesson: AulaTipo
  timestamp: Timestamp
}

export type EstudoAulaAcessadaTipo = {
  id: string
  type: 'lesson_accessed'
  lesson: AulaTipo
  timestamp: Timestamp
}

export type EstudoAtividadeEnviadaTipo = {
  id: string
  type: 'activity_submitted'
  activity: AtividadeAulaTipo | null
  lesson: AulaTipo | null
  attempt: TentativaAtividadeTipo
  timestamp: Timestamp
}

export type EstudoRecenteTipo = EstudoAulaConcluidaTipo | EstudoAulaAcessadaTipo | EstudoAtividadeEnviadaTipo
