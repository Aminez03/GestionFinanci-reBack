module.exports = (sequelize, DataTypes) => {
  const PersonneMorale = sequelize.define('PersonneMorale', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true
    },
    raisonSociale: {
      type: DataTypes.STRING,
      field: 'raison_sociale'
    },
    matriculeFiscale: {
      type: DataTypes.STRING,
      field: 'matricule_fiscale'
    },
    siteweb: DataTypes.STRING,
    nature: DataTypes.STRING
  }, {
    tableName: 'personne_morale',
    timestamps: false
  });

  PersonneMorale.associate = (models) => {
    PersonneMorale.belongsTo(models.Tiers, { foreignKey: 'id', as: 'tiers' });
    PersonneMorale.hasMany(models.Contact, { foreignKey: 'personne_morale_id', as: 'contacts' });
  };

  return PersonneMorale;
};
