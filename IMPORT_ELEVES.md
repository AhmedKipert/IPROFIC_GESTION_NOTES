# Import des élèves (Excel / CSV)

## Accès

Direction de la scolarité ou administrateur général :
**Scolarité → Importer un fichier Excel**.

## Principe

L'import se fait en 4 étapes dans une seule fenêtre :

1. **Fichier source** — `.xlsx`, `.xls` ou `.csv` (première feuille du classeur).
   Un modèle CSV est téléchargeable depuis la fenêtre.
2. **Correspondance des colonnes** — détection automatique des en-têtes français/anglais,
   corrigeable manuellement via une liste déroulante pour chaque champ.
3. **Options** — valeurs par défaut (année, filière, classe), mot de passe initial,
   création des comptes, mise à jour des élèves existants, statut d'inscription (admin).
4. **Vérification puis import** — bouton « Vérifier le fichier » (simulation sans écriture),
   puis « Importer N élève(s) ».

## Colonnes reconnues

| Champ | En-têtes acceptés (exemples) | Obligatoire |
|---|---|---|
| Matricule | Matricule, Matricule élève, INE | oui |
| Prénom | Prénom, Prenom, First name | oui |
| Nom | Nom, Nom de famille, Last name | oui |
| Email | Email, E-mail, Mail, Courriel | si création de comptes |
| Date de naissance | Date de naissance, Date_naissance | non |
| Genre | Genre, Sexe (M / F / Autre) | non |
| Téléphone | Téléphone, Tel, Phone | non |
| Lieu de naissance | Lieu de naissance, Birthplace | non |
| Année scolaire | Année scolaire, Année, Year | non (sinon valeur par défaut) |
| Filière | Filière, Programme, Section | non (sinon valeur par défaut) |
| Classe | Classe, Class | non (sinon valeur par défaut) |
| Numéro d'inscription | Numéro inscription | non |
| Date d'inscription | Date inscription | non |
| Observation | Observation, Remarque | non |
| Mot de passe initial | Mot de passe, Password | non |

Dates acceptées : `AAAA-MM-JJ` ou `JJ/MM/AAAA`.

Les colonnes non reconnues peuvent être ignorées ; aucun en-tête n'est imposé
tant que la correspondance est renseignée dans l'interface.

## Règles métier

- **Une ligne = un élève**, avec son inscription et, optionnellement, son compte de connexion.
- **Traitement ligne par ligne** : une ligne en erreur n'empêche pas les autres.
- **Doublons** : matricule ou email en double dans le fichier → ligne rejetée.
- **Mise à jour** : si « Mettre à jour les élèves existants » est actif, un matricule
  connu met à jour la fiche au lieu d'échouer ; l'inscription existante n'est pas dupliquée.
- **Capacité** : si la classe est pleine, l'élève est créé mais l'inscription est ignorée,
  avec un avertissement dans le rapport.
- **Comptes** : créés avec le rôle `ELEVE` et `mustChangePassword = true`.
  L'élève doit choisir son mot de passe à la première connexion.
  Mot de passe par défaut : `Changer1234` (modifiable dans l'interface).
- **Statut** : les inscriptions sont créées « En attente ». Un administrateur peut
  demander des inscriptions « Approuvées » ; ce choix est ignoré pour la scolarité.
- **Audit** : chaque import réel écrit une entrée `STUDENTS_IMPORTED` dans le journal.

## Simulation et rapport

La vérification préalable (`dryRun`) valide toutes les lignes sans rien écrire.
Le rapport affiche :

- nombre de lignes, créations, mises à jour, échecs, comptes et inscriptions créés ;
- le détail ligne par ligne (statut, message d'erreur, avertissements) ;
- un bouton **Télécharger le rapport** (CSV, séparateur `;`, BOM UTF-8 pour Excel).

## API

```
POST /api/import/students
Authorization: Bearer <token>
Rôles autorisés : ADMIN, DIRECTEUR_SCOLARITE
```

Corps : `{ "rows": [ ... ], "options": { "academicYear": "...", "program": "...",
"className": "...", "createAccounts": true, "updateExisting": true,
"enrollmentStatus": "PENDING", "defaultPassword": "Changer1234", "dryRun": false } }`

Réponse : `{ success, message, data: { total, created, updated, failed,
accountsCreated, enrollmentsCreated, dryRun, results: [ ... ] } }`

Limite : 1 à 1000 lignes par import (corps JSON accepté jusqu'à 2 Mo).
