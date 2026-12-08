# Plano de automação — atendimento e agendamento

Combinado em 03/12/2026. Objetivo: **nada na mão, tudo automático.** O Leonardo não copia lead de lugar nenhum; ele só trabalha no Jobber e acompanha as conversas pelo celular.

## Fluxo

```
Site (quiz / formulário / chat) ─┐
                                 ├─► Bot de vendas (IA) ─► Jobber: cliente + pedido criados sozinhos
SMS do cliente (número comercial)┘          │
                                            ├─► Painel de conversas (/dashboard) — Leonardo acompanha e assume
                                            └─► Aviso pro Leonardo só quando precisa dele
```

## Papel de cada peça

| Peça | Papel | Custo aproximado |
|---|---|---|
| **Jobber** (já paga, ~$185/mês) | Continua o sistema da operação: agenda, equipe, clientes, orçamentos, faturas, pagamentos, lembretes. Recebe cliente e pedido criados automaticamente pela API. | já incluso |
| **Bot (IA – Claude)** | Um "cérebro" só para chat do site e SMS. Atendimento **performático, focado em vender**, não genérico. | centavos por conversa |
| **Vercel** (Hobby) | Site + rotas de API do bot e dos webhooks. | grátis |
| **MongoDB Atlas** | Conversas, histórico por cliente, status. | grátis (M0) |
| **Telnyx ou Plivo** | Número comercial de SMS (entrada e saída). | ~US$ 1/mês o número + < 1 centavo por mensagem |
| **Registro A2P 10DLC** | Obrigatório para SMS comercial nos EUA. Privacy Policy já tem o texto exigido. | taxa única de registro + pequena mensalidade |
| **Resend** | E-mails: confirmação pro cliente e avisos pro Leonardo. | grátis (plano free) |
| **GitHub Actions** (cron) | Follow-ups automáticos (cliente que sumiu no meio, lembretes). | grátis |
| **GHL** | **Sai.** Não é mais necessário. | economia |

## O que o bot faz

- Qualifica: tipo de serviço, tamanho da casa/veículo, frequência, endereço, contato.
- Passa **preço na hora**, pela tabela do site.
- **Empurra para o recorrente** (semanal/quinzenal com desconto) — foco do Leonardo.
- **Cria cliente e pedido/orçamento no Jobber** com as respostas e o valor estimado.
- **Follow-up** de quem parou no meio.
- **Passa para o Leonardo** em reclamação, comercial grande ou dúvida fora do padrão.
- Chat e SMS compartilham histórico: começa no site, continua no SMS, o bot sabe quem é.

## Painel de conversas (o `/dashboard` atual vira de verdade)

A tela já existe (demo). Falta ligar ao banco e ao SMS.

- Todas as conversas num lugar só, com etiqueta **Chat do site** ou **SMS**.
- Tempo real: o que o cliente escreveu, o que o bot respondeu, link do pedido criado no Jobber.
- Botão **Assumir**: o bot pausa e o Leonardo responde. No SMS a resposta sai pelo **mesmo número comercial**. Pode devolver para o bot.
- Status: novo · bot atendendo · precisa do Leonardo · fechado.
- Funciona no celular e **instala na tela inicial como app** (PWA, iPhone e Android).
- **Notificações** quando o bot passa conversa pra ele ou fecha serviço (push, ou SMS no número pessoal).
- **Login de verdade** no lugar do `Admin` / `123`.

Obs.: os SMS do bot **não** aparecem no app de Mensagens do celular dele, porque saem do número comercial e não do chip. Ele acompanha tudo pelo painel.

## Etapas

1. **Site → Jobber automático.** Quizzes e formulário criam cliente + pedido no Jobber (e e-mail de confirmação/aviso via Resend). Resolve o lead perdido de hoje. *Pedir o registro A2P em paralelo.*
2. **Backend + painel real**: MongoDB (importar o histórico do GHL — ver [IMPORTACAO-GHL.md](IMPORTACAO-GHL.md)), login de verdade, `/dashboard` com conversas reais, PWA e notificações.
3. **Bot no chat do site**, com o mesmo cérebro e as ferramentas (preço, Jobber, passar para o Leonardo).
4. **Bot no SMS**, assim que o A2P for aprovado.
5. **Follow-ups automáticos** via GitHub Actions.

## O que precisa do Leonardo

1. **Acesso ao Jobber** para autorizar o app da API (confirmar se o plano dele libera a API).
2. **Dados da empresa** (nome legal, EIN, endereço) para o registro A2P 10DLC.
3. **Acesso ao DNS** do go-details.com (verificar domínio no Resend e, depois, apontar o site para a Vercel).
4. Regras de negócio para o bot: descontos de recorrência, política de cancelamento/depósito, o que ele quer que sempre passe por ele.
