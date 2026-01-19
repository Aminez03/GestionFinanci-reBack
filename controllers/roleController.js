const Role = require("../models/Role");

exports.createRole = async (req, res) => {
  const { name, permissions } = req.body;

  try {
    const existingRole = await Role.findByName(name);
    if (existingRole) {
      return res.status(400).json({ msg: "Ce rôle existe déjà" });
    }

    const role = await Role.create(name, permissions);
    res.status(201).json(role);
  } catch (error) {
    res.status(500).json({ msg: error.message });
  }
};

exports.getAllRoles = async (req, res) => {
  try {
    const roles = await Role.getAll();
    res.status(200).json(roles);
  } catch (error) {
    res.status(500).json({ msg: error.message });
  }
};

exports.updateRolePermissions = async (req, res) => {
  const { roleId } = req.params;
  const { permissions } = req.body;

  try {
    await Role.updatePermissions(roleId, permissions);
    res.status(200).json({ msg: "Permissions mises à jour" });
  } catch (error) {
    res.status(500).json({ msg: error.message });
  }
};

exports.deleteRole = async (req, res) => {
  const { roleId } = req.params;

  try {
    await Role.delete(roleId);
    res.status(200).json({ msg: "Rôle supprimé" });
  } catch (error) {
    res.status(500).json({ msg: error.message });
  }
};