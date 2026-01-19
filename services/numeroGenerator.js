const db = require('../config/db');

class NumeroGenerator {
  static async generateNumero(type) {
    const prefixe = type === 'devis' ? 'DEV' : 'FAC';
    const annee = new Date().getFullYear();
    
    const { rows } = await db.query(
      `SELECT generer_numero_document($1) as numero`,
      [type]
    );
    
    return rows[0].numero;
  }
}

module.exports = NumeroGenerator;