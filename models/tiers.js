

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Tiers = sequelize.define('Tiers', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    type: {
      type: DataTypes.STRING,
      allowNull: false
    },
    adresse: {
      type: DataTypes.STRING,
      allowNull: true
    },
    email: {
      type: DataTypes.STRING,
      allowNull: true
    },
    telephone: {
      type: DataTypes.STRING,
      allowNull: true
    }
  }, {
    tableName: 'tiers',
    timestamps: false
  });

  Tiers.associate = (models) => {
    Tiers.hasMany(models.DocumentCommercial, {
      foreignKey: 'clientId',
      as: 'documents'
    });

    Tiers.hasOne(models.PersonnePhysique, { foreignKey: 'id', as: 'personnePhysique' });
    Tiers.hasOne(models.PersonneMorale, { foreignKey: 'id', as: 'PersonneMorale' });
  };
  

  return Tiers;
}
