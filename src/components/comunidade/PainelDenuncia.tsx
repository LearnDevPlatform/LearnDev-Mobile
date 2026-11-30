import { useState } from 'react'
import { StyleSheet } from 'react-native'
import { Espacamentos } from '@/constants/Medidas'
import { Botao } from '@/components/interface/Botao'
import { PainelInferior } from '@/components/interface/PainelInferior'
import { Aviso } from '@/components/interface/Aviso'
import { OpcaoSimples } from '@/components/interface/CartaoOpcao'
import { CampoTexto } from '@/components/interface/CampoTexto'
import { REPORT_REASONS, useComunidade } from '@/hooks/useComunidade'
import type { MotivoDenunciaTipo, AlvoDenunciaTipo } from '@/types/Comunidade'

export interface PainelDenunciaProps {
  visible: boolean
  onClose: () => void
  // Alvo da denúncia: publicação ou resposta.
  target: AlvoDenunciaTipo | null
  onReported: () => void
}

/*
  Formulário de denúncia.

  Grava em reports/{reporterUid}_post_{postId} ou
  reports/{reporterUid}_reply_{postId}_{replyId} — o ID composto exigido pelas
  regras do Firestore, que é também o que impede a mesma pessoa de denunciar o
  mesmo conteúdo duas vezes.
*/
export function PainelDenuncia({ visible, onClose, target, onReported }: PainelDenunciaProps) {
  const { createReport } = useComunidade()
  const [reason, setReason] = useState<MotivoDenunciaTipo | ''>('')
  const [details, setDetails] = useState<string>('')
  const [error, setError] = useState<string>('')
  const [status, setStatus] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)

  function reset(): void {
    setReason('')
    setDetails('')
    setError('')
    setStatus('')
  }

  function handleClose(): void {
    reset()
    onClose()
  }

  async function handleSubmit(): Promise<void> {
    if (!target || reason === '' || isSubmitting) return
    setError('')
    setStatus('')
    setIsSubmitting(true)
    try {
      await createReport({ ...target, reason, details })
      setStatus('Denúncia enviada. A moderação vai analisar este conteúdo.')
      onReported()
    } catch (reportError: unknown) {
      setError(
        reportError instanceof Error ? reportError.message : 'Não foi possível enviar a denúncia agora.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <PainelInferior
      visible={visible}
      onClose={handleClose}
      title='Denunciar conteúdo'
      description='Escolha o motivo. A denúncia é enviada para a moderação do LearnDev.'
    >
      {error !== '' && <Aviso tone='error' message={error} />}
      {status !== '' && <Aviso tone='success' message={status} />}

      {REPORT_REASONS.map((option) => (
        <OpcaoSimples
          key={option.value}
          label={option.label}
          selected={reason === option.value}
          onPress={() => setReason(option.value)}
        />
      ))}

      <CampoTexto
        label='Detalhes'
        value={details}
        onChangeText={setDetails}
        placeholder={reason === 'other' ? 'Explique o motivo (mínimo de 5 caracteres)' : 'Opcional'}
        multiline
        numberOfLines={3}
        maxLength={1000}
        showCounter
        style={estilos.detalhes}
      />

      {status === '' ? (
        <Botao
          label='Enviar denúncia'
          icon='flag-outline'
          variant='danger'
          onPress={() => void handleSubmit()}
          disabled={reason === ''}
          isLoading={isSubmitting}
        />
      ) : (
        <Botao label='Fechar' variant='secondary' onPress={handleClose} />
      )}
    </PainelInferior>
  )
}

const estilos = StyleSheet.create({
  detalhes: {
    marginTop: Espacamentos.medio1,
  },
})

export default PainelDenuncia
