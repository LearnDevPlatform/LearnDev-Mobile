import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Tela } from '@/components/interface/Tela'
import { Botao } from '@/components/interface/Botao'
import { TelaVazia, TelaCarregando } from '@/components/interface/EstadosTela'
import { CampoTexto } from '@/components/interface/CampoTexto'
import { Corpo, Rotulo, Pequeno, Titulo } from '@/components/interface/Tipografia'
import { LinhaUsuario } from '@/components/comunidade/LinhaUsuario'
import { Espacamentos } from '@/constants/Medidas'
import { useUsuario } from '@/hooks/useUsuario'
import type { PerfilPublicoTipo } from '@/types/Usuario'

type SearchState = {
  query: string
  loading: boolean
  error: string
  results: PerfilPublicoTipo[]
}

const INITIAL_STATE: SearchState = { query: '', loading: false, error: '', results: [] }

export default function BuscarUsuarios() {
  const { buscarPerfisPublicos } = useUsuario()
  const router = useRouter()
  const [input, setInput] = useState<string>('')
  const [state, setState] = useState<SearchState>(INITIAL_STATE)

  async function handleSearch(): Promise<void> {
    const normalizedQuery = input.trim().toLowerCase()
    if (!normalizedQuery) {
      setState(INITIAL_STATE)
      return
    }
    if (!/^[a-z0-9_]{1,20}$/.test(normalizedQuery)) {
      setState({
        query: '',
        loading: false,
        error: 'Use de 1 a 20 caracteres: letras, números ou underscore.',
        results: [],
      })
      return
    }

    setState({ query: normalizedQuery, loading: true, error: '', results: [] })
    try {
      const results = await buscarPerfisPublicos(normalizedQuery)
      setState({ query: normalizedQuery, loading: false, error: '', results })
    } catch {
      setState({
        query: normalizedQuery,
        loading: false,
        error: 'Não foi possível pesquisar usuários agora. Tente novamente.',
        results: [],
      })
    }
  }

  return (
    <Tela withBottomInset>
      <Rotulo tone='primary'>Pessoas</Rotulo>
      <Titulo style={estilos.titulo}>Encontre estudantes</Titulo>
      <Corpo tone='muted' style={estilos.introducao}>
        Pesquise pelo username para conhecer quem participa da comunidade.
      </Corpo>

      <CampoTexto
        label='Buscar por username'
        value={input}
        onChangeText={setInput}
        placeholder='Ex.: andre_dev'
        autoCapitalize='none'
        maxLength={20}
        returnKeyType='search'
        onSubmitEditing={() => void handleSearch()}
        hint='A pesquisa encontra usernames que começam com o termo informado.'
      />
      <Botao label='Buscar' icon='magnify' onPress={() => void handleSearch()} isLoading={state.loading} />

      <View style={estilos.resultados}>
        {state.loading ? (
          <TelaCarregando message='Buscando usuários...' />
        ) : state.error !== '' ? (
          <TelaVazia
            icon='account-alert-outline'
            title='Não foi possível concluir a busca.'
            message={state.error}
          />
        ) : state.query === '' ? (
          <TelaVazia
            icon='account-search-outline'
            title='Busque uma pessoa'
            message='Digite um username para encontrar perfis públicos na comunidade.'
          />
        ) : state.results.length === 0 ? (
          <TelaVazia
            icon='account-question-outline'
            title='Nenhum perfil encontrado.'
            message={`Não encontramos usernames que começam com @${state.query}.`}
          />
        ) : (
          <>
            <Pequeno tone='muted' style={estilos.contagem}>
              {`${state.results.length} ${state.results.length === 1 ? 'perfil encontrado' : 'perfis encontrados'}`}
            </Pequeno>
            {state.results.map((profile) => (
              <LinhaUsuario
                key={profile.id}
                profile={profile}
                {...(profile.bio ? { description: profile.bio } : {})}
                onPress={() => router.push({ pathname: '/usuario/[username]', params: { username: profile.username } })}
              />
            ))}
          </>
        )}
      </View>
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
  resultados: {
    marginTop: Espacamentos.grande1,
  },
  contagem: {
    marginBottom: Espacamentos.medio1,
  },
})
