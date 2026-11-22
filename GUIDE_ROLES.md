# Guide des rôles — qui fait quoi dans l'application

Ce document explique **comment se connecter**, **qui peut faire quelle action**, et surtout **où cliquer** — notamment pour ajouter un élève.

---

## 1. Démarrage rapide

| Élément | Valeur |
|---|---|
| Application | `http://localhost:5173` |
| API (backend) | `http://localhost:5000/api` |
| Mot de passe de démonstration | **`demo1234`** |
| Compte administrateur d'origine | `moussaconde22@gmail.com` / `Moussacon224` |

Après connexion, la barre latérale affiche **uniquement** les rubriques autorisées pour votre rôle. Si vous ne voyez pas un bouton, c'est presque toujours une question de rôle (voir §6).

---

## 2. ⭐ Je veux ajouter un élève — la réponse directe

**Il faut se connecter en tant que `DIRECTEUR_SCOLARITE` (direction de la scolarité).**

1. Ouvrez `http://localhost:5173`.
2. Connectez-vous avec :
   - **Email :** `scolarite@iprof.gn`
   - **Mot de passe :** `demo1234`
3. Dans la barre latérale, sous **« Scolarité »**, cliquez sur **« Inscriptions »**.
4. En haut de la page, dans le bloc **« Créer un dossier »**, cliquez sur **« Nouvel élève »**.
5. Renseignez le matricule, le prénom, le nom, puis validez.
6. Ensuite, cliquez sur **« Nouvelle inscription »** (juste à côté) pour affecter l'élève à une classe et à une année scolaire.

> **Important :** « Nouvel élève » crée la **fiche** de l'élève. Tant qu'il n'a pas d'**inscription**, il n'apparaît pas dans l'effectif d'une classe.

### Ajouter plusieurs élèves d'un coup

Toujours dans le même écran **Inscriptions**, cliquez sur **« Importer un fichier Excel »** (Excel `.xlsx`/`.xls` ou CSV). Vous pouvez vérifier le fichier avant d'écrire, corriger les colonnes et télécharger un modèle. Voir `IMPORT_ELEVES.md`.

> ⚠️ Si vous êtes connecté en **ADMIN**, le bouton « Nouvel élève » **n'existe pas** : l'administrateur ne peut qu'**importer** des élèves. C'est la cause la plus fréquente du « je ne vois rien ».

---

## 3. Les 5 rôles en une phrase chacun

| Rôle | Responsabilité principale |
|---|---|
| **ADMIN** — Administrateur général | Pilotage global : comptes, année scolaire, approbation des inscriptions, corrections de notes, journal d'audit. |
| **DIRECTEUR_SCOLARITE** — Scolarité | Dossiers des élèves : création, inscriptions, effectifs, import Excel. |
| **DIRECTEUR_ETUDES** — Études | Pédagogie : matières, affectations, évaluations, validation des notes et résultats définitifs. |
| **ENSEIGNANT** | Saisie des notes de ses propres classes, puis soumission. |
| **ELEVE** | Consultation de son profil, de ses notes et de ses bulletins. |

---

## 4. Comptes de démonstration

Tous les comptes ci-dessous utilisent **`demo1234`**.

| Email | Rôle | Nom |
|---|---|---|
| `admin@iprof.gn` | ADMIN | Moussa Condé |
| `scolarite@iprof.gn` | DIRECTEUR_SCOLARITE | Aïssatou Bah |
| `etudes@iprof.gn` | DIRECTEUR_ETUDES | Sékou Touré |
| `alpha.barry@iprof.gn` | ENSEIGNANT | Mathématiques, Statistiques |
| `fatoumata.camara@iprof.gn` | ENSEIGNANT | Algorithmique, Web, Bases de données |
| `ibrahima.sow@iprof.gn` | ENSEIGNANT | Anglais |
| `kadiatou.soumah@iprof.gn` | ENSEIGNANT | Économie, Comptabilité |
| `mohamedlamine.fofana@iprof.gn` | ELEVE | GI-L3-A (2 ans d'historique) |
| `mmah.bangoura@iprof.gn` | ELEVE | SG-L2-A (2 ans d'historique) |
| `binta.diallo@iprof.gn` | ELEVE | Inscription en attente |

Les 30 élèves de démo ont des adresses de la forme `prenom.nom@iprof.gn` (matricules `IPR-26-001` à `IPR-26-030`).

---

## 5. Parcours détaillé par rôle

### 5.1 Administrateur général — `admin@iprof.gn`

**Menu visible :** Vue d'ensemble · Résultats · Guide · Documents scolaires · Classes et élèves · Effectifs · Inscriptions · Paramétrage · Corrections de notes · Utilisateurs · Journal d'audit.

**Peut :**
- créer une **année scolaire** et en changer le statut (en attente → active → clôturée) ;
- créer une **filière**, une **classe**, une **matière** ;
- créer des **comptes** (direction, enseignants, administration), changer leur statut, les supprimer ;
- **approuver ou rejeter** une inscription en attente ;
- **supprimer un élève** ;
- **traiter les demandes de correction de notes** (Rubrique « Corrections de notes ») ;
- **importer des élèves** et choisir le statut d'inscription (en attente ou approuvée) ;
- consulter le **journal d'audit** (`STUDENTS_IMPORTED`, `USER_CREATED`, etc.).

**Ne peut pas :** créer un élève manuellement, créer une inscription manuellement, saisir ou valider des notes.

---

### 5.2 Direction de la scolarité — `scolarite@iprof.gn`

**Menu visible :** Vue d'ensemble · Résultats · Guide · Classes et élèves · Effectifs · Inscriptions.

**Peut :**
- **créer un élève** (bouton « Nouvel élève ») ;
- **créer une inscription** (bouton « Nouvelle inscription ») ;
- **renvoyer une inscription rejetée** après correction du dossier ;
- **importer des élèves** par Excel/CSV (les inscriptions créées restent toujours « En attente ») ;
- consulter les classes, les effectifs et les résultats.

**Ne peut pas :** approuver une inscription (c'est l'admin), supprimer un élève, modifier des notes, accéder au paramétrage ou à l'audit.

---

### 5.3 Direction des études — `etudes@iprof.gn`

**Menu visible :** Vue d'ensemble · Résultats · Guide · Documents scolaires · Classes et élèves · Effectifs · Pédagogie · Paramétrage.

**Peut :**
- créer des **enseignants** ;
- créer des **filières**, des **classes** et des **matières** ;
- configurer les matières par niveau, avec **coefficient**, **module** et **enseignant affecté** ;
- créer des **évaluations**, les clôturer, et affecter les enseignants aux classes ;
- **valider les notes** (contrôle qualité) et les **verrouiller** (`LOCKED`) ;
- **rendre les résultats définitifs** depuis le tableau de bord des résultats ;
- **demander une correction** de note (l'admin la traite ensuite) ;
- régler le **barème**, le seuil de réussite et la méthode de calcul.

**Ne peut pas :** créer des élèves ou des inscriptions, importer des élèves, approuver des inscriptions, voir le journal d'audit ni les comptes utilisateurs.

---

### 5.4 Enseignant — `alpha.barry@iprof.gn`

**Menu visible :** Vue d'ensemble (espace enseignant) · Résultats · Guide.

**Peut :**
- voir **uniquement ses classes** et ses affectations ;
- **saisir les notes** de ses évaluations (barème /20, devoir + composition) ;
- **soumettre** un lot de notes pour validation ;
- consulter ses résultats.

**Ne peut pas :** créer des élèves, des évaluations ou des notes d'un autre enseignant. Il ne valide pas ses propres notes : c'est la direction des études qui le fait.

**Verrous à connaître :** une évaluation fermée ou une note `SUBMITTED`, `VALIDATED`, `LOCKED` n'est plus modifiable. Pour corriger une note verrouillée, il faut une demande de correction approuvée par l'admin.

---

### 5.5 Élève — `mohamedlamine.fofana@iprof.gn`

**Menu visible :** Vue d'ensemble · Guide.

**Peut :**
- voir sa **fiche**, ses **inscriptions** et ses **relevés/bulletins** ;
- consulter ses résultats des années précédentes ;
- changer son mot de passe.

**Ne peut pas :** rien modifier dans les données scolaires.

---

## 6. Matrice des permissions (résumé)

| Action | ADMIN | SCOLARITÉ | ÉTUDES | ENSEIGNANT | ÉLÈVE |
|---|:--:|:--:|:--:|:--:|:--:|
| Voir le tableau de bord | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Créer un élève (manuel)** | — | ✅ | — | — | — |
| **Importer des élèves (Excel)** | ✅ | ✅ | — | — | — |
| Créer une inscription | — | ✅ | — | — | — |
| Approuver / rejeter une inscription | ✅ | — | — | — | — |
| Renvoyer une inscription rejetée | — | ✅ | — | — | — |
| Supprimer un élève | ✅ | — | — | — | — |
| Créer une année scolaire | ✅ | — | — | — | — |
| Créer une filière / une classe | ✅ | — | ✅ | — | — |
| Créer une matière | ✅ | — | ✅ | — | — |
| Créer une évaluation | — | — | ✅ | — | — |
| Affecter un enseignant à une classe | — | — | ✅ | — | — |
| Créer un enseignant | ✅ | — | ✅ | — | — |
| Créer un autre compte staff | ✅ | — | — | — | — |
| **Saisir / soumettre des notes** | — | — | — | ✅ | — |
| **Valider / verrouiller des notes** | — | — | ✅ | — | — |
| Demander une correction de note | — | — | ✅ | — | — |
| Traiter une demande de correction | ✅ | — | — | — | — |
| Rendre les résultats définitifs | — | — | ✅ | — | — |
| Voir le tableau de bord des résultats | ✅ | ✅ | ✅ | ✅ | — |
| Voir ses propres résultats | — | — | — | — | ✅ |
| Voir les bulletins / documents scolaires | ✅ | — | ✅ | — | — |
| Voir les effectifs | ✅ | ✅ | ✅ | — | — |
| Paramétrage (barème, seuil) | ✅ | — | ✅ | — | — |
| Journal d'audit | ✅ | — | — | — | — |

---

## 7. Comprendre les statuts (pourquoi une action est grisée)

| Domaine | Statuts | Signification |
|---|---|---|
| Année scolaire | `PENDING` → `ACTIVE` → `CLOSED` | En attente, active, clôturée (plus modifiable). |
| Inscription | `PENDING` → `APPROVED` / `REJECTED` | En attente de validation de l'admin, acceptée, refusée. |
| Note | `DRAFT` → `SUBMITTED` → `VALIDATED` → `LOCKED` | Brouillon, déposée, vérifiée, verrouillée. `NEEDS_CORRECTION` = à corriger. |
| Résultat | `PROVISIONAL` / `FINAL` | Provisoire tant que des notes manquent, puis définitif. |
| Compte | `ACTIVE` / `BLOCKED` / `DISABLED` | Actif, bloqué, désactivé. |

---

## 8. Dépannage

**« Je ne vois pas le bouton Nouvel élève »**
→ Connectez-vous avec `scolarite@iprof.gn`, allez dans **Inscriptions**. L'admin et la direction des études ne le voient pas.

**« On me demande de changer mon mot de passe »**
→ Les comptes créés par un administrateur reçoivent un mot de passe temporaire et doivent le changer à la première connexion. Tant que ce n'est pas fait, **toutes** les autres actions sont bloquées (y compris par l'API).

**« Accès interdit / 403 »**
→ Votre rôle n'a pas la permission pour cette action. Voir la matrice §6.

**« La note n'est pas modifiable »**
→ Soit l'évaluation est clôturée, soit la note est `SUBMITTED`/`VALIDATED`/`LOCKED`. Il faut passer par une demande de correction (direction des études) puis approbation (admin).

**« J'ai perdu mon mot de passe »**
→ Sur l'écran de connexion : « Mot de passe oublié ». Le lien de réinitialisation est envoyé par email (nécessite `RESEND_API_KEY` configurée dans `server/.env`).

---

## 9. À retenir

- **Ajouter un élève = rôle Scolarité**, menu **Inscriptions**, bouton **Nouvel élève**.
- **Importer des élèves = Scolarité ou Admin**, menu **Inscriptions**, bouton **Importer un fichier Excel**.
- **Valider les notes et les résultats = Direction des études**.
- **Approuver les inscriptions et gérer les comptes = Admin**.
- L'interface masque les actions non autorisées, mais **la sécurité réelle est dans le backend** : les rôles sont vérifiés à chaque appel API.

> ⚠️ La commande `npm run seed` réinitialise toutes les données métier et supprime tous les comptes non-administrateurs. À n'utiliser que pour la démonstration.

---

*Documents liés : `AUDIT_INITIAL.md` (audit et correctifs), `IMPORT_ELEVES.md` (format et règles de l'import Excel).*
