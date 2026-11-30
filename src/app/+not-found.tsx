import { useRouter } from 'expo-router'
import { Tela } from '@/components/interface/Tela'
import { TelaVazia } from '@/components/interface/EstadosTela'

// Tela exibida quando um link aponta para uma rota inexistente.
export default function NaoEncontrada() {
  const router = useRouter()

  return (
    <Tela centered>
      <TelaVazia
        icon='compass-off-outline'
        title='Não encontramos esta tela'
        message='O endereço acessado não existe no aplicativo. Volte para o início e continue de onde parou.'
        actionLabel='Ir para o início'
        onAction={() => router.replace('/')}
      />
    </Tela>
  )
}
