module.exports = (sequelize, DataTypes) => {
  const ReglementCompteBancaire = sequelize.define('ReglementCompteBancaire', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    reglementId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field:'reglement_id',
      references: {
        model: 'Reglements',
        key: 'id'
      }
    },
    rib: {
      type: DataTypes.STRING,
      allowNull: false
    },
    banque: {
      type: DataTypes.STRING,
      allowNull: false
    },
    solde: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false
    }
  }, {
    tableName: 'reglement_compte_bancaire',
    timestamps: false
  });

  ReglementCompteBancaire.associate = (models) => {
    ReglementCompteBancaire.belongsTo(models.Reglement, {
      foreignKey: 'reglementId',
      as: 'reglement'
    });
  };

  return ReglementCompteBancaire;
};