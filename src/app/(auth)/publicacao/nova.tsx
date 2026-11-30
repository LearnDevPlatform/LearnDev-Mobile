import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Tela } from '@/components/interface/Tela'
import { Botao } from '@/components/interface/Botao'
import { Aviso } from '@/components/interface/Aviso'
import { CartaoOpcao } from '@/components/interface/CartaoOpcao'
import { CampoTexto } from '@/components/interface/CampoTexto'
import { Corpo, Rotulo, Pequeno, Titulo } from '@/components/interface/Tipografia'
import { Espacamentos } from '@/constants/Medidas'
import { COMMUNITY_LIMITS, POST_TYPES, useComunidade } from '@/hooks/useComunidade'
import type { CategoriaPublicacaoTipo } from '@/types/Comunidade'

/*
  Nova publicação na comunidade.

  Os limites de tamanho e o formato das tags vêm de COMMUNITY_LIMITS e
  normalizeTags, os mesmos usados pelo Web — e os mesmos exigidos pelas regras
  do Firestore (validPostFields). A pré-visualização das tags mostra o valor
  normalizado antes do envio, evitando erro depois.
*/
export default function NovaPublicacao() {
  const { createPost, normalizeTags } = useComunidade()
  const router = useRouter()

  const [type, setType] = useState<CategoriaPublicacaoTipo>('question')
  const [title, setTitle] = useState<string>('')
  const [body, setBody] = useState<string>('')
  const [tagsInput, setTagsInput] = useState<string>('')
  const [error, setError] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)

  const normalizedTags = normalizeTags(tagsInput)

  async function handleSubmit(): Promise<void> {
    if (isSubmitting) return
    setError('')
    setIsSubmitting(true)
    try {
      const created = await createPost({ type, title, body, tags: normalizedTags })
      router.replace({ pathname: '/publicacao/[postId]', params: { postId: created.id } })
    } catch (createError: unknown) {
      setError(
        createError instanceof Error
          ? createError.message
          : 'Não foi possível publicar agora. Tente novamente.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Tela withBottomInset>
      <Rotulo tone='primary'>Comunidade</Rotulo>
      <Titulo style={estilos.titulo}>Nova publicação</Titulo>
      <Corpo tone='muted' style={estilos.introducao}>
        Escreva com contexto: o que você tentou, o que esperava e o que aconteceu. Isso ajuda quem vai
        responder.
      </Corpo>

      {error !== '' && <Aviso tone='error' message={error} />}

      <Rotulo tone='subtle' style={estilos.rotuloSecao}>
        Tipo de publicação
      </Rotulo>
      {POST_TYPES.map((option) => (
        <CartaoOpcao
          key={option.value}
          label={option.label}
          description={
            option.value === 'question'
              ? 'Você tem uma dúvida e quer ajuda para resolver.'
              : 'Você quer conversar sobre um tema com outras pessoas.'
          }
          state={type === option.value ? 'selected' : 'default'}
          onPress={() => setType(option.value)}
        />
      ))}

      <CampoTexto
        label='Título'
        value={title}
        onChangeText={setTitle}
        placeholder='Resuma sua dúvida ou tema em uma frase'
        maxLength={COMMUNITY_LIMITS.title.max}
        showCounter
        hint={`Entre ${COMMUNITY_LIMITS.title.min} e ${COMMUNITY_LIMITS.title.max} caracteres.`}
        style={estilos.campo}
      />

      <CampoTexto
        label='Conteúdo'
        value={body}
        onChangeText={setBody}
        placeholder='Explique com detalhes. Inclua o código ou o pseudocódigo, se houver.'
        multiline
        numberOfLines={8}
        maxLength={COMMUNITY_LIMITS.postBody.max}
        showCounter
        hint={`Entre ${COMMUNITY_LIMITS.postBody.min} e ${COMMUNITY_LIMITS.postBody.max} caracteres.`}
      />

      <CampoTexto
        label='Tags'
        value={tagsInput}
        onChangeText={setTagsInput}
        placeholder='logica, javascript, html'
        autoCapitalize='none'
        hint={`Separe por vírgula. Até ${COMMUNITY_LIMITS.tags.max} tags.`}
      />

      {normalizedTags.length > 0 && (
        <View style={estilos.previaEtiqueta}>
          <Pequeno tone='subtle'>{`Como vai aparecer: ${normalizedTags.map((tag) => `#${tag}`).join(' ')}`}</Pequeno>
        </View>
      )}

      <Botao
        label='Publicar'
        icon='send'
        onPress={() => void handleSubmit()}
        isLoading={isSubmitting}
        style={estilos.enviar}
      />

      <Botao label='Cancelar' variant='ghost' onPress={() => router.back()} style={estilos.cancelar} />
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
  rotuloSecao: {
    marginBottom: Espacamentos.pequeno2,
  },
  campo: {
    marginTop: Espacamentos.medio1,
  },
  previaEtiqueta: {
    marginBottom: Espacamentos.medio1,
  },
  enviar: {
    marginTop: Espacamentos.medio1,
  },
  cancelar: {
    marginTop: Espacamentos.pequeno2,
  },
})
