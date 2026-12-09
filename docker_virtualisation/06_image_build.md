## 6. Créer une image Docker pour interroger PostgreSQL
### 1. Préparer le dossier de travail
```bash
mkdir my_postgres_image
cd my_postgres_image
```

### 2. Créer le script Python
Dans le fichier query.py :

```python
import psycopg2

# Connexion à la base
conn = psycopg2.connect(
    host="localhost",
    port=5432,
    user="postgres",
    password="postgres",
    dbname="ecommerce"
)

cur = conn.cursor()
cur.execute("SELECT * FROM clients;")
rows = cur.fetchall()

for row in rows:
    print(row)

cur.close()
conn.close()
```

### 3. Écrire le Dockerfile
Dans le tableau suivant, vous trouverez des informations sur les principales commandes qui peuvent être utilisées dans un dockerfile.

|Mot-clef|Utilisation|Exemple|
|--------|-----------|-------|
|FROM image_name:tag	|pour choisir l'image de base|`FROM python:3.11-alpine`|
|RUN bash_command	|pour exécuter une commande bash pendant la construction de l'image|`RUN pip install psycopg2-binary`|
|COPY path_to_local_file path_to_file_in_the_image	|pour copier un fichier ou un dossier depuis la machine hôte vers l'image|`COPY query.py /app/query.py`|
|ADD path_to_local_file path_to_file_in_the_image	|comme COPY, mais sait aussi décompresser une archive `.tar` ou télécharger une URL (on préfère COPY pour une simple copie)|`ADD donnees.tar.gz /app/donnees/`|
|WORKDIR path_in_the_image	|pour changer le dossier courant (créé s'il n'existe pas). Les instructions suivantes (`COPY`, `RUN`, `CMD`...) s'exécutent dans ce dossier : on peut alors le désigner par `.`|`WORKDIR /app` puis `COPY query.py .` (copie dans `/app/query.py`)|
|EXPOSE port	|pour indiquer le port sur lequel le container écoute (documentation : l'ouverture réelle se fait avec `-p` au lancement)|`EXPOSE 8000`|
|CMD ["commande", "argument", ...]	|pour choisir la commande utilisée au démarrage du container|`CMD ["python3", "query.py"]`|
|ENTRYPOINT ["commande", ...]	|pour fixer le programme lancé au démarrage ; les arguments de CMD ou de `docker run` lui sont ajoutés|`ENTRYPOINT ["python3"]`|
|ENV variable=value	|pour définir des variables d'environnement|`ENV DB_HOST=localhost`|
|VOLUME [mounting_point]	|pour créer des points de montage (dossiers dont les données sont conservées hors du container)|`VOLUME ["/app/data"]`|
|LABEL cle=valeur	|pour ajouter des métadonnées à l'image|`LABEL auteur="prenom.nom" version="1.0"`|

On utilise alpine pour une image légère, et on installe psycopg2-binary :
```bash
vim Dockerfile
```

puis écrire dedans:
```dockerfile
FROM python:3.11-alpine

# Installer psycopg2
RUN pip install psycopg2-binary

# Copier le script dans l'image
WORKDIR /app
COPY query.py .
# Équivalent, en écrivant le chemin complet (fonctionne aussi) :
# COPY query.py /app/query.py

# Définir la commande de démarrage
CMD ["python3", "query.py"]
```

### 4. Construire l’image
```bash
docker image build . -t my_postgres_query:latest
```
L'option `-t` signifie tag. Elle sert à donner un nom et éventuellement une version (tag) à l'image Docker créée lors du build.

### 5. Lancer le container
Attention : le container doit pouvoir accéder à ta base PostgreSQL.

Si PostgreSQL tourne sur ta machine hôte, il faut utiliser l’option --network host (Linux uniquement) ou bien créer un réseau Docker et y connecter le container. Exemple :

```bash
docker run --rm --network host my_postgres_query:latest
```
|Élément|Signification|
|-------|-------------|
|`docker run`|Crée et démarre un conteneur à partir d'une image Docker.|
|`--rm`|Supprime automatiquement le conteneur lorsqu'il s'arrête.|
|`--network host`|Utilise directement le réseau de la machine hôte au lieu d'un réseau Docker isolé.|
|`my_postgres_query:latest`|Nom et tag de l'image à exécuter.|

### 6. Résultat attendu
Le container exécute query.py au démarrage et affiche toutes les lignes de la table clients.

## À retenir
Le Dockerfile définit l’image (base Alpine + Python + psycopg2).

Le script Python est copié dans l’image et exécuté automatiquement.

La communication avec PostgreSQL nécessite que le container soit sur le bon réseau (--network host ou réseau Docker partagé).
