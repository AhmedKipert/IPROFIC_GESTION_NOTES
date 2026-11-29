# Import des élèves (Excel / CSV / TXT)

## Accès

Direction de la scolarité ou administrateur général :
**Scolarité → Classes et élèves → Importer des élèves**.

C'est le seul parcours d'ajout d'élèves : la création manuelle et la validation
de dossier ont été retirées de l'interface et de l'API.

## Principe

L'import se fait en 4 étapes dans une seule fenêtre :

1. **Fichier source** — `.xlsx`, `.xls`, `.csv` ou `.txt` (première feuille du classeur).
   Un modèle CSV est téléchargeable depuis la fenêtre : séparateur `;`, BOM UTF-8,
   accents préservés pour Excel. Les fichiers texte sont lus en UTF-8 ou UTF-16
   (format « Texte délimité par des tabulations » d'Excel), avec détection
   automatique du séparateur `;`, `,` ou tabulation.
2. **Correspondance des colonnes** — détection automatique des en-têtes français/anglais,
   corrigeable manuellement via une liste déroulante pour chaque champ.
3. **Options** — valeurs par défaut (année, filière, classe), mot de passe initial,
   création des comptes et mise à jour des élèves existants.
4. **Prévision automatique** — dès que le fichier est chargé (et à chaque changement
   de correspondance ou d'options), une simulation s'affiche : lignes à créer, à
   mettre à jour, à rejeter et avertissements. **Aucune écriture en base à cette étape.**
5. **Validation** — le bouton « Valider l’import de N élève(s) » ouvre une confirmation.
   Les écritures ne commencent qu'après cette validation explicite.

Les statuts sont affichés en français : `Sera créé`, `Sera mis à jour`, `Sera rejeté`
en prévision ; `Créé`, `Mis à jour`, `En échec` après validation. Un résumé chiffré
par catégorie est affiché en haut du rapport.

Chaque ligne validée crée directement un **dossier scolaire actif** dans la classe
cible. L'élève est immédiatement disponible pour les notes, les résultats et les
bulletins.

## Colonnes reconnues

| Champ | En-têtes acceptés (exemples) | Obligatoire |
|---|---|---|
| Matricule | Matricule, Matricule élève, INE | oui |
| INA | INA, Identifiant national, Identifiant nationale, ID national apprenant | non |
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
| Numéro de dossier | Numéro de dossier, Numéro inscription | non |
| Date d'ouverture du dossier | Date dossier, Date inscription | non |
| Observation | Observation, Remarque | non |
| Mot de passe initial | Mot de passe, Password | non |

L'**INA** est l'identifiant national de l'apprenant : il alimente les tableaux de
résultats et les attestations. S'il est absent du fichier, l'élève est quand même
importé et la mention « INA non renseigné » apparaît dans les documents.

Les anciens en-têtes « Numéro inscription » et « Date inscription » restent
reconnus pour ne pas casser les fichiers déjà préparés.

Dates acceptées : `AAAA-MM-JJ` ou `JJ/MM/AAAA`.

Les colonnes non reconnues peuvent être ignorées ; aucun en-tête n'est imposé
tant que la correspondance est renseignée dans l'interface.

## Règles métier

- **Une ligne = un élève**, avec son dossier scolaire actif et, optionnellement, son compte de connexion.
- **Traitement ligne par ligne** : une ligne en erreur n'empêche pas les autres.
- **Doublons** : matricule ou email en double dans le fichier → ligne rejetée.
- **Mise à jour** : si « Mettre à jour les élèves existants » est actif, un matricule
  connu met à jour la fiche au lieu d'échouer ; le dossier existant n'est pas dupliqué.
- **Capacité** : si la classe est pleine, l'élève est créé mais le dossier est ignoré,
  avec un avertissement dans le rapport.
- **Comptes** : créés avec le rôle `ELEVE` et `mustChangePassword = true`.
  L'élève doit choisir son mot de passe à la première connexion.
  Mot de passe par défaut : `Changer1234` (modifiable dans l'interface).
- **Audit** : chaque import réel écrit une entrée `STUDENTS_IMPORTED` dans le journal.

## Simulation et rapport

La vérification préalable (`dryRun`) valide toutes les lignes sans rien écrire.
Le rapport affiche :

- nombre de lignes, créations, mises à jour, échecs, comptes et dossiers créés ;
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
"defaultPassword": "Changer1234", "dryRun": false } }`

Réponse : `{ success, message, data: { total, created, updated, failed,
accountsCreated, enrollmentsCreated, dryRun, results: [ ... ] } }`

> Le champ technique `enrollmentsCreated` correspond au nombre de dossiers
> scolaires actifs créés. L'interface l'affiche sous le libellé « dossier(s)
> scolaire(s) créé(s) ».

Limite : 1 à 1000 lignes par import (corps JSON accepté jusqu'à 2 Mo).
