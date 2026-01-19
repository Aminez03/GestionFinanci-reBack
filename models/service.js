module.exports = (sequelize, DataTypes) => {
  const Service = sequelize.define('Service', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    tarif: {
      type: DataTypes.FLOAT,
      allowNull: false
    },
    tvaId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'tva_id'
    }
  }, {
    tableName: 'service',
    timestamps: true
  });

  Service.associate = (models) => {
    Service.belongsToMany(models.DocumentCommercial, {
      through: models.LigneService,
      foreignKey: 'serviceid',
      otherKey: 'documentid',
      as: 'documents'
    });

    Service.hasMany(models.LigneService, {
      foreignKey: 'serviceid',
      as: 'lignesServices'
    });

    // Relation avec TVA
    Service.belongsTo(models.Tva, {
      foreignKey: 'tvaId',
      as: 'tva'
    });
  };

  return Service;
};
