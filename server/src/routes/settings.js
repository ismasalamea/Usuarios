import { Router } from 'express';
import { z } from 'zod';
import SystemSettings from '../models/SystemSettings.js';

const router = Router();
const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

const defaultSettings = {
  companyName: 'ILS Software',
  phone: '',
  address: '',
  email: '',
  tagline: ''
};

const settingsFields = {
  companyName: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(100),
  phone: z.string().trim().max(30),
  address: z.string().trim().max(250),
  email: z.union([
    z.string().trim().email('Ingresa un correo valido').max(254),
    z.literal('')
  ]),
  tagline: z.string().trim().max(180)
};

const updateSettingsSchema = z
  .object(settingsFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Debes enviar al menos un campo para actualizar'
  });

function serializeSettings(settings) {
  if (!settings) return defaultSettings;
  return {
    companyName: settings.companyName,
    phone: settings.phone,
    address: settings.address,
    email: settings.email,
    tagline: settings.tagline
  };
}

router.get('/', asyncHandler(async (_req, res) => {
  const settings = await SystemSettings.findById('company').lean();
  return res.json(serializeSettings(settings));
}));

router.patch('/', asyncHandler(async (req, res) => {
  const data = updateSettingsSchema.parse(req.body);
  const settings = await SystemSettings.findByIdAndUpdate(
    'company',
    { $set: data },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).lean();
  return res.json(serializeSettings(settings));
}));

export default router;
