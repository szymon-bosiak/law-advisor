# law-advisor

Skrypt konsolowy, który odpowiada na pytania o polskie prawo i podaje podstawę prawną. Korzysta z modelu `gemini-3.5-flash-lite` przez Gemini Interactions API (`@google/genai`).

> **To nie jest porada prawna.** Model podaje przepisy z pamięci, bez dostępu do aktualnych ustaw. Może wskazać zły artykuł albo nieaktualny Dziennik Ustaw, więc sprawdzaj podstawę prawną w [ISAP](https://isap.sejm.gov.pl).

## Uruchomienie

Potrzebujesz Node.js 24 (sprawdzone na 24.15) i klucza Gemini API z [Google AI Studio](https://aistudio.google.com/apikey).

1. Zainstaluj zależności:

   ```
   npm ci
   ```

2. Skopiuj plik z konfiguracją i wpisz w `.env` swój klucz jako `GEMINI_API_KEY`:

   ```
   cp .env.example .env
   ```

3. Zadaj pytanie:

   ```
   npm run ask -- "Ile mam czasu na odstąpienie od umowy zawartej przez internet?"
   ```

`.env` jest w `.gitignore` i nie trafia do repo.

## Co wypisuje skrypt

Odpowiedź, status oraz tokeny wejścia, wyjścia i myślenia. Jeśli status jest inny niż `completed`, przed odpowiedzią pojawia się ostrzeżenie na stderr, a skrypt kończy się kodem 1.

## Polecenia

| Polecenie | Działanie |
|---|---|
| `npm run ask -- "pytanie"` | Sprawdza typy, a potem wysyła pytanie |
| `npm run typecheck` | Tylko sprawdza typy (`tsc`) |

Node uruchamia pliki `.ts` bez kompilacji, ale nie sprawdza typów. Dlatego przed `ask` zawsze działa `tsc`.

## Pliki

| Plik | Zawartość |
|---|---|
| `scripts/ask.ts` | Cały skrypt: zapytanie do API i wypisanie wyniku |
| `tsconfig.json` | Ustawienia sprawdzania typów |
| `.env.example` | Wzór pliku `.env` |

## Pomiary tokenów

Zmierzone 29 grudnia 2026 na `gemini-3.5-flash-lite`, z instrukcją systemową z `ask.ts`. Liczby pochodzą z `interaction.usage`.

### 1. To samo pytanie po polsku i po angielsku

| Język | Pytanie | Znaki | Tokeny wejścia |
|---|---|---|---|
| polski | Ile mam czasu na odstąpienie od umowy zawartej przez internet? | 62 | 38 |
| angielski | How much time do I have to withdraw from a contract concluded online? | 69 | 37 |

Tokeny wejścia obejmują też instrukcję systemową, taką samą w obu przypadkach. Różnica to 1 token, ale to jedno krótkie pytanie, więc nie mówi, jak wypadną dłuższe teksty.

### 2. `max_output_tokens: 30` i `thinking_level: 'high'`

Polskie pytanie z pomiaru 1, trzy próby:

| Próba | Status | Wypisana odpowiedź | Wyjście | Myślenie |
|---|---|---|---|---|
| 1 | `incomplete` | (brak odpowiedzi) | 0 | 27 |
| 2 | `incomplete` | Standardowy | 2 | 38 |
| 3 | `incomplete` | (brak odpowiedzi) | 0 | 27 |

Pełny wynik pierwszej próby:

```
UWAGA: status "incomplete": odpowiedź jest ucięta, najczęściej przez limit max_output_tokens (obejmuje też myślenie).

(brak odpowiedzi)

Status: incomplete
Tokeny wejścia:  38
Tokeny wyjścia:  0
Tokeny myślenia: 27
```

Myślenie zużywa ten sam limit co odpowiedź, więc przy małym limicie na odpowiedź nic nie zostaje. Limit nie jest dokładny: w próbie 2 model zużył razem 40 tokenów.

### 3. Czy wejście + wyjście + myślenie = `total_tokens`?

Tak. To samo pytanie, `thinking_level: 'high'`, limit 4000:

| Próba | Wejście | Wyjście | Myślenie | Suma | `total_tokens` |
|---|---|---|---|---|---|
| 1 | 38 | 299 | 879 | 1216 | 1216 |
| 2 | 38 | 354 | 774 | 1166 | 1166 |
| 3 | 38 | 481 | 992 | 1511 | 1511 |

`total_output_tokens` nie zawiera więc tokenów myślenia. Żeby poznać wszystkie tokeny wygenerowane przez model, dodaj `total_output_tokens` i `total_thought_tokens`.

Przy obecnych ustawieniach `ask.ts` (bez `thinking_level`) myślenie wyniosło w pomiarze 1 zero tokenów.
