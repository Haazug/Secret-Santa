import Link from 'next/link'
import type { ReactNode } from 'react'

// Substitui pelos teus dados reais antes de publicar
export const OPERATOR = 'Nome do responsável pela app'
export const CONTACT = 'privacidade@teu-dominio.pt'

export function LegalShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto min-h-screen max-w-[640px] bg-[#121212] px-6 py-10 text-white">
      <Link href="/" className="text-sm text-white/60 underline underline-offset-4 hover:text-white">Voltar ao início</Link>
      <h1 className="mt-6 font-display text-3xl font-semibold text-[#F09088]">{title}</h1>
      <p className="mt-2 text-xs text-white/50">Última atualização: 16 de dezembro de 2026</p>
      <div className="mt-8 flex flex-col gap-6 text-[15px] leading-relaxed text-white/80 [&_h2]:font-display [&_h2]:text-lg [&_h2]:text-white [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1">
        {children}
      </div>
    </main>
  )
}
