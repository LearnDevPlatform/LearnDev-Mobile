import type { Timestamp } from 'firebase/firestore'

// Os nomes dos campos são os mesmos gravados na coleção "users" do Firestore
export type PermissaoTipo = 'student' | 'moderator' | 'admin'

export type NivelExperienciaTipo = 'never-programmed' | 'some-contact' | 'basic-knowledge'

export type ObjetivoAprendizadoTipo = 'learn-from-zero' | 'web-development' | 'review-knowledge' | 'build-projects'

export type UsuarioTipo = {
    id: string
    displayName?: string
    username?: string
    usernameNormalized?: string
    photoURL?: string
    bio?: string
    role?: PermissaoTipo
    emailVerified?: boolean
    onboardingCompleted?: boolean
    experienceLevel?: NivelExperienciaTipo | ''
    learningGoal?: ObjetivoAprendizadoTipo | ''
    showLearningInfo?: boolean
    termsAcceptedAt?: Timestamp
    termsVersion?: string
    privacyAcceptedAt?: Timestamp
    privacyVersion?: string
    createdAt?: Timestamp
    updatedAt?: Timestamp
}

// Perfil público (coleção "profiles"), visível para os outros usuários
export type PerfilPublicoTipo = {
    id: string
    uid: string
    displayName: string
    username: string
    usernameNormalized?: string
    photoURL?: string
    bio?: string
    experienceLevel?: NivelExperienciaTipo
    learningGoal?: ObjetivoAprendizadoTipo
    showLearningInfo?: boolean
    createdAt?: Timestamp
    updatedAt?: Timestamp
}

export type DadosFormularioPerfilTipo = {
    displayName: string
    bio: string
    showLearningInfo: boolean
}

export type ValidacaoCamposPerfilTipo =
    | { data: DadosFormularioPerfilTipo, error?: never }
    | { error: string, data?: never }

export type SelecaoPrimeirosPassosTipo = {
    experienceLevel: NivelExperienciaTipo
    learningGoal: ObjetivoAprendizadoTipo
}
