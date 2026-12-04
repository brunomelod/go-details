# Pendências — Go Details

Atualizado em 03/12/2026. Itens marcados com ⚠️ importam antes de apontar o domínio para a Vercel.
Plano de automação (bot, Jobber, painel): [docs/PLANO-AUTOMACAO.md](docs/PLANO-AUTOMACAO.md).

Site publicado em https://go-details.vercel.app (deploy automático a cada push na `main`).

## Antes / durante o deploy
- ⚠️ **Nenhum lead chega ao Leonardo.** Chat do site, formulário de contato da home, os 4 quizzes (que mostram "Your request was sent to our team") e os cliques em "Book" gravam tudo só no `localStorage` do navegador do próprio visitante (`src/lib/inbox-store.ts`, `quiz-submit.ts`, `SiteContactForm`, `SiteVisitorBridge`). O cliente acha que pediu, e ninguém recebe. Resolver antes de apontar o domínio: etapa 1 do plano (site → Jobber automático + aviso por e-mail via Resend).
- ⚠️ **/dashboard e /login são demo**: login fixo `Admin` / `123` (`src/lib/auth-demo.ts`) e as conversas ficam só no `localStorage` de cada navegador. Não protegem nada nem guardam histórico real. Vira o painel de conversas real na etapa 2 do plano (MongoDB, login de verdade, PWA, notificações).
- ⚠️ **Domínio**: go-details.com ainda aponta para o Webflow. Trocar o DNS para a Vercel só depois de conferir o preview; os redirects 308 (blog, templates, calendar-*, booked-*) já estão em `next.config.ts`.
- Conferir na Vercel: domínio, `metadataBase` = https://go-details.com, variáveis do `.env.example` (`NEXT_PUBLIC_GHL_CHAT` só se quiser o widget do GHL de volta).

## Do Leonardo
- Acesso ao **Jobber** (autorizar API), dados da empresa (nome legal, **EIN**) para o A2P, acesso ao **DNS**.
- Regras para o bot: descontos de recorrência, cancelamento/depósito, o que sempre passa por ele.
- Ler Privacy Policy e Terms of Service (não é parecer jurídico).
- Confirmar nos Terms: prazo de **24 h** para reclamar/relatar dano, cláusula de **12 meses** sem contratar a equipe por fora, foro em **Larimer County**.
- Informar política real de cancelamento, taxa de lockout e depósito (hoje o texto remete ao orçamento/confirmação).

## Funcionalidades que faltam
- **Google Analytics / GTM**: nada instalado no site novo (o antigo usava GTM-M5XL4L5T). A tag de verificação do Search Console foi mantida.
- **Automação de atendimento** (ver plano): site → Jobber, painel real, bot no chat, bot no SMS, follow-ups.
- **Registro A2P 10DLC** do SMS: pode começar já, demora de dias a semanas.
- **Reestruturação dos quizzes** pedida pelo Leonardo (foco em recorrência).
- **Vídeos do Vimeo** do site antigo (1039040998, 274860274) não foram migrados.
- **Gift card**: hoje o botão abre e-mail; não há compra online.
- **Acessibilidade**: o Equally AI ($45/mês) não foi substituído — revisar contraste/teclado/alt manualmente.
- Fonte Halyard (Typekit) do site antigo foi trocada por Inter / Inter Tight.

## Limpeza
- Branches antigas no GitHub (`self-host-images-and-site-backup`, `migrate-site-pages`) não foram apagadas.
- Um 404 apareceu uma vez no console do dev e não se repetiu; origem não identificada.
- Conversa de teste "Teste Claude" no `localStorage` do navegador de dev (só local).
