// models/personne_physique.js
module.exports = (sequelize, DataTypes) => {
  const PersonnePhysique = sequelize.define('PersonnePhysique', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true
    },
    nom: DataTypes.STRING,
    prenom: DataTypes.STRING,
    cin: DataTypes.STRING,
    civilite: DataTypes.STRING,
    nature: {
      type: DataTypes.STRING,
      defaultValue: 'ClientIndividuel'
    }
  }, {
    tableName: 'personne_physique',
    timestamps: false
  });

  PersonnePhysique.associate = (models) => {
    PersonnePhysique.belongsTo(models.Tiers, { foreignKey: 'id', as: 'tiers' });
  };

  return PersonnePhysique;
};
