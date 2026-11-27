// Exercícios originais de Regras de Associação, com cenários e números próprios.

export const CALCULATIONS = [
  {
    prompt: "Qual é o suporte e a confiança da regra protetor solar → hidratante?",
    context: "Em 250 compras de uma farmácia, 50 incluíram protetor solar, 80 incluíram hidratante e 12 incluíram os dois.",
    options: [
      "Suporte 24% e confiança 4,8%",
      "Suporte 4,8% e confiança 24%",
      "Suporte 4,8% e confiança 15%",
      "Suporte 20% e confiança 32%"
    ],
    answer: 1,
    explanation: "O suporte usa o total: 12/250 = 4,8%. A confiança usa só as compras com o antecedente: 12/50 = 24%. O valor 15% (12/80) é a confiança da regra invertida."
  },
  {
    prompt: "Qual é o lift da regra protetor solar → hidratante e o que ele diz?",
    context: "Em 250 compras: 50 com protetor solar, 80 com hidratante, 12 com os dois.",
    options: [
      "1,33: os produtos aparecem juntos mais que o esperado",
      "0,75: comprar protetor solar faz o cliente desistir do hidratante",
      "0,75: nas compras com protetor, o hidratante foi menos comum que no geral",
      "0,24: apenas 24% das compras têm os dois"
    ],
    answer: 2,
    explanation: "A confiança é 24% e o hidratante está em 80/250 = 32% das compras: 24/32 = 0,75. Esperaríamos 50 × 80 / 250 = 16 compras com os dois, e houve 12. Isso descreve estas compras e não mostra que um produto afaste o outro."
  },
  {
    prompt: "Quais são, nesta ordem, as confianças de areia → ração e de ração → areia?",
    context: "Em 400 compras de uma loja de animais, 240 incluíram ração, 100 incluíram areia e 75 incluíram os dois.",
    options: [
      "75% e 31,25%",
      "31,25% e 75%",
      "75% e 75%",
      "18,75% e 18,75%"
    ],
    answer: 0,
    explanation: "areia → ração: 75/100 = 75%. ração → areia: 75/240 = 31,25%. O valor 18,75% (75/400) é o suporte, igual nos dois sentidos."
  },
  {
    prompt: "O lift de areia → ração é 1,25. Qual é o lift de ração → areia?",
    context: "Em 400 compras: 240 com ração, 100 com areia, 75 com os dois.",
    options: [
      "0,80, o inverso",
      "0,52",
      "Não dá para saber sem outra contagem",
      "1,25, o mesmo valor"
    ],
    answer: 3,
    explanation: "Lift = n × ambos / (contagem de A × contagem de B). Trocar A e B não muda a conta: 400 × 75 / (240 × 100) = 1,25. Pela confiança invertida: 31,25% / 25% = 1,25."
  },
  {
    prompt: "A regra vela → fósforo tem confiança de 72%, e fósforo está em 80% de todas as compras da loja. O que concluir?",
    options: [
      "É uma ótima regra, porque 72% é alto",
      "O lift é 0,90: o fósforo é menos comum nesse grupo que no geral",
      "O lift é 1,11: há associação positiva",
      "Os números são impossíveis, pois a confiança não pode ficar abaixo do suporte do consequente"
    ],
    answer: 1,
    explanation: "Lift = 0,72 / 0,80 = 0,90. A confiança parece alta, mas fica abaixo da proporção de fósforo entre todas as compras."
  }
];

export const EXERCISES = [
  {
    prompt: "O conjunto {arroz, ovos} não atingiu o suporte mínimo. O que se pode afirmar sobre {arroz, ovos, tomate}?",
    options: [
      "Também não atinge o mínimo",
      "Pode atingir se tomate for muito popular",
      "Tem exatamente o mesmo suporte",
      "Só contando para saber"
    ],
    answer: 0,
    explanation: "Toda compra com os três itens também contém arroz e ovos. O suporte do conjunto maior não passa do suporte do menor, por mais popular que seja o tomate."
  },
  {
    prompt: "Os pares frequentes são {A, B}, {A, C}, {A, D} e {B, C}. Quais trios sobrevivem à junção e à poda do Apriori?",
    options: [
      "{A, B, C}, {A, B, D} e {A, C, D}",
      "Os quatro trios possíveis",
      "Só {A, B, C}",
      "Nenhum"
    ],
    answer: 2,
    explanation: "A junção de pares com o mesmo primeiro item gera ABC, ABD e ACD. ABD cai porque {B, D} não é frequente, e ACD cai porque {C, D} não é. Resta ABC, que ainda precisa ser contado: passar pela poda não garante ser frequente."
  },
  {
    prompt: "Com 4 itens, quantas regras com antecedente e consequente não vazios e sem item em comum são possíveis?",
    options: ["15", "24", "81", "50"],
    answer: 3,
    explanation: "Pela fórmula 3^d − 2^(d+1) + 1: 81 − 32 + 1 = 50. O 15 é o número de conjuntos não vazios (2^4 − 1)."
  },
  {
    prompt: "No conjunto frequente {X, Y, Z}, a regra {X, Y} → Z não atingiu a confiança mínima. Qual regra certamente também não atinge?",
    options: [
      "{X, Z} → Y",
      "X → {Y, Z}",
      "{Y, Z} → X",
      "Z → {X, Y}"
    ],
    answer: 1,
    explanation: "{X} está contido em {X, Y}, então aparece em pelo menos tantas transações. As duas regras têm o mesmo numerador (a contagem de X, Y e Z juntos), e o denominador de X → {Y, Z} é maior ou igual."
  },
  {
    prompt: "Uma loja procura associações entre itens caros que saem em poucas compras. O que pode acontecer ao exigir um suporte mínimo alto?",
    options: [
      "As associações raras ganham lift maior",
      "Nada muda, porque quem decide é o lift",
      "Os conjuntos com esses itens são eliminados antes de gerar regras",
      "O Apriori passa a contar mais candidatos"
    ],
    answer: 2,
    explanation: "O suporte é o primeiro filtro. Um conjunto não frequente não vira regra, mesmo que a associação seja forte. É o problema do item raro."
  },
  {
    prompt: "A regra protetor labial → chocolate em pó tem lift 2,1 nas compras de um ano. Qual leitura é adequada?",
    options: [
      "Vender mais protetor labial aumentará a venda de chocolate em pó",
      "Os dois saem juntos mais que o esperado; um terceiro fator, como o frio, pode explicar, e é preciso investigar",
      "O lift acima de 1 prova que a relação vai se repetir",
      "A regra invertida terá lift menor"
    ],
    answer: 1,
    explanation: "A regra descreve coocorrência. A época do ano pode aumentar as duas vendas ao mesmo tempo. Para falar no efeito de uma ação, um caminho é testá-la num experimento controlado."
  },
  {
    prompt: "Por que a mineração de regras de associação costuma ser classificada como não supervisionada?",
    options: [
      "Porque não há uma coluna de resposta definida de antemão: em princípio, qualquer item pode aparecer em qualquer lado da regra",
      "Porque não usa nenhum parâmetro escolhido por pessoas",
      "Porque os resultados dispensam avaliação",
      "Porque só funciona com dados numéricos"
    ],
    answer: 0,
    explanation: "Não se informa um alvo a prever. Ainda assim, há decisões humanas (o que é uma transação, quais os limiares) e os resultados precisam ser avaliados."
  },
  {
    prompt: "Com a mesma base e o mesmo suporte mínimo, o que o FP-Growth faz de diferente em relação ao Apriori?",
    options: [
      "Usa outra definição de suporte",
      "Encontra apenas pares",
      "Comprime a base numa árvore de prefixos e busca os padrões sem gerar candidatos como o Apriori",
      "Devolve uma amostra aleatória dos conjuntos frequentes"
    ],
    answer: 2,
    explanation: "Os dois procuram exatamente os mesmos conjuntos frequentes. O que muda é a forma de encontrá-los."
  }
];
