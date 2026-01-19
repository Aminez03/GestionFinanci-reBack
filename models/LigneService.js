module.exports = (sequelize, DataTypes) => {
  const LigneService = sequelize.define('LigneService', {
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
      references: {
        model: 'devis',
        key: 'id'
      },
      onDelete: 'CASCADE'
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
    factureAchatId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'facture_achat_id',
      references: {
        model: 'factures_achat',
        key: 'id'
      }
    },
    serviceid: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'service',
        key: 'id'
      }
    },
    duree: {
      type: DataTypes.FLOAT,
      allowNull: false,
      comment: 'Durée en heures'
    },
    tarifhoraire: {
      type: DataTypes.FLOAT,
      allowNull: false
    },
    montant: {
      type: DataTypes.FLOAT,
      allowNull: false,
      comment: 'Montant HT de la ligne (duree * tarifHoraire)'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Description complémentaire du service'
    },
    factureId: {
  type: DataTypes.INTEGER,
  field: 'facture_id', // correspond à la colonne réelle
  references: {
    model: 'factures',
    key: 'id'
  }
}

  }, {
    tableName: 'ligne_service',
    timestamps: false,
    hooks: {
      beforeValidate: (ligne) => {
        if (ligne.duree && ligne.tarifhoraire) {
          ligne.montant = ligne.duree * ligne.tarifhoraire;
        }
      }
    }
  });

  LigneService.associate = models => {
    LigneService.belongsTo(models.Service, {
      foreignKey: 'serviceid',
      as: 'service'
    });

    LigneService.belongsTo(models.DocumentCommercial, {
      foreignKey: 'documentid',
      as: 'document'
    });

    LigneService.belongsTo(models.Devis, {
      foreignKey: 'devisid',
      as: 'devis',
      onDelete: 'CASCADE'
    });

    LigneService.belongsTo(models.FactureVente, {
      foreignKey: 'factureVenteId',
      as: 'factureVente'
    });

    LigneService.belongsTo(models.FactureAchat, {
      foreignKey: 'factureAchatId',
      as: 'factureAchat'
    });

    LigneService.belongsTo(models.Facture, { foreignKey: 'factureId' , as:'facture'});

  };

  // Méthode d'instance pour calculer le montant
  LigneService.prototype.calculerMontant = function () {
    return this.duree * this.tarifhoraire;
  };

  return LigneService;
};
