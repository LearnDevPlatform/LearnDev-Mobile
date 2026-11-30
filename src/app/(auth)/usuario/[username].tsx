import { useCallback, useEffect, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Tela } from '@/components/interface/Tela'
import { Avatar } from '@/components/interface/Avatar'
import { PainelInferior } from '@/components/interface/PainelInferior'
import { Botao } from '@/components/interface/Botao'
import { Cartao } from '@/components/interface/Cartao'
import { Aviso } from '@/components/interface/Aviso'
import { CabecalhoSecao } from '@/components/interface/CabecalhoSecao'
import { TelaErro, TelaVazia, TelaCarregando } from '@/components/interface/EstadosTela'
import {
  Corpo,
  CorpoForte,
  TituloSecao,
  Rotulo,
  Pequeno,
  PequenoForte,
  Titulo,
} from '@/components/interface/Tipografia'
import { CartaoPublicacao } from '@/components/comunidade/CartaoPublicacao'
import { LinhaUsuario } from '@/components/comunidade/LinhaUsuario'
import { ROTULOS_EXPERIENCIA, ROTULOS_OBJETIVO } from '@/constants/Rotulos'
import { Raios, Espacamentos } from '@/constants/Medidas'
import { useAutenticacao } from '@/hooks/useAutenticacao'
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos'
import { useComunidade } from '@/hooks/useComunidade'
import { useUsuario } from '@/hooks/useUsuario'
import { useSocial } from '@/hooks/useSocial'
import type { PublicacaoTipo } from '@/types/Comunidade'
import type { TotaisSeguidoresTipo, ItemListaSeguidoresTipo } from '@/types/Social'
import type { PerfilPublicoTipo } from '@/types/Usuario'
import { useFormatacao } from '@/hooks/useFormatacao'
import { Cores } from '@/constants/Cores'

type FollowListKind = 'followers' | 'following'

type PostsState = {
  loading: boolean
  error: boolean
  posts: PublicacaoTipo[]
  count: number | null
}

type SocialState = {
  loading: boolean
  saving: boolean
  error: string
  counts: TotaisSeguidoresTipo | null
  isFollowing: boolean
}

type FollowListState = {
  kind: FollowListKind | null
  loading: boolean
  error: string
  entries: ItemListaSeguidoresTipo[]
}

const EMPTY_POSTS: PostsState = { loading: false, error: false, posts: [], count: null }
const EMPTY_SOCIAL: SocialState = {
  loading: false,
  saving: false,
  error: '',
  counts: null,
  isFollowing: false,
}
const EMPTY_FOLLOW_LIST: FollowListState = { kind: null, loading: false, error: '', entries: [] }

/*
  Perfil público de um usuário — equivalente à página de perfil do Web.

  Lê profiles/{usernameNormalized} (público), as publicações do autor em
  posts e os seguidores em follows. Nenhum dado privado de users/{uid}
  de outra pessoa é exposto aqui.
*/
export default function PerfilPublico() {
  const { formatarData } = useFormatacao()
  const { getPostsByAuthor, getPublishedPostCountByAuthor } = useComunidade()
  const { consultarPerfilPublico } = useUsuario()
  const { followUser, getFollowCounts, getFollowers, getFollowing, isFollowing, unfollowUser } = useSocial()
  const router = useRouter()
  const { username } = useLocalSearchParams<{ username: string }>()
  const { usuarioContexto } = useAutenticacao()

  const loadProfile = useCallback(
    (): Promise<PerfilPublicoTipo | null> => consultarPerfilPublico(username),
    [username]
  )
  const {
    data: profile,
    isLoading,
    error,
    reload,
  } = useDadosAssincronos<PerfilPublicoTipo | null>(loadProfile, [username])

  const [postsState, setPostsState] = useState<PostsState>(EMPTY_POSTS)
  const [social, setSocial] = useState<SocialState>(EMPTY_SOCIAL)
  const [followList, setFollowList] = useState<FollowListState>(EMPTY_FOLLOW_LIST)

  const profileUid = profile?.uid ?? null
  const viewerUid = usuarioContexto?.id ?? null
  const isOwnProfile = profileUid !== null && profileUid === viewerUid

  useEffect(() => {
    let active = true
    setPostsState(EMPTY_POSTS)
    setSocial(EMPTY_SOCIAL)
    if (!profileUid) return undefined

    setPostsState({ ...EMPTY_POSTS, loading: true })
    void Promise.all([getPostsByAuthor(profileUid), getPublishedPostCountByAuthor(profileUid)])
      .then(([posts, count]) => {
        if (active) setPostsState({ loading: false, error: false, posts, count })
      })
      .catch(() => {
        if (active) setPostsState({ ...EMPTY_POSTS, error: true })
      })

    if (viewerUid) {
      setSocial({ ...EMPTY_SOCIAL, loading: true })
      const followingRequest = profileUid === viewerUid ? Promise.resolve(false) : isFollowing(profileUid)
      void Promise.all([getFollowCounts(profileUid), followingRequest])
        .then(([counts, currentlyFollowing]) => {
          if (active)
            setSocial({ loading: false, saving: false, error: '', counts, isFollowing: currentlyFollowing })
        })
        .catch(() => {
          if (active)
            setSocial({
              ...EMPTY_SOCIAL,
              error: 'Não foi possível carregar os seguidores deste perfil agora.',
            })
        })
    }

    return () => {
      active = false
    }
  }, [profileUid, viewerUid])

  async function handleFollowToggle(): Promise<void> {
    if (!profile || !usuarioContexto || isOwnProfile || social.saving) return

    const targetUid = profile.uid
    const wasFollowing = social.isFollowing
    setSocial((current) => ({ ...current, saving: true, error: '' }))

    try {
      if (wasFollowing) await unfollowUser(targetUid)
      else await followUser(targetUid)

      let refreshedCounts: TotaisSeguidoresTipo | null = null
      try {
        refreshedCounts = await getFollowCounts(targetUid)
      } catch {
        // A ação foi concluída; a contagem será atualizada na próxima leitura do perfil.
      }

      setSocial((current) => ({
        ...current,
        saving: false,
        isFollowing: !wasFollowing,
        counts:
          refreshedCounts ??
          (current.counts
            ? {
                ...current.counts,
                followers: Math.max(0, current.counts.followers + (wasFollowing ? -1 : 1)),
              }
            : null),
      }))
    } catch {
      setSocial((current) => ({
        ...current,
        saving: false,
        error: 'Não foi possível atualizar este acompanhamento agora. Tente novamente.',
      }))
    }
  }

  async function openFollowList(kind: FollowListKind): Promise<void> {
    if (!profile) return
    setFollowList({ kind, loading: true, error: '', entries: [] })
    try {
      const entries = kind === 'followers' ? await getFollowers(profile.uid) : await getFollowing(profile.uid)
      setFollowList({ kind, loading: false, error: '', entries })
    } catch {
      setFollowList({
        kind,
        loading: false,
        error: 'Não foi possível carregar esta lista agora. Tente novamente.',
        entries: [],
      })
    }
  }

  function openProfileFromList(targetUsername: string): void {
    setFollowList(EMPTY_FOLLOW_LIST)
    router.push({ pathname: '/usuario/[username]', params: { username: targetUsername } })
  }

  if (isLoading) return <TelaCarregando fullScreen message='Carregando o perfil...' />
  if (error)
    return (
      <TelaErro
        fullScreen
        message='Não foi possível carregar este perfil agora. Tente novamente.'
        onRetry={() => void reload()}
      />
    )
  if (!profile) {
    return (
      <Tela centered>
        <TelaVazia
          icon='account-question-outline'
          title='Perfil não encontrado'
          message='Este username não corresponde a um perfil público disponível.'
          actionLabel='Voltar'
          onAction={() => router.back()}
        />
      </Tela>
    )
  }

  const showsLearningInfo =
    profile.showLearningInfo === true &&
    profile.experienceLevel !== undefined &&
    profile.learningGoal !== undefined

  const followButtonLabel = social.saving
    ? 'Atualizando...'
    : social.loading
      ? 'Carregando...'
      : social.isFollowing
        ? 'Seguindo'
        : 'Seguir'

  return (
    <Tela withBottomInset>
      <Rotulo tone='primary'>Perfil</Rotulo>

      <Cartao style={estilos.cartao}>
        <View style={estilos.linha}>
          <Avatar
            size={72}
            photoURL={profile.photoURL}
            displayName={profile.displayName}
            username={profile.username}
          />
          <View style={estilos.texto}>
            <Titulo numberOfLines={2}>{profile.displayName}</Titulo>
            <PequenoForte tone='primary'>{`@${profile.username}`}</PequenoForte>
          </View>
        </View>

        {profile.bio ? (
          <Corpo tone='muted' style={estilos.bio}>
            {profile.bio}
          </Corpo>
        ) : null}

        {isOwnProfile ? (
          <Botao
            label='Editar perfil'
            icon='account-edit-outline'
            variant='secondary'
            onPress={() => router.push('/editarPerfil')}
            style={estilos.acao}
          />
        ) : (
          <Botao
            label={followButtonLabel}
            icon={social.isFollowing ? 'account-check-outline' : 'account-plus-outline'}
            variant={social.isFollowing ? 'secondary' : 'primary'}
            onPress={() => void handleFollowToggle()}
            isLoading={social.saving}
            disabled={social.loading || social.saving}
            style={estilos.acao}
          />
        )}

        {social.error !== '' && <Aviso tone='warning' message={social.error} />}

        {showsLearningInfo && profile.experienceLevel && profile.learningGoal && (
          <View style={estilos.gradeAprendizado}>
            <View style={estilos.caixaAprendizado}>
              <Rotulo tone='subtle'>Experiência</Rotulo>
              <CorpoForte style={estilos.valorAprendizado}>
                {ROTULOS_EXPERIENCIA[profile.experienceLevel]}
              </CorpoForte>
            </View>
            <View style={estilos.caixaAprendizado}>
              <Rotulo tone='subtle'>Objetivo</Rotulo>
              <CorpoForte style={estilos.valorAprendizado}>
                {ROTULOS_OBJETIVO[profile.learningGoal]}
              </CorpoForte>
            </View>
          </View>
        )}

        <View style={estilos.numeros}>
          <View style={estilos.numero}>
            <Rotulo tone='subtle'>Posts</Rotulo>
            <TituloSecao>{postsState.count === null ? '—' : String(postsState.count)}</TituloSecao>
          </View>
          <Pressable
            accessibilityRole='button'
            accessibilityLabel='Ver seguidores'
            disabled={social.loading}
            onPress={() => void openFollowList('followers')}
            style={({ pressed }) => [estilos.numero, pressed && estilos.pressionado]}
          >
            <Rotulo tone='subtle'>Seguidores</Rotulo>
            <TituloSecao>{social.counts ? String(social.counts.followers) : '—'}</TituloSecao>
          </Pressable>
          <Pressable
            accessibilityRole='button'
            accessibilityLabel='Ver perfis seguidos'
            disabled={social.loading}
            onPress={() => void openFollowList('following')}
            style={({ pressed }) => [estilos.numero, pressed && estilos.pressionado]}
          >
            <Rotulo tone='subtle'>Seguindo</Rotulo>
            <TituloSecao>{social.counts ? String(social.counts.following) : '—'}</TituloSecao>
          </Pressable>
        </View>

        {profile.createdAt ? (
          <Pequeno
            tone='muted'
            style={estilos.desde}
          >{`Membro desde ${formatarData(profile.createdAt)}`}</Pequeno>
        ) : null}
      </Cartao>

      <View style={estilos.secao}>
        <CabecalhoSecao eyebrow='Comunidade' title='Publicações' />
        {postsState.loading ? (
          <TelaCarregando message='Carregando publicações...' />
        ) : postsState.error ? (
          <Aviso tone='warning' message='Não foi possível carregar as publicações deste perfil agora.' />
        ) : postsState.posts.length === 0 ? (
          <Pequeno tone='muted'>Nenhuma publicação ainda.</Pequeno>
        ) : (
          postsState.posts.map((post) => (
            <CartaoPublicacao
              key={post.id}
              post={post}
              author={profile}
              onPress={() => router.push({ pathname: '/publicacao/[postId]', params: { postId: post.id } })}
            />
          ))
        )}
      </View>

      {!isOwnProfile && (
        <Pequeno tone='muted' style={estilos.privacidade}>
          Os dados de estudo desta pessoa permanecem privados.
        </Pequeno>
      )}

      <PainelInferior
        visible={followList.kind !== null}
        onClose={() => setFollowList(EMPTY_FOLLOW_LIST)}
        title={followList.kind === 'following' ? 'Seguindo' : 'Seguidores'}
      >
        {followList.loading ? (
          <TelaCarregando message='Carregando...' />
        ) : followList.error !== '' ? (
          <Aviso tone='error' message={followList.error} />
        ) : followList.entries.length === 0 ? (
          <Pequeno tone='muted'>
            {followList.kind === 'following'
              ? 'Este perfil ainda não segue ninguém.'
              : 'Este perfil ainda não tem seguidores.'}
          </Pequeno>
        ) : (
          followList.entries.map((entry) => (
            <LinhaUsuario
              key={entry.relation.id}
              profile={entry.profile}
              onPress={() => openProfileFromList(entry.profile.username)}
            />
          ))
        )}
      </PainelInferior>
    </Tela>
  )
}

const estilos = StyleSheet.create({
  cartao: {
    marginTop: Espacamentos.pequeno2,
    paddingVertical: Espacamentos.grande1,
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.medio2,
  },
  texto: {
    flex: 1,
  },
  bio: {
    marginTop: Espacamentos.medio2,
  },
  acao: {
    marginTop: Espacamentos.medio2,
    marginBottom: Espacamentos.pequeno2,
  },
  gradeAprendizado: {
    flexDirection: 'row',
    gap: Espacamentos.pequeno2,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: Espacamentos.medio2,
    paddingTop: Espacamentos.medio2,
    borderTopColor: Cores.borda,
  },
  caixaAprendizado: {
    flex: 1,
    borderRadius: Raios.medio,
    padding: Espacamentos.medio1,
    backgroundColor: Cores.superficieSuave,
  },
  valorAprendizado: {
    marginTop: Espacamentos.pequeno1,
  },
  numeros: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: Espacamentos.medio2,
    paddingTop: Espacamentos.medio2,
    borderTopColor: Cores.borda,
  },
  numero: {
    flex: 1,
    borderRadius: Raios.pequeno,
    paddingVertical: Espacamentos.pequeno1,
  },
  pressionado: {
    opacity: 0.7,
  },
  desde: {
    marginTop: Espacamentos.medio2,
  },
  secao: {
    marginTop: Espacamentos.grande2,
  },
  privacidade: {
    marginTop: Espacamentos.grande1,
  },
})
