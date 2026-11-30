/*
  Observações:

  No LearnDev o usuário é gravado em três coleções do Firestore:
    - users:     dados privados (o código do documento é o mesmo UID do Authentication)
    - usernames: reserva do nome de usuário (impede que duas contas usem o mesmo)
    - profiles:  perfil público, consultado pelas outras pessoas na comunidade

  As regras do Firestore (firestore.rules) exigem que as três gravações aconteçam juntas,
  por isso o cadastro usa uma transação (runTransaction) e as alterações usam um lote (writeBatch).

  A senha NÃO é gravada no Firestore: ela fica somente no Firebase Authentication.
*/

import { bancoDados } from '@/services/Firebase'
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  updateDoc,
  runTransaction,
  writeBatch,
  serverTimestamp,
  deleteField
} from 'firebase/firestore'
import { FirebaseError } from 'firebase/app'
import {
  type UsuarioTipo,
  type PerfilPublicoTipo,
  type DadosFormularioPerfilTipo,
  type SelecaoPrimeirosPassosTipo,
  type NivelExperienciaTipo,
  type ObjetivoAprendizadoTipo
} from '@/types/Usuario'

// Versão dos Termos de Uso e da Política de Privacidade aceitos no cadastro (conferida no firestore.rules)
const VERSAO_TERMOS = '2026-09'

// Funções auxiliares (não acessam o Firestore)

export function ehNivelExperiencia(valor: unknown): valor is NivelExperienciaTipo {
  return valor === 'never-programmed' || valor === 'some-contact' || valor === 'basic-knowledge'
}

export function ehObjetivoAprendizado(valor: unknown): valor is ObjetivoAprendizadoTipo {
  return valor === 'learn-from-zero' || valor === 'web-development' || valor === 'review-knowledge' || valor === 'build-projects'
}

// Gera as iniciais exibidas no avatar quando o usuário não tem foto
export function obterIniciaisAvatar(nome?: string, username = ''): string {
  const palavras = (nome || username).trim().split(' ').filter((palavra) => palavra !== '')
  if (palavras.length === 0) return 'LD'
  return palavras.slice(0, 2).map((palavra) => palavra[0].toUpperCase()).join('')
}

// As funções de manipulação de usuários serão disponibilizadas como um Custom Hook
export function useUsuario() {

  const criarUsuario = async (dadosUsuario: UsuarioTipo): Promise<string> => {
    let retorno = 'sucesso'
    try {
      const username = String(dadosUsuario.username)

      // Referências dos três documentos (o código do usuário é o UID do Authentication)
      const usuarioReferencia = doc(bancoDados, 'users', dadosUsuario.id)
      const usernameReferencia = doc(bancoDados, 'usernames', username)
      const perfilReferencia = doc(bancoDados, 'profiles', username)

      // A transação confere se o nome de usuário está livre e grava os três documentos de uma vez
      await runTransaction(bancoDados, async (transacao) => {
        const usernameAtual = await transacao.get(usernameReferencia)

        if (usernameAtual.exists()) {
          throw new Error('Esse nome de usuário já está em uso. Escolha outro.')
        }

        transacao.set(usernameReferencia, {
          uid: dadosUsuario.id,
          createdAt: serverTimestamp()
        })

        transacao.set(usuarioReferencia, {
          displayName: dadosUsuario.displayName,
          username: username,
          usernameNormalized: username,
          photoURL: '',
          bio: '',
          role: 'student',
          emailVerified: false,
          onboardingCompleted: false,
          experienceLevel: '',
          learningGoal: '',
          showLearningInfo: false,
          termsAcceptedAt: serverTimestamp(),
          termsVersion: VERSAO_TERMOS,
          privacyAcceptedAt: serverTimestamp(),
          privacyVersion: VERSAO_TERMOS,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        })

        transacao.set(perfilReferencia, {
          uid: dadosUsuario.id,
          displayName: dadosUsuario.displayName,
          username: username,
          usernameNormalized: username,
          photoURL: '',
          bio: '',
          showLearningInfo: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        })
      })

    } catch (error) {
      if (error instanceof FirebaseError) {
        switch (error.code) {
          case 'permission-denied':
            retorno = 'Não foi possível reservar esse nome de usuário. Escolha outro e tente novamente.'
            break
          default:
            retorno = `Erro ao adicionar usuário! (${error.code}: ${error.message})`
        }
      } else if (error instanceof Error) {
        retorno = error.message
      } else {
        retorno = `Erro imprevisto! (${error})`
      }
    }
    return retorno
  }


  // Confere se o nome de usuário ainda não foi reservado
  const verificarDisponibilidadeUsername = async (username: string): Promise<boolean> => {
    try {
      const usernameReferencia = doc(bancoDados, 'usernames', username)
      const usernameAtual = await getDoc(usernameReferencia)
      return !usernameAtual.exists()
    } catch (error) {
      error instanceof FirebaseError
        ? console.error(`Erro ao consultar nome de usuário! (${error.code}: ${error.message})`)
        : console.error(`Erro imprevisto: ${error}`)
      return false
    }
  }


  // Retorna os dados privados do usuário (coleção "users")
  const consultarUsuario = async (codigoUsuario: string): Promise<UsuarioTipo | null> => {
    try {
      const usuarioReferencia = doc(bancoDados, 'users', codigoUsuario)
      const usuarioEncontrado = await getDoc(usuarioReferencia)

      if (usuarioEncontrado.exists()) {
        return { id: usuarioEncontrado.id, ...usuarioEncontrado.data() } as UsuarioTipo
      }
      return null
    } catch (error) {
      error instanceof FirebaseError
        ? console.error(`Erro ao consultar usuário! (${error.code}: ${error.message})`)
        : console.error(`Erro imprevisto: ${error}`)
      return null
    }
  }


  // Retorna o perfil público de um usuário pelo nome de usuário (coleção "profiles")
  const consultarPerfilPublico = async (username: string | undefined): Promise<PerfilPublicoTipo | null> => {
    try {
      if (!username) return null

      const perfilReferencia = doc(bancoDados, 'profiles', username.trim().toLowerCase())
      const perfilEncontrado = await getDoc(perfilReferencia)

      if (perfilEncontrado.exists()) {
        return { id: perfilEncontrado.id, ...perfilEncontrado.data() } as PerfilPublicoTipo
      }
      return null
    } catch (error) {
      error instanceof FirebaseError
        ? console.error(`Erro ao consultar perfil! (${error.code}: ${error.message})`)
        : console.error(`Erro imprevisto: ${error}`)
      return null
    }
  }


  // Busca perfis cujo nome de usuário começa com o texto digitado
  const buscarPerfisPublicos = async (texto: string): Promise<PerfilPublicoTipo[]> => {
    try {
      const inicio = texto.trim().toLowerCase()
      if (inicio === '') return []

      const perfisReferencia = collection(bancoDados, 'profiles')
      const consulta = query(
        perfisReferencia,
        where('usernameNormalized', '>=', inicio),
        where('usernameNormalized', '<=', `${inicio}`),
        orderBy('usernameNormalized'),
        limit(10)
      )
      const perfisAtuais = await getDocs(consulta)
      return perfisAtuais.docs.map(doc => ({ id: doc.id, ...doc.data() }) as PerfilPublicoTipo)
    } catch (error) {
      error instanceof FirebaseError
        ? console.error(`Erro ao buscar usuários! (${error.code}: ${error.message})`)
        : console.error(`Erro imprevisto: ${error}`)
      return []
    }
  }


  // Altera o nome, a bio e a exibição das informações de aprendizado (perfil privado e público)
  const alterarUsuario = async (usuarioAtual: UsuarioTipo, dados: DadosFormularioPerfilTipo): Promise<string> => {
    let retorno = 'sucesso'
    try {
      const username = String(usuarioAtual.usernameNormalized)
      const usuarioReferencia = doc(bancoDados, 'users', usuarioAtual.id)
      const perfilReferencia = doc(bancoDados, 'profiles', username)

      // As duas alterações são gravadas juntas
      const lote = writeBatch(bancoDados)

      lote.update(usuarioReferencia, {
        displayName: dados.displayName,
        bio: dados.bio,
        showLearningInfo: dados.showLearningInfo,
        updatedAt: serverTimestamp()
      })

      lote.update(perfilReferencia, {
        displayName: dados.displayName,
        bio: dados.bio,
        showLearningInfo: dados.showLearningInfo,
        // O nível e o objetivo só aparecem no perfil público quando o usuário permitir
        experienceLevel: dados.showLearningInfo ? usuarioAtual.experienceLevel : deleteField(),
        learningGoal: dados.showLearningInfo ? usuarioAtual.learningGoal : deleteField(),
        updatedAt: serverTimestamp()
      })

      await lote.commit()

    } catch (error) {
      error instanceof FirebaseError
        ? retorno = `Erro ao alterar usuário! (${error.code}: ${error.message})`
        : retorno = `Erro imprevisto! (${error})`
    }
    return retorno
  }


  // Altera a foto de perfil (endereço da imagem enviada ao Cloudinary)
  const alterarAvatarUsuario = async (usuarioAtual: UsuarioTipo, fotoEndereco: string): Promise<string> => {
    let retorno = 'sucesso'
    try {
      const usuarioReferencia = doc(bancoDados, 'users', usuarioAtual.id)
      const perfilReferencia = doc(bancoDados, 'profiles', String(usuarioAtual.usernameNormalized))

      const lote = writeBatch(bancoDados)
      lote.update(usuarioReferencia, { photoURL: fotoEndereco, updatedAt: serverTimestamp() })
      lote.update(perfilReferencia, { photoURL: fotoEndereco, updatedAt: serverTimestamp() })
      await lote.commit()

    } catch (error) {
      error instanceof FirebaseError
        ? retorno = `Erro ao alterar a foto de perfil! (${error.code}: ${error.message})`
        : retorno = `Erro imprevisto! (${error})`
    }
    return retorno
  }


  // Grava as respostas da página de primeiros passos
  const concluirPrimeirosPassos = async (codigoUsuario: string, selecao: SelecaoPrimeirosPassosTipo): Promise<string> => {
    let retorno = 'sucesso'
    try {
      const usuarioReferencia = doc(bancoDados, 'users', codigoUsuario)

      await updateDoc(usuarioReferencia, {
        experienceLevel: selecao.experienceLevel,
        learningGoal: selecao.learningGoal,
        onboardingCompleted: true,
        updatedAt: serverTimestamp()
      })

    } catch (error) {
      error instanceof FirebaseError
        ? retorno = `Erro ao salvar os primeiros passos! (${error.code}: ${error.message})`
        : retorno = `Erro imprevisto! (${error})`
    }
    return retorno
  }


  // Marca no Firestore que o e-mail do usuário foi confirmado
  const sincronizarEmailVerificado = async (codigoUsuario: string): Promise<string> => {
    let retorno = 'sucesso'
    try {
      const usuarioReferencia = doc(bancoDados, 'users', codigoUsuario)
      await updateDoc(usuarioReferencia, { emailVerified: true, updatedAt: serverTimestamp() })

    } catch (error) {
      error instanceof FirebaseError
        ? retorno = `Erro ao atualizar o usuário! (${error.code}: ${error.message})`
        : retorno = `Erro imprevisto! (${error})`
    }
    return retorno
  }

  return {
    criarUsuario,
    verificarDisponibilidadeUsername,
    consultarUsuario,
    consultarPerfilPublico,
    buscarPerfisPublicos,
    alterarUsuario,
    alterarAvatarUsuario,
    concluirPrimeirosPassos,
    sincronizarEmailVerificado,
    obterIniciaisAvatar,
    ehNivelExperiencia,
    ehObjetivoAprendizado
  }
}
