import { useCallback, useEffect, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { getUnreadNotificationCount, subscribeToNotificationsUpdates } from '@/hooks/useNotificacao'

/*
  Quantidade de notificações não lidas do usuário atual.

  Recarrega sempre que a tela volta a ficar em foco e quando alguma
  notificação é marcada como lida (mesmo papel do evento
  learndev:notifications-updated do Web). Em caso de erro, mantém 0 —
  o contador é informativo e não deve bloquear a tela.
*/
export function useNotificacoesNaoLidas(): number {
  const [count, setCount] = useState<number>(0)

  const load = useCallback((): void => {
    void getUnreadNotificationCount()
      .then(setCount)
      .catch(() => setCount(0))
  }, [])

  useFocusEffect(load)

  useEffect(() => subscribeToNotificationsUpdates(load), [load])

  return count
}
