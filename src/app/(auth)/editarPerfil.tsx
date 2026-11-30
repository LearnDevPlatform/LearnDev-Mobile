import { useState } from 'react'
import { StyleSheet, Switch, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { useRouter } from 'expo-router'
import { Tela } from '@/components/interface/Tela'
import { Avatar } from '@/components/interface/Avatar'
import { Botao } from '@/components/interface/Botao'
import { Cartao } from '@/components/interface/Cartao'
import { Aviso } from '@/components/interface/Aviso'
import { CampoTexto } from '@/components/interface/CampoTexto'
import { Corpo, CorpoForte, Rotulo, Pequeno, Titulo } from '@/components/interface/Tipografia'
import { Espacamentos } from '@/constants/Medidas'
import { useAutenticacao } from '@/hooks/useAutenticacao'
import { useUsuario } from '@/hooks/useUsuario'
import { useAvatar } from '@/hooks/useAvatar'
import { Cores } from '@/constants/Cores'

type PhotoAction = 'idle' | 'uploading' | 'removing'

/*
  Edição do perfil: nome, bio, foto e exibição do nível/objetivo de aprendizado.
  Equivale à página "Configurações" do LearnDev Web.

  - O username NÃO é editável: as regras proíbem alterar username e
    usernameNormalized depois da criação.
  - Nome, bio e showLearningInfo vão em lote para users/{uid} e
    profiles/{usernameNormalized}, porque as regras exigem os dois iguais.
  - A foto é enviada ao Cloudinary pelo mesmo fluxo assinado do Web; só a URL
    pública é gravada no Firestore.
*/
export default function EditarPerfil() {
  const { alterarAvatarUsuario, alterarUsuario } = useUsuario()
  const { removeAvatarAsset, uploadAvatar, validateAvatarFile } = useAvatar()
  const router = useRouter()
  const { usuarioContexto, atualizarContexto } = useAutenticacao()

  const [displayName, setDisplayName] = useState<string>(usuarioContexto?.displayName ?? '')
  const [bio, setBio] = useState<string>(usuarioContexto?.bio ?? '')
  const [showLearningInfo, setShowLearningInfo] = useState<boolean>(
    usuarioContexto?.showLearningInfo ?? false
  )
  const [photoURL, setPhotoURL] = useState<string>(usuarioContexto?.photoURL ?? '')
  const [error, setError] = useState<string>('')
  const [status, setStatus] = useState<string>('')
  const [isSaving, setIsSaving] = useState<boolean>(false)
  const [photoAction, setPhotoAction] = useState<PhotoAction>('idle')

  const isBusy = isSaving || photoAction !== 'idle'

  function clearMessages(): void {
    setError('')
    setStatus('')
  }

  async function handlePickPhoto(): Promise<void> {
    if (!usuarioContexto || isBusy) return
    clearMessages()

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!permission.granted) {
      setError('Precisamos da sua permissão para acessar as fotos do dispositivo.')
      return
    }

    const selection = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    })
    if (selection.canceled) return

    const asset = selection.assets[0]
    if (!asset) return

    const file = {
      uri: asset.uri,
      ...(asset.mimeType ? { mimeType: asset.mimeType } : {}),
      ...(typeof asset.fileSize === 'number' ? { fileSize: asset.fileSize } : {}),
    }
    const validation = validateAvatarFile(file)
    if (validation.valid === false) {
      setError(validation.error)
      return
    }

    setPhotoAction('uploading')
    try {
      const { secureUrl } = await uploadAvatar(file)
      const retorno = await alterarAvatarUsuario(usuarioContexto, secureUrl)
      if (retorno != 'sucesso') throw new Error(retorno)
      setPhotoURL(secureUrl)
      await atualizarContexto()
      setStatus('Foto de perfil atualizada.')
    } catch (uploadError: unknown) {
      setError(
        uploadError instanceof Error ? uploadError.message : 'Não foi possível atualizar sua foto agora.'
      )
    } finally {
      setPhotoAction('idle')
    }
  }

  async function handleRemovePhoto(): Promise<void> {
    if (!usuarioContexto || isBusy || photoURL === '') return
    clearMessages()
    setPhotoAction('removing')
    try {
      // Mesma ordem do Web: primeiro some a referência pública, depois o arquivo.
      const retorno = await alterarAvatarUsuario(usuarioContexto, '')
      if (retorno != 'sucesso') throw new Error(retorno)
      setPhotoURL('')
      await atualizarContexto()
      try {
        await removeAvatarAsset()
      } catch {
        // A referência já foi removida do LearnDev. A limpeza do arquivo pode ser tentada depois.
      }
      setStatus('Foto de perfil removida.')
    } catch (removeError: unknown) {
      setError(
        removeError instanceof Error ? removeError.message : 'Não foi possível remover sua foto agora.'
      )
    } finally {
      setPhotoAction('idle')
    }
  }

  async function handleSave(): Promise<void> {
    if (!usuarioContexto || isBusy) return
    clearMessages()

    // Confere os campos antes de salvar
    const nome = displayName.trim()
    if (nome.length < 2 || nome.length > 80) {
      setError('Use um nome entre 2 e 80 caracteres.')
      return
    }
    if (bio.trim().length > 280) {
      setError('A bio pode ter no máximo 280 caracteres.')
      return
    }

    setIsSaving(true)
    try {
      const retorno = await alterarUsuario(usuarioContexto, {
        displayName: nome,
        bio: bio.trim(),
        showLearningInfo,
      })
      if (retorno != 'sucesso') throw new Error(retorno)
      setDisplayName(nome)
      setBio(bio.trim())
      await atualizarContexto()
      setStatus('Alterações salvas. Elas já aparecem no LearnDev Web.')
    } catch (saveError: unknown) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Não foi possível salvar as alterações. Tente novamente.'
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Tela withBottomInset>
      <Rotulo tone='primary'>Perfil</Rotulo>
      <Titulo style={estilos.titulo}>Editar perfil</Titulo>
      <Corpo tone='muted' style={estilos.introducao}>
        Atualize as informações públicas do seu perfil. Seu e-mail e dados de autenticação permanecem
        privados.
      </Corpo>

      {error !== '' && <Aviso tone='error' message={error} />}
      {status !== '' && <Aviso tone='success' message={status} />}

      <Cartao style={estilos.cartaoFoto}>
        <View style={estilos.linhaFoto}>
          <Avatar
            size={72}
            photoURL={photoURL}
            displayName={displayName}
            username={usuarioContexto?.username}
          />
          <View style={estilos.textoFoto}>
            <Corpo>Foto de perfil</Corpo>
            <Pequeno tone='subtle'>JPG, PNG ou WEBP, até 5 MB.</Pequeno>
          </View>
        </View>
        <Botao
          label={photoAction === 'uploading' ? 'Enviando...' : 'Escolher nova foto'}
          icon='camera-outline'
          variant='secondary'
          onPress={() => void handlePickPhoto()}
          isLoading={photoAction === 'uploading'}
          disabled={isBusy}
          style={estilos.botaoFoto}
        />
        {photoURL !== '' && (
          <Botao
            label={photoAction === 'removing' ? 'Removendo...' : 'Remover foto'}
            icon='trash-can-outline'
            variant='ghost'
            onPress={() => void handleRemovePhoto()}
            isLoading={photoAction === 'removing'}
            disabled={isBusy}
            style={estilos.botaoRemover}
          />
        )}
      </Cartao>

      <CampoTexto
        label='Nome de exibição'
        value={displayName}
        onChangeText={setDisplayName}
        placeholder='Como quer ser chamado'
        autoCapitalize='words'
        maxLength={80}
        showCounter
        hint='Entre 2 e 80 caracteres.'
        style={estilos.campo}
      />

      <CampoTexto
        label='Username'
        value={`@${usuarioContexto?.username ?? ''}`}
        onChangeText={() => undefined}
        editable={false}
        hint='O username permanece reservado para manter links públicos estáveis.'
      />

      <CampoTexto
        label='Bio'
        value={bio}
        onChangeText={setBio}
        placeholder='Conte um pouco sobre o que você quer aprender.'
        multiline
        numberOfLines={4}
        maxLength={280}
        showCounter
      />

      <Cartao style={estilos.cartaoAlternar}>
        <View style={estilos.linhaAlternar}>
          <View style={estilos.textoAlternar}>
            <CorpoForte>Mostrar meu nível e objetivo de aprendizado no perfil</CorpoForte>
            <Pequeno tone='muted' style={estilos.dicaAlternar}>
              Quando ativado, essas informações aparecem no seu perfil público. Seu progresso e histórico de
              estudos continuam privados.
            </Pequeno>
          </View>
          <Switch
            value={showLearningInfo}
            onValueChange={(value: boolean) => {
              setShowLearningInfo(value)
              clearMessages()
            }}
            disabled={isBusy}
            trackColor={{ false: Cores.borda, true: Cores.primaria }}
            thumbColor={Cores.superficie}
            accessibilityLabel='Mostrar meu nível e objetivo de aprendizado no perfil'
          />
        </View>
      </Cartao>

      <Botao
        label={isSaving ? 'Salvando...' : 'Salvar alterações'}
        icon='content-save-outline'
        onPress={() => void handleSave()}
        isLoading={isSaving}
        disabled={photoAction !== 'idle'}
        style={estilos.enviar}
      />

      <Botao label='Voltar' variant='ghost' onPress={() => router.back()} style={estilos.cancelar} />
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
  cartaoFoto: {
    marginBottom: Espacamentos.grande1,
  },
  linhaFoto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.medio2,
  },
  textoFoto: {
    flex: 1,
  },
  botaoFoto: {
    marginTop: Espacamentos.medio2,
  },
  botaoRemover: {
    marginTop: Espacamentos.pequeno2,
  },
  campo: {
    marginTop: Espacamentos.pequeno2,
  },
  cartaoAlternar: {
    marginTop: Espacamentos.pequeno2,
  },
  linhaAlternar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.medio1,
  },
  textoAlternar: {
    flex: 1,
  },
  dicaAlternar: {
    marginTop: Espacamentos.pequeno1,
  },
  enviar: {
    marginTop: Espacamentos.grande1,
  },
  cancelar: {
    marginTop: Espacamentos.pequeno2,
  },
})
