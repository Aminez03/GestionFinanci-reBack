const express = require("express");
const app = express();
const cors = require("cors");
require("dotenv").config();
const pool = require("./db");

// Middleware
app.use(cors());
app.use(express.json());

// Routes d'API
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const roleRoutes = require("./routes/roleRoutes");
const tiersRoutes = require('./routes/tiersRoutes');
const personnePhysiqueRoutes = require('./routes/personnePhysiqueRoutes');
const personneMoraleRoutes = require('./routes/personneMoraleRoutes');
const contactRoutes = require('./routes/contactRoutes');


const serviceRoutes = require('./routes/serviceRoutes');
const produitRoutes = require('./routes/produitRoutes');
const tvaRoutes = require('./routes/tvaRoutes');
const documentRoutes = require('./routes/documentRoutes');
const factureAchatRoutes = require('./routes/factureAchatRoutes');
const factureVenteRoutes = require('./routes/factureVenteRoutes');
const factureRoutes = require('./routes/factureRoutes');

const devisRoutes = require('./routes/devisRoutes');


const reglementRoutes = require('./routes/reglementRoutes');
const depenseRoutes = require('./routes/depenseRoutes');
// Montage des routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/roles", roleRoutes);
app.use("/api/tiers", tiersRoutes);


app.use("/api/personnes-physiques", personnePhysiqueRoutes);
app.use("/api/personnes-morales", personneMoraleRoutes);
app.use("/api/contacts", contactRoutes);


app.use('/api/documents', documentRoutes); 
app.use('/api/devis', devisRoutes);
app.use('/api/factures', factureRoutes); 
app.use('/api/facturesAchat', factureAchatRoutes);
app.use('/api/facturesVente', factureVenteRoutes);


app.use('/api/services', serviceRoutes);
app.use('/api/produits', produitRoutes);

app.use('/api/reglements', reglementRoutes);

app.use('/api/tva', tvaRoutes);


app.use('/api/depenses', depenseRoutes);
// Route de test
app.get("/api/health", async (req, res) => {
  try {
    const dbResult = await pool.query("SELECT NOW()");
    res.json({
      status: "healthy",
      dbStatus: "connected",
      currentTime: dbResult.rows[0].now,
      environment: process.env.NODE_ENV || "development"
    });
  } catch (err) {
    console.error("Health check failed:", err);
    res.status(500).json({
      status: "unhealthy",
      dbStatus: "disconnected",
      error: err.message
    });
  }
});

// Gestion des erreurs 404 (doit venir APRÈS toutes les routes)
app.use((req, res, next) => {
  res.status(404).json({ 
    message: "Route non trouvée",
    requestedUrl: req.originalUrl,
    availableEndpoints: [
      "/api/auth",
      "/api/users",
      "/api/roles",
      "/api/tiers",
      "/api/personnes-physiques",
      "/api/personnes-morales",
      "/api/contacts",
      "/api/health",
      "/api/documents",
      "/api/factures"

    ]
  });
});

// Gestion des erreurs globales
app.use((err, req, res, next) => {
  console.error("Erreur globale:", err.stack);
  res.status(500).json({ 
    message: "Une erreur est survenue",
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Test de connexion à la base de données et démarrage du serveur
const PORT = process.env.PORT || 5000;
app.listen(PORT, async () => {
  await testDbConnection();
  console.log(`🚀 Serveur lancé sur le port ${PORT}`);
  console.log(`🌍 Environnement: ${process.env.NODE_ENV || "development"}`);
});

// Fonctions pour la base de données
async function testDbConnection() {
  try {
    const res = await pool.query("SELECT NOW()");
    console.log("✅ Connexion à la base de données réussie:", res.rows[0].now);
    await verifyEssentialTables();
  } catch (err) {
    console.error("❌ Erreur de connexion à la base de données:", err);
    process.exit(1);
  }
}

async function verifyEssentialTables() {
  const requiredTables = ['users', 'roles'];
  try {
    for (const table of requiredTables) {
      const res = await pool.query(
        `SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = $1)`,
        [table]
      );
      if (!res.rows[0].exists) {
        console.error(`❌ Table manquante: ${table}`);
        await createEssentialTables();
        break;
      }
    }
  } catch (err) {
    console.error("Erreur lors de la vérification des tables:", err);
  }
}

async function createEssentialTables() {
  try {
    console.log("🛠 Création des tables manquantes...");
    
    await pool.query(`
      CREATE TABLE IF NOT EXISTS roles (
        id SERIAL PRIMARY KEY,
        name VARCHAR(50) UNIQUE NOT NULL,
        permissions TEXT[] NOT NULL DEFAULT '{}',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL DEFAULT 'user',
        avatar VARCHAR(255),
        telephone VARCHAR(20),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (role) REFERENCES roles(name) ON UPDATE CASCADE
      )
    `);
    
    await pool.query(`
      INSERT INTO roles (name, permissions) 
      VALUES ('admin', ARRAY['create', 'read', 'update', 'delete', 'manage_users', 'manage_roles'])
      ON CONFLICT (name) DO NOTHING
    `);
    
    await pool.query(`
      INSERT INTO roles (name, permissions) 
      VALUES ('user', ARRAY['read', 'update_own_profile'])
      ON CONFLICT (name) DO NOTHING
    `);
    
    console.log("✅ Tables créées avec succès");
  } catch (err) {
    console.error("❌ Erreur lors de la création des tables:", err);
    process.exit(1);
  }
}