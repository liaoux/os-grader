(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OSGrader = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const PROJECT_MAX = { sysdash: 17, opsh: 18, ocsh: 19, esinos: 20 };
  const PROJECT_LABEL = {
    sysdash: 'sysdash — Tableau de bord système',
    opsh: 'opsh — Mini-shell (Python)',
    ocsh: 'ocsh — Mini-shell (C)',
    esinos: 'esinos — Noyau simulé',
  };

  function ts(v) {
    return String(v == null ? '' : v).trim();
  }

  function norm(v) {
    return ts(v)
      .replace(/\u00a0/g, ' ')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  function foldName(v) {
    return norm(v).split(' ').filter(Boolean).sort().join(' ');
  }

  function hasLetter(v) {
    return /[a-z]/i.test(String(v == null ? '' : v));
  }

  function projectKey(project) {
    const p = norm(project);
    if (p.includes('esinos')) return 'esinos';
    if (p.includes('ocsh')) return 'ocsh';
    if (p.includes('opsh')) return 'opsh';
    if (p.includes('sysdash')) return 'sysdash';
    return '';
  }

  function projectMax(project) {
    const k = projectKey(project);
    return k ? PROJECT_MAX[k] : 20;
  }

  function cleanHeader(h) {
    return norm(h).replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function buildColumnMap(headerRow) {
    const map = { section: -1, tp: -1, nickname: -1, project: -1, students: {} };
    (headerRow || []).forEach(function (raw, idx) {
      const h = cleanHeader(raw);
      if (!h) return;
      if (map.section < 0 && h === 'section') { map.section = idx; return; }
      if (map.tp < 0 && /^(groupe? tp|group tp|tp|groupe de tp|lab group)$/.test(h)) { map.tp = idx; return; }
      if (map.nickname < 0 && h.includes('nickname')) { map.nickname = idx; return; }
      if (map.project < 0 && /^(project|projet)$/.test(h)) { map.project = idx; return; }
      const m = h.match(/^(etudiant|student)\s*(\d+)\s*(.*)$/);
      if (m) {
        const num = parseInt(m[2], 10);
        const rest = m[3] || '';
        const slot = map.students[num] || (map.students[num] = { name: -1, id: -1 });
        if (/(code|identifiant|\bid\b)/.test(rest)) {
          if (slot.id < 0) slot.id = idx;
        } else if (/(nom|name)/.test(rest)) {
          if (slot.name < 0) slot.name = idx;
        } else if (slot.name < 0) {
          slot.name = idx;
        } else if (slot.id < 0) {
          slot.id = idx;
        }
        return;
      }
    });
    return map;
  }

  function findHeader(rows) {
    let best = { idx: 0, map: buildColumnMap(rows[0] || []) };
    for (let i = 0; i < Math.min(rows.length, 12); i++) {
      const map = buildColumnMap(rows[i] || []);
      const slots = Object.keys(map.students).length;
      if (map.nickname >= 0 && map.project >= 0 && slots > 0) return { idx: i, map: map };
      if (map.nickname >= 0 && slots > 0 && best.map.nickname < 0) best = { idx: i, map: map };
    }
    return best;
  }

  function compareGroups(a, b) {
    const sa = parseFloat(a.section), sb = parseFloat(b.section);
    if (!isNaN(sa) && !isNaN(sb) && sa !== sb) return sa - sb;
    if (!isNaN(sa) && isNaN(sb)) return -1;
    if (isNaN(sa) && !isNaN(sb)) return 1;
    const bySec = String(a.section).localeCompare(String(b.section));
    if (bySec) return bySec;
    const byTp = String(a.tp).localeCompare(String(b.tp));
    if (byTp) return byTp;
    return String(a.nickname).localeCompare(String(b.nickname));
  }

  function parseRows(rows) {
    rows = Array.isArray(rows) ? rows : [];
    const warnings = [];
    const header = findHeader(rows);
    const map = header.map;
    const dataRows = rows.slice(header.idx + 1);
    const groupMap = new Map();

    dataRows.forEach(function (row, rIdx) {
      row = row || [];
      function cell(idx) { return idx >= 0 ? ts(row[idx]) : ''; }

      const section = cell(map.section) || '—';
      const tp = cell(map.tp) || '—';
      const nick = cell(map.nickname);
      const project = cell(map.project);
      const key = section + '||' + tp + '||' + norm(nick);

      const hasStudents = Object.keys(map.students).some(function (num) {
        const slot = map.students[num];
        return hasLetter(cell(slot.name));
      });
      if (!hasStudents && !nick) return;

      let g = groupMap.get(key);
      if (!g) {
        g = {
          key: key,
          section: section,
          tp: tp,
          nickname: nick || ('Groupe ' + (groupMap.size + 1)),
          project: project,
          students: [],
          _names: new Set(),
          _rows: 0,
          _placeholders: 0,
          _badIds: 0,
          _conflict: false,
        };
        groupMap.set(key, g);
      } else if (project && g.project && norm(project) !== norm(g.project)) {
        g._conflict = true;
      }
      if (!g.project && project) g.project = project;
      g._rows++;

      Object.keys(map.students).forEach(function (num) {
        const slot = map.students[num];
        const name = cell(slot.name);
        const id = cell(slot.id);
        if (!name) return;
        if (!hasLetter(name)) { g._placeholders++; return; }
        if (id && hasLetter(id)) g._badIds++;
        const f = foldName(name);
        if (g._names.has(f)) {
          const ex = g.students.find(function (s) { return foldName(s.name) === f; });
          if (ex && !ex.id && id) ex.id = id;
          return;
        }
        g._names.add(f);
        g.students.push({ name: name.replace(/\s+/g, ' ').trim(), id: id });
      });
    });

    const groups = [];
    groupMap.forEach(function (g) {
      if (!g.students.length) return;
      if (g._rows > 1) {
        warnings.push('Fusionné ' + g._rows + ' soumissions pour « ' + g.nickname + ' » (' + g.section + '-' + g.tp + ').');
      }
      if (g._placeholders) {
        warnings.push('Ignoré ' + g._placeholders + ' entrée(s) étudiante(s) vide(s)/factice(s) dans « ' + g.nickname + ' » (' + g.section + '-' + g.tp + ').');
      }
      if (g._badIds) {
        warnings.push('« ' + g.nickname + ' » (' + g.section + '-' + g.tp + ') : ' + g._badIds + ' code(s) étudiant non numérique(s) — vérifier la feuille.');
      }
      if (g._conflict) {
        warnings.push('« ' + g.nickname + ' » (' + g.section + '-' + g.tp + ') : projets différents entre soumissions fusionnées.');
      }
      if (g.students.length > 4) {
        warnings.push('« ' + g.nickname + ' » (' + g.section + '-' + g.tp + ') : ' + g.students.length + ' étudiants (max 4).');
      }
      if (g.students.length < 3) {
        warnings.push('« ' + g.nickname + ' » (' + g.section + '-' + g.tp + ') : seulement ' + g.students.length + ' étudiant(s) (min 3).');
      }
      delete g._names;
      delete g._rows;
      delete g._placeholders;
      delete g._badIds;
      delete g._conflict;
      groups.push(g);
    });

    groups.sort(compareGroups);
    return { groups: groups, warnings: warnings };
  }

  function mergeGroups(existing, incoming) {
    const warnings = [];
    const map = new Map();
    (existing || []).forEach(function (g) { map.set(g.key, g); });
    let added = 0, updated = 0, studentsAdded = 0;

    (incoming || []).forEach(function (inc) {
      const g = map.get(inc.key);
      if (!g) {
        map.set(inc.key, inc);
        added++;
        studentsAdded += inc.students.length;
        return;
      }
      updated++;
      if (!g.project && inc.project) g.project = inc.project;
      if (g.project && inc.project && norm(g.project) !== norm(inc.project)) {
        warnings.push('« ' + g.nickname + ' » (' + g.section + '-' + g.tp + ') : projets différents (' + g.project + ' / ' + inc.project + ').');
      }
      const names = new Set(g.students.map(function (s) { return foldName(s.name); }));
      inc.students.forEach(function (s) {
        const f = foldName(s.name);
        if (names.has(f)) {
          const ex = g.students.find(function (x) { return foldName(x.name) === f; });
          if (ex && !ex.id && s.id) ex.id = s.id;
          return;
        }
        names.add(f);
        g.students.push({ name: s.name, id: s.id });
        studentsAdded++;
      });
    });

    const groups = Array.from(map.values()).sort(compareGroups);
    return { groups: groups, warnings: warnings, stats: { added: added, updated: updated, studentsAdded: studentsAdded } };
  }

  function finalMark(base, adjust, max) {
    if (base === undefined || base === null || base === '') return '';
    const b = Number(base);
    if (isNaN(b)) return '';
    let a = 0;
    if (adjust !== undefined && adjust !== null && adjust !== '') {
      const n = Number(adjust);
      if (!isNaN(n)) a = n;
    }
    return Math.min(Math.max(b + a, 0), max);
  }

  return {
    PROJECT_MAX: PROJECT_MAX,
    PROJECT_LABEL: PROJECT_LABEL,
    ts: ts,
    norm: norm,
    foldName: foldName,
    hasLetter: hasLetter,
    projectKey: projectKey,
    projectMax: projectMax,
    buildColumnMap: buildColumnMap,
    parseRows: parseRows,
    mergeGroups: mergeGroups,
    finalMark: finalMark,
  };
});
