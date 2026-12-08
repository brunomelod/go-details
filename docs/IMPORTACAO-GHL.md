# Importação do GHL para o banco (a criar)

Os exports do GoHighLevel ficam guardados **só localmente** para alimentar o banco (MongoDB Atlas, etapa 2 do [plano](PLANO-AUTOMACAO.md)) quando ele existir.

## Onde estão

```
data/imports/ghl-2026-12-05/
  go-details-contacts.csv       267 contatos
  go-details-conversations.csv  326 mensagens em 26 conversas
```

- A pasta `data/` está no `.gitignore`. **O repositório é público no GitHub: esses arquivos nunca podem ser commitados**, nem copiados para `public/`, `src/` ou para a Vercel.
- São dados pessoais de clientes (nome, telefone, e-mail, endereço). Ter cópia de segurança fora deste Mac (ex.: pasta privada do Leonardo no Google Drive).
- Análise agregada: [ANALISE-GHL.md](ANALISE-GHL.md).

## Como vai entrar no banco

Script de importação único (`scripts/import-ghl.ts`, a criar), rodado uma vez, local, com a string do MongoDB vinda de variável de ambiente. Deve ser **idempotente**: rodar de novo não duplica (chave = id do GHL).

### `customers` ← contacts.csv

| Campo no banco | Origem |
|---|---|
| `ghlId` | `id` |
| `name`, `firstName`, `lastName` | `contactName`, `firstName`, `lastName` (capitalizar) |
| `email` | `email` (minúsculo) |
| `phone` | `phone` (E.164, já vem `+1…`) |
| `address` | `address1`, `city` (normalizar: "Fortcollins" → "Fort Collins", "Wellignton" → "Wellington"), `state` (vazio → "CO"), `postalCode` |
| `company` | `companyName` |
| `jobberClientUrl` | custom field `fWBLuvJCKTCWRteH6dBi` |
| `source` | `"ghl-import"` + `source` original |
| `createdAt` | `dateAdded` |
| `smsConsent` | **`"unknown"`** — o export não comprova consentimento; não mandar SMS de marketing até ter opt-in |
| `lastQuote` | custom fields abaixo |

Custom fields identificados (os IDs são do GHL):

| ID | Significado |
|---|---|
| `6GmWu4948lQqiaxDOyk7` | valor do orçamento (US$) |
| `vTV30FtsiR02MjeVGNTd` | pacote de detailing |
| `zLN92btFQ4MKfRLfMtnq` | tipo de veículo |
| `rP3dmn2WVqVUzy6lw2wD` | tipo de imóvel / área |
| `5W7zuvpSjIDqLLZbDSBK` | tamanho da casa |
| `8dyiNgY3XBw0aYGGPB9b` | frequência |
| `jfhh8o9w24FXHYecVMzV` | tempo mínimo de limpeza |
| `wmHEv6Nv1lDwoI4iqVUE` | tipo de orçamento (rápido x exato) |
| `fWBLuvJCKTCWRteH6dBi` | link do cliente no Jobber |
| `kkdFeQW6Q351Dbc2C0YS` | data (timestamp em ms) — confirmar com o Leonardo o que é |
| demais (`Sx7J…`, `IuM0…`, `sb6X…`, `4AAZ…`, etc.) | não identificados — guardar em `ghlCustomFields` sem interpretar |

**Pular:** contatos de teste ("test test", "test ignore", "Test City", e-mails `@test.com`, nome "-") e os do próprio Leonardo.
**Deduplicar** por telefone e e-mail.

### `leads` ← conversations.csv (avisos "You Have a New Lead!")

Os ~200 avisos para o Leonardo não são conversa com cliente. Deles se extrai **1 lead por cliente** (o aviso mais completo): serviço, pacote, veículo (ano/marca/modelo), add-ons, endereço, orçamento, data. Ligar ao `customer` por e-mail/telefone. São 21 leads reais.

### `conversations` / `messages` ← conversations.csv (conversas reais)

Importar só o que é cliente ↔ empresa: `TYPE_WEBCHAT`, `TYPE_SMS` e `TYPE_CALL` com cliente, mais os agendamentos (`TYPE_ACTIVITY_APPOINTMENT`) como eventos. Canal = `site_chat` / `sms` / `call`. Marcar `status: "closed"` e `source: "ghl-import"`.
**Pular:** avisos internos ao Leonardo, e-mails "Office Notification", spam de agência e testes.

## Antes de importar

- Banco criado (etapa 2) e schema definido junto com o painel.
- Conferir com o Jobber: quem já é cliente lá (evitar duplicar quando o bot criar clientes pela API).
- Confirmar com o Leonardo o significado dos custom fields marcados acima.
