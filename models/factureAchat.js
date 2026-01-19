module.exports = (sequelize, DataTypes) => {
  const FactureAchat = sequelize.define('FactureAchat', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    fournisseurId: {
      type: DataTypes.INTEGER,
      allowNull: false,

         field: 'fournisseur_id',
      references: {
        model: 'Tiers',
        key: 'id'
      }
    },
    documentCommercialId: { // ✅ nouvelle colonne pour la relation
          type: DataTypes.INTEGER,
          allowNull: true,
          references: {
            model: 'documents_commerciaux',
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
  numero: {
  type: DataTypes.STRING,
  allowNull: false,
  unique: true,
  field: 'numero' // nom de la colonne dans la base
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

      dateCreation: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
      },
    dateReception: {
      type: DataTypes.DATE,
      allowNull: true,
         field: 'date_reception',
    }
  }, {
    tableName: 'factures_achat',
    timestamps: false
  });

  FactureAchat.associate = (models) => {


     FactureAchat.belongsTo(models.DocumentCommercial, {
      foreignKey: 'documentCommercialId',
      as: 'documentCommercial'
    });

    FactureAchat.belongsTo(models.Facture, {  // Relation vers Facture via factureId
      foreignKey: 'factureId',
      as: 'facture'
    });
    
    FactureAchat.belongsTo(models.Tiers, {
      foreignKey: 'fournisseurId',
      as: 'fournisseur'
    });
    
    FactureAchat.hasMany(models.LigneProduit, {
      foreignKey: 'factureAchatId',
      as: 'lignesProduits'
    });
    
    FactureAchat.hasMany(models.LigneService, {
      foreignKey: 'factureAchatId',
      as: 'lignesServices'
    });
    
    FactureAchat.hasMany(models.Depense, {
      foreignKey: 'factureAchatId',
      as: 'depenses'
    });
  };


  FactureAchat.prototype.calculerTotaux = async function () {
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

  return FactureAchat;
};