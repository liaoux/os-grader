# INF2132 — Guide de soutenance du projet
**ESIN, UIR — 2026‑2027 | Enseignant : Ilias TOUGUI**

---

## Déroulement de la soutenance

Chaque groupe présente son projet pendant la séance de TP habituelle.

- **Durée :** 15 minutes maximum par groupe (démo, revue de code, questions).
- **Cartes :** 4 cartes tirées au hasard — **2 CODE** et **2 CONCEPT**.
- Les 2 étudiants « CODE » expliquent le code ; les 2 « CONCEPT » expliquent les concepts.
- L'attribution est aléatoire : **chaque membre doit maîtriser les deux volets**.
- Groupes de **3 à 4 étudiants**, tous membres du **même groupe de TP**.
- **Absence le jour de la soutenance = 0**, sans rattrapage.

---

## Notation

La note maximale dépend du projet choisi. Une soumission **parfaite** d'un projet plus difficile dépasse toujours une soumission parfaite d'un projet plus facile.

| # | Projet | Difficulté | Note max |
|---|--------|------------|----------|
| 1 | `sysdash` — Tableau de bord système | Intermediate | **17/20** |
| 2 | `opsh` — Mini-shell (Python) | Challenging | **18/20** |
| 3 | `ocsh` — Mini-shell (C) | Challenging | **19/20** |
| 4 | `esinos` — Noyau simulé | Advanced | **20/20** |

**Formule :** `note = note_max × qualité`

| Critère | Poids |
|---------|-------|
| Jalons (milestones) réalisés | 50 % |
| Qualité du code (structure, commentaires, robustesse) | 20 % |
| Rapport (`report.pdf`) | 10 % |
| Vidéo + réponses aux cartes (CODE + CONCEPT) | 20 % |

> Dans le grader, on saisit d'abord la **note de soutenance** (base). Après lecture du rapport / visionnage de la vidéo, une **note finale** optionnelle peut être saisie ; si elle est vide, la note de soutenance est conservée.

---

## À vérifier en début de passage (2 min)

1. Le groupe lance la démo **en direct** sur sa machine.
2. Vérifier visuellement que le résultat est conforme au projet.
3. Jeter un œil à l'organisation du code : fonctions/classes, docstrings, commentaires.
4. Poser une question générale : « Résumez votre pipeline / architecture en 2 minutes. »

---

## Projet 1 — `sysdash` : Tableau de bord système *(Bash · max 17/20)*

**À vérifier**
- Menu en **boucle** + gestion des arguments (`--help`).
- Lecture du **système réel** via `/proc`, rafraîchissement et tri.
- Analyse de logs (`/var/log`) : top IP, 404, échecs d'authentification (`grep` / `sed` / `awk`).
- Audit permissions : `/etc/passwd`, SUID/SGID, calcul octal, `umask`.
- Robustesse : `trap`, codes de retour, sortie propre.

### Questions CODE

**Q1 — Lecture de `/proc`**
> « Montre la boucle qui lit `/proc`. Comment obtiens-tu le CPU, la mémoire et le load average ? »

*Hint : `/proc/stat` (delta entre deux échantillons), `/proc/meminfo` (MemTotal / MemAvailable), `/proc/loadavg` ; extraction avec `awk`.*

**Q2 — Rafraîchissement et tri**
> « Comment rafraîchis-tu l'affichage et tries-tu les processus ? »

*Hint : `clear`/`sleep` ou `watch` ; `ps` + `awk` ; `sort -k` ; `trap` pour restaurer le terminal.*

**Q3 — Analyse de logs**
> « Montre l'analyse des logs : comment sors-tu le top IP, les 404 et les échecs d'authentification ? »

*Hint : `awk '{print $1}' | sort | uniq -c | sort -rn` ; `grep ' 404 '` ; `/var/log/auth.log` ; regex.*

**Q4 — Robustesse**
> « Où utilises-tu `trap` et pourquoi ? »

*Hint : EXIT/INT/TERM ; supprimer les fichiers temporaires, restaurer le terminal, tuer les processus fils.*

**Q5 — Permissions**
> « Comment calcules-tu les permissions octales et détectes-tu SUID/SGID ? »

*Hint : `stat -c %a` ; conversion `rwx` → octal ; `find / -perm -4000` ; `umask`.*

### Questions CONCEPT

1. **`/proc` : qu'est-ce que c'est ?** — Pseudo‑FS en mémoire, interface noyau, fichiers virtuels, jamais sur disque.
2. **États d'un processus Linux.** — R runnable, S sleeping, D uninterruptible, Z zombie, T stopped ; orphelin reparenté.
3. **Load average.** — Moyenne exponentielle des tâches runnable + uninterruptible sur 1/5/15 min ; ce n'est pas un % CPU.
4. **RAM vs swap.** — Swap = espace d'échange sur disque ; pression mémoire ; swapping/thrashing ; lenteur.
5. **Pipes et redirections comme IPC.** — Descripteurs 0/1/2, buffer noyau, pipeline, sous-shell, fichiers.
6. **BRE vs ERE.** — `grep` vs `grep -E`/`egrep` ; `?`, `+`, `|`, `()` ; échappement ; POSIX.
7. **UID/GID, umask, SUID/SGID.** — Identités, masque de création, bits 4000/2000, élévation de privilèges.

---

## Projet 2 — `opsh` : Mini-shell en Python *(max 18/20)*

**À vérifier**
- Prompt `opsh> ` ; `osinfo` affiche exactement `Systèmes d'Exploitation — UIR/ESIN` ; builtins `quit`/`go`.
- Builtins et alias de la table ; redirections `>` `>>` `<` ; pipe `->` (et **pas** `|`).
- Arrière-plan `&`, signaux ; variables et expansion ; historique.
- Boucle REPL : lecture → découpage par `->` → exécution (`os.fork()`/`subprocess`) → `wait`.

### Questions CODE

**Q1 — Boucle REPL**
> « Montre la boucle REPL : lecture, découpage par `->`, exécution et attente. »

*Hint : input du prompt ; split sur `->` ; `os.fork`/`subprocess` ; `wait` ; code de retour.*

**Q2 — Redirections**
> « Où et comment gères-tu les redirections `>` `>>` `<` ? »

*Hint : `open` + `os.dup2` ; sauvegarde des descripteurs ; flags `O_WRONLY`/`O_CREAT`/`O_APPEND`.*

**Q3 — Pipes**
> « Comment câbles-tu un pipe `->` entre deux commandes ? »

*Hint : `os.pipe()` ; `fork` ; `dup2` écriture/lecture ; fermeture des extrémités inutiles.*

**Q4 — Arrière-plan et signaux**
> « Comment fonctionnent l'arrière-plan `&` et la récupération des fils (`SIGCHLD`) ? »

*Hint : fork sans wait ; `waitpid(WNOHANG)` ; éviter les zombies ; `SIGINT`.*

**Q5 — Tokenizer**
> « Comment ton tokenizer distingue-t-il `->` de `>` `>>` `<` ? »

*Hint : analyse lexicale, plus longue correspondance `->` ; états ; guillemets.*

**Q6 — Variables**
> « Comment implémentes-tu `$VAR`, `${VAR}`, `export`, `$?`, `$!` ? »

*Hint : table d'environnement ; expansion avant exécution ; `export` vers env ; statut du dernier plan.*

### Questions CONCEPT

1. **Programme vs processus.** — Fichier exécutable vs instance en mémoire (PID, état, ressources) ; `fork` duplique.
2. **fork/exec/wait.** — `fork` crée, `exec` remplace l'image, `wait` synchronise ; `exec` sans `fork` tuerait le shell.
3. **Pourquoi `go`/`cd` doit être un builtin.** — `chdir` affecte le processus shell ; un fils ne peut pas changer le cwd du parent.
4. **Zombie / orphelin.** — Fils terminé non récolté (zombie) ; parent mort → reparenté à PID 1 ; `wait`.
5. **Pipe comme IPC.** — Buffer noyau, deux descripteurs, `close`, `SIGPIPE`, synchronisation.
6. **Signaux.** — Asynchrones ; handlers ; `SIGINT` (Ctrl‑C), `SIGCHLD` (fin de fils) ; masquage.
7. **Variables d'environnement vs locales.** — `export`, héritage par fork/exec, `PATH`, portée.
8. **Mode utilisateur vs noyau.** — Appels système ; `fork`/`exec` sont des syscalls ; protection.

---

## Projet 3 — `ocsh` : Mini-shell en C *(max 19/20)*

**À vérifier**
- Prompt `ocsh> ` ; `osinfo` exact ; builtins `quit`/`go` ; pipe `->`.
- Builtins et alias ; redirections via `dup2` ; pipes ; arrière-plan et signaux.
- Boucle : lecture → parse → `fork()` → `execvp()` → `wait()`.

### Questions CODE

**Q1 — Boucle REPL**
> « Montre la boucle REPL : lecture, découpage par `->`, `fork`, `execvp`, `wait`. »

*Hint : `fgets`/`readline` ; parse ; `fork` ; `execvp` ; `waitpid` ; code de retour.*

**Q2 — Redirections**
> « Où appelles-tu `dup2` et comment gères-tu `>` `>>` `<` ? »

*Hint : après `fork`, avant `exec` ; `open` ; `dup2(fd, 0/1/2)` ; `close`.*

**Q3 — Pipes**
> « Comment câbles-tu le pipe avec `pipe()` / `fork()` ? »

*Hint : `pipe(fds)` ; deux `fork` ; `dup2` ; `close` des deux côtés ; `wait`.*

**Q4 — Signaux**
> « Comment installes-tu les gestionnaires de signaux ? »

*Hint : `sigaction`/`signal` ; `SIGINT`, `SIGCHLD` ; `waitpid` ; réentrance.*

**Q5 — Tokenizer**
> « Comment ton tokenizer distingue-t-il `->` de `>` `>>` `<` ? »

*Hint : parcours/`strstr`, plus longue correspondance ; buffers ; guillemets.*

**Q6 — Variables**
> « Comment implémentes-tu `$VAR`, `${VAR}`, `export`, `$?`, `$!` ? »

*Hint : `environ`, expansion, `setenv`, statut du dernier plan.*

### Questions CONCEPT

1. **Programme vs processus.** — Fichier exécutable vs instance en mémoire ; `fork` duplique.
2. **fork/exec/wait.** — Créer / remplacer l'image / synchroniser.
3. **Pourquoi `exec` remplace-t-il l'image ?** — Nouveau code et données dans le même PID ; retour seulement en cas d'erreur.
4. **Pourquoi `go`/`cd` doit être un builtin.** — `chdir` affecte le processus shell ; non forkable.
5. **Zombie / orphelin.** — `wait`, reparentage à PID 1.
6. **Pipe comme IPC et frontière user/kernel.** — Buffer noyau, fd, `close`, `SIGPIPE` ; `fork`/`exec`/`pipe` = syscalls.
7. **Signaux.** — Asynchrones ; handlers ; `SIGINT`, `SIGCHLD`.
8. **Variables d'environnement vs locales.** — `export`, héritage, `PATH`.

---

## Projet 4 — `esinos` : Noyau de système d'exploitation simulé *(max 20/20)*

**À vérifier**
- Ordonnanceur FCFS / SJF / RR / Priority : diagramme de Gantt, temps d'attente et de séjour moyens.
- Gestion mémoire : pagination, traduction logique → physique, FIFO / LRU / Optimal, TLB et EAT.
- Bonus : mini système de fichiers à inodes (créer / lire / supprimer).
- Menu intégré + rapport.

### Questions CODE

**Q1 — Ordonnanceur**
> « Montre la boucle de dispatch de l'ordonnanceur et la structure des files. »

*Hint : file prête, choix de l'algorithme, quantum/préemption, mise à jour des temps.*

**Q2 — PCB et métriques**
> « Comment représentes-tu un processus (PCB) et calcules-tu le Gantt et les moyennes ? »

*Hint : PCB (PID, burst, arrivée, restant) ; segments du Gantt ; attente = début − arrivée ; séjour = fin − arrivée.*

**Q3 — Remplacement de pages**
> « Montre les structures de remplacement de pages : comment FIFO/LRU/Optimal choisissent la victime ? »

*Hint : FIFO = ordre d'arrivée ; LRU = dernier usage ; Optimal = usage futur (oracle) ; compteurs/pile.*

**Q4 — Traduction d'adresse**
> « Montre le découpage adresse (page/offset) et la traduction via la table de pages. »

*Hint : division euclidienne ; numéro de page + offset ; table de pages → cadre ; adresse physique.*

**Q5 — TLB / EAT**
> « Comment simules-tu le TLB et calcules-tu l'EAT ? »

*Hint : hit/miss ; `EAT = h(tlb+mem) + (1−h)(tlb+2·mem)` ; pénalité de défaut de page.*

**Q6 — Bonus FS**
> « (Bonus) Montre l'allocation et la table d'inodes. »

*Hint : inode → blocs ; bitmap/libre ; blocs indirects ; création/suppression.*

### Questions CONCEPT

1. **FCFS / SJF / RR / Priority.** — FCFS simple mais convoy effect ; SJF optimal mais famine ; RR équitable ; Priority starvation/aging ; préemptif vs non.
2. **Temps d'attente vs temps de séjour.** — Attente = temps en file ; séjour = attente + exécution ; Gantt.
3. **Page vs cadre ; défaut de page.** — Page = unité virtuelle ; cadre = emplacement physique ; défaut = page absente → chargement.
4. **FIFO / LRU / Optimal ; anomalie de Belady.** — Belady = plus de cadres → plus de défauts avec FIFO ; LRU s'en approche ; Optimal irréalisable.
5. **TLB et localité.** — Cache de traductions ; localité temporelle/spatiale ; formule EAT.
6. **Mémoire virtuelle : pourquoi ?** — Abstraction, isolation, plus d'espace que la RAM, partage, protection.
7. **Bonus : inode vs bloc.** — Inode = métadonnées + pointeurs ; bloc = données ; allocation.

---

## Vérifications anti‑plagiat (`opsh` / `ocsh`)

En soutenance, le shell **doit** :
- répondre à `osinfo` avec la chaîne exacte `Systèmes d'Exploitation — UIR/ESIN` ;
- fournir `quit` et `go` ;
- utiliser **`->`** comme opérateur de pipe.

Toute absence de ces marqueurs → « copie internet probable » → revue de code approfondie.

---

## Flow rapide

```
1. Groupe installé → démo en direct (2 min)
2. Vérification visuelle du résultat
3. Question générale : « Résumez votre pipeline en 2 min »
4. Tirage des cartes (2 CODE + 2 CONCEPT)
5. Question dans la section correspondante
6. Réponse de l'étudiant (~3–4 min), puis une relance éventuelle
7. Saisir la note de soutenance + commentaire
8. Après rapport/vidéo : ajuster la note finale si nécessaire
```

---

## Notes pendant la soutenance

| Section | TP | Groupe | Projet | Étudiant | Carte | Note soutenance | Note finale | Commentaire |
|---------|----|--------|--------|----------|-------|-----------------|-------------|-------------|
| | | | | | | | | |
| | | | | | | | | |
| | | | | | | | | |
| | | | | | | | | |
| | | | | | | | | |
| | | | | | | | | |
| | | | | | | | | |
| | | | | | | | | |

---

*INF2132 — Systèmes d'Exploitation — ESIN, UIR — 2026‑2027*
