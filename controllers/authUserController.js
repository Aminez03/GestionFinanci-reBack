const User = require("../models/user");
const Role = require("../models/role");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { sendCredentialsEmail } = require("../services/emailService");
const pool = require("../db");
const secret = process.env.JWT_SECRET;

exports.signUp = async (req, res) => {
  const { name, email, role = 'user', avatar, telephone } = req.body;
  
  try {
    // Vérifier si l'utilisateur existe déjà
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({ msg: "L'utilisateur existe déjà" });
    }

    // Générer un mot de passe aléatoire
    const generatedPassword = crypto.randomBytes(8).toString('hex');
    const hashedPassword = await bcrypt.hash(generatedPassword, 10);

    // Créer l'utilisateur
    const user = await User.create({ 
      name, 
      email, 
      password: hashedPassword, 
      role, 
      avatar, 
      telephone 
    });

    // Envoyer les identifiants par email
    await sendCredentialsEmail(email, generatedPassword);

    // Générer le token JWT
    const payload = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      telephone: user.telephone
    };

    const token = jwt.sign(payload, secret, { expiresIn: '24h' });
    
    res.status(201).json({ token, user: payload });

  } catch (error) {
    res.status(500).json({ msg: error.message });
  }
};

exports.logIn = async (req, res) => {
  const { email, password } = req.body;
  
  try {
    // 1. Récupérer l'utilisateur
    const user = await User.findByEmail(email);
    if (!user) {
      console.log("Email non trouvé:", email);
      return res.status(404).json({ msg: "Coordonnées incorrectes" });
    }

    // 2. Comparer les mots de passe
    const isMatch = await bcrypt.compare(password, user.password);
    console.log("Résultat comparaison mot de passe:", isMatch); // Log important
    
    if (!isMatch) {
      console.log("Mot de passe incorrect pour l'email:", email);
      return res.status(404).json({ msg: "Coordonnées incorrectes" });
    }

    // 3. Générer le token
    const payload = {
      id: user.id,
      email: user.email,
      role: user.role,
      telephone:user.telephone,
      avatar:user.avatar

    };
    
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '24h' });
    
    res.status(200).json({ token, user: payload });

  } catch (error) {
    console.error("Erreur login:", error);
    res.status(500).json({ msg: error.message });
  }
};



exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    // Validation
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ msg: "Tous les champs sont requis" });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ msg: "Le mot de passe doit contenir au moins 8 caractères" });
    }

    // Récupération utilisateur
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ msg: "Utilisateur non trouvé" });
    }

    // Vérification mot de passe actuel
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ msg: "Mot de passe actuel incorrect" });
    }

    // Mise à jour du mot de passe
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await pool.query(
      "UPDATE users SET password = $1 WHERE id = $2", 
      [hashedPassword, userId]
    );

    // Confirmation
    console.log(`Mot de passe mis à jour pour l'utilisateur ${userId}`);
    res.status(200).json({ 
      msg: "Mot de passe mis à jour avec succès",
      changedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error("Erreur changement mot de passe:", {
      error: error.message,
      stack: error.stack,
      userId: req.user?.id
    });
    res.status(500).json({ 
      msg: "Erreur serveur",
      ...(process.env.NODE_ENV === 'development' && {
        debug: error.message
      })
    });
  }
};