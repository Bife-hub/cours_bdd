FROM python:3.12-slim

WORKDIR /app

# D'abord les dépendances seules : tant que requirements.txt ne change pas,
# Docker réutilise cette couche en cache et ne relance pas pip install.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Puis le code, qui change souvent.
COPY main.py .

EXPOSE 8000

# 0.0.0.0 : écouter sur toutes les interfaces du container.
# Avec 127.0.0.1, l'API ne serait joignable que depuis l'intérieur du container.
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
