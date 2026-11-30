import { useCallback, useEffect, useRef, useState } from 'react'

/*
  Carregamento de dados assíncronos com estados de carregando, erro e recarga.

  Usado por praticamente todas as telas que leem do Firestore. Centralizar isso
  evita repetir o mesmo useEffect em cada arquivo e garante que nenhuma tela
  atualize estado depois de ser desmontada.
*/
export type EstadoDadosAssincronosTipo<TData> = {
  data: TData | null
  isLoading: boolean
  isRefreshing: boolean
  error: Error | null
  reload: () => Promise<void>
  refresh: () => Promise<void>
  setData: (data: TData | null) => void
}

function toError(error: unknown, fallback: string): Error {
  return error instanceof Error ? error : new Error(fallback)
}

export type OpcoesDadosAssincronosTipo = {
  enabled?: boolean
  fallbackErrorMessage?: string
}

export function useDadosAssincronos<TData>(
  loader: () => Promise<TData>,
  dependencies: readonly unknown[],
  {
    enabled = true,
    fallbackErrorMessage = 'Não foi possível carregar estas informações agora.',
  }: OpcoesDadosAssincronosTipo = {}
): EstadoDadosAssincronosTipo<TData> {
  const [data, setData] = useState<TData | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(enabled)
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false)
  const [error, setError] = useState<Error | null>(null)
  const isMountedRef = useRef<boolean>(true)
  const loaderRef = useRef(loader)

  loaderRef.current = loader

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  const run = useCallback(
    async (mode: 'load' | 'refresh'): Promise<void> => {
      if (!enabled) {
        if (isMountedRef.current) {
          setIsLoading(false)
          setIsRefreshing(false)
        }
        return
      }

      if (isMountedRef.current) {
        if (mode === 'refresh') setIsRefreshing(true)
        else setIsLoading(true)
        setError(null)
      }

      try {
        const result = await loaderRef.current()
        if (isMountedRef.current) setData(result)
      } catch (loadError: unknown) {
        if (isMountedRef.current) {
          setError(toError(loadError, fallbackErrorMessage))
          setData(null)
        }
      } finally {
        if (isMountedRef.current) {
          setIsLoading(false)
          setIsRefreshing(false)
        }
      }
      // fallbackErrorMessage é estável na prática; enabled controla a execução.
    },
    [enabled, fallbackErrorMessage]
  )

  useEffect(() => {
    void run('load')
    // As dependências da tela definem quando recarregar (ex.: id da rota).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, ...dependencies])

  const reload = useCallback((): Promise<void> => run('load'), [run])
  const refresh = useCallback((): Promise<void> => run('refresh'), [run])

  return { data, isLoading, isRefreshing, error, reload, refresh, setData }
}
