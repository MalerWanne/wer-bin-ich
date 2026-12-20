// Erzeugt supabase/migrations/0002_seed.sql aus den Spieldaten der App.
// Aufruf: npm run seed
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { CATEGORY_LIST } from '../src/game/data';

const q = (s: string) => `'${s.replace(/'/g, "''")}'`;

const lines: string[] = [
  '-- Automatisch erzeugt von scripts/gen-seed.ts – nicht von Hand ändern.',
  '-- Figuren und Fragen, damit der Server Antworten prüfen kann. Mehrfach ausführbar.',
  '',
  'insert into public.questions (category, id) values',
  CATEGORY_LIST.flatMap((c) => c.questions.map((x) => `  (${q(c.id)}, ${q(x.id)})`)).join(',\n'),
  'on conflict (category, id) do nothing;',
  '',
  'insert into public.figures (id, category, yes) values',
  CATEGORY_LIST.flatMap((c) =>
    c.figures.map((f) => `  (${q(f.id)}, ${q(c.id)}, array[${f.yes.map(q).join(', ')}]::text[])`),
  ).join(',\n'),
  'on conflict (id) do update set category = excluded.category, yes = excluded.yes;',
  '',
];

writeFileSync(join(__dirname, '..', 'supabase', 'migrations', '0002_seed.sql'), lines.join('\n'));
console.log('0002_seed.sql geschrieben.');
