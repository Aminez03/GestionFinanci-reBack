module.exports = (sequelize, DataTypes) => {
  const LigneProduit = sequelize.define('LigneProduit', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },

    documentid: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'documents_commerciaux',
        key: 'id'
      }
    },

    devisid: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'devis_id', // colonne SQL en snake_case
      references: {
        model: 'devis',
        key: 'id'
      }
    },

    factureVenteId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'facture_vente_id',
      references: {
        model: 'factures_vente',
        key: 'id'
      }
    },
    factureId: {
  type: DataTypes.INTEGER,
  field: 'facture_id', // correspond à la colonne réelle
  references: {
    model: 'factures',
    key: 'id'
  }
},


    factureAchatId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'facture_achat_id',
      references: {
        model: 'factures_achat',
        key: 'id'
      }
    },

    produitid: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'produitid', // ici tu dois vérifier en base, souvent "produitid" ou "produit_id"
      references: {
        model: 'produit',
        key: 'id'
      }
    },

    quantite: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1
    },

    prixUnitaire: {
      type: DataTypes.FLOAT,
      allowNull: false,
      field: 'prix_unitaire'
    },

    remise: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0
    },

    sousTotalHT: {
      type: DataTypes.FLOAT,
      allowNull: false,
      field: 'sous_total_h_t'
    }

  }, {
    tableName: 'ligne_produit',
    timestamps: false,
    underscored: true,

    hooks: {
      beforeValidate: (ligne) => {
        if (ligne.quantite && ligne.prixUnitaire !== undefined) {
          const montantBrut = ligne.quantite * ligne.prixUnitaire;
          const montantRemise = montantBrut * (ligne.remise || 0) / 100;
          ligne.sousTotalHT = montantBrut - montantRemise;
        }
      }
    }
  });

  // Associations
  LigneProduit.associate = models => {
    LigneProduit.belongsTo(models.Produit, {
      foreignKey: 'produitid', // doit correspondre à l’attribut Sequelize (camelCase ou pas) ET au champ dans la base
      as: 'produit'
    });

    LigneProduit.belongsTo(models.DocumentCommercial, {
      foreignKey: 'documentid',
      as: 'document'
    });

    LigneProduit.belongsTo(models.Devis, {
      foreignKey: 'devisid',
      as: 'devis',
      onDelete: 'CASCADE'
    });

    LigneProduit.belongsTo(models.FactureVente, {
      foreignKey: 'factureVenteId',
      as: 'factureVente'
    });

    LigneProduit.belongsTo(models.FactureAchat, {
      foreignKey: 'factureAchatId',
      as: 'factureAchat'
    });

    

     LigneProduit.belongsTo(models.Facture, { foreignKey: 'factureId' , as:'facture'});
  };

  // Méthode instance
  LigneProduit.prototype.calculerSousTotal = function () {
    const montantBrut = this.quantite * this.prixUnitaire;
    const montantRemise = montantBrut * (this.remise || 0) / 100;
    return montantBrut - montantRemise;
  };

  return LigneProduit;
};
