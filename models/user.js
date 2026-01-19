const pool = require("../db");
const bcrypt = require("bcrypt");

const User = {
  async findByEmail(email) {
    const res = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
    return res.rows[0];
  },

  async findById(id) {
    const res = await pool.query("SELECT * FROM users WHERE id = $1", [id]);
    return res.rows[0];
  },

  async create({ name, email, password, role, avatar, telephone }) {
    const res = await pool.query(
      `INSERT INTO users (name, email, password, role, avatar, telephone) 
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [name, email, password, role, avatar, telephone]
    );
    return res.rows[0];
  },

  async updatePassword(id, newPassword) {
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await pool.query("UPDATE users SET password = $1 WHERE id = $2", [hashedPassword, id]);
  },

  async getAll() {
    const res = await pool.query("SELECT id, name, email, role, avatar, telephone FROM users");
    return res.rows;
  },

  async updateRole(id, newRole) {
    await pool.query("UPDATE users SET role = $1 WHERE id = $2", [newRole, id]);
  },

  async delete(id) {
    await pool.query("DELETE FROM users WHERE id = $1", [id]);
  }
};

module.exports = User;