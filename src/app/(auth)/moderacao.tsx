import { useCallback, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Redirect, useRouter } from 'expo-router'
import { Tela } from '@/components/interface/Tela'
import { Selo } from '@/components/interface/Selo'
import { PainelInferior } from '@/components/interface/PainelInferior'
import { Botao } from '@/components/interface/Botao'
import { Cartao } from '@/components/interface/Cartao'
import { Aviso } from '@/components/interface/Aviso'
import { CampoTexto } from '@/components/interface/CampoTexto'
import { TelaErro, TelaVazia, TelaCarregando } from '@/components/interface/EstadosTela'
import { Corpo, CorpoForte, Rotulo, Pequeno, Titulo } from '@/components/interface/Tipografia'
import { MENSAGENS_VAZIAS } from '@/constants/Rotulos'
import { Espacamentos } from '@/constants/Medidas'
import { useAutenticacao } from '@/hooks/useAutenticacao'
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos'
import { useComunidade } from '@/hooks/useComunidade'
import type { DenunciaTipo, AcaoModeracaoTipo, ContextoDenunciaModeracaoTipo } from '@/types/Comunidade'
import { useFormatacao } from '@/hooks/useFormatacao'

/*
  Painel de moderação.

  Só está disponível para contas com role em moderator ou admin — a mesma
  verificação que as regras do Firestore fazem por isModerator(). Quem não tem
  permissão é redirecionado, e a listagem de reports seria negada pelas regras
  de qualquer forma.

  Cada decisão usa reviewReport, que grava a análise na denúncia e, quando a
  ação é remover, marca o conteúdo como excluído por moderação no mesmo lote —
  exigência da regra reportReviewMatchesTarget.
*/
type ModerationScreenData = {
  reports: DenunciaTipo[]
  contexts: Map<string, ContextoDenunciaModeracaoTipo>
}

export default function Moderacao() {
  const { formatarDataHora } = useFormatacao()
  const { getModerationReportTargets, getOpenReports, getReportReasonLabel, reviewReport } = useComunidade()
  const router = useRouter()
  const { usuarioContexto, carregando } = useAutenticacao()
  // Moderadores e administradores podem acessar a moderação
  const podeModerar = usuarioContexto?.role === 'moderator' || usuarioContexto?.role === 'admin'

  const [actionError, setActionError] = useState<string>('')
  const [status, setStatus] = useState<string>('')
  const [selectedReport, setSelectedReport] = useState<DenunciaTipo | null>(null)
  const [pendingAction, setPendingAction] = useState<AcaoModeracaoTipo>('dismiss')
  const [resolutionNote, setResolutionNote] = useState<string>('')
  const [isReviewing, setIsReviewing] = useState<boolean>(false)

  const loadReports = useCallback(async (): Promise<ModerationScreenData> => {
    const page = await getOpenReports()
    const contexts = await getModerationReportTargets(page.reports)
    return { reports: page.reports, contexts }
  }, [])

  const { data, isLoading, isRefreshing, error, reload, refresh } = useDadosAssincronos<ModerationScreenData>(
    loadReports,
    [],
    { enabled: podeModerar }
  )

  if (carregando) return <TelaCarregando fullScreen message='Verificando permissões de moderação...' />
  if (!podeModerar) return <Redirect href='/inicio' />
  if (isLoading) return <TelaCarregando fullScreen message='Carregando denúncias...' />
  if (error) return <TelaErro fullScreen message={error.message} onRetry={() => void reload()} />

  const reports = data?.reports ?? []

  function openReview(report: DenunciaTipo, action: AcaoModeracaoTipo): void {
    setSelectedReport(report)
    setPendingAction(action)
    setResolutionNote('')
    setActionError('')
    setStatus('')
  }

  async function handleReview(): Promise<void> {
    if (!selectedReport || isReviewing) return
    setActionError('')
    setIsReviewing(true)
    try {
      const decision = await reviewReport({
        reportId: selectedReport.id,
        action: pendingAction,
        resolutionNote,
      })
      setSelectedReport(null)
      setStatus(
        decision.contentRemoved
          ? 'Conteúdo removido e denúncia marcada como resolvida.'
          : pendingAction === 'remove'
            ? 'Denúncia resolvida. O conteúdo já não estava disponível.'
            : 'Denúncia descartada.'
      )
      await reload()
    } catch (reviewError: unknown) {
      setActionError(
        reviewError instanceof Error ? reviewError.message : 'Não foi possível concluir esta ação agora.'
      )
    } finally {
      setIsReviewing(false)
    }
  }

  return (
    <Tela onRefresh={() => void refresh()} isRefreshing={isRefreshing} withBottomInset>
      <Rotulo tone='primary'>Moderação</Rotulo>
      <Titulo style={estilos.titulo}>Denúncias abertas</Titulo>
      <Corpo tone='muted' style={estilos.introducao}>
        Analise o conteúdo denunciado e escolha entre remover a publicação ou descartar a denúncia.
      </Corpo>

      {status !== '' && <Aviso tone='success' message={status} />}
      {actionError !== '' && <Aviso tone='error' message={actionError} />}

      {reports.length === 0 ? (
        <TelaVazia icon='shield-check-outline' title='Nada pendente' message={MENSAGENS_VAZIAS.reports} />
      ) : (
        reports.map((report) => {
          const context = data?.contexts.get(report.id)
          const content = context?.content ?? null
          const isPostTarget = report.targetType === 'post'

          return (
            <Cartao key={report.id} style={estilos.cartao}>
              <View style={estilos.selos}>
                <Selo
                  label={isPostTarget ? 'Publicação' : 'Resposta'}
                  tone='neutral'
                  icon={isPostTarget ? 'forum-outline' : 'comment-outline'}
                />
                <Selo label={getReportReasonLabel(report.reason)} tone='warning' icon='flag-outline' />
              </View>

              <Pequeno tone='subtle'>{formatarDataHora(report.createdAt)}</Pequeno>

              {report.details !== '' && (
                <Corpo tone='muted' style={estilos.detalhes}>{`"${report.details}"`}</Corpo>
              )}

              <View style={estilos.blocoConteudo}>
                <Rotulo tone='subtle'>Conteúdo denunciado</Rotulo>
                {context?.unavailable === true ? (
                  <Pequeno tone='danger'>Não foi possível carregar este conteúdo.</Pequeno>
                ) : content === null ? (
                  <Pequeno tone='muted'>O conteúdo não está mais disponível.</Pequeno>
                ) : (
                  <>
                    {'title' in content ? <CorpoForte numberOfLines={2}>{content.title}</CorpoForte> : null}
                    <Corpo tone='muted' numberOfLines={6}>
                      {content.body}
                    </Corpo>
                    {content.status === 'deleted' && (
                      <Pequeno tone='subtle'>Este conteúdo já está marcado como excluído.</Pequeno>
                    )}
                  </>
                )}
              </View>

              <Botao
                label='Abrir publicação'
                variant='ghost'
                size='small'
                icon='open-in-new'
                onPress={() => router.push({ pathname: '/publicacao/[postId]', params: { postId: report.postId } })}
              />

              <View style={estilos.acoes}>
                <Botao
                  label='Remover conteúdo'
                  variant='danger'
                  size='small'
                  icon='trash-can-outline'
                  onPress={() => openReview(report, 'remove')}
                />
                <Botao
                  label='Descartar denúncia'
                  variant='secondary'
                  size='small'
                  icon='close-circle-outline'
                  onPress={() => openReview(report, 'dismiss')}
                  style={estilos.acaoSecundaria}
                />
              </View>
            </Cartao>
          )
        })
      )}

      <PainelInferior
        visible={selectedReport !== null}
        onClose={() => setSelectedReport(null)}
        title={pendingAction === 'remove' ? 'Remover conteúdo' : 'Descartar denúncia'}
        description={
          pendingAction === 'remove'
            ? 'O conteúdo deixa de aparecer na comunidade e a denúncia é marcada como resolvida.'
            : 'A denúncia é encerrada sem remover o conteúdo.'
        }
      >
        <CampoTexto
          label='Observação da moderação'
          value={resolutionNote}
          onChangeText={setResolutionNote}
          placeholder='Opcional: registre o motivo da decisão'
          multiline
          numberOfLines={3}
          maxLength={1000}
          showCounter
        />
        <Botao
          label={pendingAction === 'remove' ? 'Confirmar remoção' : 'Confirmar descarte'}
          variant={pendingAction === 'remove' ? 'danger' : 'primary'}
          icon='check'
          onPress={() => void handleReview()}
          isLoading={isReviewing}
        />
        <Botao
          label='Cancelar'
          variant='ghost'
          onPress={() => setSelectedReport(null)}
          style={estilos.cancelar}
        />
      </PainelInferior>
    </Tela>
  )
}

const estilos = StyleSheet.create({
  titulo: {
    marginTop: Espacamentos.pequeno1,
  },
  introducao: {
    marginTop: Espacamentos.pequeno2,
    marginBottom: Espacamentos.grande1,
  },
  cartao: {
    marginBottom: Espacamentos.medio2,
  },
  selos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Espacamentos.pequeno1,
    marginBottom: Espacamentos.pequeno2,
  },
  detalhes: {
    marginTop: Espacamentos.pequeno2,
  },
  blocoConteudo: {
    marginTop: Espacamentos.medio2,
    gap: Espacamentos.pequeno1,
  },
  acoes: {
    marginTop: Espacamentos.medio2,
  },
  acaoSecundaria: {
    marginTop: Espacamentos.pequeno2,
  },
  cancelar: {
    marginTop: Espacamentos.pequeno2,
  },
})
