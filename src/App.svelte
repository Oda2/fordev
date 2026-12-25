<script lang="ts">
  // CSV data - reads from window.allLinks if available (set in index.html for immediate availability)
  // Falls back to embedded data for consistency when window is not defined (e.g., SSR)
  // State declared with $state for Svelte 5 reactivity
  let lang = $state('pt-BR');
  let selectedLang = $state('pt-BR');
  let allLinks = (() => {
    if (typeof window !== 'undefined' && (window as any).allLinks) {
      return (window as any).allLinks;
    }
    // Embedded fallback - same data as in index.html
    return [
      { category: "Gerador de Documentos", name: "Gerador.dev.br", url: "https://gerador.dev.br", description: "Gerador de CPF CNPJ e RG válidos para testes" },
      { category: "Gerador de Documentos", name: "GeraDev", url: "https://geradev.com.br", description: "Plataforma com 37 ferramentas incluindo gerador de CPF/CNPJ alfanumérico" },
      { category: "IA para Código", name: "GitHub Copilot", url: "https://github.com/features/copilot", description: "Assistente de código com chat e agente autônomo" },
      { category: "IA para Código", name: "Claude Code", url: "https://claude.ai/code", description: "Ferramenta agêntica que planeja lê e gera código e roda testes" },
      { category: "IA para Código", name: "Cursor", url: "https://cursor.com", description: "Editor de código com agente que entende o codebase" },
      { category: "IA para Código", name: "Windsurf", url: "https://windsurf.com", description: "IDE com agente Cascade que raciocina e trabalha de forma autônoma" },
      { category: "IA para Código", name: "Gemini Code Assist", url: "https://codeassist.google", description: "Extensão para IDEs com chat autocompletar e modo agente" },
      { category: "IA para Código", name: "Aider", url: "https://aider.chat", description: "Programação em par com IA no terminal com integração git" },
      { category: "IA para Código", name: "Continue", url: "https://www.continue.dev", description: "Agente de código open-source para VS Code e JetBrains" },
      { category: "IA para Código", name: "Cline", url: "https://cline.bot", description: "Agente de código open-source para IDE e terminal" },
      { category: "IA para Código", name: "OpenCode", url: "https://opencode.ai", description: "Agente de código open-source para terminal IDE e desktop" },
      { category: "IA para Código", name: "Goose", url: "https://block.github.io/goose", description: "Agente de IA open-source para código workflows e automação" },
      { category: "IA para Código", name: "Tabnine", url: "https://www.tabnine.com", description: "Assistente de IA focado em empresas com aprendizado do codebase" },
      { category: "IA para Código", name: "Amazon Q Developer", url: "https://aws.amazon.com/q/developer", description: "Assistente de IA da AWS com capacidades agênticas" },
      { category: "Hospedagem", name: "Vercel", url: "https://vercel.com", description: "Plataforma de nuvem para frontend com funções serverless" },
      { category: "Hospedagem", name: "Render", url: "https://render.com", description: "Hospedagem de aplicações Web Worker Cron com plano gratuito" },
      { category: "Hospedagem", name: "Supabase", url: "https://supabase.com", description: "PostgreSQL hospedado com Auth Storage e Realtime" },
      { category: "Hospedagem", name: "Neon", url: "https://neon.tech", description: "PostgreSQL serverless" },
      { category: "Hospedagem", name: "Firebase", url: "https://firebase.google.com", description: "Autenticação e serviços de nuvem" },
      { category: "Hospedagem", name: "Cloudflare D1", url: "https://developers.cloudflare.com/d1", description: "Banco de dados SQL serverless baseado em SQLite" },
      { category: "Hospedagem", name: "Turso", url: "https://turso.tech", description: "SQLite serverless com replicação na edge" },
      { category: "Hospedagem", name: "Cloudflare Pages", url: "https://pages.cloudflare.com", description: "Hospedagem de sites estáticos e full-stack" },
      { category: "Hospedagem", name: "Shipvela", url: "https://shipvela.com", description: "Publicação de sites React Vite e estáticos a partir do GitHub" },
      { category: "Banco de Dados e APIs", name: "DBeaver Community", url: "https://dbeaver.io", description: "Cliente gráfico universal para SQL e NoSQL" },
      { category: "Banco de Dados e APIs", name: "Prisma", url: "https://www.prisma.io", description: "ORM type-safe para TypeScript e Node.js" },
      { category: "Banco de Dados e APIs", name: "Bruno", url: "https://www.usebruno.com", description: "Cliente de API offline-first e amigável ao Git" },
      { category: "Banco de Dados e APIs", name: "Hoppscotch", url: "https://hoppscotch.io", description: "Interface de desenvolvimento de API de código aberto" },
      { category: "Banco de Dados e APIs", name: "Mockoon", url: "https://mockoon.com", description: "Criação e execução de mock APIs REST localmente" },
      { category: "Banco de Dados e APIs", name: "Webhook.site", url: "https://webhook.site", description: "Teste e depuração instantânea de webhooks" },
      { category: "Banco de Dados e APIs", name: "Postman", url: "https://www.postman.com", description: "Plataforma para explorar respostas de API" },
      { category: "Banco de Dados e APIs", name: "JSONPlaceholder", url: "https://jsonplaceholder.typicode.com", description: "API REST falsa para testes" },
      { category: "Banco de Dados e APIs", name: "Cypress", url: "https://www.cypress.io", description: "Automação de testes de browser" },
      { category: "Banco de Dados e APIs", name: "OWASP ZAP", url: "https://www.zaproxy.org", description: "Ferramenta de teste de segurança web de código aberto" },
      { category: "Banco de Dados e APIs", name: "SonarQube", url: "https://www.sonarsource.com/open-source-editions/sonarqube-community-edition", description: "Análise de código self-hosted" },
      { category: "Produtividade", name: "DevDocs", url: "https://devdocs.io", description: "Documentação de API pesquisável e unificada" },
      { category: "Produtividade", name: "BestJSON", url: "https://bestjson.com", description: "Formatação validação e comparação de JSON no navegador" },
      { category: "Produtividade", name: "Public APIs", url: "https://github.com/public-apis/public-apis", description: "Lista mantida pela comunidade de APIs públicas" },
      { category: "Fontes", name: "Google Fonts", url: "https://fonts.google.com", description: "Serviço de webfonts de alta performance e download para self-hosting" },
      { category: "Fontes", name: "Font Squirrel", url: "https://www.fontsquirrel.com", description: "Coleção curada de fontes gratuitas" },
      { category: "Fontes", name: "Fontshare", url: "https://www.fontshare.com", description: "Serviço de fontes gratuitas do Indian Type Foundry" },
      { category: "Fontes", name: "Nerd Fonts", url: "https://github.com/ryanoasis/nerd-fonts", description: "Coleção de fontes patchadas para Powerline Font Awesome etc" },
      { category: "Fontes", name: "DevFonts", url: "https://devfonts.gafi.dev", description: "Fontes para desenvolvedores" },
      { category: "Fontes", name: "DaFont", url: "https://www.dafont.com", description: "Repositório de fontes gratuitas" },
      { category: "Fontes", name: "FontAwesome", url: "https://fontawesome.com", description: "Ícones e fontes" },
      { category: "Fontes", name: "Adobe Fonts", url: "https://fonts.adobe.com", description: "Serviço de webfonts com seção de fontes abertas" },
      { category: "Fontes", name: "Open Foundry", url: "https://openfoundry.fr", description: "Plataforma de typefaces open-source curadas" },
      { category: "Fontes", name: "Codeface", url: "https://github.com/chrissimpkins/codeface", description: "Galeria de fontes monoespaçadas para desenvolvedores" },
      { category: "Fontes", name: "Source Code Pro", url: "https://adobe-fonts.github.io/source-code-pro", description: "Fonte monoespaçada da Adobe" },
      { category: "Fontes", name: "IBM Plex", url: "https://github.com/IBM/plex", description: "Família de fontes open-source da IBM" },
      { category: "Fontes", name: "Cascadia Code", url: "https://github.com/microsoft/cascadia-code", description: "Fonte monoespaçada padrão do Windows Terminal e VS Code" },
      { category: "Fontes", name: "Noto", url: "https://github.com/googlei18n/noto-fonts", description: "Coleção de fontes para quase todos os sistemas de escrita do mundo" },
      { category: "Fontes", name: "Roboto", url: "https://github.com/google/roboto", description: "Fonte padrão do Android e ChromeOS" },
      { category: "Fontes", name: "Fantasque Sans Mono", url: "https://github.com/belluzj/fantasque-sans", description: "Fonte monoespaçada para programação" },
      { category: "Fontes", name: "Recursive Sans & Mono", url: "https://github.com/arrowtype/recursive", description: "Família de fontes variáveis para código e UI" },
      { category: "Fontes", name: "Berkeley Mono", url: "https://usgraphics.com/products/berkeley-mono", description: "Fonte monoespaçada inspirada na era de ouro da computação" },
      { category: "Fontes", name: "Go Fonts", url: "https://blog.golang.org/go-fonts", description: "Fontes open-source do projeto Go" },
      { category: "Fontes", name: "Zilla Slab", url: "https://github.com/mozilla/zilla-slab", description: "Fonte da Mozilla" },
      { category: "Fontes", name: "Overpass", url: "http://overpassfont.org", description: "Família inspirada na Highway Gothic" },
      { category: "Fontes", name: "League Gothic", url: "https://www.theleagueofmoveabletype.com/league-gothic", description: "Fonte open-source" },
      { category: "Fontes", name: "Junction", url: "https://www.theleagueofmoveabletype.com/junction", description: "Fonte open-source" },
      { category: "Fontes", name: "Chunk", url: "https://www.theleagueofmoveabletype.com/chunk", description: "Fonte open-source" },
      { category: "Fontes", name: "Merriweather", url: "https://github.com/EbenSorkin/Merriweather", description: "Fonte serifada legível para web" },
      { category: "Fontes", name: "Bitter", url: "https://github.com/solmatas/Bitter", description: "Fonte slab-serif para web" },
      { category: "Fontes", name: "Literata", url: "https://github.com/googlefonts/literata", description: "Fonte variável para texto digital" },
      { category: "Fontes", name: "Source Sans", url: "https://github.com/adobe-fonts/source-sans-pro", description: "Fonte para interfaces de usuários" },
      { category: "Fontes", name: "Amiri", url: "https://github.com/aliftype/amiri", description: "Fonte árabe" },
      { category: "Fontes", name: "Harmattan", url: "https://github.com/agoragames/harmattan", description: "Fonte para línguas de escrita árabe na África Ocidental" },
      { category: "Fontes", name: "David Libre", url: "https://github.com/meirsadan/david-libre", description: "Versão open-source da fonte hebraica David" },
      { category: "Fontes", name: "Indigo", url: "https://github.com/googlefonts/indigo", description: "Fontes para sistemas de escrita indianos" },
      { category: "Fontes", name: "Padauk", url: "https://github.com/googlefonts/padauk", description: "Fonte para a escrita Myanmar" },
      { category: "Fontes", name: "STIX", url: "https://github.com/stipub/stixfonts", description: "Fontes para comunidade científica e técnica" },
      { category: "Fontes", name: "Gentium", url: "https://github.com/SILInternational/gentium", description: "Primeira fonte OFL para scripts latino cirílico e grego" },
      { category: "Fontes", name: "BC Sans", url: "https://github.com/bcgov/bc-sans", description: "Fonte para escrita indígena canadense" },
      { category: "Jogos", name: "Flexbox Froggy", url: "https://flexboxfroggy.com", description: "Aprenda CSS Flexbox ajudando sapos" },
      { category: "Jogos", name: "CSS Diner", url: "https://flukeout.github.io", description: "Domine seletores CSS com pratos e ingredientes" },
      { category: "Jogos", name: "Grid Garden", url: "https://cssgridgarden.com", description: "Aprenda CSS Grid cultivando uma horta" },
      { category: "Jogos", name: "JSRobot", url: "https://tantemalkah.at/jsrobot", description: "Controle um robô com comandos JavaScript" },
      { category: "Jogos", name: "CodeCombat", url: "https://codecombat.com", description: "Escolha entre JavaScript ou Python e jogue" },
      { category: "Jogos", name: "Untrusted", url: "https://alexnisnevich.github.io/untrusted", description: "Modifique código JavaScript para escapar de labirintos" },
      { category: "Jogos", name: "Blockly Games", url: "https://blockly.games", description: "Jogos do Google com blocos visuais para lógica" },
      { category: "Jogos", name: "Scratch", url: "https://scratch.mit.edu", description: "Crie animações jogos e histórias" },
      { category: "Jogos", name: "Codewars", url: "https://www.codewars.com", description: "Desafios práticos em várias linguagens" },
      { category: "Jogos", name: "Codingame", url: "https://www.codingame.com", description: "Plataforma de aprendizado e competição com puzzles e desafios" },
      { category: "Jogos", name: "Battlesnake", url: "https://play.battlesnake.com", description: "Competição multiplayer baseada no jogo da cobrinha" },
      { category: "Jogos", name: "AdventureLand", url: "https://adventure.land", description: "MMORPG experimental onde você programa com JavaScript" },
      { category: "Jogos", name: "Artifacts MMO", url: "https://artifactsmmo.com", description: "Sandbox MMORPG controlado via API em qualquer linguagem" },
      { category: "Jogos", name: "Vindinium", url: "https://www.codingame.com/multiplayer/bot-programming/vindinium", description: "Controle um herói via HTTP requests com scripts" },
      { category: "Jogos", name: "RealTimeBattle", url: "http://realtimebattle.sourceforge.net", description: "Jogo de robôs que lutam entre si" },
      { category: "Jogos", name: "Coder One", url: "https://www.gocoder.one", description: "Torneio de IA com jogo estilo Bomberman" },
      { category: "Jogos", name: "Programming Game", url: "https://programming-game.com", description: "MMORPG de sobrevivência em tempo real via websockets" },
      { category: "Jogos", name: "JavaScript Fight Club", url: "https://jsfight.club", description: "Guerra entre reis usando JavaScript" },
      { category: "Jogos", name: "DeepestWorld", url: "https://deepestworld.com", description: "MMORPG no browser onde você programa com JavaScript" },
      { category: "Jogos", name: "Code Games", url: "http://codegames.io/en", description: "Jogo de programação em tempo real com naves espaciais" },
      { category: "Awesome", name: "Awesome Index", url: "https://github.com/tamnd/awesome-index", description: "Índice enriquecido com estrelas e atividade de várias listas awesome" },
      { category: "Awesome", name: "Awesome-awesome-2", url: "https://github.com/fendouai/awesome-awesome-2", description: "Coletânea de listas awesome por linguagem" },
      { category: "Awesome", name: "More Awesome", url: "https://github.com/fendouai/more-awesome", description: "Outra coletânea de listas awesome por linguagem" },
      { category: "Awesome", name: "Awesome C", url: "https://github.com/aleksandar-todorovic/awesome-c", description: "Lista de recursos da linguagem C" },
      { category: "Awesome", name: "Awesome C++", url: "https://github.com/fffaraz/awesome-cpp", description: "Lista de frameworks bibliotecas e recursos C++" },
      { category: "Awesome", name: "Awesome C#", url: "https://github.com/uhub/awesome-c-sharp", description: "Lista de frameworks e bibliotecas C#" },
      { category: "Awesome", name: "Awesome Clojure", url: "https://github.com/razum2um/awesome-clojure", description: "Lista de bibliotecas e recursos Clojure" },
      { category: "Awesome", name: "Awesome Cobol", url: "https://github.com/dshimy/awesome-cobol", description: "Lista de recursos Cobol" },
      { category: "Awesome", name: "Awesome CoffeeScript", url: "https://github.com/uhub/awesome-coffeescript", description: "Lista de frameworks CoffeeScript" },
      { category: "Awesome", name: "Awesome D", url: "https://github.com/zhaopuming/awesome-d", description: "Lista de documentos frameworks e bibliotecas D" },
      { category: "Awesome", name: "Awesome Dart", url: "https://github.com/yissachar/awesome-dart", description: "Lista de frameworks e bibliotecas Dart" },
      { category: "Awesome", name: "Awesome Delphi", url: "https://github.com/Fr0sT-Brutal/awesome-delphi", description: "Lista de recursos Delphi" },
      { category: "Awesome", name: "Awesome Elixir", url: "https://github.com/h4cc/awesome-elixir", description: "Lista de recursos Elixir" },
      { category: "Awesome", name: "Awesome Erlang", url: "https://github.com/drobakowski/awesome-erlang", description: "Lista de recursos Erlang" },
      { category: "Awesome", name: "Awesome Fortran", url: "https://github.com/rabbiabram/awesome-fortran", description: "Lista de recursos Fortran" },
      { category: "Awesome", name: "Awesome Go", url: "https://github.com/avelino/awesome-go", description: "Lista de frameworks bibliotecas e software Go" },
      { category: "Awesome", name: "Awesome Groovy", url: "https://github.com/kdabir/awesome-groovy", description: "Lista de recursos Groovy" },
      { category: "Awesome", name: "Awesome Haskell", url: "https://github.com/krispo/awesome-haskell", description: "Lista de links frameworks e bibliotecas Haskell" },
      { category: "Awesome", name: "Awesome Java", url: "https://github.com/akullpp/awesome-java", description: "Lista de recursos Java" },
      { category: "Awesome", name: "Awesome JVM", url: "https://github.com/deephacks/awesome-jvm", description: "Lista de recursos relacionados à JVM" },
      { category: "Awesome", name: "Awesome JavaScript", url: "https://github.com/sorrycc/awesome-javascript", description: "Lista de bibliotecas e recursos JavaScript" },
      { category: "Awesome", name: "Awesome FP JS", url: "https://github.com/stoeffel/awesome-fp-js", description: "Programação funcional em JavaScript" },
      { category: "Awesome", name: "Awesome Julia", url: "https://github.com/svaksha/Julia.jl", description: "Lista de recursos Julia" },
      { category: "Awesome", name: "Awesome Kotlin", url: "https://github.com/KotlinBy/awesome-kotlin", description: "Lista de recursos Kotlin" },
      { category: "Awesome", name: "Awesome Lua", url: "https://github.com/LewisJEllis/awesome-lua", description: "Lista de recursos Lua" },
      { category: "Awesome", name: "Awesome Common Lisp", url: "https://github.com/CodyReichert/awesome-cl", description: "Lista de recursos Common Lisp" },
      { category: "Awesome", name: "Awesome Scheme", url: "https://github.com/theodesp/awesome-scheme", description: "Lista de recursos Scheme" },
      { category: "Awesome", name: "Awesome Racket", url: "https://github.com/avelino/awesome-racket", description: "Lista de recursos Racket" },
      { category: "Awesome", name: "Awesome Nim", url: "https://github.com/VPashkov/awesome-nim", description: "Lista de recursos Nim" },
      { category: "Awesome", name: "Awesome OCaml", url: "https://github.com/rizo/awesome-ocaml", description: "Lista de recursos OCaml" },
      { category: "Awesome", name: "Awesome Perl", url: "https://github.com/hachiojipm/awesome-perl", description: "Lista de recursos Perl" },
      { category: "Awesome", name: "Awesome PHP", url: "https://github.com/ziadoz/awesome-php", description: "Lista de recursos PHP" },
      { category: "Awesome", name: "Awesome PureScript", url: "https://github.com/passy/awesome-purescript", description: "Lista de recursos PureScript" },
      { category: "Awesome", name: "Awesome Python", url: "https://github.com/vinta/awesome-python", description: "Lista definitiva de bibliotecas e ferramentas Python" },
      { category: "Awesome", name: "Awesome R", url: "https://github.com/qinwf/awesome-R", description: "Lista de recursos R" },
      { category: "Awesome", name: "Awesome RShiny", url: "https://github.com/grabear/awesome-rshiny", description: "Lista de recursos R Shiny" },
      { category: "Awesome", name: "Awesome Ruby", url: "https://github.com/markets/awesome-ruby", description: "Lista de bibliotecas ferramentas e frameworks Ruby" },
      { category: "Awesome", name: "Awesome Rust", url: "https://github.com/kud1ing/awesome-rust", description: "Lista de código e recursos Rust" },
      { category: "Awesome", name: "Awesome Scala", url: "https://github.com/lauris/awesome-scala", description: "Lista de recursos Scala" },
      { category: "Awesome", name: "Awesome TypeScript", url: "https://github.com/dzharii/awesome-typescript", description: "Lista de recursos TypeScript" },
      { category: "Awesome", name: "Awesome V", url: "https://github.com/vlang/awesome-v", description: "Lista de frameworks e bibliotecas V" },
      { category: "Awesome", name: "Awesome Ada/SPARK", url: "https://github.com/ohenley/awesome-ada", description: "Lista de recursos Ada e SPARK" },
      { category: "Awesome", name: "Awesome Bash", url: "https://github.com/awesome-lists/awesome-bash", description: "Lista de recursos Bash" },
      { category: "Awesome", name: "Awesome ClojureScript", url: "https://github.com/hantuzun/awesome-clojurescript", description: "Lista de frameworks e bibliotecas ClojureScript" },
      { category: "Awesome", name: "Awesome Coq", url: "https://github.com/coq-community/awesome-coq", description: "Lista de recursos Coq" },
      { category: "Awesome", name: "Awesome Esolangs", url: "https://github.com/angrykoala/awesome-esolangs", description: "" }
    ];
  })();

  // Language state - stored in localStorage
  const storedLang = localStorage.getItem('app_lang');
  if (storedLang) lang = selectedLang = storedLang;

  function setLanguage(newLang) {
    lang = newLang;
    selectedLang = newLang;
    localStorage.setItem('app_lang', newLang);
  }

  // Current category selection
  let currentCategory = allLinks[0]?.category || null;
  const currentLinks = allLinks.filter(l => l.category === currentCategory);

  // i18n translations
  const translations = {
    pt_BR: {
      appTitle: "Ferramentas e Recursos para Desenvolvedores",
      appSubtitle: "Uma coleção curada de links úteis para desenvolvedores",
      allCategories: "Todas categorias",
      searchPlaceholder: "Pesquisar links...",
      noResults: "Nenhum link encontrado",
      loadMore: "Carregar mais",
      prevPage: "Anterior",
      nextPage: "Próximo",
      language: "Idioma",
      portuguese: "Português",
      english: "Inglês",
      spanish: "Espanhol",
      home: "Início",
      copyright: "2024 Desenvolvedor. Todos os direitos reservados."
    },
    en: {
      appTitle: "Developer Tools & Resources",
      appSubtitle: "A curated collection of useful links for developers",
      allCategories: "All categories",
      searchPlaceholder: "Search links...",
      noResults: "No links found",
      loadMore: "Load more",
      prevPage: "Previous page",
      nextPage: "Next page",
      language: "Language",
      portuguese: "Portuguese",
      english: "English",
      spanish: "Spanish",
      home: "Home",
      copyright: "2024 Developer. All rights reserved."
    },
    es: {
      appTitle: "Herramientas y Recursos para Desarrolladores",
      appSubtitle: "Uma coleção curada de enlaces útiles para desarrolladores",
      allCategories: "Todas as categorias",
      searchPlaceholder: "Buscar enlaces...",
      noResults: "No se encontraron enlaces",
      loadMore: "Cargar más",
      prevPage: "Anterior",
      nextPage: "Siguiente",
      language: "Idioma",
      portuguese: "Portugués",
      english: "Inglés",
      spanish: "Español",
      home: "Inicio",
      copyright: "2024 Desenvolvedor. Todos os direitos reservados."
    }
  };

  const currentTrans = lang === 'en' ? translations.en : lang === 'es' ? translations.es : translations.pt_BR;

  function t(key) {
    return currentTrans[key];
  }

  function tCategory(catKey) {
    const cat = {
      'Gerador de Documentos': { en: 'Document Generators', es: 'Generadores de Documentos', 'pt-BR': 'Geradores de Documentos' },
      'IA para Código': { en: 'Code AI', es: 'IA para Código', 'pt-BR': 'IA para Código' },
      'Hospedagem': { en: 'Hosting', es: 'Hosting', 'pt-BR': 'Hospedagem' },
      'Banco de Dados e APIs': { en: 'Databases & APIs', es: 'Bases de Dados y APIs', 'pt-BR': 'Banco de Dados e APIs' },
      'Produtividade': { en: 'Productivity', es: 'Productividad', 'pt-BR': 'Produtividade' },
      'Fontes': { en: 'Fonts', es: 'Fuentes', 'pt-BR': 'Fontes' },
      'Jogos': { en: 'Games', es: 'Juegos', 'pt-BR': 'Jogos' },
      'Awesome': { en: 'Awesome', es: 'Awesome', 'pt-BR': 'Awesome' }
    }[catKey];

    if (cat) return cat[lang] || cat.en || catKey;
    return catKey;
  }
</script>

<div style="min-height: 100vh; font-family: system-ui, -apple-system, sans-serif; background: #0d0d0d; color: #e0e0e0;">
  <!-- Header -->
  <header style="border-bottom: 1px solid #303030; background: #181818; padding: 1rem 2rem;">
    <div style="max-width: 1200px; margin: 0 auto; display: flex; align-items: center; justify-between;">
      <h1 style="font-size: 1.5rem; font-weight: 600; margin: 0;">{t('appTitle')}</h1>
      <p style="font-size: 0.875rem; color: #888; margin: 0;">{t('appSubtitle')}</p>

      <select bind:value={selectedLang} onchange={(e) => { const val = (e.target as HTMLSelectElement).value; setLanguage(val); }} >
        <option value="pt-BR">Português</option>
        <option value="en">English</option>
        <option value="es">Español</option>
      </select>
    </div>
  </header>

  <!-- Main content -->
  <main style="max-width: 1200px; margin: 0 auto; padding: 2rem;">
    {#if currentCategory}
      <div style="margin-bottom: 2rem; color: #646cff; font-size: 0.875rem; margin-bottom: 0.5rem;">
        Todas categorias: {tCategory(currentCategory)}
      </div>
    {/if}

    {#if currentCategory}
      <!-- Links grid -->
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.5rem;">
        {#each currentLinks as link}
          <a href="{link.url}" target="_blank" rel="noopener noreferrer" class="link-card" style="background: #252526; border: 1px solid #3f3f46; border-radius: 8px; padding: 1.5rem; text-decoration: none; display: block;">
            <h3 style="font-size: 1rem; font-weight: 500; margin-bottom: 0.5rem; color: #e0e0e0;">{link.name}</h3>
            <p style="font-size: 0.875rem; color: #888; line-height: 1.4;">{link.description}</p>
          </a>
        {/each}
      </div>
    {/if}

    {#if !currentCategory && allLinks.length > 0}
      <p style="color: #6b7280; font-size: 0.875rem; text-align: center; margin: 3rem 0;">{t('allCategories')}</p>
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1rem; margin-top: 1rem;">
        {#each allLinks.slice(0, 16) as link}
          <a href="{link.url}" target="_blank" rel="noopener noreferrer" class="link-preview" style="background: #252526; border: 1px solid #3f3f46; border-radius: 6px; padding: 0.75rem; text-decoration: none; display: block; color: #e0e0e0; font-size: 0.875rem;">
            <div style="font-weight: 500; margin-bottom: 0.25rem;">{link.name}</div>
            <div style="font-size: 0.75rem; color: #6b7280;">{link.category}</div>
          </a>
        {/each}
      </div>
    {/if}

    {#if !currentCategory && allLinks.length > 0}
      <p style="color: #6b7280; font-size: 0.875rem; text-align: center; margin: 3rem 0;">Selecione uma categoria acima</p>
    {/if}
  </main>

  <!-- Footer -->
  <footer style="border-top: 1px solid #303030; background: #181818; padding: 1.5rem 2rem; margin-top: 4rem; font-size: 0.875rem; color: #6b7280; text-align: center;">
    <div style="max-width: 1200px; margin: 0 auto;">
      <p>{t('copyright')}</p>
    </div>
  </footer>
</div>

<style>
  .link-card:hover { border-color: #646cff; box-shadow: 0 4px 12px rgba(100, 109, 255, 0.15); }
  .link-preview:hover { border-color: #646cff; }
  :global(.primary) { color: #646cff; }
</style>