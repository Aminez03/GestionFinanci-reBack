

module.exports = (sequelize, DataTypes) => {
  const Tva = sequelize.define('Tva', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    taux: {
      type: DataTypes.FLOAT,
      allowNull: false
    },
        description: {
      type: DataTypes.STRING,
      allowNull: true
    }
  }, {
    tableName: 'tva',
    timestamps: false
  });

  Tva.associate = (models) => {
    Tva.hasMany(models.Produit, { foreignKey: 'tva_id', as: 'produits' });
    Tva.hasMany(models.Service, { foreignKey: 'tva_id', as: 'services' });
  };

  return Tva;
};
