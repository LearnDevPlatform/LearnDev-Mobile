import { autenticacao, enderecoWeb } from '@/services/Firebase'
/*
  Foto de perfil no Cloudinary — o mesmo fluxo do LearnDev Web.

  As regras do Firestore só aceitam em photoURL uma URL
  https://res.cloudinary.com/b2uxjyfv/image/upload/.../learndev/avatars/{uid}.(jpg|jpeg|png|webp),
  então o aplicativo não pode usar outro armazenamento.

  APIs consumidas (já existentes no Web, hospedadas na Vercel):

  1. POST {EXPO_PUBLIC_WEB_APP_URL}/api/profile/avatar-signature
     - Objetivo: obter parâmetros assinados para um upload direto ao Cloudinary.
     - Enviado: cabeçalho Authorization: Bearer <ID token do Firebase>. Sem corpo.
     - Recebido: { timestamp, signature, cloudName, apiKey, publicId, transformation,
       allowedFormats, overwrite, invalidate }. O publicId é sempre
       learndev/avatars/{uid}, derivado do token no servidor.
     - Erros: 401 sessão inválida, 403 e-mail não confirmado, 429 aguardar 10 s,
       500 servidor indisponível. Todos vêm como { code, message }.

  2. POST https://api.cloudinary.com/v1_1/{cloudName}/image/upload (API pública do Cloudinary)
     - Enviado: multipart/form-data com o arquivo e os parâmetros assinados acima.
     - Recebido: { secure_url, public_id, ... }.
     - Erros: status diferente de 2xx, com { error: { message } }.

  3. POST {EXPO_PUBLIC_WEB_APP_URL}/api/profile/remove-avatar
     - Objetivo: apagar a imagem no Cloudinary depois que photoURL foi limpo.
     - Enviado: cabeçalho Authorization: Bearer <ID token>. Recebido: { removed: true }.

  A API secret do Cloudinary nunca chega ao aplicativo.
*/

export const AVATAR_MAX_FILE_SIZE = 5 * 1024 * 1024
export const AVATAR_ACCEPTED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const CLOUDINARY_CLOUD_NAME = 'b2uxjyfv'

type AvatarMimeType = (typeof AVATAR_ACCEPTED_MIME_TYPES)[number]
const avatarMimeTypeSet: ReadonlySet<string> = new Set(AVATAR_ACCEPTED_MIME_TYPES)
const avatarExtensionPattern = /\.(?:jpg|jpeg|png|webp)$/i

const EXTENSION_BY_MIME_TYPE: Readonly<Record<AvatarMimeType, string>> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

// Arquivo escolhido no seletor de imagens do dispositivo.
export type AvatarFile = {
  uri: string
  mimeType?: string
  fileSize?: number
}

type AvatarSignaturePayload = {
  timestamp: number
  signature: string
  cloudName: string
  apiKey: string
  publicId: string
  transformation: string
  allowedFormats: string
  overwrite: boolean
  invalidate: boolean
}

type CloudinaryUploadResponse = {
  secureUrl: string
  publicId: string
}

export type AvatarUploadResult = {
  secureUrl: string
}

export type AvatarFileValidation =
  { valid: true; file: AvatarFile; mimeType: AvatarMimeType } | { valid: false; error: string }

// Formato do campo de arquivo aceito pelo FormData do React Native.
type ReactNativeFormDataFile = {
  uri: string
  name: string
  type: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function readBoolean(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null
}

function isAvatarMimeType(value: string): value is AvatarMimeType {
  return avatarMimeTypeSet.has(value)
}

// O seletor nem sempre informa o tipo; nesse caso ele é deduzido da extensão.
function resolveMimeType(file: AvatarFile): string {
  if (file.mimeType)
    return file.mimeType.toLowerCase() === 'image/jpg' ? 'image/jpeg' : file.mimeType.toLowerCase()
  const extension = /\.([a-zA-Z0-9]+)(?:\?.*)?$/.exec(file.uri)?.[1]?.toLowerCase()
  if (extension === 'jpg' || extension === 'jpeg') return 'image/jpeg'
  if (extension === 'png') return 'image/png'
  if (extension === 'webp') return 'image/webp'
  return ''
}

async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body: unknown = await response.json()
    if (isRecord(body)) {
      const message = readText(body.message)
      if (message) return message
      if (isRecord(body.error)) {
        const cloudinaryMessage = readText(body.error.message)
        if (cloudinaryMessage) return cloudinaryMessage
      }
    }
  } catch {
    // A resposta de erro não é JSON; a mensagem segura de fallback é suficiente.
  }
  return fallback
}

function parseAvatarSignature(payload: unknown): AvatarSignaturePayload {
  if (!isRecord(payload)) throw new Error('Não foi possível preparar o envio da foto agora.')

  const timestamp = payload.timestamp
  const signature = readText(payload.signature)
  const cloudName = readText(payload.cloudName)
  const apiKey = readText(payload.apiKey)
  const publicId = readText(payload.publicId)
  const transformation = readText(payload.transformation)
  const allowedFormats = readText(payload.allowedFormats)
  const overwrite = readBoolean(payload.overwrite)
  const invalidate = readBoolean(payload.invalidate)

  if (
    typeof timestamp !== 'number' ||
    !Number.isInteger(timestamp) ||
    timestamp <= 0 ||
    !signature ||
    cloudName !== CLOUDINARY_CLOUD_NAME ||
    !apiKey ||
    !publicId ||
    !transformation ||
    !allowedFormats ||
    overwrite !== true ||
    invalidate !== true
  ) {
    throw new Error('Não foi possível preparar o envio da foto agora.')
  }

  return {
    timestamp,
    signature,
    cloudName,
    apiKey,
    publicId,
    transformation,
    allowedFormats,
    overwrite,
    invalidate,
  }
}

function parseCloudinaryUpload(payload: unknown): CloudinaryUploadResponse {
  if (!isRecord(payload)) throw new Error('O serviço de imagens retornou uma resposta inválida.')
  const secureUrl = readText(payload.secure_url)
  const publicId = readText(payload.public_id)
  if (!secureUrl || !publicId) throw new Error('O serviço de imagens não retornou a foto enviada.')
  return { secureUrl, publicId }
}

function hasExpectedAvatarPath(pathname: string, publicId: string): boolean {
  const segments = pathname.split('/').filter(Boolean)
  const expectedSegments = publicId.split('/').filter(Boolean)
  if (expectedSegments.length < 2) return false

  const folderSegments = expectedSegments.slice(0, -1)
  const assetId = expectedSegments[expectedSegments.length - 1]
  return segments.some((_, startIndex) => {
    const foldersMatch = folderSegments.every(
      (segment, segmentIndex) => segments[startIndex + segmentIndex] === segment
    )
    const assetSegment = segments[startIndex + folderSegments.length]
    return (
      foldersMatch &&
      assetSegment !== undefined &&
      assetSegment.startsWith(`${assetId}.`) &&
      avatarExtensionPattern.test(assetSegment)
    )
  })
}

/*
  Valida a URL pública que pode ser persistida como avatar de um UID específico.

  Implementada sem new URL(...): o React Native não traz a API URL completa
  (as propriedades hostname/pathname não são suportadas). A lógica é a
  mesma do Web e da regra validPhotoURL.
*/
export function isLearnDevCloudinaryAvatarUrl(urlValue: string, uid: string): boolean {
  const match = /^https:\/\/res\.cloudinary\.com(\/[^?#]*)$/.exec(urlValue)
  const pathname = match?.[1]
  if (!pathname) return false

  const segments = pathname.split('/').filter(Boolean)
  const expectedPrefix = [CLOUDINARY_CLOUD_NAME, 'image', 'upload']
  if (!expectedPrefix.every((segment, index) => segments[index] === segment)) return false

  return hasExpectedAvatarPath(pathname, `learndev/avatars/${uid}`)
}

function matchesSignedCloudinaryAvatarUrl(urlValue: string, signature: AvatarSignaturePayload): boolean {
  const expectedPrefix = 'learndev/avatars/'
  if (!signature.publicId.startsWith(expectedPrefix)) return false

  const uid = signature.publicId.slice(expectedPrefix.length)
  if (!uid || signature.publicId !== `${expectedPrefix}${uid}`) return false

  return signature.cloudName === CLOUDINARY_CLOUD_NAME && isLearnDevCloudinaryAvatarUrl(urlValue, uid)
}

async function getIdTokenOrThrow(message: string): Promise<string> {
  const currentUser = autenticacao?.currentUser
  if (!currentUser) throw new Error(message)
  return currentUser.getIdToken()
}

async function getAvatarSignature(): Promise<AvatarSignaturePayload> {
  const idToken = await getIdTokenOrThrow('Entre novamente para alterar sua foto de perfil.')

  let response: Response
  try {
    response = await fetch(`${enderecoWeb}/api/profile/avatar-signature`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${idToken}` },
    })
  } catch {
    throw new Error('Não foi possível falar com o LearnDev agora. Verifique sua internet.')
  }

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Não foi possível preparar o envio da foto agora.'))
  }

  return parseAvatarSignature(await response.json())
}

// Valida o arquivo no aparelho antes de solicitar uma assinatura de upload.
export function validateAvatarFile(file: AvatarFile | null): AvatarFileValidation {
  if (!file) return { valid: false, error: 'Escolha uma imagem para continuar.' }
  const mimeType = resolveMimeType(file)
  if (!isAvatarMimeType(mimeType)) {
    return { valid: false, error: 'Use uma imagem JPG, PNG ou WEBP.' }
  }
  if (typeof file.fileSize === 'number' && file.fileSize > AVATAR_MAX_FILE_SIZE) {
    return { valid: false, error: 'A imagem deve ter no máximo 5 MB.' }
  }
  return { valid: true, file, mimeType }
}

/*
  Obtém parâmetros assinados da API autenticada e envia o arquivo diretamente ao Cloudinary.
  O Firestore recebe apenas a URL HTTPS retornada pelo Cloudinary (ver updateUserAvatar).
*/
export async function uploadAvatar(file: AvatarFile): Promise<AvatarUploadResult> {
  const validation = validateAvatarFile(file)
  if (validation.valid === false) throw new Error(validation.error)

  const signature = await getAvatarSignature()
  const fileField: ReactNativeFormDataFile = {
    uri: validation.file.uri,
    name: `avatar.${EXTENSION_BY_MIME_TYPE[validation.mimeType]}`,
    type: validation.mimeType,
  }

  const formData = new FormData()
  // No React Native o FormData recebe { uri, name, type } e lê o arquivo local
  // durante o envio; a tipagem do DOM só conhece Blob, daí a conversão.
  formData.append('file', fileField as unknown as Blob)
  formData.append('api_key', signature.apiKey)
  formData.append('timestamp', String(signature.timestamp))
  formData.append('signature', signature.signature)
  formData.append('public_id', signature.publicId)
  formData.append('overwrite', String(signature.overwrite))
  formData.append('invalidate', String(signature.invalidate))
  formData.append('transformation', signature.transformation)
  formData.append('allowed_formats', signature.allowedFormats)

  let response: Response
  try {
    response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.cloudName)}/image/upload`,
      {
        method: 'POST',
        body: formData,
      }
    )
  } catch {
    throw new Error('Não foi possível enviar a foto agora. Verifique sua internet.')
  }
  if (!response.ok) {
    throw new Error(
      await readErrorMessage(response, 'Não foi possível enviar a foto agora. Tente novamente.')
    )
  }

  const upload = parseCloudinaryUpload(await response.json())
  if (
    upload.publicId !== signature.publicId ||
    !matchesSignedCloudinaryAvatarUrl(upload.secureUrl, signature)
  ) {
    throw new Error('O serviço de imagens retornou uma URL de avatar inválida.')
  }

  return { secureUrl: upload.secureUrl }
}

// Remove o asset determinístico depois que a referência pública já foi apagada do perfil.
export async function removeAvatarAsset(): Promise<void> {
  const idToken = await getIdTokenOrThrow('Entre novamente para remover sua foto de perfil.')

  const response = await fetch(`${enderecoWeb}/api/profile/remove-avatar`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${idToken}` },
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Não foi possível remover a imagem armazenada agora.'))
  }
}

// Custom Hook: Envio e remoção da foto de perfil (Cloudinary, pelas rotas assinadas da pasta api/).
// As funções ficam declaradas fora do hook para manter a mesma referência entre renderizações.
export function useAvatar() {
  return {
    isLearnDevCloudinaryAvatarUrl,
    validateAvatarFile,
    uploadAvatar,
    removeAvatarAsset,
  }
}
