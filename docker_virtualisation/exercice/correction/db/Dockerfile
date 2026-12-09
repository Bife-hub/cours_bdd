FROM postgres:15

# Nom de la base créée au premier démarrage.
# Le mot de passe n'est PAS mis dans l'image : il est fourni au lancement (-e ou docker-compose).
ENV POSTGRES_DB=boutique

# Tous les .sql de ce dossier sont exécutés au premier démarrage du container.
COPY init/ /docker-entrypoint-initdb.d/
