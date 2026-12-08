import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const G = require('../lib.js');

const FR_HEADER = [
  'ID', 'Project', 'Section', 'Groupe TP',
  'Etudiant 1: Nom et Prenom', "Etudiant 1: Code d'etudiant",
  'Etudiant 2: Nom et Prenom', "Etudiant 2: Code d'etudiant",
  'Etudiant 3: Nom et Prenom', "Etudiant 3: Code d'etudiant",
  'Etudiant 4: Nom et Prenom', "Etudiant 4: Code d'etudiant",
  'Nickname de votre groupe (utilisé lors de la soumission de code)',
];

function groupNamed(res, nick) {
  return res.groups.find((g) => G.norm(g.nickname) === G.norm(nick));
}

test('projectKey / projectMax map the four OS projects', () => {
  assert.equal(G.projectKey('ocsh\u00a0— Mini-shell (en C)'), 'ocsh');
  assert.equal(G.projectKey('opsh — Mini-shell (en Python)'), 'opsh');
  assert.equal(G.projectKey('sysdash — Tableau de bord système'), 'sysdash');
  assert.equal(G.projectKey('esinos — Mini-noyau simulé'), 'esinos');
  assert.equal(G.projectMax('sysdash — Tableau de bord système'), 17);
  assert.equal(G.projectMax('opsh — Mini-shell (en Python)'), 18);
  assert.equal(G.projectMax('ocsh — Mini-shell (en C)'), 19);
  assert.equal(G.projectMax('esinos — Mini-noyau simulé'), 20);
  assert.equal(G.projectMax('unknown'), 20);
});

test('French headers parse and re-submitted names are deduped order-insensitively', () => {
  const rows = [
    FR_HEADER,
    ['1', 'ocsh\u00a0— Mini-shell (en C)', '1', 'C', 'Zineb Jaziri', '1', 'Amina Kabha', '2', 'Foo Bar', '3', '', '', 'Pipshell'],
    ['2', 'ocsh\u00a0— Mini-shell (en C)', '1', 'C', 'amina kabha', '2', 'zineb jaziri', '1', 'bar foo', '3', '', '', 'pipshell'],
  ];
  const res = G.parseRows(rows);
  const g = groupNamed(res, 'Pipshell');
  assert.ok(g);
  assert.equal(g.section, '1');
  assert.equal(g.tp, 'C');
  assert.equal(g.students.length, 3, 'reordered/case-changed names must not duplicate');
  assert.equal(res.groups.length, 1);
  assert.ok(res.warnings.some((w) => w.includes('Fusionné')), 'duplicate submission warning');
});

test('same nickname in two TP groups stays separate', () => {
  const rows = [
    FR_HEADER,
    ['3', 'esinos\u00a0— Mini-noyau simulé', '1', 'F', 'A One', '10', 'B Two', '11', 'C Three', '12', '', '', 'KernelX'],
    ['4', 'esinos\u00a0— Mini-noyau simulé', '1', 'D', 'D Four', '13', 'E Five', '14', 'F Six', '15', '', '', 'KernelX'],
  ];
  const res = G.parseRows(rows);
  assert.equal(res.groups.length, 2);
});

test('placeholder students are dropped and warned', () => {
  const rows = [
    FR_HEADER,
    ['5', 'sysdash\u00a0— Tableau de bord système', '2', 'A', 'Real Name', '20', '0', '0', '.', '.', '', '', 'Groupe 9'],
  ];
  const res = G.parseRows(rows);
  const g = groupNamed(res, 'Groupe 9');
  assert.ok(g);
  assert.equal(g.students.length, 1);
  assert.ok(res.warnings.some((w) => w.includes('factice')), 'placeholder warning');
});

test('nickname case variants in same TP merge', () => {
  const rows = [
    FR_HEADER,
    ['6', 'sysdash', '1', 'B', 'A A', '1', 'B B', '2', 'C C', '3', '', '', 'project.fjs'],
    ['7', 'sysdash', '1', 'B', 'A A', '1', 'B B', '2', 'C C', '3', '', '', 'Project.fjs'],
  ];
  const res = G.parseRows(rows);
  assert.equal(res.groups.length, 1);
  assert.equal(res.groups[0].students.length, 3);
});

test('English headers work too', () => {
  const rows = [
    ['Lab Group', 'Nickname', 'Project', 'Student 1 Name', 'Student 1 ID', 'Student 2 Name', 'Student 2 ID', 'Student 3 Name', 'Student 3 ID'],
    ['1-A', 'Team', 'opsh', 'Alice A', '100', 'Bob B', '101', 'Cara C', '102'],
  ];
  const res = G.parseRows(rows);
  assert.equal(res.groups.length, 1);
  assert.equal(res.groups[0].nickname, 'Team');
  assert.equal(res.groups[0].students.length, 3);
});

test('groups with fewer than 3 students raise a warning but are kept', () => {
  const rows = [
    FR_HEADER,
    ['8', 'sysdash', '1', 'E', 'Solo One', '1', 'Solo Two', '2', '', '', '', '', 'Duo'],
  ];
  const res = G.parseRows(rows);
  assert.equal(groupNamed(res, 'Duo').students.length, 2);
  assert.ok(res.warnings.some((w) => w.includes('seulement 2')));
});

test('mergeGroups adds new groups and enriches existing ones without duplicates', () => {
  const base = G.parseRows([
    FR_HEADER,
    ['1', 'ocsh\u00a0— Mini-shell (en C)', '1', 'C', 'Alice A', '100', 'Bob B', '101', 'Cara C', '102', '', '', 'Pipshell'],
  ]).groups;
  const incoming = G.parseRows([
    FR_HEADER,
    ['2', 'ocsh\u00a0— Mini-shell (en C)', '1', 'C', 'alice a', '100', 'Bob B', '101', 'Cara C', '102', 'Dan D', '103', 'pipshell'],
    ['3', 'sysdash', '2', 'A', 'Eve E', '200', 'Frank F', '201', 'Gina G', '202', '', '', 'Nova'],
  ]).groups;

  const merged = G.mergeGroups(base, incoming);
  assert.equal(merged.groups.length, 2, 'pipshell merged, Nova added');
  const pip = merged.groups.find((g) => G.norm(g.nickname) === 'pipshell');
  assert.equal(pip.students.length, 4, 'new student appended');
  assert.equal(merged.stats.added, 1);
  assert.equal(merged.stats.updated, 1);
  assert.equal(merged.stats.studentsAdded, 4, '3 from Nova + 1 appended to Pipshell');
  assert.ok(merged.groups.some((g) => G.norm(g.nickname) === 'nova'));
});

test('finalMark applies group adjustment and clamps', () => {
  assert.equal(G.finalMark(14, 2, 19), 16);
  assert.equal(G.finalMark(18, 2, 19), 19);
  assert.equal(G.finalMark(1, -2, 19), 0);
  assert.equal(G.finalMark(14, '', 19), 14);
  assert.equal(G.finalMark('', 2, 19), '');
  assert.equal(G.finalMark(14, undefined, 17), 14);
});
