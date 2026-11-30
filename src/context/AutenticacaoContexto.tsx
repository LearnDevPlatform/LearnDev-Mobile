import React, { createContext, useState, useEffect, ReactNode } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { onAuthStateChanged } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { autenticacao, bancoDados } from '@/services/Firebase'
import { UsuarioTipo } from '@/types/Usuario'

type AutenticacaoContextoObjeto = {
  usuarioContexto: UsuarioTipo | null
  emailVerificado: boolean
  carregando: boolean
  logarContexto: (dadosUsuario: UsuarioTipo) => Promise<void>
  deslogarContexto: () => Promise<void>
  atualizarContexto: () => Promise<UsuarioTipo | null>
}

export const AutenticacaoContexto = createContext<AutenticacaoContextoObjeto | undefined>(undefined)
interface AutenticacaoProviderProps {
  children: ReactNode
}


export function AutenticacaoProvider({ children }: AutenticacaoProviderProps) {

  const [usuarioContexto, setUsuarioContexto] = useState<UsuarioTipo | null>(null)
  const [emailVerificado, setEmailVerificado] = useState(false)
  const [carregando, setCarregando] = useState(true)

  // Busca os dados do usuário no Firestore (coleção "users", mesmo código do Authentication)
  const buscarUsuario = async (codigo: string): Promise<UsuarioTipo | null> => {
    const usuarioReferencia = doc(bancoDados, 'users', codigo)
    const usuarioEncontrado = await getDoc(usuarioReferencia)

    if (usuarioEncontrado.exists()) {
      return { id: usuarioEncontrado.id, ...usuarioEncontrado.data() } as UsuarioTipo
    }
    return null
  }

  // Verifica e recupera o usuário logado
  useEffect(() => {
    async function carregarSessaoSalva() {
      try {
        const sessaoSalva = await AsyncStorage.getItem('@LearnDev:usuario')
        if (sessaoSalva) {
          // Se achou o usuário no dispositivo, salva no estado global
          setUsuarioContexto(JSON.parse(sessaoSalva))
        }
      } catch (error) {
        console.log('Erro ao carregar dados do AsyncStorage:', error)
      }
    }

    carregarSessaoSalva()

    // O Firebase confere se a autenticação salva no dispositivo ainda é válida
    const unsubscribe = onAuthStateChanged(autenticacao, async (usuarioFirebase) => {
      try {
        if (usuarioFirebase) {
          // Atualiza a situação da conta (ex.: e-mail confirmado)
          await usuarioFirebase.reload()
          setEmailVerificado(usuarioFirebase.emailVerified)

          const dadosUsuario = await buscarUsuario(usuarioFirebase.uid)
          if (dadosUsuario) {
            await logarContexto(dadosUsuario)
          }
        } else {
          await deslogarContexto()
        }
      } catch (error) {
        console.log('Erro ao verificar o usuário no Firebase:', error)
      } finally {
        setCarregando(false)
      }
    })

    return () => unsubscribe()
  }, [])

  // Salva usuário
  const logarContexto = async (dadosUsuario: UsuarioTipo) => {
    try {
      setUsuarioContexto(dadosUsuario)
      // Salva a string JSON no dispositivo de forma persistente
      await AsyncStorage.setItem('@LearnDev:usuario', JSON.stringify(dadosUsuario))
    } catch (error) {
      console.log('Erro ao salvar dados no AsyncStorage:', error)
    }
  }

  // Remove usuário
  const deslogarContexto = async () => {
    try {
      setUsuarioContexto(null)
      setEmailVerificado(false)
      await AsyncStorage.removeItem('@LearnDev:usuario')
    } catch (error) {
      console.log('Erro ao remover dados do AsyncStorage:', error)
    }
  }

  // Busca novamente os dados (depois de confirmar o e-mail, editar o perfil ou concluir os primeiros passos)
  const atualizarContexto = async (): Promise<UsuarioTipo | null> => {
    const usuarioFirebase = autenticacao.currentUser
    if (!usuarioFirebase) return null

    try {
      await usuarioFirebase.reload()
      // Renova o token para as regras do Firestore saberem que o e-mail foi confirmado
      await usuarioFirebase.getIdToken(true)
      setEmailVerificado(usuarioFirebase.emailVerified)

      const dadosUsuario = await buscarUsuario(usuarioFirebase.uid)
      if (dadosUsuario) {
        await logarContexto(dadosUsuario)
      }
      return dadosUsuario
    } catch (error) {
      console.log('Erro ao atualizar os dados do usuário:', error)
      return null
    }
  }

  return (
    <AutenticacaoContexto.Provider
      value={{ usuarioContexto, emailVerificado, carregando, logarContexto, deslogarContexto, atualizarContexto }}
    >
      {children}
    </AutenticacaoContexto.Provider>
  )
}
