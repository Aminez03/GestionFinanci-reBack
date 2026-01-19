module.exports = (sequelize, DataTypes) => {
  const ReglementCaisse = sequelize.define('ReglementCaisse', {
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
    solde: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false
    }
  }, {
    tableName: 'reglement_caisse',
    timestamps: false
  });

  ReglementCaisse.associate = (models) => {
    ReglementCaisse.belongsTo(models.Reglement, {
      foreignKey: 'reglementId',
      as: 'reglement'
    });
  };

  return ReglementCaisse;
};