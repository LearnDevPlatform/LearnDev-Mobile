import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Tela } from '@/components/interface/Tela'
import { Cabecalho } from '@/components/Cabecalho'
import { Botao } from '@/components/interface/Botao'
import { Aviso } from '@/components/interface/Aviso'
import { CartaoOpcao } from '@/components/interface/CartaoOpcao'
import { BarraProgresso } from '@/components/interface/BarraProgresso'
import { Pequeno } from '@/components/interface/Tipografia'
import { OPCOES_EXPERIENCIA, OPCOES_OBJETIVO } from '@/constants/Rotulos'
import { Espacamentos } from '@/constants/Medidas'
import { useAutenticacao } from '@/hooks/useAutenticacao'
import { useUsuario } from '@/hooks/useUsuario'
import type { NivelExperienciaTipo, ObjetivoAprendizadoTipo } from '@/types/Usuario'

/*
  Onboarding em dois passos, com as mesmas perguntas e opções do Web.

  Grava experienceLevel, learningGoal e onboardingCompleted em
  users/{uid} — os mesmos campos validados pela função validOnboarding das
  regras do Firestore. Quem já respondeu no Web não vê esta tela.
*/

type OnboardingStep = 0 | 1

const TOTAL_STEPS = 2

export default function PrimeirosPassos() {
  const { concluirPrimeirosPassos } = useUsuario()
  const router = useRouter()
  const { usuarioContexto, atualizarContexto } = useAutenticacao()

  const [step, setStep] = useState<OnboardingStep>(0)
  const [experienceLevel, setExperienceLevel] = useState<NivelExperienciaTipo | ''>(
    usuarioContexto?.experienceLevel ?? ''
  )
  const [learningGoal, setLearningGoal] = useState<ObjetivoAprendizadoTipo | ''>(
    usuarioContexto?.learningGoal ?? ''
  )
  const [error, setError] = useState<string>('')
  const [isSaving, setIsSaving] = useState<boolean>(false)

  const canAdvance = step === 0 ? experienceLevel !== '' : learningGoal !== ''

  async function finishOnboarding(): Promise<void> {
    if (!usuarioContexto || experienceLevel === '' || learningGoal === '' || isSaving) return
    setError('')
    setIsSaving(true)
    try {
      const retorno = await concluirPrimeirosPassos(usuarioContexto.id, { experienceLevel, learningGoal })
      if (retorno != 'sucesso') {
        setError(retorno)
        return
      }
      // Atualiza o contexto para o _layout raiz saber que os primeiros passos foram concluídos
      await atualizarContexto()
      router.replace('/inicio')
    } finally {
      setIsSaving(false)
    }
  }

  function handleNext(): void {
    if (!canAdvance) return
    if (step === 0) {
      setStep(1)
      return
    }
    void finishOnboarding()
  }

  return (
    <Tela withBottomInset>
      <Cabecalho
        subTitulo={`Passo ${step + 1} de ${TOTAL_STEPS}`}
        titulo={step === 0 ? 'Qual é sua experiência?' : 'Qual é seu objetivo?'}
        descricao={
          step === 0
            ? 'Isso ajuda o LearnDev a apresentar o conteúdo no ritmo certo para você.'
            : 'Você poderá estudar qualquer trilha, mas começamos pelo que combina com seu objetivo.'
        }
      />

      <BarraProgresso
        percentage={Math.round(((step + 1) / TOTAL_STEPS) * 100)}
        hideValue
        label='Progresso do início'
      />

      {error !== '' && <Aviso tone='error' message={error} />}

      <View style={estilos.opcoes}>
        {step === 0
          ? OPCOES_EXPERIENCIA.map((option) => (
              <CartaoOpcao
                key={option.value}
                label={option.label}
                description={option.description}
                state={experienceLevel === option.value ? 'selected' : 'default'}
                onPress={() => setExperienceLevel(option.value)}
              />
            ))
          : OPCOES_OBJETIVO.map((option) => (
              <CartaoOpcao
                key={option.value}
                label={option.label}
                state={learningGoal === option.value ? 'selected' : 'default'}
                onPress={() => setLearningGoal(option.value)}
              />
            ))}
      </View>

      <Botao
        label={step === 0 ? 'Continuar' : 'Concluir e começar'}
        icon={step === 0 ? 'arrow-right' : 'check'}
        onPress={handleNext}
        disabled={!canAdvance}
        isLoading={isSaving}
      />

      {step === 1 && (
        <Botao
          label='Voltar'
          variant='ghost'
          icon='arrow-left'
          onPress={() => setStep(0)}
          style={estilos.voltar}
        />
      )}

      <Pequeno tone='subtle' centered style={estilos.observacao}>
        Suas respostas ficam na sua conta e podem ser revistas depois no perfil.
      </Pequeno>
    </Tela>
  )
}

const estilos = StyleSheet.create({
  opcoes: {
    marginTop: Espacamentos.grande1,
    marginBottom: Espacamentos.medio2,
  },
  voltar: {
    marginTop: Espacamentos.pequeno2,
  },
  observacao: {
    marginTop: Espacamentos.grande1,
  },
})
