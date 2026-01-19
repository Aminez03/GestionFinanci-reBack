const User = require("../models/user");
const Role = require("../models/Role");

exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.getAll();
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ msg: error.message });
  }
};

exports.updateUserRole = async (req, res) => {
  const { userId } = req.params;
  const { role } = req.body;

  try {
    // Vérifier si le rôle existe
    const roleExists = await Role.findByName(role);
    if (!roleExists) {
      return res.status(400).json({ msg: "Ce rôle n'existe pas" });
    }

    await User.updateRole(userId, role);
    res.status(200).json({ msg: "Rôle utilisateur mis à jour" });
  } catch (error) {
    res.status(500).json({ msg: error.message });
  }
};

exports.deleteUser = async (req, res) => {
  const { userId } = req.params;

  try {
    await User.delete(userId);
    res.status(200).json({ msg: "Utilisateur supprimé" });
  } catch (error) {
    res.status(500).json({ msg: error.message });
  }
};