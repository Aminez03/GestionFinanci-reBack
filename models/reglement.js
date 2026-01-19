module.exports = (sequelize, DataTypes) => {
  const Reglement = sequelize.define('Reglement', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    date: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    montant: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false
    },
    modePaiement: {
      type: DataTypes.STRING,
      allowNull: false,
      field: 'mode_paiement' // Maps to mode_paiement column in database
    },
    type: {
      type: DataTypes.ENUM('caisse', 'compte_bancaire'),
      allowNull: false
    },
    factureId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'facture_vente_id', // Maps to facture_vente_id column
      references: {
        model: 'factures_vente',
        key: 'id'
      }
    }
  }, {
    tableName: 'reglements',
    timestamps: false,
 
  });

  Reglement.associate = (models) => {
    Reglement.belongsTo(models.FactureVente, {
      foreignKey: 'factureId',
      as: 'facture'
    });
  };

  // Instance methods
  Reglement.prototype.getDetails = async function() {
    if (this.type === 'caisse') {
      return this.getReglementCaisse();
    } else if (this.type === 'compte_bancaire') {
      return this.getReglementCompteBancaire();
    }
    return null;
  };

  // Static methods
  Reglement.findByFactureVenteId = async function(factureVenteId) {
    return this.findAll({
      where: { factureId: factureVenteId },
      order: [['date', 'DESC']],
      include: [
        {
          association: 'facture',
          attributes: ['reference']
        }
      ]
    });
  };

  Reglement.getTotalRegle = async function(factureVenteId) {
    const result = await this.sum('montant', {
      where: { factureId: factureVenteId }
    });
    return result || 0;
  };

  Reglement.findAllPaginated = async function({ page = 1, limit = 10, type } = {}) {
    const offset = (page - 1) * limit;
    const where = type ? { type } : {};
    
    const { count, rows } = await this.findAndCountAll({
      where,
      limit,
      offset,
      order: [['date', 'DESC']],
      include: [
        {
          association: 'facture',
          attributes: ['reference']
        }
      ]
    });
    
    return {
      data: rows,
      pagination: {
        total: count,
        page: parseInt(page),
        pages: Math.ceil(count / limit),
        limit: parseInt(limit)
      }
    };
  };

  Reglement.getStatistiques = async function(periode) {
    let where = {};
    if (periode === 'mois') {
      where.date = {
        [sequelize.Op.gte]: sequelize.literal('date_trunc(\'month\', CURRENT_DATE)')
      };
    } else if (periode === 'annee') {
      where.date = {
        [sequelize.Op.gte]: sequelize.literal('date_trunc(\'year\', CURRENT_DATE)')
      };
    }

    return this.findAll({
      where,
      attributes: [
        'type',
        [sequelize.fn('COUNT', sequelize.col('id')), 'nombre'],
        [sequelize.fn('SUM', sequelize.col('montant')), 'total']
      ],
      group: ['type']
    });
  };

  return Reglement;
};