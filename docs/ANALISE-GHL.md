# Análise do export do GoHighLevel (contatos + conversas)

Feita em 05/12/2026 a partir de `go-details-contacts.csv` e `go-details-conversations.csv`, enviados pelo Leonardo.
Os arquivos têm dados pessoais de clientes e **não ficam no repositório**; aqui só há números agregados.

## Resumo

- **21 leads reais pelo site em ~8 meses** (abr–nov/2026): cerca de **3 por mês**. Sem contar testes e o próprio Leonardo.
- **86% auto detailing** (18), 2 limpeza residencial, 1 bundle.
- **Ticket médio estimado ~US$ 372** (18 orçamentos, total ~US$ 6.700). Pacote mais pedido: **Incredible Interior** (9), depois Shine & Pristine (4) e Express Detail (2).
- **Recorrência quase zero**: só 1 lead escolheu plano mensal.
- O GHL **não atendia ninguém**: ~200 dos 326 registros são **avisos para o próprio Leonardo** ("You Have a New Lead!" por SMS e e-mail) e um e-mail interno mandando ele **revisar no GHL, montar o orçamento no Jobber à mão e enviar**.
- **27 SMS falharam** (quase todos avisos para o Leonardo, em abril).
- **Chat do site**: 4 mensagens em 8 meses — 2 clientes reais, 1 spam de agência, 1 teste.
  - Uma pergunta (detalhe de pacote + desconto para 2 carros) foi respondida **~2 dias depois**.
  - Um pedido de **limpeza mensal** (1200 sq ft, 2 quartos) **não tem resposta registrada** — justamente o cliente recorrente que o Leonardo quer.
- Recurso útil que existia: **SMS automático de "chamada perdida"** ("vi que perdemos sua ligação, como posso ajudar?").

## Contatos (267)

- **241 entraram no GHL de uma vez em 15/12/2025** (carga feita quando a conta foi montada; tudo é dado do GHL, origem anterior da lista a confirmar com o Leonardo); só ~26 entraram depois, ao longo de 11 meses.
- Quase todos com telefone, e-mail e endereço. Região: Fort Collins (CEPs 80525, 80528, 80524, 80526), Timnath, Loveland, Severance, Windsor.
- Qualidade: ~10 contatos de teste ("test test", "Test City"), cidade escrita como "Fortcollins", estado quase sempre vazio, nenhuma tag.
- 10 contatos têm link para o cliente no Jobber; os demais, não.

## Custo x resultado

US$ 415/mês por ~3 leads/mês ≈ **US$ 140 por lead só de ferramenta**, e o trabalho de orçar continuava manual.

## O que isso muda no plano ([PLANO-AUTOMACAO.md](PLANO-AUTOMACAO.md))

1. **Velocidade de resposta** é o maior ganho: o bot responde na hora, inclusive pergunta de pacote e desconto.
2. **Bot focado em detailing** (86% dos leads) e em **converter para recorrente** (manutenção mensal/trimestral), que hoje quase não existe.
3. **Orçamento automático no Jobber** substitui o checklist manual do e-mail "Office Notification".
4. Manter o **SMS de chamada perdida** no bot de SMS.
5. **Base de ~240 contatos** (carga de dez/2025): campanha de reativação (e-mail; SMS só com consentimento registrado). Conferir se esses clientes já estão no Jobber antes de cancelar o GHL.
6. Volume baixo confirma: plano grátis do Resend, MongoDB M0 e custo de IA/SMS ficam mínimos.
