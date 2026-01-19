// models/contact.js
module.exports = (sequelize, DataTypes) => {
  const Contact = sequelize.define('Contact', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    nom: DataTypes.STRING,
    fonction: DataTypes.STRING,
    email: DataTypes.STRING,
    tel: DataTypes.STRING,
    personne_morale_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    }
  }, {
    tableName: 'contact',
    timestamps: false
  });

  Contact.associate = (models) => {
    Contact.belongsTo(models.PersonneMorale, { foreignKey: 'personne_morale_id', as: 'personneMorale' });
  };

  return Contact;
};
