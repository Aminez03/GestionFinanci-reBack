const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const DocumentCommercial = sequelize.define('DocumentCommercial', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    numero: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    dateCreation: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    },
    projet: {
      type: DataTypes.STRING,
      allowNull: true
    },
    statut: {
      type: DataTypes.ENUM('Brouillon', 'En attente', 'Validé', 'Payé', 'Annulé', 'Converti en facture'),
      defaultValue: 'Brouillon'
    },
    type: {
      type: DataTypes.ENUM('devis', 'facture'),
      allowNull: false
    },
    totalHT: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0
    },
    totalTVA: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0
    },
    totalTTC: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0
    },
    timbre: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0
    },
    netAPayer: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0
    },
    clientId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Tiers',
        key: 'id'
      }
    }
  }, {
    tableName: 'documents_commerciaux',
    timestamps: true,
  });

  // Associations
  DocumentCommercial.associate = (models) => {
    DocumentCommercial.hasMany(models.LigneProduit, {
      foreignKey: 'documentid',
      as: 'lignesProduits',
      onDelete: 'CASCADE'
    });

    DocumentCommercial.hasMany(models.LigneService, {
      foreignKey: 'documentid',
      as: 'lignesServices',
      onDelete: 'CASCADE'
    });

    DocumentCommercial.belongsTo(models.Tiers, {
      foreignKey: 'clientId',
      as: 'client'
    });

    DocumentCommercial.hasOne(models.Devis, {
      foreignKey: 'documentCommercialId',
      as: 'devis'
    });

    DocumentCommercial.hasOne(models.FactureVente, {
      foreignKey: 'documentCommercialId',
      as: 'factureVente'
    });
     DocumentCommercial.hasOne(models.FactureAchat, {
      foreignKey: 'documentCommercialId',
      as: 'factureAchat'
    });




  };

  // Méthode statique pour générer un numéro unique
  DocumentCommercial.generateNumeroDocument = async function(type) {
    const prefix = type === 'devis' ? 'DEV' : 'FAC';
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');

    let count = 0;
    let numero;

    do {
      count++;
      numero = `${prefix}${year}${month}${count.toString().padStart(4, '0')}`;
      const exists = await DocumentCommercial.findOne({ where: { numero } });
      if (!exists) break;
    } while (true);

    return numero;
  };

// Méthode d'instance pour recalculer les totaux
DocumentCommercial.prototype.calculerTotaux = async function () {
  const { LigneProduit, LigneService, Tva } = this.sequelize.models;

  // Récupérer le document avec ses lignes produits et services
  const document = await this.sequelize.models.DocumentCommercial.findByPk(this.id, {
    include: [
      {
        model: LigneProduit,
        as: 'lignesProduits',
        include: [{ model: Tva, as: 'tva' }]
      },
      {
        model: LigneService,
        as: 'lignesServices',
        include: [{ model: Tva, as: 'tva' }]
      }
    ]
  });

  let totalHT = 0;
  let totalTVA = 0;

  // Calculer les totaux pour les lignes produits
  for (const ligne of document.lignesProduits) {
    const montantHT = parseFloat(ligne.sousTotalHT || 0);
    const tauxTVA = ligne.tva?.taux || 0;
    totalHT += montantHT;
    totalTVA += montantHT * tauxTVA / 100;
  }

  // Calculer les totaux pour les lignes services
  for (const ligne of document.lignesServices) {
    const montantHT = parseFloat(ligne.sousTotalHT || ligne.montant || 0);
    const tauxTVA = ligne.tva?.taux || 0;
    totalHT += montantHT;
    totalTVA += montantHT * tauxTVA / 100;
  }

  const totalTTC = totalHT + totalTVA;
  const timbre = totalTTC >= 5000 ? 5 : 0;
  const netAPayer = totalTTC + timbre;

  // Mettre à jour les champs du document
  await this.update({
    totalHT: totalHT.toFixed(3),
    totalTVA: totalTVA.toFixed(3),
    totalTTC: totalTTC.toFixed(3),
    timbre,
    netAPayer: netAPayer.toFixed(3)
  });
};

  // Méthode d'instance pour convertir un devis en facture
  DocumentCommercial.prototype.convertirEnFacture = async function () {
    if (this.type !== 'devis') {
      throw new Error('Seuls les devis peuvent être convertis en factures');
    }

    // Recharger le devis avec ses lignes
    const devis = await this.sequelize.models.DocumentCommercial.findByPk(this.id, {
      include: [
        { model: this.sequelize.models.LigneProduit, as: 'lignesProduits' },
        { model: this.sequelize.models.LigneService, as: 'lignesServices' }
      ]
    });

    // Générer numéro facture
    const numeroFacture = await this.constructor.generateNumeroDocument('facture');

    // Créer la facture
    const facture = await this.sequelize.models.DocumentCommercial.create({
      numero: numeroFacture,
      type: 'facture',
      statut: 'En attente',
      projet: devis.projet,
      clientId: devis.clientId,
      dateCreation: new Date()
    });

    // Créer la facture principale (table Facture)
    const facturePrincipale = await this.sequelize.models.Facture.create({
      type: 'vente',
      statut: 'Brouillon',
      projet: devis.projet,
      clientId: devis.clientId,
      documentCommercialId: facture.id
    });

    // Création de la facture vente liée (FactureVente)
   const factureVente = await this.sequelize.models.FactureVente.create({
  clientId: devis.clientId,
  factureId: facturePrincipale.id,
  numero: numeroFacture,
  devisId: devis.id,
  totalHT: 0,
  totalTVA: 0,
  totalTTC: 0,
  timbre: 0,
  netAPayer: 0
});


    // Copier les lignes produits
    await Promise.all(devis.lignesProduits.map(ligne =>
      this.sequelize.models.LigneProduit.create({
        ...ligne.get({ plain: true }),
        id: undefined,
        documentid: facture.id,
        factureVenteId: factureVente.id,
        factureId: facturePrincipale.id,
      })
    ));

    // Copier les lignes services
    await Promise.all(devis.lignesServices.map(ligne =>
      this.sequelize.models.LigneService.create({
        ...ligne.get({ plain: true }),
        id: undefined,
        documentid: facture.id,
        factureVenteId: factureVente.id,
        factureId: facturePrincipale.id,
      })
    ));

    // Mettre à jour le statut du devis d'origine
    await this.update({ statut: 'Converti en facture' });
    await facture.calculerTotaux();

    return facture;
  };

  return DocumentCommercial;
};
