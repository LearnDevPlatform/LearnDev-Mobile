import { type Timestamp } from 'firebase/firestore'

// Funções para exibir as datas gravadas no Firestore no formato brasileiro
export function useFormatacao() {
  // Converte o Timestamp do Firestore (ou uma Date) para Date
  const converterData = (valor: Timestamp | Date | null | undefined): Date | null => {
    if (!valor) return null
    const data = valor instanceof Date ? valor : valor.toDate()
    return isNaN(data.getTime()) ? null : data
  }

  // Ex.: 12 de set. de 2026, 14:30
  const formatarDataHora = (valor: Timestamp | Date | null | undefined): string => {
    const data = converterData(valor)
    if (!data) return 'Data não disponível'
    return data.toLocaleString('pt-BR', { dateStyle: 'medium', timeStyle: 'short' })
  }

  // Ex.: 12 de setembro de 2026
  const formatarData = (valor: Timestamp | Date | null | undefined): string => {
    const data = converterData(valor)
    if (!data) return 'Data não disponível'
    return data.toLocaleDateString('pt-BR', { dateStyle: 'long' })
  }

  // Usado para ordenar listas pela data
  const obterMilissegundos = (valor: Timestamp | Date | null | undefined): number => {
    return converterData(valor)?.getTime() ?? 0
  }

  return { formatarDataHora, formatarData, obterMilissegundos }
}
