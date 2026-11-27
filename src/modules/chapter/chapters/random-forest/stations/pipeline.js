// Estação: o fluxo com os passageiros do Titanic no scikit-learn e o accuracy_score.

import { accuracyScore } from "../../../../../engine/randomForest.js";
import { STAGE_CLASS, BAR_CLASS, BOX_CLASS, intro, chips, bindChips, pressChips, decimal } from "../ui.js";

export const PIPELINE_STEPS = [
  {
    id: "load", label: "1. Carregar",
    code: `import seaborn as sns
import matplotlib.pyplot as plt
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score
from sklearn.tree import plot_tree

passageiros = sns.load_dataset("titanic")  # baixa na 1ª vez`,
    text: "São 891 passageiros, só uma parte das pessoas a bordo. O alvo é survived (0 ou 1). Há pclass, sex, age, sibsp (irmãos e cônjuges), parch (pais e filhos), fare (tarifa), embarked (porto: C, Q ou S) e deck (convés da cabine). Algumas colunas são derivadas: class repete pclass em texto, adult_male e alone resumem outras, e alive repete o alvo. Usar alive como entrada seria vazamento."
  },
  {
    id: "prepare", label: "2. Preparar",
    code: `entradas = ["pclass", "female", "age", "fare"]
passageiros["female"] = passageiros["sex"].map({"male": 0, "female": 1})
dados = passageiros.dropna(subset=entradas)   # 891 -> 714

X = dados[entradas].to_numpy()
y = dados["survived"].to_numpy()`,
    text: "O sexo vira número, e saem as linhas sem algum dos quatro atributos: sobram 714. Descartar é a opção deste exemplo; ela muda o grupo estudado, porque quem não tem idade registrada some da análise."
  },
  {
    id: "split", label: "3. Dividir",
    code: `X_treino, X_teste, y_treino, y_teste = train_test_split(
    X, y, test_size=0.25, random_state=123
)   # 535 para treino, 179 para teste`,
    text: "O teste fica guardado até o fim. random_state faz a mesma divisão se repetir, o que permite comparar modelos nas mesmas linhas."
  },
  {
    id: "train", label: "4. Treinar",
    code: `clf = RandomForestClassifier(
    n_estimators=50, max_depth=10, random_state=42, n_jobs=-1
)
clf.fit(X_treino, y_treino)`,
    text: "São 50 árvores de até 10 níveis. Com 4 atributos, o padrão max_features=\"sqrt\" sorteia 2 em cada nó. Como há limite de profundidade, as árvores não crescem necessariamente até o fim."
  },
  {
    id: "score", label: "5. Medir",
    code: `previsto_treino = clf.predict(X_treino)
previsto_teste = clf.predict(X_teste)

print(f"Treino: {accuracy_score(y_treino, previsto_treino):.3f}")
print(f"Teste:  {accuracy_score(y_teste, previsto_teste):.3f}")`,
    text: "Compare as duas linhas. Uma distância grande indica que parte do que foi aprendido não se repete fora do treino. Para comparar algoritmos, use a mesma divisão e, de preferência, validação cruzada."
  },
  {
    id: "plot", label: "6. Ver uma árvore",
    code: `plt.figure(figsize=(14, 7))
plot_tree(
    clf.estimators_[0], feature_names=entradas,
    class_names=["não sobreviveu", "sobreviveu"],
    filled=True, max_depth=2, fontsize=9,
)
plt.show()`,
    text: "A floresta não é uma árvore só: estimators_ é a lista das árvores treinadas. As colunas seguem a ordem de entrada: X[0] pclass, X[1] female, X[2] age, X[3] fare. Uma árvore desenhada é um membro do grupo, não um resumo da floresta."
  }
];

export const SCORE_EXAMPLES = {
  binary: { label: "2 classes", classes: 2, truth: [1, 0, 0, 1, 1, 0, 0, 1], start: [1, 0, 1, 1, 0, 0, 0, 1] },
  multi: { label: "3 classes", classes: 3, truth: [0, 2, 1, 1, 2, 0, 2, 1], start: [0, 2, 2, 1, 2, 0, 1, 1] }
};

export function pipelineStation() {
  return {
    id: "demo-rf-titanic",
    title: "Do notebook ao código: Titanic",
    intro: intro("Siga o fluxo completo no scikit-learn, passo a passo (o código não roda nesta página). Ao lado, troque previsões de exemplo para ver como o <code>accuracy_score</code> conta os acertos."),
    stage: `
      <div id="rf-pipeline-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chips("rf-pipeline-step", "Passo", PIPELINE_STEPS.map(s => [s.id, s.label]))}
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col fit-scroll lg:col-span-7 space-y-2">
            <pre class="chapter-code"><code id="rf-pipeline-code"></code></pre>
            <p id="rf-pipeline-text" class="text-sm text-slate-600 dark:text-slate-300" aria-live="polite"></p>
          </div>
          <div class="fit-col fit-scroll lg:col-span-5 space-y-2">
            <p class="text-xs font-semibold text-slate-700 dark:text-slate-200">accuracy_score(y_true, y_pred)</p>
            <div class="text-xs">${chips("rf-pipeline-example", "Rótulos de exemplo", Object.entries(SCORE_EXAMPLES).map(([id, e]) => [id, e.label]))}</div>
            <div id="rf-pipeline-vectors" class="space-y-2 ${BOX_CLASS} p-2"></div>
            <p id="rf-pipeline-score" class="text-sm font-mono text-slate-900 dark:text-white" aria-live="polite"></p>
            <p class="text-xs text-slate-500">Com 2 ou 3 classes, os dois vetores têm uma dimensão: um rótulo por linha. Clique numa previsão para trocá-la.</p>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let step = PIPELINE_STEPS[0].id;
      let exampleId = "binary";
      const predictions = Object.fromEntries(Object.entries(SCORE_EXAMPLES).map(([id, e]) => [id, [...e.start]]));

      function render() {
        const current = PIPELINE_STEPS.find(s => s.id === step) || PIPELINE_STEPS[0];
        const example = SCORE_EXAMPLES[exampleId];
        const predicted = predictions[exampleId];
        pressChips(root, "rf-pipeline-step", step);
        pressChips(root, "rf-pipeline-example", exampleId);
        $("#rf-pipeline-code").textContent = current.code;
        $("#rf-pipeline-text").textContent = current.text;
        const cell = "w-8 h-8 rounded-md text-center font-mono text-sm";
        $("#rf-pipeline-vectors").innerHTML = `
          <div class="flex items-center gap-1"><span class="w-14 text-xs text-slate-500">y_true</span>${example.truth.map(y => `<span class="${cell} leading-8 bg-slate-100 dark:bg-slate-800">${y}</span>`).join("")}</div>
          <div class="flex items-center gap-1"><span class="w-14 text-xs text-slate-500">y_pred</span>${predicted.map((y, i) => `<button type="button" data-rf-pipeline-pred="${i}" class="${cell} cm-cell ${y === example.truth[i] ? "is-hit" : "is-miss"}" style="padding:0" aria-label="Previsão ${i + 1}: ${y}">${y}</button>`).join("")}</div>
          <div class="flex items-center gap-1"><span class="w-14 text-xs text-slate-500">acertou</span>${predicted.map((y, i) => `<span class="w-8 text-center text-xs">${y === example.truth[i] ? "sim" : "não"}</span>`).join("")}</div>
        `;
        root.querySelectorAll("[data-rf-pipeline-pred]").forEach(button => {
          button.addEventListener("click", () => {
            const i = Number(button.getAttribute("data-rf-pipeline-pred"));
            predicted[i] = (predicted[i] + 1) % example.classes;
            render();
          });
        });
        const hits = predicted.filter((y, i) => y === example.truth[i]).length;
        $("#rf-pipeline-score").textContent = `${hits} acertos / ${example.truth.length} = ${decimal(accuracyScore(example.truth, predicted), 3)}`;
      }

      bindChips(root, "rf-pipeline-step", value => { step = value; render(); });
      bindChips(root, "rf-pipeline-example", value => { exampleId = value; render(); });
      return render;
    }
  };
}
