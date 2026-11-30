import { useCallback, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Tela } from '@/components/interface/Tela'
import { Avatar } from '@/components/interface/Avatar'
import { Selo, Etiqueta } from '@/components/interface/Selo'
import { PainelInferior } from '@/components/interface/PainelInferior'
import { Botao } from '@/components/interface/Botao'
import { Cartao } from '@/components/interface/Cartao'
import { Aviso } from '@/components/interface/Aviso'
import { CartaoOpcao } from '@/components/interface/CartaoOpcao'
import { CabecalhoSecao } from '@/components/interface/CabecalhoSecao'
import { CampoTexto } from '@/components/interface/CampoTexto'
import { TelaErro, TelaVazia, TelaCarregando } from '@/components/interface/EstadosTela'
import { Corpo, CorpoForte, Rotulo, Pequeno, Titulo } from '@/components/interface/Tipografia'
import { BotaoUtil } from '@/components/comunidade/BotaoUtil'
import { CartaoResposta } from '@/components/comunidade/CartaoPublicacao'
import { PainelDenuncia } from '@/components/comunidade/PainelDenuncia'
import { MENSAGENS_VAZIAS, ROTULOS_TIPO_PUBLICACAO } from '@/constants/Rotulos'
import { Espacamentos } from '@/constants/Medidas'
import { useAutenticacao } from '@/hooks/useAutenticacao'
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos'
import { COMMUNITY_LIMITS, POST_TYPES, useComunidade } from '@/hooks/useComunidade'
import type {
  PublicacaoTipo,
  RespostaTipo,
  ResumoUtilTipo,
  CategoriaPublicacaoTipo,
  AlvoDenunciaTipo,
} from '@/types/Comunidade'
import type { PerfilPublicoTipo } from '@/types/Usuario'
import { useFormatacao } from '@/hooks/useFormatacao'

/*
  Publicação da comunidade: conteúdo, respostas e ações.

  Tudo grava nas mesmas coleções do Web: posts/{postId},
  posts/{postId}/replies/{replyId}, posts/{postId}/helpful/{uid} e
  reports/{...}. A exclusão é lógica (status: 'deleted'), como as regras
  exigem — nenhum documento é apagado.

  A remoção por moderação não acontece aqui: ela é feita no painel de moderação,
  a partir de uma denúncia, exatamente como no Web.
*/
type PostScreenData = {
  post: PublicacaoTipo | null
  replies: RespostaTipo[]
  profiles: Map<string, PerfilPublicoTipo>
  postHelpful: ResumoUtilTipo
  replyHelpful: Map<string, boolean>
}

export default function Publicacao() {
  const { formatarDataHora } = useFormatacao()
  const {
    createReply,
    deletePost,
    deleteReply,
    getPostById,
    getPostHelpfulSummary,
    getPublicProfilesByUids,
    getReplies,
    getReplyHelpfulStates,
    normalizeTags,
    togglePostHelpful,
    toggleReplyHelpful,
    updatePost,
    updateReply,
  } = useComunidade()
  const router = useRouter()
  const { postId } = useLocalSearchParams<{ postId: string }>()
  const { usuarioContexto } = useAutenticacao()
  const uid = usuarioContexto?.id

  const [replyText, setReplyText] = useState<string>('')
  const [actionError, setActionError] = useState<string>('')
  const [isSubmittingReply, setIsSubmittingReply] = useState<boolean>(false)
  const [savingHelpfulId, setSavingHelpfulId] = useState<string>('')
  const [editingReplyId, setEditingReplyId] = useState<string>('')
  const [editingReplyText, setEditingReplyText] = useState<string>('')
  const [isSavingReply, setIsSavingReply] = useState<boolean>(false)

  const [isEditingPost, setIsEditingPost] = useState<boolean>(false)
  const [editType, setEditType] = useState<CategoriaPublicacaoTipo>('question')
  const [editTitle, setEditTitle] = useState<string>('')
  const [editBody, setEditBody] = useState<string>('')
  const [editTags, setEditTags] = useState<string>('')
  const [isSavingPost, setIsSavingPost] = useState<boolean>(false)

  const [isConfirmingDelete, setIsConfirmingDelete] = useState<boolean>(false)
  const [isDeleting, setIsDeleting] = useState<boolean>(false)
  const [reportTarget, setReportTarget] = useState<AlvoDenunciaTipo | null>(null)

  const loadPost = useCallback(async (): Promise<PostScreenData> => {
    const emptyState: PostScreenData = {
      post: null,
      replies: [],
      profiles: new Map<string, PerfilPublicoTipo>(),
      postHelpful: { count: 0, isHelpful: false },
      replyHelpful: new Map<string, boolean>(),
    }
    if (!postId) return emptyState

    const post = await getPostById(postId)
    if (!post) return emptyState

    const replies = await getReplies(postId)
    const [profiles, postHelpful, replyHelpful] = await Promise.all([
      getPublicProfilesByUids([post.authorUid, ...replies.map((reply) => reply.authorUid)]),
      getPostHelpfulSummary(postId),
      getReplyHelpfulStates(
        postId,
        replies.map((reply) => reply.id)
      ),
    ])

    return { post, replies, profiles, postHelpful, replyHelpful }
  }, [postId])

  const { data, isLoading, isRefreshing, error, reload, refresh } = useDadosAssincronos<PostScreenData>(
    loadPost,
    [postId]
  )

  if (isLoading) return <TelaCarregando fullScreen message='Abrindo a publicação...' />
  if (error) return <TelaErro fullScreen message={error.message} onRetry={() => void reload()} />
  if (!data?.post) {
    return (
      <Tela centered>
        <TelaVazia
          icon='comment-off-outline'
          title='Publicação indisponível'
          message='Esta publicação foi removida ou o endereço mudou.'
          actionLabel='Voltar para a comunidade'
          onAction={() => router.replace('/comunidade')}
        />
      </Tela>
    )
  }

  // Depois da verificação acima, data.post está garantido. Os manipuladores
  // abaixo são constantes (e não declarações de função) justamente para que o
  // TypeScript preserve esse estreitamento dentro deles.
  const post = data.post
  const author = data.profiles.get(post.authorUid) ?? null
  const isPostAuthor = uid !== undefined && post.authorUid === uid

  const openPostEditor = (): void => {
    setEditType(post.type)
    setEditTitle(post.title)
    setEditBody(post.body)
    setEditTags(post.tags.join(', '))
    setActionError('')
    setIsEditingPost(true)
  }

  const handleSavePost = async (): Promise<void> => {
    if (isSavingPost) return
    setActionError('')
    setIsSavingPost(true)
    try {
      await updatePost(post.id, {
        type: editType,
        title: editTitle,
        body: editBody,
        tags: normalizeTags(editTags),
      })
      setIsEditingPost(false)
      await reload()
    } catch (saveError: unknown) {
      setActionError(
        saveError instanceof Error ? saveError.message : 'Não foi possível salvar as alterações agora.'
      )
    } finally {
      setIsSavingPost(false)
    }
  }

  const handleDeletePost = async (): Promise<void> => {
    if (isDeleting) return
    setActionError('')
    setIsDeleting(true)
    try {
      await deletePost(post.id)
      setIsConfirmingDelete(false)
      router.replace('/comunidade')
    } catch (deleteError: unknown) {
      setActionError(
        deleteError instanceof Error ? deleteError.message : 'Não foi possível excluir a publicação agora.'
      )
    } finally {
      setIsDeleting(false)
    }
  }

  const handleTogglePostHelpful = async (): Promise<void> => {
    if (savingHelpfulId !== '') return
    setActionError('')
    setSavingHelpfulId(post.id)
    try {
      await togglePostHelpful(post.id, data.postHelpful.isHelpful)
      await reload()
    } catch (toggleError: unknown) {
      setActionError(
        toggleError instanceof Error ? toggleError.message : 'Não foi possível atualizar a reação agora.'
      )
    } finally {
      setSavingHelpfulId('')
    }
  }

  const handleToggleReplyHelpful = async (replyId: string, isHelpful: boolean): Promise<void> => {
    if (savingHelpfulId !== '') return
    setActionError('')
    setSavingHelpfulId(replyId)
    try {
      await toggleReplyHelpful(post.id, replyId, isHelpful)
      await reload()
    } catch (toggleError: unknown) {
      setActionError(
        toggleError instanceof Error ? toggleError.message : 'Não foi possível atualizar a reação agora.'
      )
    } finally {
      setSavingHelpfulId('')
    }
  }

  const handleCreateReply = async (): Promise<void> => {
    if (isSubmittingReply) return
    setActionError('')
    setIsSubmittingReply(true)
    try {
      await createReply(post.id, replyText)
      setReplyText('')
      await reload()
    } catch (replyError: unknown) {
      setActionError(
        replyError instanceof Error ? replyError.message : 'Não foi possível publicar sua resposta agora.'
      )
    } finally {
      setIsSubmittingReply(false)
    }
  }

  const handleSaveReply = async (replyId: string): Promise<void> => {
    if (isSavingReply) return
    setActionError('')
    setIsSavingReply(true)
    try {
      await updateReply(post.id, replyId, editingReplyText)
      setEditingReplyId('')
      setEditingReplyText('')
      await reload()
    } catch (saveError: unknown) {
      setActionError(
        saveError instanceof Error ? saveError.message : 'Não foi possível salvar a resposta agora.'
      )
    } finally {
      setIsSavingReply(false)
    }
  }

  const handleDeleteReply = async (replyId: string): Promise<void> => {
    setActionError('')
    try {
      await deleteReply(post.id, replyId)
      await reload()
    } catch (deleteError: unknown) {
      setActionError(
        deleteError instanceof Error ? deleteError.message : 'Não foi possível excluir a resposta agora.'
      )
    }
  }

  return (
    <Tela onRefresh={() => void refresh()} isRefreshing={isRefreshing} withBottomInset>
      <Selo
        label={ROTULOS_TIPO_PUBLICACAO[post.type]}
        tone={post.type === 'question' ? 'primary' : 'accent'}
        icon={post.type === 'question' ? 'help-circle-outline' : 'forum-outline'}
      />
      <Titulo style={estilos.titulo}>{post.title}</Titulo>

      <Cartao
        onPress={author ? () => router.push({ pathname: '/usuario/[username]', params: { username: author.username } }) : undefined}
        accessibilityLabel={author ? `Ver perfil de ${author.displayName}` : undefined}
        style={estilos.cartaoAutor}
      >
        <View style={estilos.linhaAutor}>
          <Avatar
            size={36}
            photoURL={author?.photoURL}
            displayName={author?.displayName}
            username={author?.username}
          />
          <View style={estilos.textoAutor}>
            <CorpoForte numberOfLines={1}>{author?.displayName ?? 'Estudante do LearnDev'}</CorpoForte>
            <Pequeno tone='subtle'>
              {author ? `@${author.username} · ` : ''}
              {formatarDataHora(post.createdAt)}
            </Pequeno>
          </View>
        </View>
      </Cartao>

      <Corpo style={estilos.corpo}>{post.body}</Corpo>

      {post.tags.length > 0 && (
        <View style={estilos.etiquetas}>
          {post.tags.map((tag) => (
            <Etiqueta key={tag} label={`#${tag}`} />
          ))}
        </View>
      )}

      {actionError !== '' && <Aviso tone='error' message={actionError} />}

      <View style={estilos.linhaAcoes}>
        <BotaoUtil
          count={data.postHelpful.count}
          isHelpful={data.postHelpful.isHelpful}
          isSaving={savingHelpfulId === post.id}
          onToggle={() => void handleTogglePostHelpful()}
        />
        {!isPostAuthor && (
          <Botao
            label='Denunciar'
            variant='ghost'
            size='small'
            icon='flag-outline'
            fullWidth={false}
            onPress={() => setReportTarget({ targetType: 'post', postId: post.id, replyId: null })}
          />
        )}
      </View>

      {isPostAuthor && (
        <View style={estilos.acoesAutor}>
          <Botao
            label='Editar publicação'
            variant='secondary'
            size='small'
            icon='pencil-outline'
            onPress={openPostEditor}
          />
          <Botao
            label='Excluir publicação'
            variant='danger'
            size='small'
            icon='trash-can-outline'
            onPress={() => setIsConfirmingDelete(true)}
            style={estilos.botaoExcluir}
          />
        </View>
      )}

      <View style={estilos.secaoRespostas}>
        <CabecalhoSecao
          eyebrow='Respostas'
          title={`${data.replies.length} ${data.replies.length === 1 ? 'resposta' : 'respostas'}`}
        />

        {data.replies.length === 0 ? (
          <Pequeno tone='subtle' style={estilos.respostasVazio}>
            {MENSAGENS_VAZIAS.replies}
          </Pequeno>
        ) : (
          data.replies.map((reply) => {
            const replyAuthor = data.profiles.get(reply.authorUid) ?? null
            const isReplyAuthor = uid !== undefined && reply.authorUid === uid
            const isEditing = editingReplyId === reply.id

            return (
              <CartaoResposta key={reply.id} reply={reply} author={replyAuthor}>
                {isEditing ? (
                  <View style={estilos.editorResposta}>
                    <CampoTexto
                      label='Editar resposta'
                      value={editingReplyText}
                      onChangeText={setEditingReplyText}
                      multiline
                      numberOfLines={4}
                      maxLength={COMMUNITY_LIMITS.replyBody.max}
                      showCounter
                    />
                    <Botao
                      label='Salvar'
                      icon='content-save-outline'
                      size='small'
                      onPress={() => void handleSaveReply(reply.id)}
                      isLoading={isSavingReply}
                    />
                    <Botao
                      label='Cancelar'
                      variant='ghost'
                      size='small'
                      onPress={() => {
                        setEditingReplyId('')
                        setEditingReplyText('')
                      }}
                      style={estilos.cancelarEditorResposta}
                    />
                  </View>
                ) : (
                  <View style={estilos.acoesResposta}>
                    <BotaoUtil
                      isHelpful={data.replyHelpful.get(reply.id) === true}
                      isSaving={savingHelpfulId === reply.id}
                      onToggle={() =>
                        void handleToggleReplyHelpful(reply.id, data.replyHelpful.get(reply.id) === true)
                      }
                    />
                    {isReplyAuthor ? (
                      <>
                        <Botao
                          label='Editar'
                          variant='ghost'
                          size='small'
                          icon='pencil-outline'
                          fullWidth={false}
                          onPress={() => {
                            setEditingReplyId(reply.id)
                            setEditingReplyText(reply.body)
                          }}
                        />
                        <Botao
                          label='Excluir'
                          variant='ghost'
                          size='small'
                          icon='trash-can-outline'
                          fullWidth={false}
                          onPress={() => void handleDeleteReply(reply.id)}
                        />
                      </>
                    ) : (
                      <Botao
                        label='Denunciar'
                        variant='ghost'
                        size='small'
                        icon='flag-outline'
                        fullWidth={false}
                        onPress={() =>
                          setReportTarget({ targetType: 'reply', postId: post.id, replyId: reply.id })
                        }
                      />
                    )}
                  </View>
                )}
              </CartaoResposta>
            )
          })
        )}
      </View>

      <Cartao style={estilos.formularioResposta}>
        <Rotulo tone='primary'>Responder</Rotulo>
        <CampoTexto
          label='Sua resposta'
          value={replyText}
          onChangeText={setReplyText}
          placeholder='Compartilhe o que você sabe sobre isso'
          multiline
          numberOfLines={4}
          maxLength={COMMUNITY_LIMITS.replyBody.max}
          showCounter
          hint={`Entre ${COMMUNITY_LIMITS.replyBody.min} e ${COMMUNITY_LIMITS.replyBody.max} caracteres.`}
        />
        <Botao
          label='Publicar resposta'
          icon='send'
          onPress={() => void handleCreateReply()}
          isLoading={isSubmittingReply}
          disabled={replyText.trim().length < COMMUNITY_LIMITS.replyBody.min}
        />
      </Cartao>

      <PainelDenuncia
        visible={reportTarget !== null}
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onReported={() => void reload()}
      />

      <PainelInferior
        visible={isEditingPost}
        onClose={() => setIsEditingPost(false)}
        title='Editar publicação'
        description='Você pode ajustar o tipo, o título, o conteúdo e as tags.'
      >
        {POST_TYPES.map((option) => (
          <CartaoOpcao
            key={option.value}
            label={option.label}
            state={editType === option.value ? 'selected' : 'default'}
            onPress={() => setEditType(option.value)}
          />
        ))}
        <CampoTexto
          label='Título'
          value={editTitle}
          onChangeText={setEditTitle}
          maxLength={COMMUNITY_LIMITS.title.max}
          showCounter
        />
        <CampoTexto
          label='Conteúdo'
          value={editBody}
          onChangeText={setEditBody}
          multiline
          numberOfLines={6}
          maxLength={COMMUNITY_LIMITS.postBody.max}
          showCounter
        />
        <CampoTexto
          label='Tags'
          value={editTags}
          onChangeText={setEditTags}
          autoCapitalize='none'
          hint='Separe por vírgula.'
        />
        <Botao
          label='Salvar alterações'
          icon='content-save-outline'
          onPress={() => void handleSavePost()}
          isLoading={isSavingPost}
        />
      </PainelInferior>

      <PainelInferior
        visible={isConfirmingDelete}
        onClose={() => setIsConfirmingDelete(false)}
        title='Excluir publicação'
        description='A publicação deixa de aparecer na comunidade. O registro é mantido no banco, marcado como excluído.'
      >
        <Botao
          label='Confirmar exclusão'
          variant='danger'
          icon='trash-can-outline'
          onPress={() => void handleDeletePost()}
          isLoading={isDeleting}
        />
        <Botao
          label='Manter publicação'
          variant='ghost'
          onPress={() => setIsConfirmingDelete(false)}
          style={estilos.botaoManter}
        />
      </PainelInferior>
    </Tela>
  )
}

const estilos = StyleSheet.create({
  titulo: {
    marginTop: Espacamentos.pequeno2,
  },
  cartaoAutor: {
    marginTop: Espacamentos.medio2,
  },
  linhaAutor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.pequeno2,
  },
  textoAutor: {
    flex: 1,
  },
  corpo: {
    marginTop: Espacamentos.medio2,
  },
  etiquetas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Espacamentos.pequeno1,
    marginTop: Espacamentos.medio2,
  },
  linhaAcoes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.pequeno2,
    marginTop: Espacamentos.medio2,
  },
  acoesAutor: {
    marginTop: Espacamentos.medio2,
  },
  botaoExcluir: {
    marginTop: Espacamentos.pequeno2,
  },
  secaoRespostas: {
    marginTop: Espacamentos.extraGrande1,
  },
  respostasVazio: {
    marginBottom: Espacamentos.medio1,
  },
  acoesResposta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Espacamentos.pequeno2,
    marginTop: Espacamentos.medio1,
  },
  editorResposta: {
    marginTop: Espacamentos.medio1,
  },
  cancelarEditorResposta: {
    marginTop: Espacamentos.pequeno1,
  },
  formularioResposta: {
    marginTop: Espacamentos.grande1,
  },
  botaoManter: {
    marginTop: Espacamentos.pequeno2,
  },
})
