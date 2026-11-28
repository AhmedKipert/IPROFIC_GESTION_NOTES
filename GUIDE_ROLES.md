# Guide des rôles — qui fait quoi dans l'application

Ce document explique **comment se connecter**, **qui peut faire quelle action** et surtout **où cliquer** — notamment pour ajouter un élève.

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

**Il faut se connecter en tant que `DIRECTEUR_SCOLARITE` ou `ADMIN`.**

1. Ouvrez `http://localhost:5173`.
2. Connectez-vous avec, par exemple :
   - **Email :** `scolarite@iprof.gn`
   - **Mot de passe :** `demo1234`
3. Dans la barre latérale, sous **« Scolarité »**, cliquez sur **« Classes et élèves »**.
4. Sélectionnez l'année et la classe souhaitées.
5. Cliquez sur **« Importer des élèves »** (Excel `.xlsx`/`.xls` ou CSV).

L'import crée la fiche de l'élève **et** son dossier scolaire actif dans la classe
choisie : l'élève est immédiatement disponible pour la saisie des notes, les
résultats et les bulletins. Il n'existe plus de création manuelle ni d'étape de
validation à faire.

> **Astuce :** cliquez d'abord sur **« Vérifier le fichier »** pour simuler
> l'import sans rien écrire, corrigez les éventuelles erreurs, puis lancez
> l'import réel. Le rapport peut être téléchargé en CSV.

Le format détaillé est décrit dans `IMPORT_ELEVES.md`.

---

## 3. Les 5 rôles en une phrase chacun

| Rôle | Responsabilité principale |
|---|---|
| **ADMIN** — Administrateur général | Pilotage global : comptes, référentiels, corrections de notes, journal d'audit et import des élèves. |
| **DIRECTEUR_SCOLARITE** — Scolarité | Annuaire des élèves : import Excel, classes et suivi des dossiers scolaires. |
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
| `binta.diallo@iprof.gn` | ELEVE | GI-L1-A (dossier actif) |

Les 30 élèves de démo ont des adresses de la forme `prenom.nom@iprof.gn` (matricules `IPR-26-001` à `IPR-26-030`).

---

## 5. Parcours détaillé par rôle

### 5.1 Administrateur général — `admin@iprof.gn`

**Menu visible :** Vue d'ensemble · Résultats · Guide · Documents scolaires · Classes et élèves · Paramétrage · Corrections de notes · Utilisateurs · Journal d'audit.

**Peut :**
- créer une **année scolaire** et en changer le statut (en attente → active → clôturée) ;
- créer une **filière**, une **classe**, une **matière** ;
- créer des **comptes** (direction, enseignants, administration), changer leur statut, les supprimer ;
- **supprimer un élève** (ses notes et résultats sont conservés tant que le compte existe) ;
- **traiter les demandes de correction de notes** (rubrique « Corrections de notes ») ;
- **importer des élèves** depuis « Classes et élèves » ;
- consulter le **journal d'audit** (`STUDENTS_IMPORTED`, `USER_CREATED`, etc.).

**Ne peut pas :** créer un élève manuellement, saisir ou valider des notes.

---

### 5.2 Direction de la scolarité — `scolarite@iprof.gn`

**Menu visible :** Vue d'ensemble · Résultats · Guide · Documents scolaires · Classes et élèves.

**Peut :**
- **importer des élèves** par Excel/CSV depuis « Classes et élèves » ;
- consulter les classes, l'annuaire des élèves et les résultats ;
- **générer les attestations** (inscription, réinscription, scolarité, fin de cycle) depuis « Documents scolaires » ;
- mettre à jour les élèves existants via un nouvel import (upsert par matricule).

**Ne peut pas :** créer un élève manuellement, supprimer un élève, modifier des notes, accéder au paramétrage ou à l'audit.

---

### 5.3 Direction des études — `etudes@iprof.gn`

**Menu visible :** Vue d'ensemble · Résultats · Guide · Documents scolaires · Classes et élèves · Pédagogie · Paramétrage.

**Peut :**
- créer des **enseignants** ;
- créer des **filières**, des **classes** et des **matières** ;
- configurer les matières par niveau, avec **coefficient**, **module** et **enseignant affecté** ;
- créer des **évaluations**, les clôturer, et affecter les enseignants aux classes ;
- **valider les notes** (contrôle qualité) et les **verrouiller** (`LOCKED`) ;
- **rendre les résultats définitifs** depuis le tableau de bord des résultats ;
- **demander une correction** de note (l'admin la traite ensuite) ;
- régler le **barème**, le seuil de réussite et la méthode de calcul.

**Ne peut pas :** créer ni importer des élèves, modifier l'annuaire, voir le journal d'audit ni les comptes utilisateurs.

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
- voir sa **fiche**, ses **dossiers scolaires** et ses **relevés/bulletins** ;
- consulter ses résultats des années précédentes ;
- changer son mot de passe.

**Ne peut pas :** rien modifier dans les données scolaires.

---

## 6. Matrice des permissions (résumé)

| Action | ADMIN | SCOLARITÉ | ÉTUDES | ENSEIGNANT | ÉLÈVE |
|---|:--:|:--:|:--:|:--:|:--:|
| Voir le tableau de bord | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Importer des élèves (Excel/CSV)** | ✅ | ✅ | — | — | — |
| Mettre à jour des élèves existants | ✅ | ✅ | — | — | — |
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
| Voir les bulletins / documents scolaires | ✅ | ✅ | ✅ | — | — |
| Paramétrage (barème, seuil) | ✅ | — | ✅ | — | — |
| Journal d'audit | ✅ | — | — | — | — |

---

## 7. Comprendre les statuts (pourquoi une action est grisée)

| Domaine | Statuts | Signification |
|---|---|---|
| Année scolaire | `PENDING` → `ACTIVE` → `CLOSED` | En attente, active, clôturée (plus modifiable). |
| Note | `DRAFT` → `SUBMITTED` → `VALIDATED` → `LOCKED` | Brouillon, déposée, vérifiée, verrouillée. `NEEDS_CORRECTION` = à corriger. |
| Résultat | `PROVISIONAL` / `FINAL` | Provisoire tant que des notes manquent, puis définitif. |
| Compte | `ACTIVE` / `BLOCKED` / `DISABLED` | Actif, bloqué, désactivé. |

Le dossier scolaire créé par l'import est toujours actif : il n'y a pas de statut
à faire évoluer manuellement.

**Modèle de résultats retenu :** la moyenne annuelle est la moyenne arithmétique
des deux modules (`(module 1 + module 2) / 2`), le rang est calculé avec ex æquo
(comme `RANK()` dans Excel) et l'appréciation est **Admis** au-delà de 9,99,
sinon **Ajourné**. Le détail par matière et par coefficient reste disponible dans
le bulletin. Le tableau de bord permet d'**exporter un classeur `.xlsx`** avec un
onglet par filière et par niveau, conforme au modèle fourni par l'école.

---

## 8. Dépannage

**« Je ne vois pas le bouton Importer des élèves »**
→ Connectez-vous avec `scolarite@iprof.gn` ou `admin@iprof.gn`, allez dans **Classes et élèves**. La direction des études et les enseignants ne le voient pas.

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

- **Ajouter un élève = Scolarité ou Admin**, menu **Classes et élèves**, bouton **Importer des élèves**.
- **Un import crée directement le dossier scolaire actif** : aucune validation manuelle.
- **Valider les notes et les résultats = Direction des études**.
- **Exporter le classeur officiel = Résultats**, bouton « Exporter (modèle officiel) ».
- **Générer les attestations = Documents scolaires**, quatre modèles imprimables en A4.
- **Gérer les comptes et les corrections = Admin**.
- L'interface masque les actions non autorisées, mais **la sécurité réelle est dans le backend** : les rôles sont vérifiés à chaque appel API.

> ⚠️ La commande `npm run seed` réinitialise toutes les données métier et supprime tous les comptes non-administrateurs. À n'utiliser que pour la démonstration.

---

*Documents liés : `AUDIT_INITIAL.md` (audit et correctifs), `IMPORT_ELEVES.md` (format et règles de l'import Excel).*
