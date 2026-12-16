# Pendências — Go Details

Atualizado em 11/12/2026. Itens marcados com ⚠️ importam antes de apontar o domínio para a Vercel.
Plano de automação (bot, Jobber, painel): [docs/PLANO-AUTOMACAO.md](docs/PLANO-AUTOMACAO.md).

Site publicado em https://go-details.vercel.app (deploy automático a cada push na `main`).

> ⏰ **Prazo: 17/12/2026.** A agência só mantém o site no Webflow até essa data (depois: US$ 300/mês com eles ou plano Webflow próprio). Até lá o domínio precisa apontar para a Vercel **e** os pedidos do site precisam chegar ao Leonardo.

## Redesign da landing (branch `landing-redesign`, 08/12/2026)
Pedido do Leonardo: home nova, profissional e focada em conversão. A `main` segue intacta.
- **Identidade nova** (v2, depois que a v1 ficou parecida demais com nextdegree.com.br): fundo "ink" `#05081a`, azul da logo `#1c4fd8`, amarelo `#f7c602` só como destaque, papel `#f3f0e8`; títulos em Inter Tight com palavras-chave em serifa itálica (Instrument Serif); grão e grade sutis nas seções escuras.
- **Hero:** "limpe você mesmo" (`HeroWipe.tsx`, canvas 2D): a foto aparece suja e o visitante arrasta o dedo/mouse para limpar; ao passar de ~45% aparece "Spotless". Três cenas no seletor "Clean the": Car (Alfa preta empoeirada), Floor (sala com pegadas de lama e café derramado) e Stove (fogão visto de cima com gordura queimada). Selo do Google mantido. Versões rejeitadas: esfera WebGL (v2), pilha de fotos (v3) e card de agendamento (v4). No mobile a sujeira do piso fica mais atrás do texto; avaliar com o Leonardo qual cena abrir por padrão.
- **Galeria** "Proof is in the finish" (`ResultsGallery.tsx`): 8 fotos no mosaico + "View all 17 photos"; clique abre visualizador em tela cheia com setas, teclado (← → Esc), arrastar no celular e miniaturas. Fotos em `public/images/gallery/` (tiradas do backup do site antigo) e lista em `src/data/gallery.ts`. Legendas de modelo de carro foram deduzidas das fotos: confirmar com o Leonardo.
- **Seções:** hero, manifesto com fotos inline, serviços em painéis que expandem (`ServicesShowcase.tsx`), como funciona, resultados, avaliações em carrossel infinito, FAQ, CTA azul, rodapé com marca vazada.
- **Formulário** (`BookingFlow.tsx`): tela cheia em etapas, painel lateral com foto do serviço + resumo ao vivo + total estimado. Home/Commercial: nome → e-mail → telefone (+ consentimento de SMS) → CEP → horário. Auto: veículo → pacote (preço por veículo) → extras → contato → ano/marca/modelo → CEP → horário → revisão. Bundle: veículo → pacote → contato → CEP → horário.
- **Mockado:** horários (`getAvailableSlots` em `src/lib/booking.ts`, no lugar da agenda do Google) e envio (`submitBooking`, só grava no inbox demo do `localStorage`). Ligar à agenda real (Google Calendar ou Jobber) e à rota de API (Jobber + Resend).
- Falta: páginas internas (serviços, about, quizzes antigos) ainda no visual antigo; decidir se viram parte da landing, se são redesenhadas ou redirecionam. Componentes antigos da home (`Hero`, `StatsBar` etc.) ficaram sem uso. Balão do chat demo (amarelo) ainda aparece por cima da landing.
- **Veículo no Auto Detailing** (pedido do Leonardo, 10/12/2026): menus em cascata como em concessionária, Ano → Marca → Modelo (`src/lib/vehicles.ts`). Os modelos vêm da API pública e gratuita da NHTSA (vPIC), filtrados por ano e marca; há "Not sure / not listed" no modelo e "Other brand" para digitar. Se a NHTSA cair, o menu de modelo mostra só "Not sure" (o agendamento não trava). A lista de marcas é fixa (38 mais comuns nos EUA).
- **Tipo do veículo automático** (11/12/2026): ao escolher o modelo, o formulário já marca o tipo que define o preço (ex.: Honda Odyssey → Full-Size SUV / Minivan, F-150 → Pickup, RAV4 → Compact SUV) e mostra "Based on your…"; o cliente pode trocar. Regras em `guessVehicleType` (`src/lib/vehicles.ts`): listas de modelos conhecidos (vans, picapes, SUVs grandes/minivans, cupês) e, fora delas, o tipo da NHTSA (carro → sedan, SUV → compact, caminhão → pickup). **Validar com o Leonardo** onde ficam casos de fronteira (Bronco, Grand Cherokee, Model Y, Atlas Cross Sport etc.).
- Bundle sem preço de limpeza no formulário (só o detailing); definir com o Leonardo.
- Validar textos com o Leonardo ("Every detail, handled.", "Booked in two minutes", estatísticas 160+/4K+ vindas do site antigo, "5.0" no Google).
- Rodar Lighthouse (desempenho/imagens grandes) antes de publicar.

## Antes / durante o deploy
- ⚠️ **Nenhum lead chega ao Leonardo.** Chat do site, formulário de contato da home, os 4 quizzes (que mostram "Your request was sent to our team") e os cliques em "Book" gravam tudo só no `localStorage` do navegador do próprio visitante (`src/lib/inbox-store.ts`, `quiz-submit.ts`, `SiteContactForm`, `SiteVisitorBridge`). O cliente acha que pediu, e ninguém recebe. Resolver antes de apontar o domínio: etapa 1 do plano (site → Jobber automático + aviso por e-mail via Resend).
- ⚠️ **/dashboard e /login são demo**: login fixo `Admin` / `123` (`src/lib/auth-demo.ts`) e as conversas ficam só no `localStorage` de cada navegador. Não protegem nada nem guardam histórico real. Vira o painel de conversas real na etapa 2 do plano (MongoDB, login de verdade, PWA, notificações).
- ⚠️ **Domínio** (registrado na **Namecheap**, conta do Leonardo): hoje `@` → A `198.202.211.1` e `www` → CNAME `cdn.webflow.com` (Webflow). Na virada, trocar **só esses dois** pelos valores que a Vercel mostrar em Settings → Domains. **Não mexer em MX/TXT** (e-mail `office@go-details.com` e verificações do Google). Os redirects 308 (blog, templates, calendar-*, booked-*) já estão em `next.config.ts`.
- Conferir na Vercel: domínio, `metadataBase` = https://go-details.com, variáveis do `.env.example` (`NEXT_PUBLIC_GHL_CHAT` só se quiser o widget do GHL de volta).

## Do Leonardo
- ~~Acesso ao **Jobber**~~ ✅ 11/12/2026: conta Jobber do Leo é plano **Connect** (aceita API). App privado **"Go Details Website"** criado no Jobber Developer Center (rascunho/DRAFT), escopos Clients + Requests (leitura e escrita), callback `https://go-details.vercel.app/api/jobber/callback`. ✅ **No ar desde 11/12/2026 (PRs #11 e #12):** o formulário do site cria cliente + Request no Jobber (Request Source = "Go Details Website", tudo que o cliente escolheu vai na nota). Testado ponta a ponta com o pedido "TESTE Site" (apagar no Jobber). Jobber conectado; JOBBER_REFRESH_TOKEN na Vercel. **Refresh token rotation DESLIGADA** no app (vinha ligada por padrão e invalidou o 1º token). Melhoria futura: religar e guardar o token num Redis (Upstash). **Trocar o Client Secret** (apareceu na conversa via env.rtf): Regenerate no Jobber → atualizar JOBBER_CLIENT_SECRET na Vercel → deploy → reconectar em /api/jobber/connect → atualizar JOBBER_REFRESH_TOKEN → deploy. Testes criados no Jobber para apagar: TESTE Site, TESTE Email, TESTE Final 1 e 2. Resend criado com **office@go-details.com** (sem domínio: só pode enviar para esse e-mail; office encaminha para leo@). **Falta:** (1) verificar o domínio no Resend depois de 17/12 (registros em subdomínio, sem tocar MX/TXT principal) para mandar também para leo@ direto e para clientes; (2) confirmar se o Jobber notifica o Leo de Requests criados por app; (3) quando o domínio go-details.com apontar para a Vercel, nada muda (a conexão já está feita; o callback só é usado para reconectar); (4) o formulário não pede endereço, então o Request chega sem propriedade — avaliar pedir endereço.
- Dados da empresa (nome legal, **EIN**) para o A2P, acesso à **Namecheap** (DNS).
- **Número do GHL** `+1 (970) 670-9757` ("Leo's number", SMS/MMS/voz): clientes usam esse número? Ele **não aparece no site** (o site usa 970-637-5446). Se for usado, **portar para o Telnyx/Plivo antes de cancelar o GHL** (vira o número do bot de SMS); senão, deixar cancelar.
- **Google Business Profile**: a agência não gerencia. Confirmar que o Leonardo é dono/administrador (avaliações, link do site).
- **Remover o acesso da agência** (`clients@sheragency.com`) do GA4, GTM e Search Console depois da virada; o Leonardo já é o dono.
- Export do **Jobber** (clientes, serviços, faturas) para saber quem de fato comprou.
- Regras para o bot: descontos de recorrência, cancelamento/depósito, o que sempre passa por ele.
- Ler Privacy Policy e Terms of Service (não é parecer jurídico).
- Confirmar nos Terms: prazo de **24 h** para reclamar/relatar dano, cláusula de **12 meses** sem contratar a equipe por fora, foro em **Larimer County**.
- Informar política real de cancelamento, taxa de lockout e depósito (hoje o texto remete ao orçamento/confirmação).

## Funcionalidades que faltam
- **Google Analytics / GTM**: instalar no site novo o GTM do Leonardo (`GTM-M5XL4L5T`, conta Google dele, com GA4). A tag de verificação do Search Console foi mantida. Depois da virada, reenviar o sitemap no Search Console.
- **Automação de atendimento** (ver plano): site → Jobber, painel real, bot no chat, bot no SMS, follow-ups.
- **Registro A2P 10DLC** do SMS: pode começar já, demora de dias a semanas.
- **Antes de cancelar o GHL**: conferir se os ~240 clientes da base estão no Jobber; responder o pedido de limpeza mensal sem resposta no chat (ver [docs/ANALISE-GHL.md](docs/ANALISE-GHL.md)).
- **Handover da agência** (11/12/2026): o Leonardo confirmou o cancelamento por e-mail e pediu: código-fonte, coleções do CMS/blog, imagens, SEO e redirects, e os envios de formulário; site no ar até 17/12. Do nosso lado só faltam de fato os **envios de formulário** (dados de clientes) e o export do CMS como arquivo; páginas, 122 imagens, SEO e 11 redirects já estão no repositório. Quando chegar, guardar em `data/imports/` (fora do Git).
- **Exports de formulários do Webflow** (CSV): a agência vai mandar antes de 17/12 → guardar em `data/imports/` junto com os do GHL. São os quizzes (eram formulários nativos do Webflow, com checkbox **"Text Message Consent"**) e o gift card — podem comprovar o **opt-in de SMS** de cada cliente, que o export do GHL não traz.
- **Workflows do GHL** (5 ativos: alertas de agendamento, notas do contato, candidatos de *careers*, quiz, 1 sem nome): pedir à agência o conteúdo (gatilhos e textos) para replicar no bot; candidatos de *careers* hoje vão por e-mail.
- **Importar o export do GHL no banco** quando ele existir (etapa 2): arquivos em `data/imports/ghl-2026-12-05/` (fora do Git, repo é público). Mapeamento em [docs/IMPORTACAO-GHL.md](docs/IMPORTACAO-GHL.md). Fazer backup desses CSVs fora deste Mac.
- **Campanha de reativação** da base antiga (e-mail; SMS só com consentimento).
- **Reestruturação dos quizzes** pedida pelo Leonardo (foco em recorrência).
- **Gift card**: hoje o botão abre e-mail; não há compra online.
- **Acessibilidade**: o Equally AI ($45/mês) não foi substituído — revisar contraste/teclado/alt manualmente.
- Fonte Halyard (Typekit) do site antigo foi trocada por Inter / Inter Tight.

## Limpeza
- Vídeos do Vimeo do site antigo: **não precisam migrar** — só apareciam nos posts de blog de template e nas páginas `booked-*` (que agora redirecionam).
- Branches antigas no GitHub (`self-host-images-and-site-backup`, `migrate-site-pages`) não foram apagadas.
- Um 404 apareceu uma vez no console do dev e não se repetiu; origem não identificada.
- Conversa de teste "Teste Claude" no `localStorage` do navegador de dev (só local).

## 15/12/2026 — galeria, letreiro do hero e endereço no quiz
- Galeria "Proof is in the finish": último tile agora é a sala (living-room); banco de carro foi para o lightbox.
- Letreiro do hero: só Recurring Cleaning, Commercial Cleaning, Airbnb Turnovers, Auto Detailing + cidades.
- Quiz: etapa de endereço completo (street, city, state, zip). No Jobber cria/reaproveita a Property e liga ao Request (`ensureProperty` em src/lib/jobber.ts).
- ✅ Teste "TESTE Bot" (15/12): Request + Property no Jobber, push no app do Leo e e-mail chegaram. Leo apaga o TESTE Bot no Jobber.
- Trocar credenciais (GitHub, Vercel, Jobber Client Secret, Resend) — prioridade.

## 15/12/2026 — avisos de lead, GTM, SEO e DNS
- **Avisos de lead sem GHL:** o 9757 (GHL) só mandava SMS de alerta ao Leo (~190 de 200 SMS no export; chat do site teve 4 conversas em 8 meses). Agora o alerta é o push do app do Jobber + e-mail do site — testado e funcionando. Pode cancelar o GHL depois da virada do DNS.
- **5446** é o número da empresa (chip T-Mobile com o Leo). Bot de SMS fica para depois: caminho grátis = chip num Android + app SMS Gateway for Android (sem A2P); caminho oficial = portar para Telnyx + A2P Low Volume (~US$ 20 + ~US$ 2/mês). Precisa saber se o 5446 está em Android ou iPhone.
- **GTM** `GTM-M5XL4L5T` instalado (só em produção; `NEXT_PUBLIC_GTM_ID=off` desliga). Evento `booking_submitted` (service, value, USD) no dataLayer quando o quiz é enviado — falta criar no GTM a tag/conversão GA4 para esse evento (conta do Leo).
- **SEO:** canonical da home, Open Graph (prévia de link) e JSON-LD LocalBusiness na home. Depois da virada: reenviar sitemap no Search Console e checar no Rich Results Test.
- ✅ **DNS virado (15/12/2026):** na Vercel, go-details.com (Production) + www.go-details.com (308 → go-details.com). No Namecheap: `@` A 198.202.211.1 → **216.198.79.1**; `www` CNAME cdn.webflow.com → **d7770643a21f767a.vercel-dns-017.com.** MX (smtp.google.com) e TXT google-site-verification intactos. HTTPS ok nos dois; redirects antigos ok.
- ✅ Search Console: propriedade de domínio verificada (TXT `google-site-verification=aMlQ…` adicionado no Namecheap em 15/12).
- Falta: reenviar o sitemap no Search Console; criar a tag do evento `booking_submitted` no GTM; Leo ativar 2FA na Vercel; depois cancelar Webflow e GHL (avisos de lead já não dependem dele). O TXT `_webflow` pode ser apagado depois (inofensivo).

## 16/12/2026 — Auto Detailing sem calendário no inverno
- A pedido do Leo: no quiz da home, Auto Detailing não mostra calendário até **01/03/2027** (horário de Colorado); volta sozinho nessa data (`AUTO_CALENDAR_PAUSED_UNTIL` em src/lib/booking.ts). No lugar, aviso: "Due to Colorado winter weather, our team will contact you shortly to confirm available days and times." O lead chega no Jobber com "Preferred time: To be confirmed by our team (winter weather)". Bundle, Home e Commercial seguem com calendário.
- O projeto está em ~/Documents, que sincroniza com o iCloud e "otimiza armazenamento": arquivos do node_modules somem do disco e o dev server/tsc/eslint travam. Mover o projeto para fora de Documents (ex.: ~/Projetos/go-details).
