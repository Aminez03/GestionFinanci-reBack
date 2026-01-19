module.exports = (sequelize, DataTypes) => {
  const Depense = sequelize.define('Depense', {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    description: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    montant: {
      type: DataTypes.DOUBLE,
      allowNull: false,
    },
    type: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'Divers'
    },
factureAchatId: {
  type: DataTypes.INTEGER,
  allowNull: true,
  field: 'factureachatid', // ✅ ici on met une string, pas une variable
  references: {
    model: 'facture_achat',
    key: 'id',
  },
  onUpdate: 'CASCADE',
  onDelete: 'SET NULL',
},

  }, {
    tableName: 'depenses',
    timestamps: true,
    underscored: true
  });

  Depense.associate = (models) => {
    Depense.belongsTo(models.FactureAchat, {
      foreignKey: 'factureAchatId',
      as: 'factureAchat'
    });
  };

  return Depense;
};
