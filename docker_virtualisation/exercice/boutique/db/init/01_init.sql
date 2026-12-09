-- Script d'initialisation de la base "boutique"
-- Exécuté automatiquement par l'image postgres au PREMIER démarrage du container
-- (tous les fichiers .sql placés dans /docker-entrypoint-initdb.d/).

CREATE TABLE produits (
    produit_id SERIAL PRIMARY KEY,
    nom        VARCHAR(150)  NOT NULL,
    categorie  VARCHAR(100)  NOT NULL,
    prix       NUMERIC(10,2) NOT NULL CHECK (prix >= 0),
    stock      INT           NOT NULL DEFAULT 0 CHECK (stock >= 0)
);

INSERT INTO produits (nom, categorie, prix, stock) VALUES
('Macbook pro 2025',      'Informatique', 1899.99, 10),
('Samsung Galaxy S25',    'Téléphonie',    999.99, 25),
('Bose QuietComfort',     'Son',           179.99, 50),
('Logitech MX Keys',      'Informatique',  119.99, 20),
('Canon EOS R8',          'Image',        1899.99,  8),
('Kindle Paperwhite',     'Lecture',       149.99, 25),
('Nintendo Switch 2',     'Gaming',        399.99, 50),
('Câble USB-C Anker',     'Accessoires',    19.99,  3);
