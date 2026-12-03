# Pendências — Go Details

Atualizado em 03/12/2026. Itens marcados com ⚠️ importam antes de apontar o domínio para a Vercel.

## Antes / durante o deploy
- ⚠️ **PR #3 ainda não está mesclado** (Privacy Policy, Terms of Service, correções de lint). A `main` está em `183e10a`; deploy de produção a partir da `main` sai **sem** essas páginas novas — o /privacy-policy e o /terms-of-service ficariam com o texto antigo do WordPress. Mesclar o PR #3 antes do deploy de produção.
- ⚠️ **/dashboard e /login são demo**: login fixo `Admin` / `123` (`src/lib/auth-demo.ts`) e as conversas ficam só no `localStorage` de cada navegador. Não protegem nada nem guardam histórico real. Esconder ou proteger antes de divulgar, até ter backend (MongoDB Atlas) e login de verdade.
- ⚠️ **Domínio**: go-details.com ainda aponta para o Webflow. Trocar o DNS para a Vercel só depois de conferir o preview; os redirects 308 (blog, templates, calendar-*, booked-*) já estão em `next.config.ts`.
- Conferir na Vercel: domínio, `metadataBase` = https://go-details.com, variáveis do `.env.example` (`NEXT_PUBLIC_GHL_CHAT` só se quiser o widget do GHL de volta).

## Revisão do Leonardo
- Ler Privacy Policy e Terms of Service (não é parecer jurídico).
- Confirmar nos Terms: prazo de **24 h** para reclamar/relatar dano, cláusula de **12 meses** sem contratar a equipe por fora, foro em **Larimer County**.
- Informar política real de cancelamento, taxa de lockout e depósito (hoje o texto remete ao orçamento/confirmação).

## Funcionalidades que faltam
- **Google Analytics / GTM**: nada instalado no site novo (o antigo usava GTM-M5XL4L5T). A tag de verificação do Search Console foi mantida.
- **Integração com o Jobber**: os quizzes/agendamento ainda não criam cliente/pedido no Jobber.
- **Reestruturação dos quizzes** pedida pelo Leonardo (foco em recorrência).
- **Bot de SMS** focado em vendas: escolher provedor (Telnyx ou Plivo) e fazer o **registro A2P 10DLC** (a Privacy Policy já tem o texto exigido).
- **Backend** (MongoDB Atlas) para chat/inbox e **cron via GitHub Actions**.
- **Vídeos do Vimeo** do site antigo (1039040998, 274860274) não foram migrados.
- **Gift card**: hoje o botão abre e-mail; não há compra online.
- **Acessibilidade**: o Equally AI ($45/mês) não foi substituído — revisar contraste/teclado/alt manualmente.
- Fonte Halyard (Typekit) do site antigo foi trocada por Inter / Inter Tight.

## Limpeza
- Branches antigas no GitHub (`self-host-images-and-site-backup`, `migrate-site-pages`) não foram apagadas.
- Um 404 apareceu uma vez no console do dev e não se repetiu; origem não identificada.
- Conversa de teste "Teste Claude" no `localStorage` do navegador de dev (só local).
