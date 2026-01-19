const pool = require("../db");

const Role = {
  async create(name, permissions) {
    const res = await pool.query(
      `INSERT INTO roles (name, permissions) 
       VALUES ($1, $2) RETURNING *`,
      [name, permissions]
    );
    return res.rows[0];
  },

  async getAll() {
    const res = await pool.query("SELECT * FROM roles");
    return res.rows;
  },

  async findByName(name) {
    const res = await pool.query("SELECT * FROM roles WHERE name = $1", [name]);
    return res.rows[0];
  },

  async updatePermissions(id, permissions) {
    await pool.query("UPDATE roles SET permissions = $1 WHERE id = $2", [permissions, id]);
  },

  async delete(id) {
    await pool.query("DELETE FROM roles WHERE id = $1", [id]);
  }
};

module.exports = Role;