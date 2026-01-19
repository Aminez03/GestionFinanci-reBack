const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: process.env.EMAIL_SERVICE,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

exports.sendCredentialsEmail = async (email, password) => {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: "Vos identifiants de connexion",
    html: `
      <h1>Bienvenue sur notre plateforme</h1>
      <p>Voici vos identifiants de connexion :</p>
      <p><strong>Email:</strong> ${email}</p>
      <p><strong>Mot de passe temporaire:</strong> ${password}</p>
      <p>Nous vous recommandons de changer votre mot de passe après votre première connexion.</p>
    `
  };

  await transporter.sendMail(mailOptions);
};