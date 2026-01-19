
const { DataTypes, Op } = require('sequelize');
module.exports = (sequelize) => {
  const Facture = sequelize.define('Facture', {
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

    numero: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true
    },
    dateCreation: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'date_creation',
    },
    dateEcheance: {
      type: DataTypes.DATE,
      allowNull: true,
       field: 'date_echeance',
    },
    projet: {
      type: DataTypes.STRING,
      allowNull: true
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
      defaultValue: 0,
      field:"total_ht"

    },
    totalTVA: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
         field:"total_tva"

    },
    totalTTC: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
      field:"total_ttc"
    },
    timbre: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0
    },
    netAPayer: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
      field:"net_a_payer"

    },
    type: {
      type: DataTypes.ENUM('achat', 'vente'),
      allowNull: false
    },
  clientId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'clientid',
      references: {
        model: 'Tiers',
        key: 'id'
      }
    },


  }, {
    tableName: 'factures',
  timestamps: false,
      hooks: {
      beforeCreate: async (facture) => {
        facture.numero = await generateFactureNumber(facture.type);
      }
    }
  });
  Facture.associate = (models) => {

       Facture.belongsTo(models.DocumentCommercial, {
      foreignKey: 'documentCommercialId',
      as: 'documentCommercial'
    });
Facture.belongsTo(models.Tiers, { as: 'client', foreignKey: 'clientId' });
Facture.hasMany(models.LigneProduit, { as: 'lignesProduits', foreignKey: 'factureId' });
Facture.hasMany(models.LigneService, { as: 'lignesServices', foreignKey: 'factureId' });

  Facture.hasOne(models.FactureVente, {
    foreignKey: 'factureId',
    as: 'factureVente'
  });
    Facture.hasOne(models.FactureVente, {
    foreignKey: 'factureId',
    as: 'factureAchat'
  });
  }










// Méthode pour calculer les totaux avec taux TVA individuel
Facture.prototype.calculerTotaux = async function () {
  const lignesProduits = await this.getLignesProduits({
    include: [{ model: sequelize.models.Tva, as: 'tva' }]
  });

  const lignesServices = await this.getLignesServices({
    include: [{ model: sequelize.models.Tva, as: 'tva' }]
  });

  let totalHT = 0;
  let totalTVA = 0;

  // Calcul TVA pour chaque ligne de produit
  for (const ligne of lignesProduits) {
    const montantHT = parseFloat(ligne.sousTotalHT || 0);
    const tauxTVA = ligne.tva?.taux || 0;
    totalHT += montantHT;
    totalTVA += montantHT * (tauxTVA / 100);
  }

  // Calcul TVA pour chaque ligne de service
  for (const ligne of lignesServices) {
    const montantHT = parseFloat(ligne.montant || 0);
    const tauxTVA = ligne.tva?.taux || 0;
    totalHT += montantHT;
    totalTVA += montantHT * (tauxTVA / 100);
  }

  const totalTTC = totalHT + totalTVA;
  const timbre = totalTTC >= 5000 ? 5 : 0;
  const netAPayer = totalTTC + timbre;

  await this.update({
    totalHT,
    totalTVA,
    totalTTC,
    timbre,
    netAPayer
  });
};

  // Générer le numéro de facture
  const generateFactureNumber = async (type) => {
    const prefix = type === 'achat' ? 'FAC-ACH-' : 'FAC-VEN-';
    const date = new Date();
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    
    const count = await sequelize.models.Facture.count({
      where: {
        type,
        dateCreation: {
          [Op.between]: [
            new Date(date.getFullYear(), date.getMonth(), 1),
            new Date(date.getFullYear(), date.getMonth() + 1, 0)
          ]
        }
      }
    });

    return `${prefix}${year}${month}${(count + 1).toString().padStart(4, '0')}`;
  };

  return Facture;
};