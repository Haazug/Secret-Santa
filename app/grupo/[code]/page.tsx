import AmigoApp from '@/components/amigo-app'
import { PlaceRecovery } from '@/components/place-recovery'

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  return (
    <>
      <PlaceRecovery code={code} />
      <AmigoApp initialCode={code} />
    </>
  )
}
