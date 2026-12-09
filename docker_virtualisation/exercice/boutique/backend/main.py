"""API de la boutique (FastAPI + PostgreSQL).

Ce fichier est FOURNI : vous n'avez pas besoin de le modifier.
La connexion à la base se configure uniquement par variables d'environnement.
"""

import os

import psycopg2
import psycopg2.extras
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Paramètres de connexion, lus dans les variables d'environnement
# (valeur par défaut utilisée si la variable n'est pas définie).
DB_CONFIG = {
    "host": os.getenv("DB_HOST", "localhost"),
    "port": int(os.getenv("DB_PORT", "5432")),
    "user": os.getenv("DB_USER", "postgres"),
    "password": os.getenv("DB_PASSWORD", "postgres"),
    "dbname": os.getenv("DB_NAME", "boutique"),
}

app = FastAPI(title="API Boutique")

# Autorise les appels depuis n'importe quelle origine (pratique pour tester).
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class ProduitIn(BaseModel):
    nom: str = Field(min_length=1, max_length=150)
    categorie: str = Field(min_length=1, max_length=100)
    prix: float = Field(ge=0)
    stock: int = Field(default=0, ge=0)


def executer(requete: str, parametres: tuple = ()) -> list[dict]:
    """Ouvre une connexion, exécute la requête, renvoie les lignes, referme."""
    try:
        conn = psycopg2.connect(**DB_CONFIG, connect_timeout=3)
    except psycopg2.OperationalError as erreur:
        raise HTTPException(
            status_code=503,
            detail=f"Base de données injoignable sur {DB_CONFIG['host']}:{DB_CONFIG['port']} ({erreur})",
        )
    try:
        with conn, conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(requete, parametres)
            return cur.fetchall() if cur.description else []
    finally:
        conn.close()


@app.get("/api/health")
def health():
    """Vérifie que l'API tourne et qu'elle arrive à joindre la base."""
    try:
        executer("SELECT 1;")
        base = "ok"
    except HTTPException as erreur:
        base = erreur.detail
    return {"api": "ok", "base_de_donnees": base, "db_host": DB_CONFIG["host"]}


@app.get("/api/produits")
def lister_produits():
    return executer(
        "SELECT produit_id, nom, categorie, prix::float AS prix, stock "
        "FROM produits ORDER BY produit_id;"
    )


@app.post("/api/produits", status_code=201)
def ajouter_produit(produit: ProduitIn):
    lignes = executer(
        "INSERT INTO produits (nom, categorie, prix, stock) VALUES (%s, %s, %s, %s) "
        "RETURNING produit_id, nom, categorie, prix::float AS prix, stock;",
        (produit.nom, produit.categorie, produit.prix, produit.stock),
    )
    return lignes[0]
