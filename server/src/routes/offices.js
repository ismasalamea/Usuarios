import { Router } from 'express';
import { z } from 'zod';
import Employee from '../models/Employee.js';
import Office from '../models/Office.js';

const router = Router();
const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

const officeFields = {
  name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(80),
  address: z.string().trim().min(3, 'La direccion debe tener al menos 3 caracteres').max(250),
  phone: z.string().trim().min(1, 'El telefono es obligatorio').max(30)
};

const createOfficeSchema = z.object(officeFields).strict();
const updateOfficeSchema = z
  .object(officeFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Debes enviar al menos un campo para actualizar'
  });

router.get('/stats', asyncHandler(async (_req, res) => {
  const [total, assignedEmployees, unassignedEmployees] = await Promise.all([
    Office.countDocuments(),
    Employee.countDocuments({ office: { $ne: null } }),
    Employee.countDocuments({ office: null })
  ]);
  res.json({ total, assignedEmployees, unassignedEmployees });
}));

router.get('/', asyncHandler(async (req, res) => {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
  const query = {};

  if (typeof req.query.q === 'string' && req.query.q.trim()) {
    const search = req.query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { address: { $regex: search, $options: 'i' } },
      { phone: { $regex: search, $options: 'i' } }
    ];
  }

  const [offices, total] = await Promise.all([
    Office.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Office.countDocuments(query)
  ]);

  res.json({ offices, total, page, pages: Math.ceil(total / limit), limit });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const office = await Office.findById(req.params.id).lean();
  if (!office) return res.status(404).json({ message: 'No se encontro la oficina' });
  return res.json(office);
}));

router.post('/', asyncHandler(async (req, res) => {
  const data = createOfficeSchema.parse(req.body);
  const office = await Office.create(data);
  res.status(201).json(office);
}));

router.patch('/:id', asyncHandler(async (req, res) => {
  const data = updateOfficeSchema.parse(req.body);
  const office = await Office.findByIdAndUpdate(req.params.id, data, {
    new: true,
    runValidators: true
  });
  if (!office) return res.status(404).json({ message: 'No se encontro la oficina' });
  return res.json(office);
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const employeeCount = await Employee.countDocuments({ office: req.params.id });
  if (employeeCount > 0) {
    return res.status(409).json({
      message: 'No se puede eliminar la oficina porque tiene empleados asignados'
    });
  }
  const office = await Office.findByIdAndDelete(req.params.id);
  if (!office) return res.status(404).json({ message: 'No se encontro la oficina' });
  return res.status(204).end();
}));

export default router;
