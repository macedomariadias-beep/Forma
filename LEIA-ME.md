# FORMA — como publicar e instalar (grátis)

O FORMA é um app web instalável (PWA). Ele fica hospedado de graça no GitHub Pages e é instalado no iPhone pelo Safari. Não precisa de cartão de crédito, domínio nem servidor.

## 1. Publicar no GitHub Pages (uma vez, de preferência pelo computador)

1. Crie uma conta gratuita em https://github.com (se ainda não tiver).
2. Clique em **New repository**. Nome: `forma`. Marque **Public** (o GitHub Pages gratuito exige repositório público; seus dados **não** vão para lá, só o código do app). Clique em **Create repository**.
3. Na página do repositório, clique em **uploading an existing file**.
4. Abra a pasta `forma` deste pacote e arraste **todo o conteúdo dela** (index.html, manifest.webmanifest, sw.js e as pastas css, js e icons) para a área de upload. Clique em **Commit changes**.
5. Vá em **Settings → Pages**. Em **Source**, escolha **Deploy from a branch**; em **Branch**, escolha `main` e a pasta `/ (root)`. Clique em **Save**.
6. Aguarde cerca de 1 minuto. O endereço do app aparece no topo dessa página, no formato `https://SEU-USUARIO.github.io/forma/`.

## 2. Instalar no iPhone

1. Abra o endereço no **Safari**.
2. Toque em **Compartilhar** (quadrado com seta) → **Adicionar à Tela de Início** → **Adicionar**.
3. Use o FORMA **sempre pelo ícone**. No iOS, o app instalado guarda os dados separado do Safari.

## 3. Cuidados para não perder dados

- Os registros ficam **só neste iPhone**, no armazenamento do app.
- Apagar o ícone do FORMA ou limpar os dados de sites do Safari apaga os registros.
- Faça **Perfil → Backup e exportação → Exportar backup** pelo menos uma vez por semana e salve o arquivo `.json` no app Arquivos / iCloud Drive. O FORMA avisa na tela Início quando o último backup tiver mais de 7 dias.
- **Trocar de iPhone:** instale o FORMA no aparelho novo (passo 2) e use **Importar backup** com o último arquivo.
- A importação mostra o conteúdo do arquivo antes de substituir e guarda uma cópia dos dados atuais (opção **Desfazer última importação**).

## 4. Atualizar o app no futuro

1. No repositório, envie os arquivos novos por **Add file → Upload files** (substituindo os antigos).
2. Em `sw.js`, aumente o número em `VERSION` (por exemplo, `forma-v1.0.1`) para o iPhone baixar a versão nova.
3. No iPhone, abra o FORMA, feche e abra de novo.

Atualizar o código **não apaga** seus registros.

## Limitações conhecidas (soluções gratuitas)

- **Sem sincronização automática na nuvem:** o backup é manual, pelo arquivo exportado.
- **Cronômetro:** o tempo continua certo com a tela bloqueada, mas o iOS não deixa apps web tocarem som em segundo plano; o aviso sonoro toca com o FORMA aberto. Durante o treino, a tela fica acesa em versões recentes do iOS.
- **Código público:** no GitHub Pages gratuito, o código do app fica visível. Seus dados não, porque ficam só no iPhone.

## Estrutura

- `index.html`, `css/app.css` — interface
- `js/app.js` — telas e navegação
- `js/db.js` — armazenamento (IndexedDB)
- `js/library.js` — biblioteca de exercícios
- `js/anatomy.js`, `js/pose.js`, `js/illustrations.js` — ilustrações anatômicas em SVG
- `js/timer.js` — cronômetro de descanso
- `js/stats.js`, `js/charts.js` — evolução das cargas e gráficos
- `js/splits.js` — sugestões de divisão de treino
- `js/backup.js` — exportação e importação
- `sw.js`, `manifest.webmanifest`, `icons/` — instalação e funcionamento offline
