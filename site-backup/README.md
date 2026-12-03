# Backup completo do go-details.com

Varredura feita em 03/12/2026, antes de a agência transferir ou desligar o site no Webflow.

## O que tem aqui

| Pasta / arquivo | Conteúdo |
|---|---|
| `pages/` | HTML original das 52 páginas (1 arquivo por página) |
| `content/` | Texto de cada página em Markdown, com title, description e meta tags de SEO no topo |
| `assets/` | 645 arquivos (~90 MB): imagens (webp, avif, jpg, png, svg), CSS e scripts, separados por domínio de origem |
| `manifest.json` | Índice completo: para cada página, title, metas, headings, alt das imagens, JSON-LD e quais assets ela usa; para cada asset, a URL original e o arquivo local |

Para achar uma imagem de uma página específica, procure a página em `manifest.json` → `pages` → `assets`, e a URL em `manifest.json` → `assets` → `file`.

## Páginas

- **Principais:** home, about-us, our-results, careers, faqs, blogs, gift-card, add-on-services, privacy-policy, terms-of-service
- **Serviços (limpeza):** residential-cleaning, home-cleaning, airbnb-turnover-service, move-in-move-out-cleaning, commercial-cleaning
- **Serviços (auto):** auto-detailing, shine-pristine, prime-wash, express-detail, incredible-interior
- **Funil:** quiz-intro, quiz-auto-detailing, quiz-property-cleaning, quiz-commercial-cleaning, quiz-bundles → calendar-* → booked-* → thankyou-*
- **Outras:** track (só um redirecionamento), service-template, city-template
- **Blog:** 15 posts em `/blog/...`

## Dependências externas encontradas

| O quê | Onde | Observação |
|---|---|---|
| Fonte **Halyard Display** | Adobe Fonts (Typekit, kit `whx5mhx`) | Está na conta Adobe de alguém, provavelmente da agência. Quando a conta for cancelada, a fonte para de carregar. Trocar por uma fonte livre parecida. |
| Fonte Inter Tight | Google Fonts | Gratuita, sem problema |
| Agendamento | GoHighLevel, 4 calendários (`api.leadconnectorhq.com/widget/booking/...`) + 1 survey | Nas páginas `calendar-*`. Some quando sair do GHL. |
| Formulários | Webflow Forms (contato + 4 quizzes) | Somem quando sair do Webflow |
| Vídeos | Vimeo, IDs `1039040998` e `274860274` | Confirmar de quem é a conta do Vimeo e baixar os vídeos originais |
| Analytics | Google Tag Manager `GTM-M5XL4L5T` | Confirmar se o GTM está na conta Google do Leonardo |
| Acessibilidade | Equally AI (licença da agência) | Não vai ser mantido |
| Google Search Console | Meta `google-site-verification` | A verificação usa a tag no HTML, então precisa ser mantida no site novo ou reverificada pela conta dele |

## Problemas de SEO encontrados no site atual

- **15 posts do blog são texto de template**, nunca preenchidos ("Understanding Content Management Systems", "First H2 Goes Here", "Second Headline Goes Here"…), e estão no sitemap para o Google indexar.
- **Páginas de template publicadas:** `service-template` e `city-template` estão no ar e no sitemap.
- **Os posts do blog têm todos o mesmo title** e nenhuma meta description.
- **Descriptions copiadas:** `commercial-cleaning` usa a descrição de limpeza residencial, e `quiz-commercial-cleaning` usa a do quiz de propriedade.
- **Páginas sem description:** calendar-*, quiz-bundles, track, templates.
- **Nenhuma página por cidade** foi criada, só o template.
- Nome estranho em uma página: `booked-bundle` com o title "Indoctrination Bundle".
- **A Privacy Policy é o texto padrão do WordPress** (fala de comentários, Gravatar e login de usuários, que o site não tem). Precisa ser reescrita para o negócio real, inclusive sobre SMS.
