# DataLab — Laboratório Interativo de Ciência de Dados

Plataforma educacional prática e interativa dedicada ao aprendizado de **Ciência de Dados**, **Mineração de Dados (KDD)**, **Machine Learning** e **Deep Learning**, executada 100% no navegador.

- **Acesso Online (GitHub Pages):** [https://joaopedrov0.github.io/datalab/](https://joaopedrov0.github.io/datalab/)
- **Hub Original de Experimentos:** [Labs & Experiments](https://mastrien.github.io/lab/)

---

## Estado Atual: Trilha de Mineração de Dados

No momento a interface mostra apenas a trilha de **Mineração de Dados**, em 8 capítulos: introdução, KDD e preparação de dados, árvores de decisão, floresta aleatória, KNN, avaliação de modelos, regras de associação e agrupamento com K-Means. Cada capítulo tem demonstrações interativas em slides, com tela cheia, e uma aba opcional de texto e teoria.

Os demais módulos continuam no código, mas desativados. Para reativar um deles, inclua o id do eixo ou o nome da rota em `ENABLED_MODULES`, em `src/data/curriculum.js`. O modelo de capítulo interativo está descrito em `.agents/skills/didactic-technical-writing/SKILL.md`.

---

## Estrutura do Projeto

O currículo é organizado em **10 Eixos Canônicos** fundamentados em normas internacionais (ISO/IEC, NIST) e diretrizes acadêmicas (ACM/IEEE/ASA), integrando:

- **Capítulos Canônicos em KaTeX:** fundamentação histórica, intuição conceitual, notação matemática rigorosa e glossário interativo (`src/modules/chapter/`).
- **Hub de Laboratórios Interativos:** 14 simulações modulares em tempo real no navegador (`src/labs/`).
- **Animações Didáticas com Manim:** roteiros Python (`src/animations/`) e vídeos otimizados em H.264 (`assets/videos/`).
- **Meu Laboratório (CSV):** importação local de datasets para profiling e experimentação sem envio a servidores.

Para acompanhar o progresso detalhado de cada eixo e capítulo, consulte:
- [TRACKING.md](./TRACKING.md) — Painel de status de capítulos e laboratórios.
- [datascience_structure_research.md](./datascience_structure_research.md) — Documento canônico de pesquisa e taxonomia.

---

## Como Executar Localmente

Como a aplicação utiliza ES Modules nativos, sirva a raiz do repositório com qualquer servidor HTTP estático:

```bash
npx serve .
# ou
python -m http.server 8000
```

## Testes

```bash
npm test
```

Ou diretamente via Node.js:

```bash
node --test tests/*.node.test.js
node tests/check_syntax.js
```
