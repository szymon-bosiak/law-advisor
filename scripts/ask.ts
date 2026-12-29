import { GoogleGenAI } from '@google/genai';

const question = process.argv.slice(2).join(' ').trim();
if (!question) {
  console.error('Użycie: node --env-file=.env scripts/ask.ts "Twoje pytanie"');
  process.exit(1);
}

const ai = new GoogleGenAI({});

const interaction = await ai.interactions.create({
  model: 'gemini-3.5-flash-lite',
  system_instruction: 'Odpowiadasz na pytania o polskie prawo. Podajesz podstawę prawną.',
  input: question,
  generation_config: { max_output_tokens: 2000 },
  store: false,
});

const { status, output_text, usage, errors } = interaction;

// Ostrzeżenie musi być przed treścią: ucięta porada prawna może wyglądać na pełną.
if (status !== 'completed') {
  const reasons: Record<string, string> = {
    incomplete: 'odpowiedź jest ucięta, najczęściej przez limit max_output_tokens (obejmuje też myślenie)',
    failed: 'zapytanie zakończyło się błędem po stronie API',
    cancelled: 'zapytanie zostało anulowane',
    budget_exceeded: 'przekroczono budżet',
  };
  console.error(`UWAGA: status "${status}": ${reasons[status] ?? 'odpowiedź nie jest gotowa lub pełna'}.`);
  for (const error of errors ?? []) {
    console.error(`Błąd API: ${error.message ?? error.code}`);
  }
  if (output_text) {
    console.error('Nie opieraj się na poniższym tekście: może w nim brakować istotnych zastrzeżeń.');
  }
  console.error();
  process.exitCode = 1;
}

console.log(output_text ?? '(brak odpowiedzi)');

console.log(`\nStatus: ${status}`);
console.log(`Tokeny wejścia:  ${usage?.total_input_tokens ?? 'brak danych'}`);
console.log(`Tokeny wyjścia:  ${usage?.total_output_tokens ?? 'brak danych'}`);
// Gemini liczy myślenie osobno: nie wchodzi ono w total_output_tokens.
console.log(`Tokeny myślenia: ${usage?.total_thought_tokens ?? 'brak danych'}`);
