## 4. Communication avec les containers
La virtualisation permet d’isoler des processus ou des applications de la machine hôte.  
Cette isolation n’est pas totale : il est souvent nécessaire de communiquer avec un container.  
Dans cette partie, nous allons voir comment établir cette communication via le protocole HTTP, en utilisant l’exemple d’ElasticSearch.

### Lancer ElasticSearch
Téléchargez l’image :

```bash
docker image pull elasticsearch:7.2.0
```

### Lancez un container avec les options suivantes :
 - mode détaché (-d)
 - suppression automatique à l’arrêt (--rm)
 - nom : my_es_container
 - variable d’environnement : discovery.type=single-node
 - port exposé : 9200

```bash
docker container run -d --rm \
  -e "discovery.type=single-node" \
  -p 9200:9200 \
  --name my_es_container \
  elasticsearch:7.2.0
```

### Ce que fait l'option `-p` (exposer un port)
L'option `-p port_hôte:port_container` relie un port de la machine hôte à un port du container : tout ce qui arrive sur le port de l'hôte est transmis au container.

<img src="image/exposition_port.svg" alt="Sans -p, le port 9200 de l'hôte est fermé et localhost:9200 est refusé ; avec -p 9200:9200, Docker redirige le port 9200 de l'hôte vers le port 9200 du container" width="800" style="max-width:100%;height:auto;">

ElasticSearch expose une API sur le port 9200. 
Grâce à `-p 9200:9200`, on peut l'interroger depuis la machine hôte avec `localhost` :

```bash
curl -X GET -i http://localhost:9200
```
Sans l'option `-p`, cette requête échouerait : le container possède sa propre adresse IP, distincte de celle de la machine hôte, et aucun port de l'hôte ne lui serait relié.

### Identifier l’adresse IP
Autre possibilité, avec ou sans `-p` : joindre le container directement par son adresse IP. Pour connaître l’IP attribuée au container :

```bash
docker container inspect my_es_container | grep IPAddress
```
Par défaut, la première adresse est 172.17.0.2.  

On peut alors interroger directement l’API :

```bash
curl -X GET -i http://172.17.0.2:9200
```

Dans notre cas, le container a été lancé avec `-p 9200:9200` : on peut donc **aussi** l'interroger avec `localhost`, et les deux commandes renvoient la même réponse :

```bash
curl -X GET -i http://172.17.0.2:9200   # par l'IP du container
curl -X GET -i http://localhost:9200    # par le port 9200 de l'hôte, redirigé vers le container
```

| Adresse | Fonctionne... | Pourquoi |
|---|---|---|
| `172.17.0.2:9200` | avec ou sans `-p`, depuis la machine hôte uniquement | on s'adresse directement au container, sur le réseau Docker |
| `localhost:9200` | seulement avec `-p 9200:9200` | on s'adresse à la machine hôte, qui transmet au container grâce à la redirection de port |

En pratique, on utilise surtout `localhost` et `-p` : l'IP du container peut changer à chaque redémarrage, alors que le port publié reste le même.

### Explications : Tester un service HTTP avec `curl`

La commande ci-dessus permet d'envoyer une requête HTTP de type **GET** vers un service accessible à l'adresse `172.17.0.2` sur le port `9200` :

```bash
curl -X GET -i http://172.17.0.2:9200
```
 - `curl`(ClientURL) : outil en ligne de commande permettant d'interroger un serveur HTTP.  
 - `-X GET` : précise que la requête utilise la méthode HTTP GET (lecture d'informations).  
 - `-i` : affiche les en-têtes HTTP de la réponse ainsi que son contenu.  
 - `172.17.0.2:9200` : adresse IP et port du service cible (souvent un conteneur Docker exécutant Elasticsearch).  

Cette commande est couramment utilisée pour vérifier qu'un service est démarré, accessible sur le réseau et qu'il répond correctement aux requêtes HTTP.

## Conclusion
Les containers sont reliés par défaut au réseau bridge, ce qui leur permet de communiquer entre eux via leur adresse IP.  
Pour qu'ils puissent se joindre par leur nom (préférable : l'IP peut changer à chaque redémarrage), il faut les placer sur un réseau personnalisé, créé avec `docker network create mon_reseau` puis utilisé avec `--network mon_reseau`. Docker Compose crée automatiquement un tel réseau pour les services d'un même fichier.  
Ces réseaux personnalisés permettent aussi d'isoler certains containers des autres.  
Depuis la machine hôte, l’accès se fait via l’adresse IP attribuée par Docker.  
Enfin, il est possible d’exposer directement les ports du container sur la machine grâce aux redirections (-p) ou en utilisant le réseau host, qui supprime l’isolation réseau.

