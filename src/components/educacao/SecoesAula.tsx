import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { TamanhosIcone, Espacamentos } from '@/constants/Medidas'
import { Cartao } from '@/components/interface/Cartao'
import { Botao } from '@/components/interface/Botao'
import { BlocoCodigo } from '@/components/interface/BlocoCodigo'
import { Corpo, CorpoForte, Rotulo, Subtitulo } from '@/components/interface/Tipografia'
import type { DadosConteudoAulaTipo, SecaoAulaTipo } from '@/types/Educacao'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { Cores } from '@/constants/Cores'

/*
  Conteúdo textual da aula.

  Renderiza os mesmos tipos de seção que o Web (LessonSection): texto,
  destaque, exemplo, reflexão, prática guiada, erros comuns, resumo e próximos
  passos. Respostas sugeridas ficam escondidas até o usuário pedir, para não
  entregar a solução antes da tentativa.
*/

export interface ConteudoAulaProps {
  content?: DadosConteudoAulaTipo
}

export function ConteudoAula({ content }: ConteudoAulaProps) {
  if (!content) return null

  return (
    <View>
      {content.introduction ? <Corpo style={estilos.paragrafo}>{content.introduction}</Corpo> : null}
      {content.explanation ? <Corpo style={estilos.paragrafo}>{content.explanation}</Corpo> : null}
      {(content.examples ?? []).map((example, index) => (
        <BlocoCodigo
          key={`${example.title ?? 'exemplo'}-${index}`}
          caption={example.title ?? 'Exemplo'}
          code={example.content}
        />
      ))}
    </View>
  )
}

interface RevealableProps {
  label: string
  revealLabel: string
  content: string
}

function Revealable({ label, revealLabel, content }: RevealableProps) {
  const [isVisible, setIsVisible] = useState<boolean>(false)

  return (
    <View style={estilos.revelavel}>
      {isVisible ? (
        <>
          <Rotulo tone='subtle'>{label}</Rotulo>
          <Corpo tone='muted' style={estilos.paragrafo}>
            {content}
          </Corpo>
        </>
      ) : (
        <Botao
          label={revealLabel}
          variant='secondary'
          size='small'
          icon='eye-outline'
          fullWidth={false}
          onPress={() => setIsVisible(true)}
        />
      )}
    </View>
  )
}

export interface SecaoAulaProps {
  section: SecaoAulaTipo
}

export function SecaoAula({ section }: SecaoAulaProps) {

  switch (section.type) {
    case 'text':
      return (
        <View style={estilos.secao}>
          <Subtitulo>{section.title}</Subtitulo>
          <Corpo style={estilos.paragrafo}>{section.content}</Corpo>
        </View>
      )

    case 'callout':
      return (
        <Cartao
          style={[estilos.secao, estilos.secaoPrimariaSuavePrimaria]}
        >
          <View style={estilos.cabecalhoDestaque}>
            <MaterialDesignIcons
              name='lightbulb-on-outline'
              size={TamanhosIcone.medio}
              color={Cores.primaria}
            />
            <CorpoForte tone='primary'>{section.title}</CorpoForte>
          </View>
          <Corpo tone='muted' style={estilos.paragrafo}>
            {section.content}
          </Corpo>
        </Cartao>
      )

    case 'example':
      return (
        <View style={estilos.secao}>
          <Subtitulo>{section.title}</Subtitulo>
          <BlocoCodigo caption={section.label ?? 'Exemplo'} code={section.content} />
          <Corpo tone='muted' style={estilos.paragrafo}>
            {section.explanation}
          </Corpo>
        </View>
      )

    case 'reflection':
      return (
        <Cartao style={estilos.secao}>
          <Rotulo tone='primary'>Para pensar</Rotulo>
          <Subtitulo>{section.title}</Subtitulo>
          <Corpo style={estilos.paragrafo}>{section.prompt}</Corpo>
          <Revealable
            label='Resposta sugerida'
            revealLabel='Ver resposta sugerida'
            content={section.suggestedAnswer}
          />
        </Cartao>
      )

    case 'guided-practice':
      return (
        <Cartao style={estilos.secao}>
          <Rotulo tone='primary'>Prática guiada</Rotulo>
          <Subtitulo>{section.title}</Subtitulo>
          <Corpo style={estilos.paragrafo}>{section.problem}</Corpo>
          {section.steps.map((step, index) => (
            <View key={`${section.id}-step-${index}`} style={estilos.itemLista}>
              <CorpoForte tone='primary'>{index + 1}.</CorpoForte>
              <Corpo style={estilos.textoItemLista}>{step}</Corpo>
            </View>
          ))}
          <Revealable label='Como verificar' revealLabel='Ver como verificar' content={section.check} />
        </Cartao>
      )

    case 'common-mistakes':
      return (
        <Cartao style={estilos.secao}>
          <View style={estilos.cabecalhoDestaque}>
            <MaterialDesignIcons name='alert-outline' size={TamanhosIcone.medio} color={Cores.aviso} />
            <Subtitulo>{section.title}</Subtitulo>
          </View>
          {section.items.map((item, index) => (
            <View key={`${section.id}-mistake-${index}`} style={estilos.erro}>
              <CorpoForte>{item.title}</CorpoForte>
              <Corpo tone='muted'>{item.description}</Corpo>
            </View>
          ))}
        </Cartao>
      )

    case 'summary':
    case 'next-steps':
      return (
        <Cartao style={estilos.secao}>
          <View style={estilos.cabecalhoDestaque}>
            <MaterialDesignIcons
              name={section.type === 'summary' ? 'format-list-checks' : 'stairs-up'}
              size={TamanhosIcone.medio}
              color={Cores.primaria}
            />
            <Subtitulo>{section.title}</Subtitulo>
          </View>
          {section.items.map((item, index) => (
            <View key={`${section.id}-item-${index}`} style={estilos.itemLista}>
              <MaterialDesignIcons name='check' size={TamanhosIcone.pequeno} color={Cores.sucesso} />
              <Corpo style={estilos.textoItemLista}>{item}</Corpo>
            </View>
          ))}
        </Cartao>
      )
  }
}

export interface SecoesAulaProps {
  sections?: SecaoAulaTipo[]
}

export function SecoesAula({ sections }: SecoesAulaProps) {
  if (!sections || sections.length === 0) return null
  return (
    <View>
      {sections.map((section) => (
        <SecaoAula key={section.id} section={section} />
      ))}
    </View>
  )
}

const estilos = StyleSheet.create({
  secao: {
    marginTop: Espacamentos.medio2,
  },
  paragrafo: {
    marginTop: Espacamentos.pequeno2,
  },
  cabecalhoDestaque: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacamentos.pequeno2,
  },
  itemLista: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Espacamentos.pequeno2,
    marginTop: Espacamentos.pequeno2,
  },
  textoItemLista: {
    flex: 1,
  },
  erro: {
    marginTop: Espacamentos.medio1,
  },
  revelavel: {
    marginTop: Espacamentos.medio1,
  },
  secaoPrimariaSuavePrimaria: {
    backgroundColor: Cores.primariaSuave,
    borderColor: Cores.primaria,
  },
})
