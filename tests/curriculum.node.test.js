import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import {
  CURRICULUM_AXES,
  EXPERIMENTAL_AXES,
  ENABLED_AXES,
  isRouteEnabled,
  ALL_AXES,
  getAxisById,
  getChapterById,
  getAdjacentChapters,
  getAxisForRoute
} from '../src/data/curriculum.js';
import { LAB_REGISTRY, getLabById } from '../src/labs/registry.js';

describe('Currículo Canônico (curriculum.js)', () => {
  test('deve conter exatamente os 10 Eixos Canônicos', () => {
    assert.equal(CURRICULUM_AXES.length, 10);
    CURRICULUM_AXES.forEach((axis, idx) => {
      assert.equal(axis.number, idx + 1);
      assert.ok(axis.title.length > 5);
      assert.ok(Array.isArray(axis.chapters));
      assert.ok(axis.chapters.length >= 3);
    });
  });

  test('deve recuperar eixos por id ou número', () => {
    const axis1 = getAxisById('axis-1');
    assert.ok(axis1);
    assert.equal(axis1.number, 1);
    assert.equal(axis1.slug, 'fundamentos');

    const axis6 = getAxisById('6');
    assert.ok(axis6);
    assert.equal(axis6.title, 'Aprendizado de Máquina (Machine Learning)');
  });

  test('deve conter o Capítulo Piloto Benchmark com laboratório associado', () => {
    const found = getChapterById('axis-1-cap-3-clt');
    assert.ok(found);
    assert.equal(found.chapter.status, 'pilot');
    assert.equal(found.chapter.hasLab, true);
    assert.equal(found.chapter.labId, 'clt-lab');
  });

  test('deve conter o Capítulo 1.1 Canônico de Álgebra Linear com laboratório associado', () => {
    const found = getChapterById('axis-1-cap-1-linear-algebra');
    assert.ok(found);
    assert.equal(found.chapter.status, 'complete');
    assert.equal(found.chapter.hasLab, true);
    assert.equal(found.chapter.labId, 'linear-algebra-lab');
  });

  test('deve conter o Capítulo 1.2 Canônico de Cálculo e Otimização com laboratório associado', () => {
    const found = getChapterById('axis-1-cap-2-calculus-opt');
    assert.ok(found);
    assert.equal(found.chapter.status, 'complete');
    assert.equal(found.chapter.hasLab, true);
    assert.equal(found.chapter.labId, 'gradient-descent-lab');
  });

  test('deve conter o Capítulo 7.1 Canônico de Redes Neurais com laboratório associado', () => {
    const found = getChapterById('axis-7-cap-1-neural-networks');
    assert.ok(found);
    assert.equal(found.chapter.status, 'complete');
    assert.equal(found.chapter.hasLab, true);
    assert.equal(found.chapter.labId, 'neural-network-lab');
  });
});

describe('Registro Central de Laboratórios (registry.js)', () => {
  test('deve conter laboratórios com renderizador e metadados válidos', () => {
    assert.ok(LAB_REGISTRY.length >= 8);
    LAB_REGISTRY.forEach(lab => {
      assert.ok(lab.id);
      assert.ok(lab.name);
      assert.ok(lab.axisId);
      assert.ok(lab.chapterId);
      assert.equal(typeof lab.render, 'function');
    });
  });

  test('deve recuperar o laboratório clt-lab', () => {
    const clt = getLabById('clt-lab');
    assert.ok(clt);
    assert.equal(clt.id, 'clt-lab');
    assert.equal(clt.axisId, 'axis-1');
  });

  test('deve recuperar o laboratório linear-algebra-lab', () => {
    const laLab = getLabById('linear-algebra-lab');
    assert.ok(laLab);
    assert.equal(laLab.id, 'linear-algebra-lab');
    assert.equal(laLab.axisId, 'axis-1');
  });

  test('deve recuperar o laboratório gradient-descent-lab', () => {
    const gdLab = getLabById('gradient-descent-lab');
    assert.ok(gdLab);
    assert.equal(gdLab.id, 'gradient-descent-lab');
    assert.equal(gdLab.axisId, 'axis-1');
  });

  test('deve recuperar o laboratório neural-network-lab', () => {
    const nnLab = getLabById('neural-network-lab');
    assert.ok(nnLab);
    assert.equal(nnLab.id, 'neural-network-lab');
    assert.equal(nnLab.axisId, 'axis-7');
  });

  test('deve liberar apenas o módulo de Mineração de Dados', () => {
    assert.deepEqual(ENABLED_AXES.map(a => a.id), ['exp-data-mining']);
    assert.ok(isRouteEnabled('overview'));
    assert.ok(isRouteEnabled('axis/exp-data-mining'));
    assert.ok(isRouteEnabled('chapter/exp-dm-decision-trees'));
    for (const route of ['axis/axis-1', 'chapter/axis-7-cap-1-neural-networks', 'chapter/inexistente', 'labs', 'labs/apriori-lab', 'mylab', 'quizzes', 'tracking', 'kdd']) {
      assert.equal(isRouteEnabled(route), false, route);
    }
  });

  test('deve conter o Eixo Experimental de Mineração de Dados com os oito capítulos na ordem do curso', () => {
    assert.ok(EXPERIMENTAL_AXES.length >= 1);
    assert.equal(ALL_AXES.length, EXPERIMENTAL_AXES.length + CURRICULUM_AXES.length);

    const expAxis = getAxisById('exp-data-mining');
    assert.ok(expAxis);
    assert.equal(expAxis.isExperimental, true);
    assert.deepEqual(expAxis.chapters.map(c => c.number), [1, 2, 3, 4, 5, 6, 7, 8]);
    assert.deepEqual(expAxis.chapters.map(c => c.id.replace('exp-dm-', '')),
      ['intro', 'kdd', 'decision-trees', 'random-forest', 'knn', 'evaluation', 'association-rules', 'clustering']);

    const dtChap = getChapterById('exp-dm-decision-trees');
    assert.ok(dtChap);
    assert.equal(dtChap.chapter.status, 'experimental');
    assert.equal(dtChap.chapter.labId, 'decision-tree-lab');

    const dtLab = getLabById('decision-tree-lab');
    assert.ok(dtLab);
    assert.equal(dtLab.axisId, 'exp-data-mining');

    const adj = getAdjacentChapters('exp-dm-decision-trees');
    assert.equal(adj.prev.id, 'exp-dm-kdd');
    assert.equal(adj.next.id, 'exp-dm-random-forest');
    assert.equal(getAdjacentChapters('exp-dm-intro').prev, null);

    const resolvedAxis = getAxisForRoute('chapter/exp-dm-decision-trees');
    assert.ok(resolvedAxis);
    assert.equal(resolvedAxis.id, 'exp-data-mining');
    assert.equal(getAxisForRoute('overview'), null);
  });
});
