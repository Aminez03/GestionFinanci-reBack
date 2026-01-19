module.exports = (sequelize, DataTypes) => {
const FactureVente = sequelize.define('FactureVente', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  documentCommercialId: { // ✅ nouvelle colonne pour la relation
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
          model: 'documents_commerciaux',
          key: 'id'
        }
      },
  clientId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'client_id',
    references: {
      model: 'Tiers',
      key: 'id'
    }
  },
  factureId: {                  // <-- Nouvelle colonne factureId
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'facture_id',
      references: {
        model: 'Facture',         // Nom de la table Facture (à adapter si différent)
        key: 'id'
      }
    },
  devisid: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'devis_id',
    references: {
      model: 'Devis',
      key: 'id'
    }
  },
  numero: {
  type: DataTypes.STRING,
  allowNull: false,
  unique: true,
  field: 'numero' // nom de la colonne dans la base
},
    dateCreation: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    },
  statut: {
      type: DataTypes.ENUM(
        'Brouillon',
        'En attente',
        'Payée',
        'Partiellement payée',
        'Annulée'
      ),
      defaultValue: 'Brouillon'
    },
  projet: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'projet'
  },
  totalHT: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    field: 'total_ht'
  },
  totalTVA: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    field: 'total_tva'
  },
  totalTTC: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    field: 'total_ttc'
  },
  timbre: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    field: 'timbre'
  },
  netAPayer: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    field: 'net_a_payer'
  },
  dateLivraison: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'date_livraison'
  }
}, {
  tableName: 'factures_vente',
  timestamps: false
});


  FactureVente.associate = (models) => {
    FactureVente.belongsTo(models.Tiers, {
      foreignKey: 'clientId',
      as: 'client'
    });

    FactureVente.belongsTo(models.Devis, {
      foreignKey: 'devisid',
      as: 'devis'
    });
     FactureVente.belongsTo(models.DocumentCommercial, {
  foreignKey: 'documentCommercialId',
  as: 'documentCommercial'
});

   
    FactureVente.belongsTo(models.Facture, {  // Relation vers Facture via factureId
      foreignKey: 'factureId',
      as: 'facture'
    });

    // Make sure these models exist and are properly defined
    FactureVente.hasMany(models.LigneProduit, {
      foreignKey: 'factureVenteId',
      as: 'lignesProduits'
    });

    FactureVente.hasMany(models.LigneService, {
      foreignKey: 'factureVenteId',
      as: 'lignesServices'
    });

    FactureVente.hasMany(models.Reglement, {
      foreignKey: 'factureId',
      as: 'reglements'
    });
  };

FactureVente.prototype.calculerTotaux = async function () {
  const { LigneProduit, LigneService } = sequelize.models;

  // Inclure le produit/service avec leur TVA
  const lignesProduits = await this.getLignesProduits({
    include: [{ model: sequelize.models.Produit, as: 'produit', include: ['tva'] }]
  });

  const lignesServices = await this.getLignesServices({
    include: [{ model: sequelize.models.Service, as: 'service', include: ['tva'] }]
  });

  let totalHT = 0;
  let totalTVA = 0;

  // Produits
  for (const ligne of lignesProduits) {
    const ht = parseFloat(ligne.sousTotalHT || 0);
    const taux = ligne.produit?.tva?.taux || 0;   // ✅ passer par produit.tva
    const tva = ht * (taux / 100);
    totalHT += ht;
    totalTVA += tva;
  }

  // Services
  for (const ligne of lignesServices) {
    const ht = parseFloat(ligne.montant || 0);
    const taux = ligne.service?.tva?.taux || 0;   // ✅ passer par service.tva
    const tva = ht * (taux / 100);
    totalHT += ht;
    totalTVA += tva;
  }

  const totalTTC = totalHT + totalTVA;
  const timbre = 1;
  const netAPayer = totalTTC + timbre;

  await this.update({ totalHT, totalTVA, totalTTC, timbre, netAPayer });

  return this;
};



  return FactureVente;
};