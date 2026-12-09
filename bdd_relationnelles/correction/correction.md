# Exercice : Gestion d’une bibliothèque universitaire

## Objectif
Modéliser le schéma relationnel d’une base de données permettant de gérer les emprunts de livres dans une bibliothèque universitaire.

---

## Contexte
Une bibliothèque souhaite suivre les livres disponibles, les étudiants qui les empruntent, et les dates d’emprunt et de retour. Elle veut aussi connaître les auteurs des livres et les départements auxquels les étudiants appartiennent.

---

## Données à modéliser

Entités principales
- Livre
  - id (clé primaire)
  - titre
  - année_publication
  - auteur_id (clé étrangère vers Auteur)

- Auteur
  - id (clé primaire)
  - nom
  - nationalité

- Étudiant
  - id (clé primaire)
  - nom
  - prénom
  - email
  - cursus_id (clé étrangère vers Cursus)

- Cursus
  - id (clé primaire)
  - nom
  - responsable

- Emprunt
  - id (clé primaire)
  - livre_id (clé étrangère vers Livre)
  - etudiant_id (clé étrangère vers Étudiant)
  - date_emprunt
  - date_retour

---

## Relations à représenter
- Un auteur peut avoir écrit plusieurs livres (relation un-à-plusieurs).
- Un livre peut être emprunté plusieurs fois, mais un emprunt concerne un seul livre et un seul étudiant (relation plusieurs-à-plusieurs via la table Emprunt).
- Un étudiant appartient à un seul cursus, mais un cursus peut avoir plusieurs étudiants (relation un-à-plusieurs).

---

## Contraintes à intégrer
- Les clés primaires et étrangères.
- Les types de relations (1:N, N:N).
- Les options ON DELETE (CASCADE ou SET NULL selon les cas).
- Atomicité des attributs (pas de listes dans une cellule).

---

## Outil recommandé pour créer le schéma
Utilisez [dbdiagram.io](https://dbdiagram.io/home) — un outil gratuit et intuitif pour créer des schémas relationnels en ligne.

> Vous pouvez y décrire votre modèle en pseudo-SQL comme ceci :
```sql
Table livre {
  id int [pk]
  titre varchar
  année_publication int
  auteur_id int [ref: > auteur.id]
}

Table auteur {
  id int [pk]
  nom varchar
  nationalité varchar
}

Table etudiant {
  id int [pk]
  nom varchar
  prénom varchar
  email varchar
  cursus_id int [ref: > cursus.id]
}

Table cursus {
  id int [pk]
  nom varchar
  responsable varchar
}

Table emprunt {
  id int [pk]
  livre_id int [ref: > livre.id]
  etudiant_id int [ref: > etudiant.id]
  date_emprunt date
  date_retour date
}
```

---

### Livrables attendus
- Un schéma relationnel clair avec les entités, attributs, clés et relations.
- Une capture ou export du schéma depuis dbdiagram.io.
- Une brève justification des choix de modélisation (relations, contraintes, etc.).

Creation des tables dans postgres:
```sql
-- Table Auteur
DROP TABLE IF EXISTS auteur CASCADE;
CREATE TABLE auteur (
    id SERIAL PRIMARY KEY,
    nom VARCHAR(255) NOT NULL,
    nationalite VARCHAR(100)
);

-- Table Livre
DROP TABLE IF EXISTS livre CASCADE;
CREATE TABLE livre (
    id SERIAL PRIMARY KEY,
    titre VARCHAR(255) NOT NULL,
    annee_publication INT,
    auteur_id INT REFERENCES auteur(id)
        ON DELETE SET NULL
);

-- Table Cursus
DROP TABLE IF EXISTS cursus CASCADE;
CREATE TABLE cursus (
    id SERIAL PRIMARY KEY,
    nom VARCHAR(255) NOT NULL,
    responsable VARCHAR(255)
);

-- Table Etudiant
DROP TABLE IF EXISTS etudiant CASCADE;
CREATE TABLE etudiant (
    id SERIAL PRIMARY KEY,
    nom VARCHAR(255) NOT NULL,
    prenom VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE,
    cursus_id INT REFERENCES cursus(id)
        ON DELETE SET NULL
);

-- Table Emprunt
DROP TABLE IF EXISTS emprunt CASCADE;
CREATE TABLE emprunt (
    id SERIAL PRIMARY KEY,
    livre_id INT REFERENCES livre(id)
        ON DELETE CASCADE,
    etudiant_id INT REFERENCES etudiant(id)
        ON DELETE CASCADE,
    date_emprunt DATE NOT NULL,
    date_retour DATE
);
```
## Explications
 - `SERIAL` → génère automatiquement un entier auto‑incrémenté (id).
 - `ON DELETE SET NULL` → si un auteur ou cursus est supprimé, les références deviennent NULL (on garde l’historique).
 - `ON DELETE CASCADE` → si un livre ou étudiant est supprimé, les emprunts associés disparaissent aussi.
 - `UNIQUE` sur email → garantit qu’un étudiant n’a pas deux fois la même adresse.
 - Les `VARCHAR` ont des tailles indicatives (tu peux ajuster selon ton besoin).

## insérer quelques enregistrements de test dans chacune des tables du schéma:
```sql
-- =========================
-- Insertion dans Auteur
-- =========================
INSERT INTO auteur (nom, nationalite) VALUES
('Victor Hugo', 'Française'),
('Jane Austen', 'Anglaise'),
('Albert Camus', 'Française');

-- =========================
-- Insertion dans Livre
-- =========================
INSERT INTO livre (titre, annee_publication, auteur_id) VALUES
('Les Misérables', 1862, 1),
('Pride and Prejudice', 1813, 2),
('L’Étranger', 1942, 3);

-- =========================
-- Insertion dans Cursus
-- =========================
INSERT INTO cursus (nom, responsable) VALUES
('Informatique', 'Dr. Dupont'),
('Lettres Modernes', 'Mme Martin'),
('Philosophie', 'Dr. Bernard');

-- =========================
-- Insertion dans Etudiant
-- =========================
INSERT INTO etudiant (nom, prenom, email, cursus_id) VALUES
('Durand', 'Alice', 'alice.durand@example.com', 1),
('Moreau', 'Jean', 'jean.moreau@example.com', 2),
('Petit', 'Sophie', 'sophie.petit@example.com', 3);

-- =========================
-- Insertion dans Emprunt
-- =========================
INSERT INTO emprunt (livre_id, etudiant_id, date_emprunt, date_retour) VALUES
(1, 1, '2025-11-01', '2025-11-15'),
(2, 2, '2025-11-05', NULL),   -- pas encore rendu
(3, 3, '2025-11-10', '2025-11-20');
```
