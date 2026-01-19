module.exports = (sequelize, DataTypes) => {
  const Produit = sequelize.define('Produit', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    nom: {
      type: DataTypes.STRING,
      allowNull: false
    },
    prixHT: {
      type: DataTypes.FLOAT,
      allowNull: false,
      field: 'prix_ht'
    },
    tvaId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'tva_id'
    },
    description: {
      type: DataTypes.TEXT
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: 'created_at'
    }
  }, {
    tableName: 'produit',
    timestamps: false
  });

  Produit.associate = (models) => {
    // Relation Produit ↔ TVA (Many-to-One)
    Produit.belongsTo(models.Tva, {
      foreignKey: 'tvaId',
      as: 'tva'
    });

    // Association Many-to-Many via LigneProduit
    Produit.belongsToMany(models.DocumentCommercial, {
      through: models.LigneProduit,
      foreignKey: 'produitid',
      otherKey: 'documentid',
      as: 'documents'
    });

    // Association One-to-Many (Produit → LignesProduit)
    Produit.hasMany(models.LigneProduit, {
      foreignKey: 'produitid',
      as: 'lignesProduits'
    });
  };

  return Produit;
};
