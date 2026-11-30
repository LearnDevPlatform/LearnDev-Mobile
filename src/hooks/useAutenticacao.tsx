import { useContext } from 'react'
import { FirebaseError } from 'firebase/app'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  deleteUser,
  type User
} from 'firebase/auth'
import { autenticacao, enderecoWeb } from '@/services/Firebase'
import { AutenticacaoContexto } from '@/context/AutenticacaoContexto'

// As funções de autenticação serão disponibilizadas como um Custom Hook
export function useAutenticacao() {

  // Esse hook depende do contexto AutenticacaoContexto para ser executado
  // Por segurança é recomendável testá-lo antes

  const autenticacaoContexto = useContext(AutenticacaoContexto)

  if (autenticacaoContexto === undefined) {
    throw new Error('Falta o <AutenticacaoProvider> na aplicação!')
  }

  // Garantida sua existencia, recupera os dados gerados
  const {
    usuarioContexto,
    emailVerificado,
    carregando,
    logarContexto,
    deslogarContexto,
    atualizarContexto
  } = autenticacaoContexto

  const criarAutenticacaoUsuario = async (nome: string, email: string, senha: string): Promise<string> => {
    let retorno = 'sucesso'
    try {
      // Cria a autenticação do usuário e grava o nome (usado no e-mail de confirmação)
      const credencial = await createUserWithEmailAndPassword(autenticacao, email, senha)
      await updateProfile(credencial.user, { displayName: nome })
    } catch (error) {

      if (error instanceof FirebaseError) {

        switch (error.code) {
          case 'auth/email-already-in-use':
            retorno = 'E-mail já utilizado por outra conta.'
            break

          case 'auth/invalid-email':
            retorno = 'O e-mail informado é inválido.'
            break

          case 'auth/weak-password':
            retorno = 'A senha informada é muito fraca.'
            break

          case 'auth/network-request-failed':
            retorno = 'Falha de rede! Verifique sua internet.'
            break

          default:
            retorno = `Erro na criação da autenticação do usuário! (${error.code}: ${error.message})`
            break
        }
      } else {
        retorno = `Erro imprevisto! (${error})`
      }
    }
    return retorno
  }


  // Desfaz a autenticação recém-criada quando a gravação no Firestore falha
  const excluirAutenticacaoUsuario = async (): Promise<string> => {
    let retorno = 'sucesso'
    try {
      if (autenticacao.currentUser) {
        await deleteUser(autenticacao.currentUser)
      }
    } catch (error) {
      if (error instanceof FirebaseError) {
        retorno = `Erro ao excluir a autenticação! (${error.code}: ${error.message})`
      } else {
        retorno = `Erro imprevisto! (${error})`
      }
    }
    return retorno
  }


  // Retorna o usuário autenticado
  const usuarioAutenticado = (): User | null => {
    return autenticacao.currentUser
  }


  const validarUsuario = async (email: string, senha: string): Promise<string> => {
    let retorno = 'sucesso'
    try {
      // Verifica se o email e senha informados condizem com um usuário autenticado
      await signInWithEmailAndPassword(autenticacao, email, senha)
    } catch (error) {

      if (error instanceof FirebaseError) {

        switch (error.code) {
          case 'auth/invalid-credential':
          case 'auth/user-not-found':
          case 'auth/wrong-password':
            retorno = 'E-mail ou senha inválidos.'
            break

          case 'auth/too-many-requests':
            retorno = 'Muitas tentativas. Aguarde um momento e tente novamente.'
            break

          case 'auth/network-request-failed':
            retorno = 'Falha de rede! Verifique sua internet.'
            break

          default:
            retorno = `Erro na autenticação do usuário! (${error.code}: ${error.message})`
            break
        }
      } else {
        retorno = `Erro imprevisto! (${error})`
      }
    }
    return retorno
  }


  /*
    API do LearnDev Web: POST {enderecoWeb}/api/auth/send-verification

    O servidor (Vercel) confere o token do usuário logado, gera o link de confirmação com o
    Firebase Admin e envia o e-mail pelo Resend. Resposta: { sent: true } ou { code, message }.
    Se o servidor não responder, o app usa o envio padrão do próprio Firebase Authentication.
  */
  const enviarEmailVerificacao = async (): Promise<string> => {
    let retorno = 'sucesso'
    const usuarioAtual = autenticacao.currentUser

    if (!usuarioAtual) {
      return 'Sua sessão expirou. Entre novamente para continuar.'
    }

    try {
      const token = await usuarioAtual.getIdToken()

      const resposta = await fetch(`${enderecoWeb}/api/auth/send-verification`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      })

      if (!resposta.ok) {
        const dados = await resposta.json()
        retorno = dados.message ?? 'Não foi possível enviar o e-mail de confirmação agora.'
      }
    } catch (error) {
      // Sem acesso à API: envia pelo Firebase Authentication
      try {
        await sendEmailVerification(usuarioAtual)
      } catch (erroFirebase) {
        if (erroFirebase instanceof FirebaseError) {
          switch (erroFirebase.code) {
            case 'auth/too-many-requests':
              retorno = 'Muitas solicitações de envio. Aguarde um momento antes de tentar novamente.'
              break

            default:
              retorno = `Erro ao enviar o e-mail de confirmação! (${erroFirebase.code})`
              break
          }
        } else {
          retorno = `Erro imprevisto! (${erroFirebase})`
        }
      }
    }
    return retorno
  }


  const recuperarSenha = async (email: string): Promise<string> => {
    let retorno = 'sucesso'
    try {
      await sendPasswordResetEmail(autenticacao, email)
    } catch (error) {

      if (error instanceof FirebaseError) {

        switch (error.code) {
          case 'auth/user-not-found':
            // Por segurança, não informa se o e-mail possui ou não uma conta
            break

          case 'auth/invalid-email':
            retorno = 'O e-mail informado é inválido.'
            break

          default:
            retorno = `Erro ao solicitar a redefinição de senha! (${error.code}: ${error.message})`
            break
        }
      } else {
        retorno = `Erro imprevisto! (${error})`
      }
    }
    return retorno
  }


  const deslogar = async (): Promise<string> => {
    let retorno = 'sucesso'
    try {
      await signOut(autenticacao)
    } catch (error) {

      if (error instanceof FirebaseError) {

        switch (error.code) {
          default:
            retorno = `Erro ao deslogar o usuário! (${error.code}: ${error.message})`
            break
        }
      } else {
        retorno = `Erro imprevisto! (${error})`
      }
    }
    return retorno
  }

  return {
    criarAutenticacaoUsuario,
    excluirAutenticacaoUsuario,
    usuarioAutenticado,
    validarUsuario,
    enviarEmailVerificacao,
    recuperarSenha,
    deslogar,
    logarContexto,
    deslogarContexto,
    atualizarContexto,
    usuarioContexto,
    emailVerificado,
    carregando
  }
}
