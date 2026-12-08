// ── Constants ─────────────────────────────────────────────
const LS_GROUPS  = 'osgrader_groups_v6';
const LS_GRADES  = 'osgrader_grades_v6';
const LS_TIMERS  = 'osgrader_timers_v6';
const LS_REVIEWS = 'osgrader_reviews_v6';
const LS_WARN    = 'osgrader_warn_v6';
const LS_NAV     = 'osgrader_nav_v6';

const TIMER_DEFAULT = 15 * 60;

// ── State ─────────────────────────────────────────────────
let groups   = [];
let grades   = {};
let timers   = {};
let reviews  = {};
let warnings = [];
let curSection = '';
let curTp      = '';
let curKey     = '';
let step       = 1;
let mode       = 'defense';

let timerId = null;
let timerRemaining = TIMER_DEFAULT;
let timerRunning = false;

// ── Suggested questions & checks ──────────────────────────
const PREP = {
  sysdash: {
    check: [
      'Menu en boucle + --help ; lit le système réel (/proc), rafraîchit et trie.',
      'Analyse de logs : top IP, 404, échecs d’authentification (grep/sed/awk).',
      'Audit permissions : /etc/passwd, SUID/SGID, calcul octal, umask.',
      'Robustesse : trap, codes de retour, sortie propre.'
    ],
    code: [
      { q: 'Montre la boucle qui lit /proc. Comment obtiens-tu CPU, mémoire et load average ?', hint: '/proc/stat (delta entre 2 échantillons), /proc/meminfo (MemTotal/MemAvailable), /proc/loadavg ; extraction awk.' },
      { q: 'Comment rafraîchis-tu l’affichage et tries-tu les processus ?', hint: 'clear/sleep ou watch ; ps + awk ; sort -k ; trap pour restaurer le terminal.' },
      { q: 'Montre l’analyse des logs : comment sors-tu le top IP, les 404 et les échecs d’auth ?', hint: "awk '{print $1}' | sort | uniq -c | sort -rn ; grep ' 404 ' ; /var/log/auth.log ; regex." },
      { q: 'Où utilises-tu trap et pourquoi ?', hint: 'EXIT/INT/TERM ; supprimer les fichiers temporaires, restaurer le terminal, tuer les fils.' },
      { q: 'Comment calcules-tu les permissions octales et détectes-tu SUID/SGID ?', hint: 'stat -c %a ; conversion rwx→octal ; find / -perm -4000 ; umask.' }
    ],
    concept: [
      { q: '/proc : qu’est-ce que c’est ?', hint: 'Pseudo-FS en mémoire, interface noyau, fichiers virtuels, jamais sur disque.' },
      { q: 'Quels sont les états d’un processus Linux ?', hint: 'R runnable, S sleeping, D uninterruptible, Z zombie, T stopped ; orphelin reparenté.' },
      { q: 'Que mesure le load average ?', hint: 'Moyenne exponentielle des tâches runnable + uninterruptible sur 1/5/15 min ; ce n’est pas un % CPU.' },
      { q: 'RAM vs swap ?', hint: 'Swap = espace d’échange sur disque ; pression mémoire ; swapping/thrashing ; lenteur.' },
      { q: 'Pipes et redirections comme IPC.', hint: 'Descripteurs 0/1/2 ; buffer noyau ; pipeline ; sous-shell ; fichiers.' },
      { q: 'BRE vs ERE ?', hint: 'grep vs grep -E/egrep ; ?, +, |, () ; échappement ; POSIX.' },
      { q: 'UID/GID, umask, SUID/SGID ?', hint: 'Identités ; masque de création ; bits 4000/2000 ; élévation de privilèges.' }
    ],
    markers: ''
  },
  opsh: {
    check: [
      'Prompt opsh> ; osinfo affiche exactement « Systèmes d’Exploitation — UIR/ESIN » ; quit/go.',
      'Builtins et alias ; redirections > >> < ; pipe -> (et pas |).',
      'Arrière-plan &, signaux ; variables/expansion ; historique.',
      'Boucle read → parse → fork → exec → wait.'
    ],
    code: [
      { q: 'Montre la boucle REPL : lecture, découpage par ->, exécution et attente.', hint: 'input du prompt ; split sur -> ; os.fork/subprocess ; wait ; code de retour.' },
      { q: 'Où et comment gères-tu les redirections > >> < ?', hint: 'open + os.dup2 ; sauvegarde des fd ; flags O_WRONLY/O_CREAT/O_APPEND.' },
      { q: 'Comment câbles-tu un pipe -> entre deux commandes ?', hint: 'os.pipe() ; fork ; dup2 écriture/lecture ; close des extrémités inutiles.' },
      { q: 'Comment fonctionnent l’arrière-plan & et la récupération des fils (SIGCHLD) ?', hint: 'fork sans wait ; waitpid(WNOHANG) ; éviter les zombies ; SIGINT.' },
      { q: 'Comment ton tokenizer distingue-t-il -> de > >> < ?', hint: 'lexer, plus longue correspondance -> ; états ; guillemets.' },
      { q: 'Comment implémentes-tu $VAR, ${VAR}, export, $?, $! ?', hint: 'table d’environnement ; expansion avant exécution ; export vers env ; statut du dernier plan.' }
    ],
    concept: [
      { q: 'Programme vs processus.', hint: 'Fichier exécutable vs instance en mémoire (PID, état, ressources) ; fork duplique.' },
      { q: 'fork/exec/wait : pourquoi les séparer ?', hint: 'fork crée, exec remplace l’image, wait synchronise ; exec sans fork tuerait le shell.' },
      { q: 'Pourquoi go/cd doit-il être un builtin ?', hint: 'chdir affecte le processus shell ; un fils ne peut pas changer le cwd du parent.' },
      { q: 'Zombie / orphelin.', hint: 'Fils terminé non récolté (zombie) ; parent mort → reparenté à PID 1 ; wait.' },
      { q: 'Pipe comme IPC.', hint: 'Buffer noyau, deux fd, close, SIGPIPE, synchronisation.' },
      { q: 'Signaux.', hint: 'Asynchrones ; handlers ; SIGINT (Ctrl-C), SIGCHLD (fin de fils) ; masquage.' },
      { q: 'Variables d’environnement vs locales.', hint: 'export ; héritage par fork/exec ; PATH ; scope.' },
      { q: 'Mode utilisateur vs noyau.', hint: 'Syscalls ; fork/exec sont des appels système ; protection.' }
    ],
    markers: 'Anti-plagiat : osinfo exact, quit/go, pipe ->.'
  },
  ocsh: {
    check: [
      'Prompt ocsh> ; osinfo affiche exactement « Systèmes d’Exploitation — UIR/ESIN » ; quit/go.',
      'Builtins et alias ; redirections > >> < ; pipe -> (et pas |).',
      'Arrière-plan &, signaux ; variables/expansion ; historique.',
      'Boucle read → parse → fork → execvp → wait.'
    ],
    code: [
      { q: 'Montre la boucle REPL : lecture, découpage par ->, fork, execvp, wait.', hint: 'fgets/readline ; parse ; fork ; execvp ; waitpid ; code de retour.' },
      { q: 'Où appelles-tu dup2 et comment gères-tu les redirections > >> < ?', hint: 'Après fork, avant exec ; open ; dup2(fd, 0/1/2) ; close.' },
      { q: 'Comment câbles-tu le pipe avec pipe() / fork() ?', hint: 'pipe(fds) ; deux forks ; dup2 ; close des deux côtés ; wait.' },
      { q: 'Comment installes-tu les gestionnaires de signaux ?', hint: 'sigaction/signal ; SIGINT, SIGCHLD ; waitpid ; réentrance.' },
      { q: 'Comment ton tokenizer distingue-t-il -> de > >> < ?', hint: 'Parcours/strstr, plus longue correspondance ; buffers ; guillemets.' },
      { q: 'Comment implémentes-tu $VAR, ${VAR}, export, $?, $! ?', hint: 'environ ; expansion ; setenv ; statut du dernier plan.' }
    ],
    concept: [
      { q: 'Programme vs processus.', hint: 'Fichier exécutable vs instance en mémoire (PID, état, ressources) ; fork duplique.' },
      { q: 'fork/exec/wait : pourquoi les séparer ?', hint: 'fork crée, exec remplace l’image, wait synchronise ; exec sans fork tuerait le shell.' },
      { q: 'Pourquoi exec remplace-t-il l’image du processus ?', hint: 'Nouveau code/données dans le même PID ; pas de nouveau processus ; retour seulement en cas d’erreur.' },
      { q: 'Pourquoi go/cd doit-il être un builtin ?', hint: 'chdir affecte le processus shell ; un fils ne peut pas changer le cwd du parent.' },
      { q: 'Zombie / orphelin.', hint: 'Fils terminé non récolté (zombie) ; parent mort → reparenté à PID 1 ; wait.' },
      { q: 'Pipe comme IPC et frontière user/kernel.', hint: 'Buffer noyau, fd, close, SIGPIPE ; fork/exec/pipe = syscalls.' },
      { q: 'Signaux.', hint: 'Asynchrones ; handlers ; SIGINT (Ctrl-C), SIGCHLD ; masquage.' },
      { q: 'Variables d’environnement vs locales.', hint: 'export ; héritage par fork/exec ; PATH ; scope.' }
    ],
    markers: 'Anti-plagiat : osinfo exact, quit/go, pipe ->.'
  },
  esinos: {
    check: [
      'Ordonnanceur FCFS/SJF/RR/Priority : Gantt, temps d’attente et de séjour moyens.',
      'Mémoire : pagination, traduction logique→physique, FIFO/LRU/Optimal, TLB/EAT.',
      'Bonus : mini FS à inodes (créer/lire/supprimer).',
      'Menu intégré + rapport.'
    ],
    code: [
      { q: 'Montre la boucle de dispatch de l’ordonnanceur et la structure des files.', hint: 'File prête, choix de l’algorithme, quantum/preemption, mise à jour des temps.' },
      { q: 'Comment représentes-tu un processus (PCB) et calcules-tu le Gantt et les moyennes ?', hint: 'PCB (PID, burst, arrivée, restant) ; segments du Gantt ; attente = début − arrivée ; séjour = fin − arrivée.' },
      { q: 'Montre les structures de remplacement de pages : comment FIFO/LRU/Optimal choisissent la victime ?', hint: 'FIFO = ordre d’arrivée ; LRU = dernier usage ; Optimal = usage futur (oracle) ; compteurs/stack.' },
      { q: 'Montre le découpage adresse (page/offset) et la traduction via la table de pages.', hint: 'divmod ; numéro de page + offset ; table de pages → cadre ; adresse physique.' },
      { q: 'Comment simules-tu le TLB et calcules-tu l’EAT ?', hint: 'Hit/miss ; EAT = h(tlb+mem) + (1−h)(tlb+2·mem) ; pénalité de défaut de page.' },
      { q: '(Bonus) Montre l’allocation et la table d’inodes.', hint: 'Inode → blocs ; bitmap/libre ; indirects ; création/suppression.' }
    ],
    concept: [
      { q: 'FCFS/SJF/RR/Priority : compromis et préemption.', hint: 'FCFS simple mais convoy effect ; SJF optimal mais famine ; RR équitable ; Priority starvation/aging ; préemptif vs non.' },
      { q: 'Temps d’attente vs temps de séjour.', hint: 'Attente = temps en file ; séjour = attente + exécution ; Gantt.' },
      { q: 'Page vs cadre ; défaut de page.', hint: 'Page = unité virtuelle ; cadre = emplacement physique ; défaut = page absente → chargement.' },
      { q: 'FIFO/LRU/Optimal ; anomalie de Belady.', hint: 'Belady = plus de cadres → plus de défauts avec FIFO ; LRU s’en approche ; Optimal irréalisable.' },
      { q: 'TLB, localité, formule EAT.', hint: 'Cache de traductions ; localité temporelle/spatiale ; EAT.' },
      { q: 'Mémoire virtuelle : pourquoi ?', hint: 'Abstraction, isolation, plus d’espace que la RAM, partage, protection.' },
      { q: 'Bonus : inode vs bloc.', hint: 'Inode = métadonnées + pointeurs ; bloc = données ; allocation.' }
    ],
    markers: ''
  }
};

// ── Utilities ─────────────────────────────────────────────
function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function jsq(v) {
  return String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n');
}
function attr(v) {
  return jsq(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function tid(g, s) {
  const raw = g + '|' + s;
  let h = 0;
  for (let i = 0; i < raw.length; i++) h = (h * 31 + raw.charCodeAt(i)) | 0;
  return 'id_' + Math.abs(h).toString(36);
}
function inits(n) {
  return String(n || '').split(' ').filter(Boolean).slice(0, 2).map(function (w) { return w[0] || ''; }).join('').toUpperCase();
}
function fmtTime(s) {
  s = Math.max(0, Math.round(s));
  const m = Math.floor(s / 60), ss = s % 60;
  return String(m).padStart(2, '0') + ':' + String(ss).padStart(2, '0');
}
function cmpSection(a, b) {
  const na = parseFloat(a), nb = parseFloat(b);
  if (!isNaN(na) && !isNaN(nb) && na !== nb) return na - nb;
  return String(a).localeCompare(String(b));
}
function clampNum(v, max) {
  const n = parseFloat(v);
  if (isNaN(n)) return '';
  return Math.min(Math.max(n, 0), max);
}

// ── Persistence ───────────────────────────────────────────
function persist() {
  try {
    localStorage.setItem(LS_GROUPS, JSON.stringify(groups));
    localStorage.setItem(LS_GRADES, JSON.stringify(grades));
    localStorage.setItem(LS_REVIEWS, JSON.stringify(reviews));
    localStorage.setItem(LS_WARN, JSON.stringify(warnings));
  } catch (e) { showBadge('⚠ could not save', false); }
}
function persistTimers() {
  try { localStorage.setItem(LS_TIMERS, JSON.stringify(timers)); } catch (e) {}
}
function persistNav() {
  try {
    localStorage.setItem(LS_NAV, JSON.stringify({ section: curSection, tp: curTp, key: curKey, mode: mode, step: step }));
  } catch (e) {}
}

// ── Boot ──────────────────────────────────────────────────
(function boot() {
  try {
    const sg = localStorage.getItem(LS_GROUPS);
    const sv = localStorage.getItem(LS_GRADES);
    if (sg && sv) {
      groups = JSON.parse(sg) || [];
      grades = JSON.parse(sv) || {};
      timers = JSON.parse(localStorage.getItem(LS_TIMERS) || '{}') || {};
      reviews = JSON.parse(localStorage.getItem(LS_REVIEWS) || '{}') || {};
      warnings = JSON.parse(localStorage.getItem(LS_WARN) || '[]') || [];
      if (groups.length) {
        const nav = JSON.parse(localStorage.getItem(LS_NAV) || 'null');
        if (nav && nav.mode === 'review') mode = 'review';
        updateModeUI();
        showSummary();
        document.getElementById('restore-banner').style.display = 'flex';
        if (nav && nav.key) {
          const g = groups.find(function (x) { return x.key === nav.key; });
          if (g) {
            curSection = g.section;
            curTp = g.tp;
            curKey = g.key;
            goStep(5);
            return;
          }
        }
        goStep(2);
        return;
      }
    }
  } catch (e) { console.warn('restore failed', e); }
  updateModeUI();
  updateImportModeUI();
})();

// ── File upload ───────────────────────────────────────────
document.getElementById('fin').addEventListener('change', function (e) {
  const f = e.target.files[0];
  if (!f) return;
  document.getElementById('fname').textContent = f.name;
  const r = new FileReader();
  r.onload = function (ev) {
    try {
      const wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
      const res = window.OSGrader.parseRows(rows);
      if (!res.groups.length) { showError('No groups found. Check that the sheet has Section, Groupe TP, Nickname and student columns.'); return; }
      const imp = getImportMode();
      if (groups.length && imp === 'add') {
        const merged = window.OSGrader.mergeGroups(groups, res.groups);
        groups = merged.groups;
        warnings = res.warnings.concat(merged.warnings);
        warnings.unshift('Import : ' + merged.stats.added + ' groupe(s) ajouté(s), ' + merged.stats.updated +
          ' mis à jour, ' + merged.stats.studentsAdded + ' étudiant(s) ajouté(s).');
      } else {
        if (groups.length && !confirm('Replace all data (groups, grades, reviews)? This cannot be undone.')) return;
        groups = res.groups;
        warnings = res.warnings;
        grades = {};
        timers = {};
        reviews = {};
      }
      curSection = ''; curTp = ''; curKey = '';
      stopTick();
      persist();
      persistTimers();
      persistNav();
      showSummary();
      updateImportModeUI();
      goStep(2);
    } catch (err) {
      console.error(err);
      showError('Could not read file: ' + err.message);
    }
  };
  r.readAsArrayBuffer(f);
  e.target.value = '';
});

function getImportMode() {
  const el = document.querySelector('input[name="impmode"]:checked');
  return el ? el.value : 'add';
}

function updateImportModeUI() {
  const el = document.getElementById('import-mode');
  if (!el) return;
  el.style.display = groups.length ? 'flex' : 'none';
}

// ── Summary ───────────────────────────────────────────────
function showSummary() {
  const el = document.getElementById('data-summary');
  if (!el) return;
  const total = groups.length;
  const students = groups.reduce(function (n, g) { return n + g.students.length; }, 0);
  const secs = new Set(groups.map(function (g) { return g.section; }).filter(Boolean)).size;
  let html = '<div class="summary-head"><strong>' + total + '</strong> groups · <strong>' +
    students + '</strong> students · ' + secs + ' section(s)';
  if (warnings.length) html += ' <span class="summary-warn">' + warnings.length + ' warning(s)</span>';
  html += '</div>';
  if (warnings.length) {
    html += '<ul class="warn-list">' + warnings.slice(0, 12).map(function (w) {
      return '<li>' + esc(w) + '</li>';
    }).join('') + (warnings.length > 12 ? '<li>… ' + (warnings.length - 12) + ' more</li>' : '') + '</ul>';
  }
  el.innerHTML = html;
  el.style.display = 'block';
}
function showError(msg) {
  const el = document.getElementById('data-summary');
  if (!el) return;
  el.innerHTML = '<div class="summary-head"><span class="summary-err">' + esc(msg) + '</span></div>';
  el.style.display = 'block';
  goStep(1);
}

// ── Saved-session controls ────────────────────────────────
function clearSaved() {
  if (!confirm('Clear all saved grades? This cannot be undone.')) return;
  [LS_GRADES, LS_GROUPS, LS_TIMERS, LS_REVIEWS, LS_WARN, LS_NAV].forEach(function (k) { localStorage.removeItem(k); });
  stopTick();
  groups = []; grades = {}; timers = {}; reviews = {}; warnings = [];
  curSection = ''; curTp = ''; curKey = ''; step = 1;
  document.getElementById('restore-banner').style.display = 'none';
  document.getElementById('data-summary').style.display = 'none';
  updateImportModeUI();
  goStep(1);
}

// ── Mode ──────────────────────────────────────────────────
function updateModeUI() {
  const d = document.getElementById('mode-defense');
  const r = document.getElementById('mode-review');
  if (d) d.className = 'mode-btn' + (mode === 'defense' ? ' active' : '');
  if (r) r.className = 'mode-btn' + (mode === 'review' ? ' active' : '');
  const b = document.getElementById('next-pending-btn');
  if (b) b.textContent = mode === 'review' ? 'Next unreviewed' : 'Next ungraded';
}

function setMode(m) {
  if (m !== 'defense' && m !== 'review') return;
  if (mode === m) return;
  mode = m;
  persistNav();
  updateModeUI();
  if (step === 2) renderSections();
  else if (step === 3) renderTps();
  else if (step === 4) renderNicks();
  else if (step === 5) {
    if (mode === 'defense') { renderGrading(); initTimerForGroup(); }
    else { pauseTimer(); renderGrading(); }
  }
}

// ── Navigation ────────────────────────────────────────────
function tryGoStep(n) {
  if (n === 1) goStep(1);
  else if (n === 2 && groups.length) goStep(2);
  else if (n === 3 && groups.length && curSection) goStep(3);
  else if (n === 4 && groups.length && curSection && curTp) goStep(4);
  else if (n === 5 && groups.length && curSection && curTp && curKey) goStep(5);
}

function goStep(n) {
  if (n === 5 && step === 5) return;
  if (step === 5 && n !== 5) pauseTimer();
  step = n;
  [1, 2, 3, 4, 5].forEach(function (i) {
    document.getElementById('sec' + i).style.display = i === n ? 'block' : 'none';
  });
  updateBC();
  persistNav();
  if (n === 1) updateImportModeUI();
  if (n === 2) renderSections();
  if (n === 3) renderTps();
  if (n === 4) renderNicks();
  if (n === 5) {
    renderGrading();
    if (mode === 'defense') initTimerForGroup();
    else stopTick();
  }
}

function updateBC() {
  const ok = [true, groups.length > 0, groups.length > 0 && !!curSection,
    groups.length > 0 && !!curSection && !!curTp,
    groups.length > 0 && !!curSection && !!curTp && !!curKey];
  [1, 2, 3, 4, 5].forEach(function (i) {
    const el = document.getElementById('bc' + i);
    el.className = 'bc-btn' + (i === step ? ' current' : ok[i - 1] ? ' reachable' : '');
  });
}

function selectSection(s) { curSection = s; curTp = ''; curKey = ''; persistNav(); goStep(3); }
function selectTp(t) { curTp = t; curKey = ''; persistNav(); goStep(4); }
function selectGroup(k) { const g = groups.find(function (x) { return x.key === k; }); if (g) openGroup(g); }

function openGroup(g) {
  curSection = g.section;
  curTp = g.tp;
  curKey = g.key;
  persistNav();
  if (step === 5) {
    renderGrading();
    if (mode === 'defense') initTimerForGroup();
    else stopTick();
  } else {
    goStep(5);
  }
}

function moveGroup(dir) {
  const i = groups.findIndex(function (g) { return g.key === curKey; });
  if (i < 0 || !groups.length) return;
  let j = i + dir;
  if (j < 0) j = groups.length - 1;
  if (j >= groups.length) j = 0;
  openGroup(groups[j]);
}

function goPrevGroup() { moveGroup(-1); }
function goNextGroup() { moveGroup(1); }

function goNextPending() {
  if (!groups.length) return;
  const i = groups.findIndex(function (g) { return g.key === curKey; });
  for (let k = 1; k <= groups.length; k++) {
    const g = groups[(i + k + groups.length) % groups.length];
    if (!isDone(g)) { openGroup(g); return; }
  }
  showBadge(mode === 'review' ? '✓ all groups reviewed' : '✓ all groups graded', true);
}

// ── Step 2: Sections ──────────────────────────────────────
function renderSections() {
  const el = document.getElementById('section-btns');
  const secs = Array.from(new Set(groups.map(function (g) { return g.section; }).filter(Boolean))).sort(cmpSection);
  el.innerHTML = secs.map(function (s) {
    const gs = groups.filter(function (g) { return g.section === s; });
    const done = gs.filter(isDone).length;
    const all = gs.length > 0 && done === gs.length;
    const cls = 'pill' + (all ? ' done' : '') + (s === curSection ? ' active' : '');
    return '<button class="' + cls + '" onclick="selectSection(\'' + attr(s) + '\')">Section ' + esc(s) +
      ' <span class="max-tag">' + done + '/' + gs.length + '</span>' + (all ? ' ✓' : '') + '</button>';
  }).join('');
  updateOverall();
}

function updateOverall() {
  const tot = groups.length;
  const done = groups.filter(isDone).length;
  const pct = tot ? Math.round(done / tot * 100) : 0;
  const lbl = document.getElementById('overall-lbl');
  const bar = document.getElementById('overall-bar');
  if (lbl) lbl.textContent = done + ' / ' + tot + ' groups ' + (mode === 'review' ? 'reviewed' : 'graded');
  if (bar) bar.style.width = pct + '%';
}

// ── Step 3: Groupes TP ────────────────────────────────────
function renderTps() {
  document.getElementById('section-info').innerHTML = 'Section: <strong>' + esc(curSection) + '</strong>';
  const tps = Array.from(new Set(groups.filter(function (g) { return g.section === curSection; })
    .map(function (g) { return g.tp; }).filter(Boolean))).sort();
  document.getElementById('tp-btns').innerHTML = tps.map(function (t) {
    const gs = groups.filter(function (g) { return g.section === curSection && g.tp === t; });
    const done = gs.filter(isDone).length;
    const all = gs.length > 0 && done === gs.length;
    const cls = 'pill' + (all ? ' done' : '') + (t === curTp ? ' active' : '');
    return '<button class="' + cls + '" onclick="selectTp(\'' + attr(t) + '\')">TP ' + esc(t) +
      ' <span class="max-tag">' + done + '/' + gs.length + '</span>' + (all ? ' ✓' : '') + '</button>';
  }).join('');
  const secGs = groups.filter(function (g) { return g.section === curSection; });
  const secDone = secGs.filter(isDone).length;
  const pct = secGs.length ? Math.round(secDone / secGs.length * 100) : 0;
  document.getElementById('section-prog-lbl').textContent = secDone + ' / ' + secGs.length + ' groups ' + (mode === 'review' ? 'reviewed' : 'graded') + ' in Section ' + curSection;
  document.getElementById('section-prog-bar').style.width = pct + '%';
}

// ── Step 4: Project groups ────────────────────────────────
function renderNicks() {
  document.getElementById('tp-info').innerHTML = 'Section <strong>' + esc(curSection) +
    '</strong> &nbsp;·&nbsp; TP <strong>' + esc(curTp) + '</strong>';
  const tpGs = groups.filter(function (g) { return g.section === curSection && g.tp === curTp; });
  const qEl = document.getElementById('group-search');
  const q = qEl ? window.OSGrader.norm(qEl.value) : '';
  const shown = q ? tpGs.filter(function (g) {
    if (window.OSGrader.norm(g.nickname).includes(q)) return true;
    return g.students.some(function (s) { return window.OSGrader.norm(s.name).includes(q); });
  }) : tpGs;
  document.getElementById('nick-btns').innerHTML = shown.map(function (g) {
    const done = isDone(g);
    const pmx = window.OSGrader.projectMax(g.project);
    const cls = 'pill' + (done ? ' done' : '') + (g.key === curKey ? ' active' : '');
    return '<button class="' + cls + '" onclick="selectGroup(\'' + attr(g.key) + '\')">' + esc(g.nickname) +
      (g.project ? ' <span class="proj-tag">' + esc(g.project) + '</span>' : '') +
      '<span class="max-tag">/' + pmx + '</span>' + (done ? ' ✓' : '') + '</button>';
  }).join('') || '<span class="empty-note">No group matches “' + esc(qEl ? qEl.value : '') + '”.</span>';
  const done = tpGs.filter(isDone).length;
  const pct = tpGs.length ? Math.round(done / tpGs.length * 100) : 0;
  document.getElementById('tp-prog-lbl').textContent = done + ' / ' + tpGs.length + ' groups ' +
    (mode === 'review' ? 'reviewed' : 'graded') + ' in ' + curSection + '-' + curTp;
  document.getElementById('tp-prog-bar').style.width = pct + '%';
}

// ── Step 5: Grading ───────────────────────────────────────
function findGroup() {
  return groups.find(function (x) { return x.key === curKey; });
}

function studentKey(st) { return window.OSGrader.foldName(st.name); }

function entryFor(g, st) {
  return (grades[g.key] && grades[g.key][studentKey(st)]) || {};
}

function isGraded(g) {
  return g.students.length > 0 && g.students.every(function (s) {
    const v = entryFor(g, s).score;
    return v !== undefined && v !== '';
  });
}

function isReviewed(g) {
  return !!(reviews[g.key] && reviews[g.key].done);
}

function isDone(g) {
  return mode === 'review' ? isReviewed(g) : isGraded(g);
}

function reviewFor(g) {
  return reviews[g.key] || {};
}

function ensureReview(gk) {
  if (!reviews[gk]) reviews[gk] = { adjust: '', note: '', done: false };
  return reviews[gk];
}

function renderPrep(g) {
  const key = window.OSGrader.projectKey(g.project);
  const p = PREP[key];
  if (!p) return '<p class="q-hint">No preparation sheet for this project.</p>';
  function qList(arr) {
    return arr.map(function (item) {
      return '<details class="q-item"><summary>' + esc(item.q) + '</summary><p class="q-hint">' + esc(item.hint) + '</p></details>';
    }).join('');
  }
  return '<div class="prep-grid">' +
    '<div><h4>Check in the first 2 min</h4><ul class="check-list">' +
    p.check.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>' +
    '<div><h4>💻 CODE questions</h4>' + qList(p.code) + '</div>' +
    '<div><h4>💡 CONCEPT questions</h4>' + qList(p.concept) + '</div>' +
    '</div>' + (p.markers ? '<p class="prep-note">' + esc(p.markers) + '</p>' : '');
}

function renderStudentDefense(g, st, pmx) {
  const e = entryFor(g, st);
  const card = e.card || '';
  const score = e.score === undefined ? '' : e.score;
  const comment = e.comment || '';
  const pct = score === '' ? null : Math.round(Number(score) / pmx * 100);
  const dispCls = pct === null ? '' : pct >= 80 ? 'disp-good' : pct >= 50 ? 'disp-mid' : 'disp-low';
  const sk = attr(studentKey(st));
  const gk = attr(g.key);
  const rowId = tid(g.key, studentKey(st));

  return `
    <div class="s-card">
      <div class="s-header">
        <div class="avatar">${esc(inits(st.name))}</div>
        <div style="flex:1;min-width:0">
          <div class="s-name">${esc(st.name)}</div>
          <div class="s-id">${esc(st.id || 'no ID')}</div>
        </div>
        <div class="card-picker">
          <span class="card-pick-lbl">Card drawn:</span>
          <button class="card-pick${card === 'code' ? ' card-pick-active card-pick-code' : ''}"
            onclick="setCard('${gk}','${sk}','code')">💻 Code</button>
          <button class="card-pick${card === 'concept' ? ' card-pick-active card-pick-concept' : ''}"
            onclick="setCard('${gk}','${sk}','concept')">💡 Concept</button>
          <button class="card-pick${card === '' ? ' card-pick-active card-pick-none' : ''}"
            onclick="setCard('${gk}','${sk}','')" title="Clear">—</button>
        </div>
      </div>

      <div class="score-row">
        <span class="score-lbl">Mark</span>
        <input
          type="number" min="0" max="${pmx}" step="0.5"
          class="score-input"
          placeholder="—"
          value="${score === '' ? '' : esc(score)}"
          oninput="setScore('${gk}','${sk}',this.value,${pmx})">
        <span class="score-max">/ ${pmx}</span>
        <span class="score-pct ${dispCls}" id="disp-${rowId}">${pct !== null ? pct + '%' : ''}</span>
      </div>

      <div class="comment-row">
        <label class="comment-lbl">Comment <span style="color:#ccc;font-weight:400">(optional)</span></label>
        <textarea rows="2" placeholder="Notes for this student..."
          oninput="setComment('${gk}','${sk}',this.value)">${esc(comment)}</textarea>
      </div>
    </div>`;
}

function renderReviewCard(g, pmx) {
  const r = reviewFor(g);
  const adj = r.adjust === undefined ? '' : r.adjust;
  const note = r.note || '';
  const done = !!r.done;
  const gk = attr(g.key);
  return `
    <div class="card review-card">
      <div class="row-between">
        <div class="card-label" style="margin:0">Report / video review</div>
        <label class="review-done"><input type="checkbox" ${done ? 'checked' : ''}
          onchange="setReviewed('${gk}',this.checked)"> Mark group reviewed</label>
      </div>
      <div class="review-row">
        <span class="score-lbl">Group adjustment</span>
        <input type="number" step="0.5" min="-20" max="20" class="final-input"
          value="${adj === '' ? '' : esc(adj)}" placeholder="0"
          oninput="setAdjust('${gk}',this.value)">
        <span class="review-hint">Final = base + adjustment, clamped to ${pmx}. Leave empty for no change.</span>
      </div>
      <label class="comment-lbl">Report / video note <span style="color:#ccc;font-weight:400">(optional)</span></label>
      <textarea rows="2" placeholder="Rapport, vidéo, remarques…"
        oninput="setReviewNote('${gk}',this.value)">${esc(note)}</textarea>
    </div>`;
}

function renderStudentReview(g, st, pmx) {
  const e = entryFor(g, st);
  const base = e.score === undefined ? '' : e.score;
  const fin = window.OSGrader.finalMark(base, reviewFor(g).adjust, pmx);
  const pct = (fin === '' || fin === null) ? null : Math.round(Number(fin) / pmx * 100);
  const dispCls = pct === null ? '' : pct >= 80 ? 'disp-good' : pct >= 50 ? 'disp-mid' : 'disp-low';
  const card = e.card || '';
  const cardLbl = card === 'code' ? '💻 Code' : card === 'concept' ? '💡 Concept' : '—';
  const rowId = tid(g.key, studentKey(st));

  return `
    <div class="s-card">
      <div class="s-header">
        <div class="avatar">${esc(inits(st.name))}</div>
        <div style="flex:1;min-width:0">
          <div class="s-name">${esc(st.name)}</div>
          <div class="s-id">${esc(st.id || 'no ID')}</div>
        </div>
        <span class="card-readonly">Card: ${cardLbl}</span>
      </div>
      <div class="score-row">
        <span class="score-lbl">Defense</span>
        <span class="base-val">${base === '' ? '—' : esc(base)}</span>
        <span class="score-max">/ ${pmx}</span>
        <span class="final-preview" id="final-${rowId}">Final: ${fin === '' ? '—' : fin}</span>
        <span class="score-pct ${dispCls}" id="disp-${rowId}">${pct !== null ? pct + '%' : ''}</span>
      </div>
      ${e.comment ? '<div class="review-comment">' + esc(e.comment) + '</div>' : ''}
    </div>`;
}

function renderGrading() {
  const g = findGroup();
  if (!g) { goStep(4); return; }
  const pmx = window.OSGrader.projectMax(g.project);

  document.getElementById('grp-info').innerHTML =
    'Section <strong>' + esc(g.section) + '</strong> &nbsp;·&nbsp; TP <strong>' + esc(g.tp) +
    '</strong> &nbsp;·&nbsp; Group <strong>' + esc(g.nickname) + '</strong>' +
    (g.project ? ' &nbsp;·&nbsp; <span class="proj-tag-inline">' + esc(g.project) + '</span>' : '') +
    ' &nbsp;·&nbsp; ' + g.students.length + ' student' + (g.students.length !== 1 ? 's' : '') +
    ' &nbsp;·&nbsp; <span class="max-badge">max ' + pmx + '/20</span>';

  const timerCard = document.querySelector('.timer-card');
  const prep = document.getElementById('prep');
  if (timerCard) timerCard.style.display = mode === 'defense' ? 'flex' : 'none';
  if (prep) prep.style.display = mode === 'defense' ? 'block' : 'none';

  if (mode === 'review') {
    document.getElementById('prep-body').innerHTML = '';
    document.getElementById('students-list').innerHTML =
      renderReviewCard(g, pmx) +
      g.students.map(function (st) { return renderStudentReview(g, st, pmx); }).join('');
  } else {
    document.getElementById('prep-body').innerHTML = renderPrep(g);
    document.getElementById('students-list').innerHTML =
      g.students.map(function (st) { return renderStudentDefense(g, st, pmx); }).join('');
  }

  updateGradeProg(g);
}

// ── Setters ───────────────────────────────────────────────
function ensure(gk, sn) {
  if (!grades[gk]) grades[gk] = {};
  if (!grades[gk][sn]) grades[gk][sn] = {};
}

function refreshPct(gk, sn, max) {
  const el = document.getElementById('disp-' + tid(gk, sn));
  if (!el) return;
  const e = (grades[gk] && grades[gk][sn]) || {};
  const v = e.score;
  if (v === undefined || v === '') { el.textContent = ''; el.className = 'score-pct'; return; }
  const pct = Math.round(Number(v) / max * 100);
  el.textContent = pct + '%';
  el.className = 'score-pct ' + (pct >= 80 ? 'disp-good' : pct >= 50 ? 'disp-mid' : 'disp-low');
}

function setScore(gk, sn, val, max) {
  ensure(gk, sn);
  grades[gk][sn].score = clampNum(val, max);
  refreshPct(gk, sn, max);
  persist();
  showBadge('✓ saved', true);
  refreshSummaries();
}

function setAdjust(gk, val) {
  const r = ensureReview(gk);
  const g = groups.find(function (x) { return x.key === gk; });
  if (!g) return;
  const n = parseFloat(val);
  r.adjust = isNaN(n) ? '' : Math.max(-20, Math.min(20, n));
  persist();
  showBadge('✓ saved', true);
  refreshReviewPreviews(g);
}

function setReviewNote(gk, val) {
  const r = ensureReview(gk);
  r.note = val;
  persist();
}

function setReviewed(gk, checked) {
  const r = ensureReview(gk);
  r.done = !!checked;
  persist();
  showBadge(checked ? '✓ group reviewed' : '✓ updated', true);
  refreshSummaries();
}

function refreshReviewPreviews(g) {
  const pmx = window.OSGrader.projectMax(g.project);
  const adj = reviewFor(g).adjust;
  g.students.forEach(function (st) {
    const e = entryFor(g, st);
    const base = e.score === undefined ? '' : e.score;
    const fin = window.OSGrader.finalMark(base, adj, pmx);
    const rowId = tid(g.key, studentKey(st));
    const fp = document.getElementById('final-' + rowId);
    if (fp) fp.textContent = 'Final: ' + (fin === '' ? '—' : fin);
    const el = document.getElementById('disp-' + rowId);
    if (el) {
      if (fin === '' || fin === null) { el.textContent = ''; el.className = 'score-pct'; }
      else {
        const pct = Math.round(Number(fin) / pmx * 100);
        el.textContent = pct + '%';
        el.className = 'score-pct ' + (pct >= 80 ? 'disp-good' : pct >= 50 ? 'disp-mid' : 'disp-low');
      }
    }
  });
}

function setComment(gk, sn, val) {
  ensure(gk, sn);
  grades[gk][sn].comment = val;
  persist();
}

function setCard(gk, sn, val) {
  ensure(gk, sn);
  grades[gk][sn].card = val;
  persist();
  showBadge('✓ saved', true);
  renderGrading();
}

function updateGradeProg(g) {
  const el = document.getElementById('grade-prog-lbl');
  if (!el) return;
  if (mode === 'review') {
    const reviewed = groups.filter(isReviewed).length;
    el.textContent = reviewed + ' / ' + groups.length + ' groups reviewed · ' +
      (isReviewed(g) ? 'this group ✓' : 'this group not reviewed');
    return;
  }
  const done = g.students.filter(function (s) {
    const v = entryFor(g, s).score;
    return v !== undefined && v !== '';
  }).length;
  el.textContent = done + ' / ' + g.students.length + ' students graded';
}

function refreshSummaries() {
  renderSections();
  renderTps();
  renderNicks();
  const g = findGroup();
  if (g) updateGradeProg(g);
}

// ── Timer ─────────────────────────────────────────────────
function renderTimer() {
  const d = document.getElementById('timer-display');
  if (!d) return;
  d.textContent = fmtTime(timerRemaining);
  d.className = 'timer-display ' + (timerRemaining <= 60 ? 'timer-low' : timerRemaining <= 300 ? 'timer-mid' : 'timer-ok');
  const b = document.getElementById('timer-toggle');
  if (b) {
    b.textContent = timerRunning ? 'Pause' : 'Start';
    b.className = timerRunning ? 'warn' : 'primary';
  }
}

function initTimerForGroup() {
  stopTick();
  const saved = timers[curKey];
  timerRemaining = (typeof saved === 'number' && saved >= 0) ? saved : TIMER_DEFAULT;
  renderTimer();
}

function toggleTimer() {
  if (timerRunning) pauseTimer();
  else startTimer();
}

function startTimer() {
  if (timerRunning || timerRemaining <= 0) return;
  timerRunning = true;
  timerId = setInterval(function () {
    timerRemaining = Math.max(0, timerRemaining - 1);
    if (curKey) timers[curKey] = timerRemaining;
    persistTimers();
    renderTimer();
    if (timerRemaining <= 0) pauseTimer();
  }, 1000);
  renderTimer();
}

function pauseTimer() {
  if (timerId) { clearInterval(timerId); timerId = null; }
  timerRunning = false;
  if (curKey) { timers[curKey] = timerRemaining; persistTimers(); }
  renderTimer();
}

function resetTimer() {
  pauseTimer();
  timerRemaining = TIMER_DEFAULT;
  if (curKey) { timers[curKey] = timerRemaining; persistTimers(); }
  renderTimer();
}

function stopTick() {
  if (timerId) { clearInterval(timerId); timerId = null; }
  timerRunning = false;
}

window.addEventListener('beforeunload', function () {
  if (curKey) { timers[curKey] = timerRemaining; persistTimers(); }
});

// ── Saved badge ───────────────────────────────────────────
function showBadge(msg, ok) {
  const b = document.getElementById('saved-badge');
  if (!b) return;
  b.textContent = msg;
  b.className = 'saved-badge show ' + (ok ? 'ok' : 'err');
  clearTimeout(b._t);
  b._t = setTimeout(function () { b.classList.remove('show'); }, 2200);
}

// ── Export ────────────────────────────────────────────────
function exportXLSX() {
  const hdr = ['Section', 'Groupe TP', 'Nickname', 'Project', 'Student name', 'Student ID', 'Card drawn',
    'Base mark', 'Adjustment', 'Max mark', 'Final mark', 'Group reviewed', 'Report/video note', 'Comment'];
  const rows = [hdr];
  groups.forEach(function (g) {
    const pmx = window.OSGrader.projectMax(g.project);
    const r = reviewFor(g);
    const adj = (r.adjust === undefined || r.adjust === '') ? '' : r.adjust;
    g.students.forEach(function (st) {
      const e = entryFor(g, st);
      const base = (e.score !== undefined && e.score !== '') ? +e.score : '';
      const fin = window.OSGrader.finalMark(base, adj, pmx);
      rows.push([
        g.section, g.tp, g.nickname, g.project,
        st.name, st.id,
        e.card || '',
        base,
        adj,
        pmx,
        fin,
        r.done ? 'yes' : '',
        r.note || '',
        e.comment || ''
      ]);
    });
  });
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 8 }, { wch: 9 }, { wch: 24 }, { wch: 26 }, { wch: 24 }, { wch: 12 }, { wch: 10 },
    { wch: 10 }, { wch: 11 }, { wch: 9 }, { wch: 10 }, { wch: 13 }, { wch: 30 }, { wch: 36 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Grades');
  XLSX.writeFile(wb, 'os_project_grades.xlsx');
}
