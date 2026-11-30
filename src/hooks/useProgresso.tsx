import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where,
  Timestamp,
  type DocumentData,
  type DocumentReference,
  type DocumentSnapshot,
  type FieldValue,
  type Firestore,
} from 'firebase/firestore'
import { autenticacao, bancoDados } from '@/services/Firebase'
import type {
  TentativaAtividadeTipo,
  AulaCatalogoTipo,
  DominioConceitoTipo,
  CursoTipo,
  ProgressoCursoTipo,
  VisaoGeralProgressoCursoTipo,
  ProgressoEtapaInterativaTipo,
  UltimaAulaAcessadaTipo,
  ResumoAprendizadoTipo,
  AulaTipo,
  AtividadeAulaTipo,
  ProgressoAulaTipo,
  EstadoProgressoAulaTipo,
  EstudoRecenteTipo,
  ProgressoAulaInterativaSalvoTipo,
  ProgressoAulaInterativaNormalizadoTipo,
} from '@/types/Educacao'

type InteractiveLessonSource = Pick<AulaTipo, 'steps'> | null | undefined

function isInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value)
}

export function getInteractiveStepCount(lesson: InteractiveLessonSource): number {
  return lesson?.steps?.length ?? 0
}

export function normalizeInteractiveLessonProgress(
  data: ProgressoAulaInterativaSalvoTipo = {},
  lesson: InteractiveLessonSource
): ProgressoAulaInterativaNormalizadoTipo {
  const stepCount = getInteractiveStepCount(lesson)
  const lastStepIndex = Math.max(stepCount - 1, 0)

  if (data.status === 'completed' && !isInteger(data.completedSteps)) {
    return {
      currentStep: 0,
      completedSteps: stepCount,
      legacyInteractiveCompletion: true,
    }
  }

  return {
    currentStep: isInteger(data.currentStep) ? Math.min(Math.max(data.currentStep, 0), lastStepIndex) : 0,
    completedSteps: isInteger(data.completedSteps)
      ? Math.min(Math.max(data.completedSteps, 0), stepCount)
      : 0,
    legacyInteractiveCompletion: false,
  }
}

export function validateInteractiveStepProgress(
  lesson: InteractiveLessonSource,
  { currentStep, completedSteps }: ProgressoEtapaInterativaTipo,
  previousProgress: ProgressoEtapaInterativaTipo | null = null
): ProgressoEtapaInterativaTipo {
  const stepCount = getInteractiveStepCount(lesson)
  if (stepCount === 0) throw new Error('Esta aula não possui uma sequência interativa disponível.')

  const lastStepIndex = stepCount - 1
  if (
    !isInteger(currentStep) ||
    !isInteger(completedSteps) ||
    currentStep < 0 ||
    completedSteps < 0 ||
    currentStep > lastStepIndex ||
    completedSteps > stepCount
  ) {
    throw new Error('O progresso desta aula não é válido.')
  }

  if (previousProgress && completedSteps < previousProgress.completedSteps) {
    throw new Error('O progresso concluído desta aula não pode diminuir.')
  }

  return { currentStep, completedSteps }
}

// Converte a data do Firestore em milissegundos (usado para ordenar listas)
function getTimestampMilliseconds(valor: Timestamp | Date | null | undefined): number {
  if (!valor) return 0
  const data = valor instanceof Date ? valor : valor.toDate()
  return isNaN(data.getTime()) ? 0 : data.getTime()
}

type LessonProgressFields = {
  lessonId: string
  courseId: string
  moduleId: string
}

type LessonProgressWritePayload = LessonProgressFields & {
  status: ProgressoAulaTipo['status']
  currentStep?: number
  completedSteps?: number
  startedAt?: FieldValue
  completedAt?: FieldValue | Timestamp
  lastAccessedAt: FieldValue
  updatedAt: FieldValue
}

type ProgressLessonReference = {
  id: string
}

type RecentStudyActivityOptions = {
  progressItems?: ProgressoAulaTipo[]
  lessons?: AulaTipo[]
  activityAttempts?: TentativaAtividadeTipo[]
  activities?: AtividadeAulaTipo[]
}

function requireProgressAccess(uid: string): Firestore {
  if (!bancoDados) throw new Error('A configuração do Firebase ainda não está disponível.')
  if (!uid || autenticacao?.currentUser?.uid !== uid)
    throw new Error('Sua sessão não permite acessar este progresso.')
  return bancoDados
}

function readString(data: DocumentData, key: string): string | null {
  const value: unknown = data[key]
  return typeof value === 'string' && value.trim() ? value : null
}

function readProgressStatus(data: DocumentData): ProgressoAulaTipo['status'] | null {
  return data.status === 'completed' || data.status === 'in_progress' ? data.status : null
}

function readNonNegativeInteger(data: DocumentData, key: string): number | undefined {
  const value: unknown = data[key]
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : undefined
}

function readTimestamp(data: DocumentData, key: string): Timestamp | undefined {
  const value: unknown = data[key]
  return value instanceof Timestamp ? value : undefined
}

function toStoredInteractiveProgress(data: DocumentData): ProgressoAulaInterativaSalvoTipo {
  const status = readProgressStatus(data)
  const currentStep = readNonNegativeInteger(data, 'currentStep')
  const completedSteps = readNonNegativeInteger(data, 'completedSteps')
  return {
    ...(status === null ? {} : { status }),
    ...(currentStep === undefined ? {} : { currentStep }),
    ...(completedSteps === undefined ? {} : { completedSteps }),
  }
}

function toProgressDocument(snapshot: DocumentSnapshot<DocumentData>): ProgressoAulaTipo | null {
  if (!snapshot.exists()) return null
  const data = snapshot.data()
  const lessonId = readString(data, 'lessonId')
  const courseId = readString(data, 'courseId')
  const moduleId = readString(data, 'moduleId')
  const status = readProgressStatus(data)
  if (!lessonId || !courseId || !moduleId || !status) return null

  const currentStep = readNonNegativeInteger(data, 'currentStep')
  const completedSteps = readNonNegativeInteger(data, 'completedSteps')
  const startedAt = readTimestamp(data, 'startedAt')
  const completedAt = readTimestamp(data, 'completedAt')
  const lastAccessedAt = readTimestamp(data, 'lastAccessedAt')
  const updatedAt = readTimestamp(data, 'updatedAt')
  const createdAt = readTimestamp(data, 'createdAt')
  return {
    ...data,
    id: snapshot.id,
    lessonId,
    courseId,
    moduleId,
    status,
    ...(currentStep === undefined ? {} : { currentStep }),
    ...(completedSteps === undefined ? {} : { completedSteps }),
    ...(startedAt === undefined ? {} : { startedAt }),
    ...(completedAt === undefined ? {} : { completedAt }),
    ...(lastAccessedAt === undefined ? {} : { lastAccessedAt }),
    ...(updatedAt === undefined ? {} : { updatedAt }),
    ...(createdAt === undefined ? {} : { createdAt }),
  }
}

function isDefined<T>(value: T | null): value is T {
  return value !== null
}

function getProgressReference(
  firestore: Firestore,
  uid: string,
  lessonId: string
): DocumentReference<DocumentData> {
  return doc(firestore, 'users', uid, 'lessonProgress', lessonId)
}

function getLessonProgressFields(lesson: AulaTipo): LessonProgressFields {
  if (!lesson.id || !lesson.courseId || !lesson.moduleId) {
    throw new Error('Não foi possível identificar os dados desta aula para registrar o progresso.')
  }

  return { lessonId: lesson.id, courseId: lesson.courseId, moduleId: lesson.moduleId }
}

function getInteractiveProgressDefaults(lesson: AulaTipo): Partial<ProgressoEtapaInterativaTipo> {
  return lesson.steps && lesson.steps.length > 0 ? { currentStep: 0, completedSteps: 0 } : {}
}

function getStoredStepProgress(snapshot: DocumentSnapshot<DocumentData>, lesson: AulaTipo) {
  return normalizeInteractiveLessonProgress(
    snapshot.exists() ? toStoredInteractiveProgress(snapshot.data()) : {},
    lesson
  )
}

export async function getLessonProgress(uid: string, lessonId: string): Promise<ProgressoAulaTipo | null> {
  const firestore = requireProgressAccess(uid)
  const snapshot = await getDoc(getProgressReference(firestore, uid, lessonId))
  return toProgressDocument(snapshot)
}

export async function getUserLessonProgress(uid: string): Promise<ProgressoAulaTipo[]> {
  const firestore = requireProgressAccess(uid)
  const snapshot = await getDocs(collection(firestore, 'users', uid, 'lessonProgress'))
  return snapshot.docs.map(toProgressDocument).filter(isDefined)
}

export async function getCourseLessonProgress(uid: string, courseId: string): Promise<ProgressoAulaTipo[]> {
  const firestore = requireProgressAccess(uid)
  const snapshot = await getDocs(
    query(collection(firestore, 'users', uid, 'lessonProgress'), where('courseId', '==', courseId))
  )
  return snapshot.docs.map(toProgressDocument).filter(isDefined)
}

export async function markLessonStarted(uid: string, lesson: AulaTipo): Promise<EstadoProgressoAulaTipo> {
  const firestore = requireProgressAccess(uid)
  const fields = getLessonProgressFields(lesson)
  const reference = getProgressReference(firestore, uid, fields.lessonId)

  return runTransaction(firestore, async (transaction) => {
    const snapshot = await transaction.get(reference)
    const interactiveDefaults = getInteractiveProgressDefaults(lesson)

    if (!snapshot.exists()) {
      transaction.set(reference, {
        ...fields,
        ...interactiveDefaults,
        status: 'in_progress',
        startedAt: serverTimestamp(),
        lastAccessedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
      return { status: 'in_progress', ...interactiveDefaults }
    }

    const existingStatus = readProgressStatus(snapshot.data()) === 'completed' ? 'completed' : 'in_progress'
    transaction.update(reference, {
      // courseId e moduleId são metadados derivados da aula publicada. Incluí-los
      // aqui mantém documentos de progresso legados alinhados após uma reorganização
      // curricular, sem alterar lessonId, status ou datas de conclusão.
      ...fields,
      lastAccessedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    return { status: existingStatus, ...getStoredStepProgress(snapshot, lesson) }
  })
}

export async function markInteractiveLessonStep(
  uid: string,
  lesson: AulaTipo,
  { currentStep, completedSteps }: ProgressoEtapaInterativaTipo
): Promise<EstadoProgressoAulaTipo> {
  const firestore = requireProgressAccess(uid)
  const fields = getLessonProgressFields(lesson)
  const stepCount = getInteractiveStepCount(lesson)
  validateInteractiveStepProgress(lesson, { currentStep, completedSteps })
  const reference = getProgressReference(firestore, uid, fields.lessonId)

  return runTransaction(firestore, async (transaction) => {
    const snapshot = await transaction.get(reference)
    if (snapshot.exists() && readProgressStatus(snapshot.data()) === 'completed') {
      return { status: 'completed', ...getStoredStepProgress(snapshot, lesson) }
    }

    const isCompleted = completedSteps >= stepCount
    const payload: DocumentData & LessonProgressWritePayload = {
      ...fields,
      status: isCompleted ? 'completed' : 'in_progress',
      currentStep,
      completedSteps,
      lastAccessedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }

    if (!snapshot.exists()) {
      payload.startedAt = serverTimestamp()
      if (isCompleted) payload.completedAt = serverTimestamp()
      transaction.set(reference, payload)
      return { status: payload.status, currentStep, completedSteps }
    }

    const previous = snapshot.data()
    const previousSteps = getStoredStepProgress(snapshot, lesson)
    validateInteractiveStepProgress(lesson, { currentStep, completedSteps }, previousSteps)
    if (isCompleted) payload.completedAt = readTimestamp(previous, 'completedAt') ?? serverTimestamp()
    transaction.update(reference, payload)
    return { status: payload.status, currentStep, completedSteps }
  })
}

export function calculateCourseProgress(
  lessons: ProgressLessonReference[] = [],
  progressItems: ProgressoAulaTipo[] = []
): ProgressoCursoTipo {
  const publishedLessonIds = new Set(lessons.map((lesson) => lesson.id))
  const progressByLessonId = new Map(
    progressItems.filter((item) => publishedLessonIds.has(item.lessonId)).map((item) => [item.lessonId, item])
  )
  const completedLessons = [...progressByLessonId.values()].filter(
    (item) => item.status === 'completed'
  ).length
  const totalLessons = lessons.length
  return {
    totalLessons,
    completedLessons,
    startedLessons: progressByLessonId.size,
    percentage: totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : null,
    isCompleted: totalLessons > 0 && completedLessons === totalLessons,
    progressByLessonId,
  }
}

export async function getCourseProgress(
  uid: string,
  courseId: string,
  lessons: AulaCatalogoTipo[]
): Promise<ProgressoCursoTipo> {
  const progressItems = await getCourseLessonProgress(uid, courseId)
  return calculateCourseProgress(lessons, progressItems)
}

export function getLastAccessedLesson<TLesson extends ProgressLessonReference>(
  progressItems: ProgressoAulaTipo[] = [],
  lessons: TLesson[] = []
): UltimaAulaAcessadaTipo<TLesson> | null {
  const lessonsById = new Map(lessons.map((lesson) => [lesson.id, lesson]))
  const lastProgress = progressItems
    .filter((item) => item.lastAccessedAt && lessonsById.has(item.lessonId))
    .sort(
      (first, second) =>
        getTimestampMilliseconds(second.lastAccessedAt) - getTimestampMilliseconds(first.lastAccessedAt)
    )[0]
  if (!lastProgress) return null

  const lesson = lessonsById.get(lastProgress.lessonId)
  return lesson ? { lesson, progress: lastProgress } : null
}

export function getCourseProgressOverview(
  courses: CursoTipo[] = [],
  lessons: AulaTipo[] = [],
  progressItems: ProgressoAulaTipo[] = []
): VisaoGeralProgressoCursoTipo[] {
  return courses.map((course) => {
    const courseLessons = lessons.filter((lesson) => lesson.courseId === course.id)
    const courseProgressItems = progressItems.filter((item) => item.courseId === course.id)
    const progress = calculateCourseProgress(courseLessons, courseProgressItems)
    return { ...course, progress, lastAccessed: getLastAccessedLesson(courseProgressItems, courseLessons) }
  })
}

export function getCoursesInProgress(
  courses: CursoTipo[] = [],
  lessons: AulaTipo[] = [],
  progressItems: ProgressoAulaTipo[] = []
): VisaoGeralProgressoCursoTipo[] {
  return getCourseProgressOverview(courses, lessons, progressItems).filter(
    (course) => course.progress.startedLessons > 0 && !course.progress.isCompleted
  )
}

export function getLearningSummary(
  lessons: AulaTipo[] = [],
  progressItems: ProgressoAulaTipo[] = [],
  activityAttempts: TentativaAtividadeTipo[] = [],
  conceptMastery: DominioConceitoTipo[] = []
): ResumoAprendizadoTipo {
  const publishedLessonIds = new Set(lessons.map((lesson) => lesson.id))
  const completedLessons = progressItems.filter(
    (item) => item.status === 'completed' && publishedLessonIds.has(item.lessonId)
  ).length
  return {
    completedLessons,
    totalLessons: lessons.length,
    activitiesPerformed: activityAttempts.length,
    conceptsNeedingReview: conceptMastery.filter((item) => item.needsReview === true).length,
  }
}

export function getStudyStartDate(
  progressItems: ProgressoAulaTipo[] = [],
  lessons: AulaTipo[] = []
): Timestamp | null {
  const publishedLessonIds = new Set(lessons.map((lesson) => lesson.id))
  const startDates = progressItems
    .filter((item) => publishedLessonIds.has(item.lessonId) && item.startedAt)
    .map((item) => item.startedAt)
    .filter((timestamp): timestamp is Timestamp => timestamp !== undefined)
    .sort((first, second) => getTimestampMilliseconds(first) - getTimestampMilliseconds(second))
  return startDates[0] ?? null
}

export function getRecentStudyActivity({
  progressItems = [],
  lessons = [],
  activityAttempts = [],
  activities = [],
}: RecentStudyActivityOptions = {}): EstudoRecenteTipo[] {
  const lessonsById = new Map(lessons.map((lesson) => [lesson.id, lesson]))
  const activitiesById = new Map(activities.map((activity) => [activity.id, activity]))
  const history: EstudoRecenteTipo[] = []

  progressItems.forEach((item) => {
    const lesson = lessonsById.get(item.lessonId)
    const lastAccessedAt = item.lastAccessedAt
    if (!lesson || !lastAccessedAt) return

    const completedAt = item.completedAt
    const accessedAt = getTimestampMilliseconds(lastAccessedAt)
    const completedAtMilliseconds = completedAt ? getTimestampMilliseconds(completedAt) : 0
    if (completedAt && completedAtMilliseconds === accessedAt) {
      history.push({
        id: `lesson-completed-${item.id ?? item.lessonId}-${completedAtMilliseconds}`,
        type: 'lesson_completed',
        lesson,
        timestamp: completedAt,
      })
      return
    }

    history.push({
      id: `lesson-accessed-${item.id ?? item.lessonId}-${accessedAt}`,
      type: 'lesson_accessed',
      lesson,
      timestamp: lastAccessedAt,
    })

    if (completedAt) {
      history.push({
        id: `lesson-completed-${item.id ?? item.lessonId}-${completedAtMilliseconds}`,
        type: 'lesson_completed',
        lesson,
        timestamp: completedAt,
      })
    }
  })

  activityAttempts.forEach((attempt) => {
    if (!attempt.submittedAt) return
    history.push({
      id: `activity-${attempt.id}-${getTimestampMilliseconds(attempt.submittedAt)}`,
      type: 'activity_submitted',
      activity: activitiesById.get(attempt.activityId) ?? null,
      lesson: lessonsById.get(attempt.lessonId) ?? null,
      attempt,
      timestamp: attempt.submittedAt,
    })
  })

  return history.sort(
    (first, second) => getTimestampMilliseconds(second.timestamp) - getTimestampMilliseconds(first.timestamp)
  )
}

// Custom Hook: Progresso nas aulas e cursos no Firestore.
// As funções ficam declaradas fora do hook para manter a mesma referência entre renderizações.
export function useProgresso() {
  return {
    getLessonProgress,
    getUserLessonProgress,
    getCourseLessonProgress,
    markLessonStarted,
    markInteractiveLessonStep,
    calculateCourseProgress,
    getCourseProgress,
    getLastAccessedLesson,
    getCourseProgressOverview,
    getCoursesInProgress,
    getLearningSummary,
    getStudyStartDate,
    getRecentStudyActivity,
    normalizeInteractiveLessonProgress,
    validateInteractiveStepProgress,
  }
}
