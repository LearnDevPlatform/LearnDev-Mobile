import { useCallback, useRef, useState } from 'react'
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { Botao } from '@/components/interface/Botao'
import { Aviso } from '@/components/interface/Aviso'
import { TelaErro, TelaVazia, TelaCarregando } from '@/components/interface/EstadosTela'
import { Corpo, Rotulo, Titulo } from '@/components/interface/Tipografia'
import { CartaoPublicacao } from '@/components/comunidade/CartaoPublicacao'
import { MENSAGENS_VAZIAS } from '@/constants/Rotulos'
import { EspacoFinalLista, Espacamentos } from '@/constants/Medidas'
import { useAutenticacao } from '@/hooks/useAutenticacao'
import { useComunidade } from '@/hooks/useComunidade'
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore'
import type { PublicacaoTipo } from '@/types/Comunidade'
import type { PerfilPublicoTipo } from '@/types/Usuario'
import { Cores } from '@/constants/Cores'

/*
  Lista da comunidade, com paginação.

  Usa getPosts, que já pagina por cursor (startAfter) sobre a consulta
  status == 'published' ordenada por createdAt desc — a mesma consulta do
  Web, coberta pelo índice composto declarado em firestore.indexes.json.

  Os perfis dos autores são buscados em lote a cada página, para não fazer uma
  leitura por publicação.
*/
type CommunityListState = {
  posts: PublicacaoTipo[]
  profiles: Map<string, PerfilPublicoTipo>
  cursor: QueryDocumentSnapshot<DocumentData> | null
  hasMore: boolean
}

const INITIAL_STATE: CommunityListState = {
  posts: [],
  profiles: new Map<string, PerfilPublicoTipo>(),
  cursor: null,
  hasMore: false,
}

export default function Comunidade() {
  const { getPosts, getPublicProfilesByUids } = useComunidade()
  const router = useRouter()
  const { usuarioContexto } = useAutenticacao()
  // Moderadores e administradores podem acessar a moderação
  const podeModerar = usuarioContexto?.role === 'moderator' || usuarioContexto?.role === 'admin'

  const [state, setState] = useState<CommunityListState>(INITIAL_STATE)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false)
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  const loadFirstPage = useCallback(async (mode: 'load' | 'refresh'): Promise<void> => {
    if (mode === 'refresh') setIsRefreshing(true)
    else setIsLoading(true)
    setError('')

    try {
      const page = await getPosts()
      const profiles = await getPublicProfilesByUids(page.posts.map((post) => post.authorUid))
      setState({ posts: page.posts, profiles, cursor: page.nextCursor, hasMore: page.hasMore })
    } catch (loadError: unknown) {
      setError(
        loadError instanceof Error ? loadError.message : 'Não foi possível carregar a comunidade agora.'
      )
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  // Primeira abertura mostra o carregamento cheio; os retornos à tela (após
  // criar uma publicação, por exemplo) apenas atualizam a lista.
  const hasLoadedRef = useRef<boolean>(false)

  useFocusEffect(
    useCallback(() => {
      const mode = hasLoadedRef.current ? 'refresh' : 'load'
      hasLoadedRef.current = true
      void loadFirstPage(mode)
    }, [loadFirstPage])
  )

  async function loadMore(): Promise<void> {
    if (!state.hasMore || isLoadingMore || !state.cursor) return
    setIsLoadingMore(true)
    try {
      const page = await getPosts({ cursor: state.cursor })
      const newProfiles = await getPublicProfilesByUids(page.posts.map((post) => post.authorUid))
      setState((current) => {
        const profiles = new Map(current.profiles)
        newProfiles.forEach((profile, uid) => profiles.set(uid, profile))
        return {
          posts: [...current.posts, ...page.posts],
          profiles,
          cursor: page.nextCursor,
          hasMore: page.hasMore,
        }
      })
    } catch (loadError: unknown) {
      setError(loadError instanceof Error ? loadError.message : 'Não foi possível carregar mais publicações.')
    } finally {
      setIsLoadingMore(false)
    }
  }

  if (isLoading) return <TelaCarregando fullScreen message='Carregando a comunidade...' />
  if (error !== '' && state.posts.length === 0) {
    return <TelaErro fullScreen message={error} onRetry={() => void loadFirstPage('load')} />
  }

  return (
    <View style={estilos.conteiner}>
      <FlatList
        data={state.posts}
        keyExtractor={(post) => post.id}
        contentContainerStyle={estilos.conteudoLista}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void loadFirstPage('refresh')}
            tintColor={Cores.primaria}
            colors={[Cores.primaria]}
          />
        }
        ListHeaderComponent={
          <View style={estilos.cabecalho}>
            <Rotulo tone='primary'>Comunidade</Rotulo>
            <Titulo style={estilos.titulo}>Perguntas e discussões</Titulo>
            <Corpo tone='muted'>
              Tire dúvidas, compartilhe descobertas e ajude quem está começando agora.
            </Corpo>

            {error !== '' && <Aviso tone='error' message={error} />}

            <Botao
              label='Nova publicação'
              icon='plus'
              onPress={() => router.push('/publicacao/nova')}
              style={estilos.botaoPublicacaoNovo}
            />

            <Botao
              label='Encontrar pessoas'
              icon='account-search-outline'
              variant='secondary'
              onPress={() => router.push('/buscarUsuarios')}
              style={estilos.botaoModeracao}
            />

            {podeModerar && (
              <Botao
                label='Painel de moderação'
                icon='shield-check-outline'
                variant='secondary'
                onPress={() => router.push('/moderacao')}
                style={estilos.botaoModeracao}
              />
            )}
          </View>
        }
        ListEmptyComponent={
          <TelaVazia
            icon='forum-outline'
            title='Comunidade vazia'
            message={MENSAGENS_VAZIAS.posts}
            actionLabel='Criar a primeira publicação'
            onAction={() => router.push('/publicacao/nova')}
          />
        }
        renderItem={({ item }) => (
          <CartaoPublicacao
            post={item}
            author={state.profiles.get(item.authorUid) ?? null}
            onPress={() => router.push({ pathname: '/publicacao/[postId]', params: { postId: item.id } })}
          />
        )}
        ListFooterComponent={
          state.hasMore ? (
            <Botao
              label='Carregar mais'
              variant='secondary'
              icon='chevron-down'
              onPress={() => void loadMore()}
              isLoading={isLoadingMore}
              style={estilos.maisCarregar}
            />
          ) : null
        }
        onEndReachedThreshold={0.4}
        onEndReached={() => void loadMore()}
      />
    </View>
  )
}

const estilos = StyleSheet.create({
  conteiner: {
    flex: 1,
    backgroundColor: Cores.fundo,
  },
  conteudoLista: {
    paddingHorizontal: Espacamentos.medio2,
    paddingTop: Espacamentos.medio2,
    paddingBottom: EspacoFinalLista,
  },
  cabecalho: {
    marginBottom: Espacamentos.medio2,
  },
  titulo: {
    marginTop: Espacamentos.pequeno1,
    marginBottom: Espacamentos.pequeno1,
  },
  botaoPublicacaoNovo: {
    marginTop: Espacamentos.grande1,
  },
  botaoModeracao: {
    marginTop: Espacamentos.pequeno2,
  },
  maisCarregar: {
    marginTop: Espacamentos.medio1,
  },
})
