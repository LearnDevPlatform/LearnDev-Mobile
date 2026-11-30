import type { NomeIconeTipo } from '@/types/Comum'
import type { NivelExperienciaTipo, ObjetivoAprendizadoTipo } from '@/types/Usuario'
import type { StatusResultadoPraticaTipo, StatusPublicacaoConteudoTipo } from '@/types/Educacao'
import type { CategoriaPublicacaoTipo } from '@/types/Comunidade'

/*
  Rótulos em português apresentados na interface.

  Os valores (chaves) são exatamente os aceitos pelas regras do Firestore e
  gravados pelo Web. Só o texto exibido vive aqui.
*/
export type OpcaoEscolhaTipo<TValue extends string> = {
  value: TValue
  label: string
  description?: string
  icon?: NomeIconeTipo
}

// Mesmas opções e textos do onboarding do Web.
export const OPCOES_EXPERIENCIA: OpcaoEscolhaTipo<NivelExperienciaTipo>[] = [
  {
    value: 'never-programmed',
    label: 'Nunca programei',
    description: 'Quero começar com explicações simples e sem pressa.',
  },
  {
    value: 'some-contact',
    label: 'Já tive algum contato',
    description: 'Já vi alguns conceitos, mas preciso organizar a base.',
  },
  {
    value: 'basic-knowledge',
    label: 'Já conheço o básico',
    description: 'Quero reforçar fundamentos e seguir com mais segurança.',
  },
]

export const OPCOES_OBJETIVO: OpcaoEscolhaTipo<ObjetivoAprendizadoTipo>[] = [
  { value: 'learn-from-zero', label: 'Aprender programação do zero' },
  { value: 'web-development', label: 'Aprender desenvolvimento web' },
  { value: 'review-knowledge', label: 'Reforçar conhecimentos' },
  { value: 'build-projects', label: 'Criar projetos' },
]

export const ROTULOS_EXPERIENCIA: Record<NivelExperienciaTipo, string> = {
  'never-programmed': 'Nunca programei',
  'some-contact': 'Já tive algum contato',
  'basic-knowledge': 'Já conheço o básico',
}

export const ROTULOS_OBJETIVO: Record<ObjetivoAprendizadoTipo, string> = {
  'learn-from-zero': 'Aprender programação do zero',
  'web-development': 'Aprender desenvolvimento web',
  'review-knowledge': 'Reforçar conhecimentos',
  'build-projects': 'Criar projetos',
}

export const ROTULOS_TIPO_PUBLICACAO: Record<CategoriaPublicacaoTipo, string> = {
  question: 'Pergunta',
  discussion: 'Discussão',
}

export const ROTULOS_STATUS_PRATICA: Record<StatusResultadoPraticaTipo, string> = {
  correct: 'Solução verificada',
  partially_correct: 'Em desenvolvimento',
  needs_revision: 'Revisão recomendada',
}

export const ROTULOS_STATUS_PUBLICACAO: Record<StatusPublicacaoConteudoTipo, string> = {
  published: 'Publicado',
  draft: 'Rascunho',
}

export const ROTULOS_DIFICULDADE: Record<string, string> = {
  basic: 'Básico',
  intermediate: 'Intermediário',
  application: 'Aplicação',
}

// Texto padrão de estados vazios, reaproveitado por várias telas.
export const MENSAGENS_VAZIAS = {
  tracks: 'Nenhuma trilha publicada por enquanto. Assim que o conteúdo for publicado, ele aparece aqui.',
  courses: 'Esta trilha ainda não tem cursos publicados.',
  lessons: 'Este curso ainda não tem aulas publicadas.',
  progress: 'Você ainda não começou nenhuma aula. Escolha uma trilha para dar o primeiro passo.',
  review: 'Nenhum conceito marcado para revisão. Continue praticando para manter assim.',
  posts: 'A comunidade ainda não tem publicações. Seja a primeira pessoa a começar uma conversa.',
  replies: 'Nenhuma resposta ainda. Sua contribuição pode ser a primeira.',
  attempts: 'Você ainda não enviou nenhuma tentativa desta atividade.',
  reports: 'Nenhuma denúncia aberta no momento.',
}
