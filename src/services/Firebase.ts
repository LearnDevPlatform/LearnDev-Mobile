import AsyncStorage from '@react-native-async-storage/async-storage'
import { initializeApp, getApps, getApp } from 'firebase/app'
// @ts-ignore: a função existe na versão React Native do Firebase, mas não aparece nos tipos do pacote
import { initializeAuth, getReactNativePersistence } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

// As credenciais ficam no arquivo .env (variáveis com o prefixo EXPO_PUBLIC_)
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
}

// Evita duplicidade no Fast Refresh do Expo
const conexao = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)

// Diferente do exemplo da aula (inMemoryPersistence), o LearnDev usa o Firestore,
// e as regras do Firestore exigem o usuário autenticado. Por isso a autenticação
// fica salva no AsyncStorage e continua ativa quando o app é aberto novamente.
const autenticacao = initializeAuth(conexao, {
  persistence: getReactNativePersistence(AsyncStorage)
})

const bancoDados = getFirestore(conexao)

// Endereço do LearnDev Web, onde ficam as APIs do servidor (e-mail de confirmação, foto de perfil e notificações)
const enderecoWeb = process.env.EXPO_PUBLIC_WEB_APP_URL || 'https://learndev.com.br'

export { autenticacao, bancoDados, enderecoWeb }
