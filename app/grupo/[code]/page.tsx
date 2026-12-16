import AmigoApp from '@/components/amigo-app'

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  return <AmigoApp initialCode={code} />
}
