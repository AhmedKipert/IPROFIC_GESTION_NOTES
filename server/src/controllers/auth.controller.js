import {
   changePassword,
   requestPasswordReset,
   login,
   resetPassword,
} from '../services/auth.service.js';
import AuditLog from '../models/AuditLog.js';

export const logoutController = async (req, res) => {
   await AuditLog.create({
      actor: req.user._id,
      action: 'USER_LOGGED_OUT',
      entityType: 'Auth',
      entityId: req.user._id,
   });

   return res.status(200).json({
      success: true,
      message: 'Déconnexion enregistrée.',
      data: null,
   });
};

export const loginController = async (req, res) => {
   const result = await login(req.body);

   return res.status(200).json({
      success: true,
      message: 'Connexion réussie.',
      data: result,
   });
};

export const changePasswordController = async (req, res) => {
   const result = await changePassword(req.user._id, req.body);

   return res.status(200).json({
      success: true,
      message: 'Mot de passe modifié avec succès.',
      data: result,
   });
};

export const forgotPasswordController = async (req, res) => {
   await requestPasswordReset(req.body.email);
   return res.status(200).json({
      success: true,
      message: 'Si un compte actif correspond à cette adresse, un lien de réinitialisation lui sera envoyé.',
      data: null,
   });
};

export const resetPasswordController = async (req, res) => {
   await resetPassword(req.body);
   return res.status(200).json({
      success: true,
      message: 'Mot de passe réinitialisé. Vous pouvez vous connecter.',
      data: null,
   });
};
