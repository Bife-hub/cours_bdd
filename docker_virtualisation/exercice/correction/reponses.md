# Réponses aux questions de l'exercice 1

Les numéros reprennent ceux du [README de l'exercice](../README.md). L'exercice 2 et le bonus donnent directement leurs explications dans le README.

---

## Exercice 1

### Étape 1 : la base de données

**Question 1 : Pourquoi le mot de passe est-il passé avec `-e` au lancement plutôt qu'écrit dans le Dockerfile ?**

Tout ce qui est écrit dans le Dockerfile fait partie de l'image. N'importe qui possédant l'image peut le relire (`docker image inspect`, `docker history`), et une image est faite pour être partagée (Docker Hub, collègues, serveurs).
En passant le mot de passe au lancement :
- il n'est pas stocké dans l'image ;
- la même image peut servir avec des mots de passe différents (développement, test, production).

**Question 2 : Sans `-p 5432:5432`, le backend pourra-t-il joindre la base ? Et vous, avec `psql -h localhost` ?**

- **Le backend : oui.** Les deux containers sont sur le même réseau Docker (`boutique_net`) : ils communiquent directement entre eux, sur tous les ports. L'option `-p` ne sert qu'à ouvrir un port vers la **machine hôte**.
- **Vous, depuis le Codespace : non.** Le port 5432 du container n'est pas publié sur la machine, donc `localhost:5432` ne mène pas à cette base. Pour l'interroger, on passe par le container : `docker exec -it db psql -U postgres -d boutique`.

**Question 3 : Modification de `01_init.sql` : est-elle prise en compte ?**

- **Image reconstruite + nouveau container : oui.** Un nouveau container démarre avec un dossier de données vide : PostgreSQL crée la base et exécute les scripts de `/docker-entrypoint-initdb.d/`, dont la nouvelle version de `01_init.sql`.
- **Container qui réutilise un volume contenant déjà une base : non.** La base existe déjà, les scripts d'initialisation sont ignorés. Il faut soit supprimer le volume (`docker compose down -v`), et donc perdre les données, soit appliquer la modification à la main avec une requête SQL (`ALTER TABLE`, `INSERT`...).

---

### Étape 2 : le backend

**Expérience 1 : `DB_HOST=localhost`**

L'explication est donnée dans l'énoncé. Point à faire retenir : chaque container a son propre réseau isolé, donc **`localhost` dans un container désigne ce container lui-même**. Pour joindre un autre container, on utilise son nom (`db`), pas `localhost`.

**Expérience 2 : le cache des couches**

Après modification de `main.py`, les étapes `FROM`, `WORKDIR`, `COPY requirements.txt` et `RUN pip install` affichent `CACHED`. Seules `COPY main.py` et les suivantes sont refaites.

Docker réutilise une couche tant que ses fichiers d'entrée n'ont pas changé, et reconstruit **tout ce qui suit** la première couche modifiée. En copiant `requirements.txt` seul, avant le code :
- les dépendances (longues à installer) ne sont réinstallées que si `requirements.txt` change ;
- une modification du code, beaucoup plus fréquente, ne reconstruit que la dernière couche : le build prend quelques secondes au lieu de plusieurs dizaines.

Avec un seul `COPY . .` avant le `pip install`, la moindre modification de `main.py` relancerait l'installation de toutes les dépendances.
