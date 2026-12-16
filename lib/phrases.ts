const P: Record<string, string[]> = {
  'pt-PT': ['Esperavas este nome?', 'Vais ter de pensar bem nisto…', 'Agora é disfarçar. Boa sorte.', 'O segredo é teu. Aguentas até ao fim?', 'Hora de fazer perguntas sem dar nas vistas.', 'Tens uma missão e nenhuma testemunha.', 'Um bom presente começa por reparar nos detalhes.', 'Cara de quem não sabe de nada. Treina já.'],
  'pt-BR': ['Você esperava esse nome?', 'Vai ter que pensar bem nisso…', 'Agora é disfarçar. Boa sorte.', 'O segredo é seu. Aguenta até o fim?', 'Hora de perguntar sem dar bandeira.', 'Cara de quem não sabe de nada. Treine já.'],
  en: ['Did you see that name coming?', 'This one needs some thought…', 'Now act natural. Good luck.', 'The secret is yours. Can you keep it?', 'Time to ask questions without being obvious.', 'Practise your innocent face.'],
  es: ['¿Te esperabas este nombre?', 'Vas a tener que pensarlo bien…', 'Ahora a disimular. Suerte.', 'El secreto es tuyo. ¿Aguantarás?', 'Toca preguntar sin que se note.', 'Practica tu cara de no saber nada.'],
  fr: ['Tu t’attendais à ce nom ?', 'Il va falloir bien réfléchir…', 'Maintenant, reste naturel. Bonne chance.', 'Le secret est à toi. Tu tiendras ?', 'Pose tes questions sans te trahir.', 'Entraîne ton air innocent.'],
}

export function phrase(lang: string, seed: string) {
  const list = P[lang] ?? P[lang.split('-')[0]] ?? (lang.startsWith('pt') ? P['pt-PT'] : P.en)
  const n = Array.from(seed).reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
  return list[n % list.length]
}
