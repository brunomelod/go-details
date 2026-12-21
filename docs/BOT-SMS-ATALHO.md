# Bot de SMS pelo iPhone (app Atalhos)

Testado em 17/12/2026 (iOS 26.1): o app **Atalhos** recebe o SMS, chama o site e responde sozinho, mesmo com a tela bloqueada. Não precisa de Mac, Telnyx, A2P nem portar o 5446. Só funciona no app **Mensagens** (SMS e iMessage); **WhatsApp não dispara**.

```
Cliente → SMS para o 5446 → iPhone do Leo (automação do Atalhos)
   → POST go-details.com/api/sms-shortcut  { from, text }
   → site: histórico (Upstash Redis) + OpenAI + Jobber + e-mail pro Leo
   ← resposta em texto (vazio = não enviar nada)
   → Atalhos envia a resposta pelo Mensagens, para quem mandou
```

O Leo vê tudo no próprio Mensagens: a resposta do bot aparece na conversa como se ele tivesse digitado.

## 1. Configurar o site (uma vez, na Vercel)

| Variável | O que é |
|---|---|
| `OPENAI_API_KEY` | Chave da API da OpenAI (platform.openai.com → API keys). Paga por uso: com o `gpt-6.2-sol` (padrão) ~1 centavo por mensagem. |
| `OPENAI_MODEL` | Opcional. `gpt-6-luna` é ~20× mais barato, um pouco menos esperto. |
| `SMS_SHORTCUT_SECRET` | Senha longa e aleatória (mínimo 16 caracteres) que o atalho manda. Gerar com `openssl rand -hex 24`. |
| `KV_REST_API_URL` / `KV_REST_API_TOKEN` | Memória das conversas. Vercel → Storage → **Upstash for Redis** (plano grátis) → Connect ao projeto, que cria as duas sozinhas. |
| `RESEND_API_KEY` / `BOOKING_NOTIFY_EMAIL` | Já existem: avisos por e-mail pro Leo. |
| `JOBBER_*` | Já existem: o bot cria cliente + Request no Jobber. |

Depois do deploy, `GET https://go-details.com/api/sms-shortcut` mostra se está tudo configurado (`secret`, `openai`, `memory: "redis"`).

## 2. Automação no iPhone do Leo

**Shortcuts → Automation → + → Message**
- **Sender:** Any Sender · **Message Contains:** `a` · **Run Immediately** → Next → **Create New Shortcut**.

> O iOS não deixa salvar Any Sender com Message Contains vazio (o Next não faz nada). Por isso são **5 automações iguais**, uma por vogal: `a`, `e`, `i`, `o`, `u`. Monte a primeira completa e duplique (segurar a automação → Duplicate), trocando só a letra. Uma mensagem com várias vogais dispara várias automações ao mesmo tempo; o site responde só a primeira cópia (mesmo número + mesmo texto em 2 minutos) e as outras voltam vazias, então o cliente recebe uma resposta só.

Ações, nesta ordem (a primeira, "Receive messages as input", já vem pronta):

1. **Text** → dentro dele, variável **Shortcut Input** → toque nela → **Sender**.
2. **Get Contents of URL**
   - URL: `https://go-details.com/api/sms-shortcut`
   - toque na setinha **>**: **Method: POST**
   - **Headers:** `Authorization` = `Bearer ` + a senha do `SMS_SHORTCUT_SECRET`
   - **Request Body: JSON**, dois campos do tipo **Text**:
     - `from` = variável **Text** (a da ação 1)
     - `text` = variável **Shortcut Input** → **Content**
3. **If** → entrada: **Contents of URL** → condição **has any value**.
4. Dentro do If: **Send Message** → mensagem = **Contents of URL**; Recipients = segurar o dedo → **Select Variable** → **Text** (ação 1). Na setinha, **Show Compose Sheet desligado**.
5. (o **Otherwise** e o **End If** ficam vazios)

Salvar no ✓. Para desligar o bot de todo mundo: abrir a automação e desativar.

## 3. "Assumir" uma conversa (atalho na tela inicial)

Quando o Leo quiser responder alguém ele mesmo, pausa o bot naquele número:

**Shortcuts → + (novo atalho "Pausar bot")**
1. **Select Contact** (ou **Ask for Input** tipo Text, para digitar o número).
2. **Get Contents of URL**: mesma URL, POST, mesmo header; JSON: `action` = `pause`, `from` = o contato/número escolhido (do jeito que aparece no Mensagens), `hours` = `24` (Number).
3. **Show Result** (mostra "Bot paused for …").

Para devolver ao bot, outro atalho igual com `action` = `resume`.

### Página go-details.com/bot (o jeito mais fácil)

Abra **go-details.com/bot** no iPhone, cole a senha do bot uma vez (a mesma do atalho, com ou sem `Bearer`) e toque em **Sign in**. O celular lembra o login por 1 ano. A página mostra **ON** (verde) ou **OFF** (vermelho) e tem os botões **Turn bot OFF** (até ligar de novo), **2 h / 4 h / 8 h** (volta sozinho) e **Turn bot ON**. Em **Reply after** dá para escolher quanto o bot espera antes de responder: **Now**, **15 s**, **30 s** ou **45 s** (no máximo ~45 s, porque o atalho do iPhone desiste depois de ~1 minuto). Para ficar como app: Compartilhar → **Add to Home Screen**. Se a senha do bot for trocada, é preciso entrar de novo.

### Bot OFF / Bot ON (todos os clientes de uma vez)

Dois atalhos na Tela de Início, sem digitar número:

- **Bot OFF**: **Get Contents of URL** (mesma URL, POST, mesmo header `Authorization`), JSON com um campo só: `action` = `off` → **Show Result**. O bot fica quieto com todo mundo até ligar de novo. Para desligar só por um tempo, acrescente `hours` (Number), ex.: `8`.
- **Bot ON**: igual, com `action` = `on`.
- (Opcional) **Status do bot**: igual, com `action` = `status` → mostra "Bot is ON" ou "Bot is OFF until …".

Para pôr na Tela de Início: abra o atalho → botão de compartilhar → **Add to Home Screen**. O bot também se pausa sozinho por 72 h quando passa a conversa pro Leo (reclamação, comercial grande, pedido de falar com uma pessoa), e manda e-mail avisando.

## O que o bot faz e não faz

- Segue o guia **"Rachel AI Communication Guidelines" v1.3** do Leo: se apresenta como **Rachel, virtual Office Coordinator** na primeira mensagem (e confirma que é automática se perguntarem); responde na língua do cliente, caloroso, 1 a 3 perguntas por mensagem; nunca fala "before tax" nem preço por hora.
- Detailing: entende serviço, carro e estado (e se foi detalhado nos últimos 12 meses) antes do preço; dá o preço **"a partir de"** e explica a inspeção no local. Limpeza residencial e comercial: puxa para o recorrente e marca uma **visita grátis (walkthrough)** para o orçamento.
- Não confirma horário: coleta a preferência e diz que a equipe confirma.
- Com nome + serviço + endereço, cria cliente e Request no Jobber (uma vez por conversa) e manda e-mail pro Leo.
- Fica quieto com mensagens pessoais, spam, códigos e "ok/obrigado" no fim da conversa.
- `STOP` / `UNSUBSCRIBE`: para de responder aquele número até ele mandar `START`.
- Se algo falhar (OpenAI fora do ar etc.), não envia nada: a mensagem continua no iPhone do Leo.

**Quando o remetente é um contato salvo**, o atalho manda o **nome** (não o número). O bot trata como alguém conhecido do Leo e, se for criar o pedido no Jobber, pede o telefone ao cliente.

Ajustes de tom, regras e preços: `src/lib/sms-bot.ts` (`systemPrompt`). Os preços vêm do mesmo código do site.
