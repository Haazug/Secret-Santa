import Link from 'next/link'

export default function NotFound() {
  return (
    <main lang="pt-PT" className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#121212] px-6 text-center text-white">
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,rgba(61,123,255,0.25),transparent_60%),radial-gradient(ellipse_at_50%_70%,rgba(60,224,122,0.18),transparent_55%)]" />
      <div className="relative z-10 flex flex-col items-center gap-6">
        <p className="font-display text-7xl font-bold text-[#F09088]">404</p>
        <h1 className="font-display text-3xl font-semibold text-white">Esta página não existe.</h1>
        <p className="max-w-xs text-base text-white/70">O link pode estar errado ou o grupo já não está disponível.</p>
        <Link href="/" className="mt-4 inline-flex min-h-12 items-center justify-center rounded-full bg-white px-6 text-sm font-semibold text-[#181818] transition active:scale-[0.97]">
          Voltar ao início
        </Link>
      </div>
    </main>
  )
}
