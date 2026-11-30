import type { NomeIconeTipo } from '@/types/Comum'
import { StyleSheet, View } from 'react-native'
import { TamanhosIcone, Raios, Espacamentos } from '@/constants/Medidas'
import { Cartao } from '@/components/interface/Cartao'
import { Selo } from '@/components/interface/Selo'
import { BarraProgresso } from '@/components/interface/BarraProgresso'
import { Corpo, CorpoForte, Pequeno, Subtitulo } from '@/components/interface/Tipografia'
import type {
  AulaCatalogoTipo,
  CursoTipo,
  ProgressoCursoTipo,
  AulaTipo,
  TrilhaComTotalCursosTipo,
} from '@/types/Educacao'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'

/*
  Cartões do catálogo educacional.

  Apresentam trilhas, cursos e aulas no formato adequado ao celular: uma coluna,
  toque em todo o cartão e informações essenciais em destaque.
*/

function formatMinutes(minutes?: number): string | null {
  if (minutes === undefined || minutes <= 0) return null
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}

function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`
}

export interface CartaoTrilhaProps {
  track: TrilhaComTotalCursosTipo
  onPress: () => void
}

export function CartaoTrilha({ track, onPress }: CartaoTrilhaProps) {

  return (
    <Cartao onPress={onPress} accessibilityLabel={`Trilha ${track.title}`} style={estilos.cartao}>
      <View style={estilos.linhaCabecalho}>
        <View style={estilos.caixaIcone}>
          <MaterialDesignIcons name='map-marker-path' size={TamanhosIcone.grande} color={Cores.primaria} />
        </View>
        <View style={estilos.textoCabecalho}>
          <Subtitulo numberOfLines={2}>{track.title}</Subtitulo>
          <Pequeno tone='subtle'>{pluralize(track.courseCount, 'curso', 'cursos')}</Pequeno>
        </View>
        <MaterialDesignIcons name='chevron-right' size={TamanhosIcone.medio} color={Cores.textoDiscreto} />
      </View>
      {track.description ? (
        <Corpo tone='muted' numberOfLines={3} style={estilos.descricao}>
          {track.description}
        </Corpo>
      ) : null}
    </Cartao>
  )
}

export interface CartaoCursoProps {
  course: CursoTipo
  onPress: () => void
  // Progresso do usuário no curso, quando já carregado.
  progress?: ProgressoCursoTipo | null
  // Nome da trilha, exibido como contexto.
  trackTitle?: string
}

export function CartaoCurso({ course, onPress, progress = null, trackTitle }: CartaoCursoProps) {
  const duration = formatMinutes(course.estimatedMinutes)
  const isCompleted = progress?.isCompleted === true

  return (
    <Cartao
      onPress={onPress}
      highlighted={progress ? progress.startedLessons > 0 && !isCompleted : false}
      accessibilityLabel={`Curso ${course.title}`}
      style={estilos.cartao}
    >
      <View style={estilos.linhaSelo}>
        {trackTitle ? <Selo label={trackTitle} tone='primary' icon='map-marker-path' /> : null}
        {isCompleted ? <Selo label='Concluído' tone='success' icon='check-circle-outline' /> : null}
        {duration ? <Selo label={duration} tone='neutral' icon='clock-outline' /> : null}
      </View>
      <Subtitulo numberOfLines={2}>{course.title}</Subtitulo>
      {course.description ? (
        <Corpo tone='muted' numberOfLines={3} style={estilos.descricao}>
          {course.description}
        </Corpo>
      ) : null}
      {progress && progress.totalLessons > 0 && (
        <View style={estilos.progresso}>
          <BarraProgresso
            percentage={progress.percentage}
            label={`${progress.completedLessons} de ${progress.totalLessons} aulas`}
          />
        </View>
      )}
    </Cartao>
  )
}

export type IndicadorStatusAula = 'completed' | 'in_progress' | 'not_started'

export interface LinhaAulaProps {
  lesson: AulaTipo | AulaCatalogoTipo
  index?: number
  status?: IndicadorStatusAula
  onPress?: () => void
  // Bloqueia o toque, para aulas exibidas apenas na ementa pública.
  disabled?: boolean
}

export function LinhaAula({
  lesson,
  index,
  status = 'not_started',
  onPress,
  disabled = false,
}: LinhaAulaProps) {
  const duration = formatMinutes(lesson.estimatedMinutes)

  const statusIcon: Record<IndicadorStatusAula, NomeIconeTipo> = {
    completed: 'check-circle',
    in_progress: 'progress-clock',
    not_started: 'circle-outline',
  }

  const statusColor: Record<IndicadorStatusAula, string> = {
    completed: Cores.sucesso,
    in_progress: Cores.primaria,
    not_started: Cores.textoDiscreto,
  }

  return (
    <Cartao
      onPress={disabled ? undefined : onPress}
      accessibilityLabel={`Aula ${lesson.title}`}
      style={estilos.linhaAula}
    >
      <View style={estilos.conteudoAula}>
        <MaterialDesignIcons
          name={statusIcon[status]}
          size={TamanhosIcone.grande}
          color={statusColor[status]}
        />
        <View style={estilos.textoAula}>
          <CorpoForte numberOfLines={2}>
            {index !== undefined ? `${index + 1}. ` : ''}
            {lesson.title}
          </CorpoForte>
          <View style={estilos.infoAula}>
            {duration ? <Pequeno tone='subtle'>{duration}</Pequeno> : null}
            {status === 'completed' ? <Pequeno tone='success'>Concluída</Pequeno> : null}
            {status === 'in_progress' ? <Pequeno tone='primary'>Em andamento</Pequeno> : null}
          </View>
        </View>
        {!disabled && (
          <MaterialDesignIcons name='chevron-right' size={TamanhosIcone.medio} color={Cores.textoDiscreto} />
        )}
      </View>
    </Cartao>
  )
}

const estilos = StyleSheet.create({
  cartao: {
    marginBottom: Espacamentos.medio1,
  },
  linhaCabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.medio1,
  },
  caixaIcone: {
    width: 44,
    height: 44,
    borderRadius: Raios.medio,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Cores.primariaSuave,
  },
  textoCabecalho: {
    flex: 1,
  },
  linhaSelo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Espacamentos.pequeno1,
    marginBottom: Espacamentos.pequeno2,
  },
  descricao: {
    marginTop: Espacamentos.pequeno1,
  },
  progresso: {
    marginTop: Espacamentos.medio1,
  },
  linhaAula: {
    marginBottom: Espacamentos.pequeno2,
    paddingVertical: Espacamentos.medio1,
  },
  conteudoAula: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.medio1,
  },
  textoAula: {
    flex: 1,
  },
  infoAula: {
    flexDirection: 'row',
    gap: Espacamentos.pequeno2,
    marginTop: 2,
  },
})
