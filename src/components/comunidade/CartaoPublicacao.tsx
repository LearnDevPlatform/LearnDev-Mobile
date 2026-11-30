import { StyleSheet, View } from 'react-native'
import { Espacamentos } from '@/constants/Medidas'
import { ROTULOS_TIPO_PUBLICACAO } from '@/constants/Rotulos'
import { Avatar } from '@/components/interface/Avatar'
import { Selo, Etiqueta } from '@/components/interface/Selo'
import { Cartao } from '@/components/interface/Cartao'
import { Corpo, CorpoForte, Pequeno, Subtitulo } from '@/components/interface/Tipografia'
import type { ReactNode } from 'react'
import type { PublicacaoTipo, RespostaTipo } from '@/types/Comunidade'
import type { PerfilPublicoTipo } from '@/types/Usuario'
import { useFormatacao } from '@/hooks/useFormatacao'

/*
  Cartões da comunidade.

  O autor é resolvido a partir do mapa de perfis públicos (profiles), lido em
  lote por getPublicProfilesByUids — mesma abordagem do Web, que evita uma
  leitura por publicação.
*/

export interface CartaoPublicacaoProps {
  post: PublicacaoTipo
  author: PerfilPublicoTipo | null
  onPress: () => void
  // Quantidade de respostas, quando já conhecida.
  replyCount?: number
}

export function CartaoPublicacao({ post, author, onPress, replyCount }: CartaoPublicacaoProps) {
  const { formatarDataHora } = useFormatacao()
  return (
    <Cartao onPress={onPress} accessibilityLabel={`Publicação ${post.title}`} style={estilos.cartao}>
      <View style={estilos.linhaTopo}>
        <Selo
          label={ROTULOS_TIPO_PUBLICACAO[post.type]}
          tone={post.type === 'question' ? 'primary' : 'accent'}
          icon={post.type === 'question' ? 'help-circle-outline' : 'forum-outline'}
        />
        {replyCount !== undefined && (
          <Selo
            label={`${replyCount} ${replyCount === 1 ? 'resposta' : 'respostas'}`}
            tone='neutral'
            icon='comment-outline'
          />
        )}
      </View>

      <Subtitulo numberOfLines={2}>{post.title}</Subtitulo>
      <Corpo tone='muted' numberOfLines={3} style={estilos.corpo}>
        {post.body}
      </Corpo>

      {post.tags.length > 0 && (
        <View style={estilos.etiquetas}>
          {post.tags.map((tag) => (
            <Etiqueta key={tag} label={`#${tag}`} />
          ))}
        </View>
      )}

      <View style={estilos.rodape}>
        <Avatar
          size={28}
          photoURL={author?.photoURL}
          displayName={author?.displayName}
          username={author?.username}
        />
        <View style={estilos.textoRodape}>
          <Pequeno tone='muted' numberOfLines={1}>
            {author?.displayName ?? 'Estudante do LearnDev'}
          </Pequeno>
          <Pequeno tone='subtle'>{formatarDataHora(post.createdAt)}</Pequeno>
        </View>
      </View>
    </Cartao>
  )
}

export interface CartaoRespostaProps {
  reply: RespostaTipo
  author: PerfilPublicoTipo | null
  // Conteúdo exibido abaixo do texto (ações de autor e moderação).
  children?: ReactNode
}

export function CartaoResposta({ reply, author, children }: CartaoRespostaProps) {
  const { formatarDataHora } = useFormatacao()
  return (
    <Cartao style={estilos.cartao}>
      <View style={estilos.cabecalhoResposta}>
        <Avatar
          size={32}
          photoURL={author?.photoURL}
          displayName={author?.displayName}
          username={author?.username}
        />
        <View style={estilos.textoRodape}>
          <CorpoForte numberOfLines={1}>{author?.displayName ?? 'Estudante do LearnDev'}</CorpoForte>
          <Pequeno tone='subtle'>{formatarDataHora(reply.createdAt)}</Pequeno>
        </View>
      </View>
      <Corpo style={estilos.corpo}>{reply.body}</Corpo>
      {children}
    </Cartao>
  )
}

const estilos = StyleSheet.create({
  cartao: {
    marginBottom: Espacamentos.medio1,
  },
  linhaTopo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Espacamentos.pequeno1,
    marginBottom: Espacamentos.pequeno2,
  },
  corpo: {
    marginTop: Espacamentos.pequeno2,
  },
  etiquetas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Espacamentos.pequeno1,
    marginTop: Espacamentos.medio1,
  },
  rodape: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.pequeno2,
    marginTop: Espacamentos.medio1,
  },
  textoRodape: {
    flex: 1,
  },
  cabecalhoResposta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.pequeno2,
  },
})
