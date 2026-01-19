const Sequelize = require('sequelize');
const config = require('../sequelize');
const sequelize = new Sequelize(config);

const models = {
  Tiers: require('./tiers')(sequelize, Sequelize.DataTypes),
  PersonnePhysique:require('./PersonnePhysique')(sequelize, Sequelize.DataTypes),
  PersonneMorale:require('./PersonneMorale')(sequelize, Sequelize.DataTypes),
  Contact:require('./Contact')(sequelize, Sequelize.DataTypes),
  Facture: require('./facture')(sequelize, Sequelize.DataTypes),
  DocumentCommercial: require('./documentCommercial')(sequelize, Sequelize.DataTypes),
  Devis: require('./devis')(sequelize, Sequelize.DataTypes),
  Produit: require('./produit')(sequelize, Sequelize.DataTypes),
  Service: require('./service')(sequelize, Sequelize.DataTypes),
  Tva : require('./Tva')(sequelize, Sequelize.DataTypes),
  Depense: require('./Depense')(sequelize, Sequelize.DataTypes),
  FactureVente: require('./factureVente')(sequelize, Sequelize.DataTypes),
  FactureAchat: require('./factureAchat')(sequelize, Sequelize.DataTypes),
  LigneProduit: require('./LigneProduit')(sequelize, Sequelize.DataTypes),
  LigneService: require('./LigneService')(sequelize, Sequelize.DataTypes),
  Reglement: require('./reglement')(sequelize, Sequelize.DataTypes),
  ReglementCaisse: require('./ReglementCaisse')(sequelize, Sequelize.DataTypes),
  ReglementCompteBancaire: require('./ReglementCompteBancaire')(sequelize, Sequelize.DataTypes)};

// Lancer les associations
Object.values(models).forEach(model => {
  if (model.associate) {
    model.associate(models);
  }
});

module.exports = {
  sequelize,
  Sequelize,
  ...models
};
