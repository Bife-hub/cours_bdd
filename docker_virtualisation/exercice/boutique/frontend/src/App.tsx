import { FormEvent, useEffect, useState } from "react";

// Ce fichier est FOURNI : vous n'avez pas besoin de le modifier.
// Toutes les requêtes partent vers "/api/..." : c'est nginx (dans le container)
// qui les redirige vers le service backend.

type Produit = {
  produit_id: number;
  nom: string;
  categorie: string;
  prix: number;
  stock: number;
};

type Sante = {
  api: string;
  base_de_donnees: string;
  db_host: string;
};

const formulaireVide = { nom: "", categorie: "", prix: "", stock: "" };

export default function App() {
  const [produits, setProduits] = useState<Produit[]>([]);
  const [sante, setSante] = useState<Sante | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [formulaire, setFormulaire] = useState(formulaireVide);

  async function charger() {
    setErreur(null);
    try {
      const reponseSante = await fetch("/api/health");
      if (!reponseSante.ok) throw new Error(`API : HTTP ${reponseSante.status}`);
      setSante(await reponseSante.json());

      const reponse = await fetch("/api/produits");
      if (!reponse.ok) {
        const corps = await reponse.json().catch(() => null);
        throw new Error(corps?.detail ?? `HTTP ${reponse.status}`);
      }
      setProduits(await reponse.json());
    } catch (e) {
      setSante(null);
      setErreur(e instanceof Error ? e.message : String(e));
    }
  }

  async function ajouter(evenement: FormEvent) {
    evenement.preventDefault();
    setErreur(null);
    const reponse = await fetch("/api/produits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nom: formulaire.nom,
        categorie: formulaire.categorie,
        prix: Number(formulaire.prix),
        stock: Number(formulaire.stock || 0),
      }),
    });
    if (!reponse.ok) {
      setErreur(`Ajout impossible (HTTP ${reponse.status})`);
      return;
    }
    setFormulaire(formulaireVide);
    await charger();
  }

  useEffect(() => {
    charger();
  }, []);

  return (
    <main>
      <h1>Boutique</h1>

      <section className="etat">
        <span className={sante ? "ok" : "ko"}>
          API : {sante ? "connectée" : "injoignable"}
        </span>
        <span className={sante?.base_de_donnees === "ok" ? "ok" : "ko"}>
          Base de données : {sante ? (sante.base_de_donnees === "ok" ? "connectée" : "injoignable") : "?"}
        </span>
        <button onClick={charger}>Rafraîchir</button>
      </section>

      {erreur && <p className="erreur">{erreur}</p>}

      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Nom</th>
            <th>Catégorie</th>
            <th>Prix</th>
            <th>Stock</th>
          </tr>
        </thead>
        <tbody>
          {produits.map((p) => (
            <tr key={p.produit_id}>
              <td>{p.produit_id}</td>
              <td>{p.nom}</td>
              <td>{p.categorie}</td>
              <td>{p.prix.toFixed(2)} €</td>
              <td className={p.stock < 5 ? "critique" : ""}>{p.stock}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Ajouter un produit</h2>
      <form onSubmit={ajouter}>
        <input
          placeholder="Nom"
          required
          value={formulaire.nom}
          onChange={(e) => setFormulaire({ ...formulaire, nom: e.target.value })}
        />
        <input
          placeholder="Catégorie"
          required
          value={formulaire.categorie}
          onChange={(e) => setFormulaire({ ...formulaire, categorie: e.target.value })}
        />
        <input
          placeholder="Prix"
          type="number"
          min="0"
          step="0.01"
          required
          value={formulaire.prix}
          onChange={(e) => setFormulaire({ ...formulaire, prix: e.target.value })}
        />
        <input
          placeholder="Stock"
          type="number"
          min="0"
          value={formulaire.stock}
          onChange={(e) => setFormulaire({ ...formulaire, stock: e.target.value })}
        />
        <button type="submit">Ajouter</button>
      </form>
    </main>
  );
}
