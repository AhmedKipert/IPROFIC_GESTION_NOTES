# Guide de validation manuelle — IPROFIC Nelson Mandela

Ce guide est fait pour être suivi **dans l’application**, avec la souris.
Il ne contient pas de tests techniques. Objectif : vérifier le comportement réel,
écran par écran, dans l’ordre.

> Ne lance pas `npm run seed` : cela supprimerait les comptes non-administrateurs.
> La base de démonstration est déjà migrée et prête.

---

## 1. Lancer l’application

### Terminal 1 — API

```powershell
cd server
npm run dev
```

Vérification rapide dans le navigateur : ouvrir `http://localhost:5000/api/health`.
Tu dois voir `"status": "UP"`.

### Terminal 2 — Client

```powershell
cd client
npm run dev
```

Ouvrir ensuite : **http://localhost:5173**

### Comptes à utiliser

Mot de passe commun : **`demo1234`**.

| Email | Rôle | Usage dans ce guide |
| --- | --- | --- |
| `admin@iprof.gn` | ADMIN | comptes, audit, corrections, paramétrage |
| `scolarite@iprof.gn` | Scolarité | import des élèves, attestations |
| `etudes@iprof.gn` | Études | matières, évaluations, validation des notes, résultats |
| `alpha.barry@iprof.gn` | Enseignant | saisie des notes de maths/statistiques |
| `mohamedlamine.fofana@iprof.gn` | Élève | profil, résultats, bulletin |
| `binta.diallo@iprof.gn` | Élève | dossier actif en GI-L1-A |

Compte administrateur d’origine : `moussaconde22@gmail.com` / `Moussacon224`.

---

## 2. Comment suivre ce guide

Pour chaque scénario, note :

```text
Scénario :
Compte utilisé :
Ce que j’ai fait :
Ce que j’ai vu :
Conforme / Écart constaté :
```

Si tu vois autre chose que « Résultat attendu », note l’écart avec une capture.

---

## 3. Scénarios à suivre

### Scénario 1 — Connexion et menus visibles

1. Ouvre `http://localhost:5173`.
2. Connecte-toi successivement avec chaque compte du tableau ci-dessus.
3. À chaque connexion, regarde la barre latérale.

**Résultat attendu :**

- ADMIN voit : Vue d’ensemble, Résultats, Guide, Documents scolaires, Classes et élèves, Paramétrage, Corrections de notes, Utilisateurs, Journal d’audit.
- Scolarité voit : Vue d’ensemble, Résultats, Guide, Documents scolaires, Classes et élèves.
- Études voit : Vue d’ensemble, Résultats, Guide, Documents scolaires, Classes et élèves, Pédagogie, Paramétrage.
- Enseignant voit : Vue d’ensemble, Résultats, Guide.
- Élève voit : Vue d’ensemble, Guide.

**À vérifier aussi :**

- Aucun menu **Inscriptions**.
- Aucun menu **Effectifs**.
- Aucun libellé contenant le mot **salle**.

---

### Scénario 2 — ADMIN : pilotage global

Connecte-toi avec `admin@iprof.gn`.

1. Clique sur **Vue d’ensemble**.
   - Tu dois voir des indicateurs : élèves, classes, nombre de résultats.
2. Clique sur **Utilisateurs**.
   - Crée un compte personnel avec un mot de passe temporaire.
   - Change son statut (actif / bloqué).
   - Vérifie que le mot de passe temporaire est bien affiché une seule fois.
3. Clique sur **Journal d’audit**.
   - Tu dois voir les actions sensibles : création de compte, import d’élèves, correction de note.
4. Clique sur **Paramétrage**.
   - Vérifie que tu peux créer/changer le statut d’une année, d’une filière, d’une classe et d’une matière.
5. Clique sur **Corrections de notes**.
   - Tu dois voir la file des demandes, avec possibilité d’approuver ou refuser.

**Résultat attendu :** l’ADMIN pilote tout, mais ne saisit pas de notes et ne crée pas d’élève manuellement.

---

### Scénario 3 — SCOLARITÉ : importer des élèves

Connecte-toi avec `scolarite@iprof.gn`.

1. Clique sur **Classes et élèves**.
2. Sélectionne l’année active **2026-2027** et une classe, par exemple **GI-L1-A**.
3. Clique sur **Importer des élèves**.
4. Télécharge le modèle CSV depuis la fenêtre.
5. Prépare un petit fichier avec une ligne de test, par exemple :

```csv
Matricule;INA;Prénom;Nom;Email;Classe;Genre
IPR-26-TEST-001;INA-TEST-001;Jean;Bah;jean.bah@iprof.gn;GI-L1-A;M
```

6. Dépose le fichier.
7. À l’étape **Correspondance des colonnes**, vérifie que `Matricule`, `INA`, `Prénom`, `Nom`, `Email` et `Classe` sont bien reconnus. Corrige une correspondance manuellement pour essayer.
8. À l’étape **Options**, vérifie :
   - année, filière et classe par défaut ;
   - création des comptes activée ou non ;
   - mise à jour des élèves existants ;
   - mot de passe initial.
9. Clique sur **Vérifier le fichier**.
   - Tu dois voir un rapport de simulation, sans rien écrire.
   - Les lignes sont indiquées comme création ou mise à jour.
10. Télécharge le rapport CSV.
    - Ouvre-le dans Excel : les colonnes doivent être séparées correctement.
11. Clique sur **Importer 1 élève**.
12. Ferme la fenêtre et regarde la liste des élèves de la classe.

**Résultat attendu :**

- L’élève apparaît immédiatement dans la classe.
- Son **dossier scolaire est actif** : aucune validation à faire.
- Son INA est visible dans la fiche.
- Si tu réimportes la même ligne avec la mise à jour activée, l’élève est mis à jour, pas dupliqué.
- Une ligne avec un matricule en double ou un email invalide est signalée sans bloquer les autres.

---

### Scénario 4 — ÉTUDES : préparer la saisie des notes

Connecte-toi avec `etudes@iprof.gn`.

1. Clique sur **Pédagogie**.
2. Ouvre la configuration des matières pour l’année active.
3. Vérifie qu’une matière est rattachée à **un seul module** : module 1 **ou** module 2.
4. Vérifie le coefficient et l’enseignant affecté.
5. Crée ou ouvre une évaluation dans une classe.
6. Vérifie que l’évaluation peut être clôturée.

**Résultat attendu :**

- Une matière n’apparaît jamais deux fois dans deux modules différents.
- Les enseignants affectés voient uniquement leurs matières/classes.
- Une évaluation clôturée n’est plus modifiable.

---

### Scénario 5 — ENSEIGNANT : saisir et soumettre

Connecte-toi avec `alpha.barry@iprof.gn`.

1. Clique sur **Vue d’ensemble**.
   - Tu dois voir uniquement tes classes.
2. Ouvre une évaluation ouverte de mathématiques/statistiques.
3. Saisis une note de devoir et une note de composition pour un élève.
4. Vérifie le calcul affiché : les composantes sont pondérées, le barème est `/20`.
5. Clique sur **Soumettre** pour valider le lot de notes.
6. Essaie de modifier une note déjà soumise.

**Résultat attendu :**

- Tu ne vois que tes affectations.
- Les notes soumises ne sont plus modifiables.
- Tu ne peux pas valider tes propres notes : c’est le rôle des études.

---

### Scénario 6 — ÉTUDES : valider, verrouiller, finaliser

Reprends le compte `etudes@iprof.gn`.

1. Ouvre les notes soumises par l’enseignant.
2. Vérifie la note calculée.
3. Valide la note.
4. Verrouille la note.
5. Clique sur **Résultats**.
6. Sélectionne l’année active et une classe.
7. Clique sur **Finaliser** pour rendre les résultats définitifs.

**Résultat attendu :**

- Les notes verrouillées ne sont plus modifiables.
- Les résultats définitifs sont calculés sur la moyenne annuelle des deux modules.
- Le rattrapage reste informatif et ne remplace pas la décision officielle.

---

### Scénario 7 — RÉSULTATS : lire et exporter le classement

Connecte-toi avec `etudes@iprof.gn` ou `scolarite@iprof.gn`.

1. Clique sur **Résultats**.
2. Choisis une filière et un niveau.
3. Regarde les colonnes du tableau.

**Résultat attendu :**

- Colonnes : **N°**, **INA**, **M. annuelle**, **Appréciation**.
- Moyenne annuelle = `(module 1 + module 2) / 2`.
- Exemple : module 1 = 12, module 2 = 14 → moyenne annuelle **13,00**.
- Décision : **Admis** si la moyenne est strictement supérieure à **9,99**, sinon **Ajourné**.
- Le rang gère les ex æquo : deux élèves à égalité ont le même rang.

4. Clique sur **Exporter (modèle officiel)**.
5. Ouvre le fichier `.xlsx` téléchargé.

**Résultat attendu :**

- Un onglet par filière/niveau.
- En-têtes, fusions et colonnes conformes au classeur fourni par l’école.
- Rang et appréciation présents.

6. Lance l’impression du classement (`Ctrl+P`).

**Résultat attendu :**

- Aperçu A4 aux colonnes du modèle officiel.
- Aucune pagination visible dans l’aperçu imprimé.
- Ni menu, ni boutons, ni barre latérale imprimés.

---

### Scénario 8 — DOCUMENTS : bulletin et attestations

Connecte-toi avec `scolarite@iprof.gn`.

1. Clique sur **Documents scolaires**.
2. Ouvre l’onglet **Bulletin individuel**.
3. Sélectionne un élève ayant deux modules, par exemple `mohamedlamine.fofana@iprof.gn`.

**Résultat attendu :**

- L’INA de l’élève est affiché.
- La moyenne annuelle est affichée.
- L’appréciation est affichée.
- Une même matière n’apparaît pas dans le module 1 et dans le module 2.

4. Ouvre l’onglet **Attestations**.

**Résultat attendu :**

- Quatre documents sont disponibles :
  - Attestation d’inscription
  - Attestation de réinscription
  - Attestation de scolarité
  - Attestation de fin de cycle
- Les champs sont pré-remplis et modifiables : date, frais, « fils de / fille de », PV.
- Si l’INA manque, la mention **INA non renseigné** apparaît dans le document.

5. Modifie un champ, puis lance `Ctrl+P`.

**Résultat attendu :**

- Aperçu A4.
- Pas de menu ni de boutons imprimés.
- Pas de pagination imprimée.
- La mise en page historique du document est conservée.

---

### Scénario 9 — ÉLÈVE : consultation et mot de passe

Connecte-toi avec `mohamedlamine.fofana@iprof.gn`.

1. Clique sur **Vue d’ensemble**.
   - Tu vois ta fiche et tes dossiers scolaires actifs.
2. Clique sur **Résultats** si la rubrique est disponible pour ton profil.
   - Tu vois tes résultats des années précédentes.
3. Ouvre ton bulletin depuis les documents si l’accès est autorisé.
4. Change ton mot de passe depuis le profil.

**Résultat attendu :**

- L’élève ne peut rien modifier dans les données scolaires.
- Le mot de passe peut être changé sans passer par l’administrateur.

---

### Scénario 10 — Prochaines vérifications « plus de vieux parcours »

1. Tape directement `/inscriptions` dans la barre d’adresse.
2. Tape directement `/effectifs`.
3. Cherche un bouton **Valider l’inscription**.
4. Cherche le mot **salle** dans les écrans.
5. Ouvre un bulletin et vérifie qu’aucune matière n’est répétée.
6. Imprime une longue liste et regarde si la pagination apparaît.

**Résultat attendu :**

- `/inscriptions` et `/effectifs` n’existent plus.
- Aucun bouton de validation d’inscription.
- Aucune notion de salle.
- Aucune matière dupliquée dans un bulletin.
- Aucune pagination dans l’impression.

---

### Scénario 11 — Parcours de correction complet

1. Enseignant : soumets une note, puis essaie de la modifier → bloqué.
2. Études : verrouille la note.
3. Études : clique sur **Demander une correction** avec un motif.
4. ADMIN : ouvre **Corrections de notes**, approuve la demande.
5. Enseignant : rouvre l’évaluation et corrige la note.
6. Études : revalide et reverrouille la note.

**Résultat attendu :**

- La correction n’est possible qu’après approbation de l’ADMIN.
- Chaque décision est tracée dans le journal d’audit.

---

## 4. Fiche de suivi

| Scénario | Compte utilisé | Fait | Conforme / Écart | Observation |
| --- | --- | --- | --- | --- |
| 1. Connexion et menus | | | | |
| 2. ADMIN | `admin@iprof.gn` | | | |
| 3. Import élèves | `scolarite@iprof.gn` | | | |
| 4. Préparation notes | `etudes@iprof.gn` | | | |
| 5. Saisie notes | `alpha.barry@iprof.gn` | | | |
| 6. Validation notes | `etudes@iprof.gn` | | | |
| 7. Résultats/export | Études ou scolarité | | | |
| 8. Documents | `scolarite@iprof.gn` | | | |
| 9. Élève | `mohamedlamine.fofana@iprof.gn` | | | |
| 10. Vieux parcours | Tous | | | |
| 11. Correction | Enseignant → Études → ADMIN | | | |

## 5. Écarts constatés

```text
- 
```
