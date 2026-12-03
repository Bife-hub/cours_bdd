-- Afficher les commandes avec une colonne supplémentaire indiquant
-- si elles sont "récentes" (après 2025‑01‑01) 
-- ou "anciennes" (avant).
SELECT c.client_id as client_id, max(p.prix) as p_max
    FROM produits p
    INNER JOIN lignes_commandes lc ON p.produit_id=lc.produit_id
    INNER JOIN commandes co ON co.commande_id=lc.commande_id
    INNER JOIN clients c ON c.client_id=co.client_id
    group by c.client_id
    order by 1;


SELECT DISTINCT c.nom as nom_client,p.nom as nom_produit, p.prix
FROM produits p
INNER JOIN lignes_commandes lc ON p.produit_id=lc.produit_id
INNER JOIN commandes co ON co.commande_id=lc.commande_id
INNER JOIN clients c ON c.client_id=co.client_id
INNER JOIN
    (SELECT c.client_id as client_id, max(p.prix) as p_max
    FROM produits p
    INNER JOIN lignes_commandes lc ON p.produit_id=lc.produit_id
    INNER JOIN commandes co ON co.commande_id=lc.commande_id
    INNER JOIN clients c ON c.client_id=co.client_id
    group by c.client_id) sub ON c.client_id=sub.client_id AND sub.p_max=p.prix
Order by 1,2
;


