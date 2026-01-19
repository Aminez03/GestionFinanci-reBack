const jwt = require("jsonwebtoken");
const secret = process.env.JWT_SECRET;


exports.authenticate = async (req, res, next) => {
  // 1. Récupération du token
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Format: "Bearer token"
  
  if (!token) {
    console.log('Aucun token fourni');
    return res.status(401).json({ msg: "Token manquant" });
  }

  try {
    // 2. Vérification du token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // 3. Vérification de la structure décodée
    if (!decoded.id) {
      console.error('Token malformé - Structure:', decoded);
      return res.status(401).json({ msg: "Token invalide - Structure incorrecte" });
    }

    // 4. Attribution des données utilisateur
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role
    };
    
    console.log('Utilisateur authentifié:', req.user); // Log de débogage
    next();
  } catch (err) {
    console.error('Erreur de vérification du token:', {
      error: err.message,
      token: token,
      stack: err.stack
    });
    
    res.status(401).json({ 
      msg: "Token invalide",
      details: process.env.NODE_ENV === 'development' ? {
        name: err.name,
        message: err.message,
        expiredAt: err.expiredAt
      } : undefined
    });
  }
};



exports.authorize = (requiredPermissions) => {
  return async (req, res, next) => {
    try {
      // Dans une implémentation réelle, vous devriez vérifier les permissions de l'utilisateur
      // depuis la base de données en fonction de son rôle
      const userRole = req.user.role;
      
      // Ici, vous devriez vérifier si le rôle de l'utilisateur a les permissions requises
      // Pour simplifier, nous vérifions simplement si l'utilisateur est admin
      if (userRole !== 'admin') {
        return res.status(403).json({ msg: "Accès non autorisé" });
      }
      
      next();
    } catch (error) {
      res.status(500).json({ msg: error.message });
    }
  };
};