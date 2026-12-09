# Exercice : dockeriser une application complète

## Objectif
Vous recevez une petite application de **boutique en ligne** déjà développée, en trois parties :

| Service | Technologie | Rôle |
|---|---|---|
| `db` | PostgreSQL 15 | stocke la table `produits` |
| `backend` | Python + FastAPI | API qui lit et écrit dans la base (`/api/produits`, `/api/health`) |
| `frontend` | React + TypeScript, servi par nginx | page web qui affiche les produits et permet d'en ajouter |

**Vous n'avez pas à écrire de code applicatif.** Votre travail porte uniquement sur Docker :
- **Exercice 1** : écrire les 3 `Dockerfile`, construire les images et lancer les containers « à la main » avec `docker run` ;
- **Exercice 2** : remplacer toutes ces commandes par un seul fichier `docker-compose.yml`.

```
  Navigateur
      │  http://localhost:8080
      ▼
┌──────────────┐  /api/...   ┌──────────────┐   SQL    ┌──────────────┐
│   frontend   │ ──────────► │   backend    │ ───────► │      db      │
│ nginx :80    │             │ uvicorn :8000│          │ postgres:5432│
└──────────────┘             └──────────────┘          └──────────────┘
        └──────────── même réseau Docker ───────────────────┘
```

Le navigateur ne parle qu'au frontend. C'est nginx, **à l'intérieur** du container frontend, qui transmet les requêtes `/api/...` au container `backend`, qui lui-même interroge le container `db`.

---

## Contenu du dossier

```
boutique/
├── db/
│   ├── init/01_init.sql      # fourni : création et remplissage de la table produits
│   └── Dockerfile            # À COMPLÉTER
├── backend/
│   ├── main.py               # fourni : l'API FastAPI
│   ├── requirements.txt      # fourni : dépendances Python
│   └── Dockerfile            # À COMPLÉTER
├── frontend/
│   ├── src/ ...              # fourni : l'application React
│   ├── package.json          # fourni : dépendances Node
│   ├── nginx.conf            # fourni : configuration du serveur web
│   └── Dockerfile            # À COMPLÉTER
└── docker-compose.yml        # À COMPLÉTER (exercice 2)
```

Chaque fichier à compléter contient des commentaires `TODO` qui indiquent quelle instruction écrire. Le tableau des mots-clefs du Dockerfile se trouve dans le chapitre [6. Créer une image](../06_image_build.md).

Avant de commencer, placez-vous dans le dossier de l'application :
```bash
cd docker_virtualisation/exercice/boutique
```

---

# Exercice 1 : trois Dockerfiles, trois containers

## Étape 0 : créer un réseau Docker
Les trois containers doivent pouvoir se joindre **par leur nom**. Sur le réseau par défaut, ce n'est pas possible ; on crée donc un réseau dédié :

```bash
docker network create boutique_net
```

---

## Étape 1 : la base de données

### 1.1 Compléter `db/Dockerfile`
Trois instructions suffisent : l'image de base, une variable d'environnement, une copie de fichiers.

Pour le `TODO 3`, le commentaire indique le dossier à utiliser : `/docker-entrypoint-initdb.d/`. C'est le même mécanisme que dans le module PostgreSQL : regardez la section `volumes` de [postgresql/docker-compose.yml](../../postgresql/docker-compose.yml). Là-bas, le dossier était **monté** avec un volume ; ici, on le **copie** dans l'image avec `COPY`.

### 1.2 Construire et lancer
```bash
docker build -t boutique-db ./db

docker run -d --name db --network boutique_net \
  -e POSTGRES_PASSWORD=postgres \
  boutique-db
```

### 1.3 Vérifier
```bash
docker logs db
docker exec -it db psql -U postgres -d boutique -c "SELECT * FROM produits;"
```
Vous devez voir 8 produits.

**Questions**
1. Pourquoi le mot de passe est-il passé avec `-e` au lancement plutôt qu'écrit dans le Dockerfile ?
2. On n'a pas utilisé `-p 5432:5432`. Le backend pourra-t-il quand même joindre la base ? Et vous, depuis le terminal du Codespace, avec `psql -h localhost` ?
3. Les scripts d'initialisation ne s'exécutent que si la base n'existe pas encore (dossier de données **vide**). Si vous modifiez `01_init.sql`, reconstruisez l'image et relancez un **nouveau** container, la modification est-elle prise en compte ? Et si le container réutilisait un volume contenant déjà une base ? (Vous le vérifierez à l'étape 2.4 de l'exercice 2.)

---

## Étape 2 : le backend

### 2.1 Compléter `backend/Dockerfile`
Suivez l'ordre des `TODO`. L'API se configure avec les variables d'environnement suivantes (voir le début de `main.py`) :

| Variable | Rôle | Valeur par défaut |
|---|---|---|
| `DB_HOST` | adresse du serveur PostgreSQL | `localhost` |
| `DB_PORT` | port | `5432` |
| `DB_USER` | utilisateur | `postgres` |
| `DB_PASSWORD` | mot de passe | `postgres` |
| `DB_NAME` | nom de la base | `boutique` |

<details>
<summary>Indice : la commande de démarrage</summary>

En ligne de commande, on lancerait l'API ainsi :
```bash
uvicorn main:app --host 0.0.0.0 --port 8000
```
Dans un Dockerfile, on l'écrit sous forme de liste avec `CMD ["programme", "argument1", "argument2", ...]`.
</details>

### 2.2 Construire et lancer
```bash
docker build -t boutique-backend ./backend

docker run -d --name backend --network boutique_net \
  -e DB_HOST=db \
  -p 8000:8000 \
  boutique-backend
```

### 2.3 Vérifier
```bash
curl http://localhost:8000/api/health
curl http://localhost:8000/api/produits
```
`/api/health` doit répondre `"base_de_donnees":"ok"`. Vous pouvez aussi ouvrir le port 8000 dans l'onglet **Ports** du Codespace et ajouter `/docs` à l'URL : FastAPI génère une page pour tester l'API.

### 2.4 Expériences

#### Expérience 1 : que désigne `localhost` dans un container ?
À l'étape 2.3, `curl http://localhost:8000` a fonctionné. Pourquoi ne pas utiliser aussi `localhost` pour la base ? Essayons : relancez le backend avec `DB_HOST=localhost` au lieu de `DB_HOST=db`.

```bash
docker rm -f backend

docker run -d --name backend --network boutique_net \
  -e DB_HOST=localhost \
  -p 8000:8000 \
  boutique-backend

curl http://localhost:8000/api/health
```
L'API répond toujours (`"api":"ok"`), mais `"base_de_donnees"` indique maintenant **injoignable sur localhost:5432**.

`localhost` signifie « la machine sur laquelle je me trouve ». Tout dépend donc de **qui** l'utilise :

| Qui utilise `localhost` ? | Ce que `localhost` désigne | Résultat |
|---|---|---|
| `curl`, dans le terminal du Codespace | le Codespace | ✅ le port 8000 du Codespace est relié au backend grâce à `-p 8000:8000` |
| l'API, dans le container `backend` | le container `backend` lui-même | ❌ aucun PostgreSQL ne tourne dans ce container |

Pour joindre **un autre container**, on utilise son **nom** : `db`.

Remettez le backend dans un état correct avant de continuer :
```bash
docker rm -f backend

docker run -d --name backend --network boutique_net \
  -e DB_HOST=db \
  -p 8000:8000 \
  boutique-backend
```

#### Expérience 2 : le cache des couches
Ajoutez un commentaire dans `main.py`, puis reconstruisez l'image (`docker build -t boutique-backend ./backend`). Quelles étapes affichent `CACHED` ? Pourquoi a-t-on copié `requirements.txt` **avant** `main.py` ?

> **Aller plus loin**
> - **Qu'est-ce qu'uvicorn ?** FastAPI sert à écrire l'API (le code de `main.py`), mais ne sait pas recevoir seul des requêtes HTTP. uvicorn est le **serveur web** qui écoute sur un port (ici 8000) et transmet chaque requête reçue à l'application FastAPI. C'est donc uvicorn que le container lance au démarrage.
> - **Pourquoi `--host 0.0.0.0` ?** Par défaut, uvicorn n'accepte que les connexions venant de l'intérieur de son propre container. `0.0.0.0` lui fait accepter les connexions venant de l'extérieur (redirection `-p`, autres containers).
> - **Comment `backend` trouve-t-il `db` ?** Sur un réseau créé avec `docker network create`, Docker traduit automatiquement le nom d'un container en son adresse IP. C'est pour cela qu'on a créé `boutique_net` à l'étape 0.

---

## Étape 3 : le frontend

Une application React doit d'abord être **compilée** (avec Node), puis les fichiers produits (HTML, JS, CSS) sont **servis** par un serveur web (nginx). Node n'est plus utile une fois la compilation terminée.

On utilise donc un **build multi-étapes** (multi-stage build) : un seul Dockerfile avec deux `FROM`.

```dockerfile
FROM image_de_compilation AS build     # étape 1 : on compile
...
FROM image_finale                      # étape 2 : on repart d'une image propre
COPY --from=build /chemin/des/fichiers/compilés /destination
```
Seule la **dernière** étape constitue l'image finale : tout ce qui a été installé dans l'étape `build` (Node, `node_modules`...) est abandonné.

**Intérêt :** l'image finale ne contient que nginx et les fichiers compilés, sans Node, `node_modules` ni code source. Elle est donc beaucoup plus légère (quelques dizaines de Mo, contre bien plus de 100 Mo avec Node et `node_modules`), plus rapide à télécharger et à démarrer, et plus sûre car elle embarque moins de logiciels.

### 3.1 Créer `frontend/.dockerignore`
Comme un `.gitignore`, ce fichier liste ce que `COPY` doit ignorer. Créez-le avec :
```
node_modules
dist
Dockerfile
.dockerignore
```
- `node_modules` et `dist` : si quelqu'un a lancé `npm install` ou `npm run build` sur sa machine, ces dossiers ne seront pas copiés dans l'image (ils seraient lourds et parfois incompatibles avec Linux Alpine). Ils seront recréés proprement pendant le build.
- `Dockerfile` et `.dockerignore` : ils servent à construire l'image, mais l'application n'en a pas besoin pour fonctionner.

### 3.2 Compléter `frontend/Dockerfile`
Suivez les `TODO`. Lisez aussi les commentaires de `nginx.conf` : ils expliquent où ce fichier doit être copié et pourquoi le container du backend doit s'appeler `backend`.

### 3.3 Construire et lancer
```bash
docker build -t boutique-frontend ./frontend

docker run -d --name frontend --network boutique_net \
  -p 8080:80 \
  boutique-frontend
```

### 3.4 Vérifier
Ouvrez le port **8080** dans l'onglet **Ports** du Codespace (*Open in Browser*), comme pour pgAdmin au chapitre [7](../07_docker_compose.md). Vous devez voir les deux pastilles vertes « API connectée » et « Base de données connectée », la liste des produits, et pouvoir ajouter un produit.

> **Aller plus loin**
> - **Comment le navigateur joint-il l'API ?** Il n'envoie ses requêtes qu'au port 8080, c'est-à-dire à nginx. nginx sert lui-même les pages de l'application et, pour toute adresse commençant par `/api/`, relaie la requête au container `backend` (bloc `location /api/` de `nginx.conf`). Le navigateur ne communique donc jamais directement avec le backend.

---

## Nettoyage de l'exercice 1
```bash
docker rm -f frontend backend db
docker network rm boutique_net
```
Relancez maintenant `docker ps` : plus rien ne tourne. Vous avez tapé une dizaine de commandes pour démarrer l'application, et il faudrait toutes les retaper la prochaine fois... C'est le problème que résout Docker Compose.

---

# Exercice 2 : tout lancer avec Docker Compose

## 2.1 Compléter `docker-compose.yml`
Le fichier contient déjà les trois services et des `TODO`. Traduisez les options des commandes `docker run` de l'exercice 1 en YAML :

| Commande `docker run` | Équivalent dans `docker-compose.yml` | Exemple de syntaxe |
|---|---|---|
| `docker build ./db` | `build:` | <pre>build: ./db</pre> |
| `-e VARIABLE=valeur` | `environment:` | <pre>environment:<br>  VARIABLE_1: valeur1<br>  VARIABLE_2: valeur2</pre> |
| `-p 8080:80` | `ports:` (machine:container) | <pre>ports:<br>  - "8080:80"</pre> |
| `-v mon_volume:/chemin` | `volumes:` dans le service **et** déclaration du volume en bas du fichier | <pre>volumes:<br>  - mon_volume:/chemin</pre>puis, tout en bas, sans indentation :<pre>volumes:<br>  mon_volume:</pre> |
| `--name db` | le **nom du service** | <pre>services:<br>  db:<br>    build: ./db</pre> |
| `docker network create ...` | rien : Compose crée un réseau commun automatiquement | |
| lancer `db` avant `backend` | `depends_on:` | <pre>depends_on:<br>  - db</pre> |

> Attention à l'**indentation** : en YAML, elle définit la structure. Utilisez des espaces (jamais de tabulations), toujours le même nombre (2 par niveau), et alignez les options d'un même service.

Pour la syntaxe, reprenez le `docker-compose.yml` du chapitre [7. Docker Compose](../07_docker_compose.md).

> Contrairement au chapitre 7, ne mettez pas de ligne `version:` en haut du fichier : elle est obsolète avec les versions récentes de Docker Compose (elle provoque seulement un avertissement).

## 2.2 Lancer l'application
```bash
docker compose up -d --build
```
- `-d` : en arrière-plan ;
- `--build` : reconstruire les images si un Dockerfile ou le code a changé.

> `docker compose` (avec un espace) est la syntaxe actuelle. L'ancienne commande `docker-compose` (avec un tiret), utilisée au chapitre 7, fonctionne aussi.

## 2.3 Vérifier
```bash
docker compose ps          # état des 3 services
docker compose logs backend
docker compose logs -f     # suivre tous les logs en direct (Ctrl + C pour quitter)
```
Puis ouvrez le port 8080 comme à l'étape 3.4 et **ajoutez un produit**.

## 2.4 Expérience : la persistance des données
Vous venez d'ajouter un produit. Arrêtez puis relancez l'application :
```bash
docker compose down        # arrête et supprime les containers (et le réseau)
docker compose up -d       # les recrée
```
**Résultat :** le produit ajouté est **toujours là**. `down` supprime les containers, mais **pas les volumes nommés** : le nouveau container `db` retrouve les données dans le volume `pg_data`. Comme la base existe déjà, `01_init.sql` n'est **pas** réexécuté.

Recommencez, cette fois avec l'option `-v` :
```bash
docker compose down -v
docker compose up -d
```
**Résultat :** le produit ajouté a **disparu** et on retrouve les 8 produits de départ. L'option `-v` supprime aussi les volumes : le container `db` démarre avec un dossier de données vide, PostgreSQL recrée la base et **réexécute `01_init.sql`**.

> `docker compose down -v` efface définitivement les données. À utiliser seulement quand on veut repartir de zéro.

## 2.5 Expérience : « démarré » n'est pas « prêt »
Relancez à partir de zéro et regardez immédiatement les logs de la base :
```bash
docker compose down -v
docker compose up -d
docker compose logs -f db
```
Pendant quelques secondes, PostgreSQL crée la base et exécute `01_init.sql`. Ce n'est qu'ensuite qu'apparaît la ligne `database system is ready to accept connections` (Ctrl + C pour quitter les logs).

**Explication :** `depends_on` garantit seulement que le container `db` est **démarré** avant le backend, pas que PostgreSQL est **prêt** à accepter des connexions. Ici ce n'est pas gênant, car l'API se connecte à la base à chaque requête : si vous rafraîchissez la page trop tôt, vous verrez « Base de données injoignable », puis tout rentre dans l'ordre. Une application qui ne se connecterait qu'une seule fois au démarrage, elle, planterait.

> **Aller plus loin** : Docker Compose propose les `healthcheck`, qui permettent d'attendre que la base soit réellement prête avant de démarrer le backend.

## À retenir
- **`DB_HOST: db`** : `db` est le **nom du service**. Compose place tous les services sur un réseau commun, où chaque nom de service est traduit automatiquement en adresse IP (comme `--name db` dans l'exercice 1). Ce n'est pas `localhost`, pour la raison vue dans l'expérience 1 de l'étape 2.4 (exercice 1).
- **Pas de `ports` pour `db`** : seul le backend a besoin de joindre la base, et il passe par le réseau interne de Compose. Sans publication de port, la base n'est **pas joignable depuis l'extérieur** : moins de ports ouverts, c'est moins de portes d'entrée pour un attaquant. (Et pas de conflit avec le PostgreSQL du module `postgresql/`, qui utilise déjà le port 5432.)

---

## Bonus : sortir les mots de passe du fichier
Les mots de passe sont écrits en clair dans `docker-compose.yml`, qui sera commité dans Git. On peut les déplacer dans un fichier `.env`.

1. Créez un fichier `.env` à côté de `docker-compose.yml` :
   ```
   POSTGRES_PASSWORD=un_mot_de_passe_solide
   ```
2. Dans `docker-compose.yml`, remplacez les mots de passe par `${POSTGRES_PASSWORD}`, pour `db` **et** pour `backend` :
   ```yaml
     db:
       environment:
         POSTGRES_USER: postgres
         POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}

     backend:
       environment:
         DB_PASSWORD: ${POSTGRES_PASSWORD}
         # ... autres variables inchangées
   ```
3. Repartez d'une base vide, car le mot de passe n'est lu qu'à la création de la base :
   ```bash
   docker compose down -v
   docker compose up -d
   ```

Compose lit automatiquement le fichier `.env` du dossier et remplace `${POSTGRES_PASSWORD}` par sa valeur : la base et le backend utilisent le même mot de passe, sans qu'il soit écrit dans `docker-compose.yml`.

**Ne commitez jamais le fichier `.env`** : un fichier commité reste dans l'historique Git pour toujours, même s'il est supprimé ensuite, et un dépôt peut devenir public. Ajoutez `.env` au `.gitignore`, et commitez à la place un fichier `.env.example` qui liste les variables à définir, sans les vraies valeurs.

---

## Dépannage

| Symptôme | Piste |
|---|---|
| `Bind for 0.0.0.0:8000 failed: port is already allocated` | Un autre container utilise déjà ce port : `docker ps`, puis `docker rm -f <nom>` ou `docker compose down`. |
| `Conflict. The container name "/db" is already in use` | Le container de l'essai précédent existe encore : `docker rm -f db`. |
| Le frontend s'arrête aussitôt, `docker logs frontend` affiche `host not found in upstream "backend"` | nginx ne trouve pas le backend : il doit être lancé **avant**, s'appeler `backend` et être sur le même réseau. |
| `/api/health` affiche une base injoignable | Vérifier `DB_HOST`, que `db` tourne (`docker ps`) et que les deux containers sont sur le même réseau. |
| `relation "produits" does not exist` | Le script d'init n'a pas été exécuté : il ne tourne qu'avec un volume **vide**. `docker compose down -v` puis `up`. |
| La page s'affiche mais l'ancienne version reste | Oubli de `--build` : `docker compose up -d --build`. |

---

## Correction
Une correction est disponible dans le dossier [correction/](correction/) : les trois `Dockerfile`, le `.dockerignore` du frontend, le `docker-compose.yml` et les [réponses aux questions de l'exercice 1](correction/reponses.md). Pour l'utiliser, copiez ces fichiers aux mêmes emplacements dans `boutique/`.
