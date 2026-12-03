import { Router } from 'express';
import { z } from 'zod';
import Department from '../models/Department.js';
import Employee from '../models/Employee.js';

const router = Router();
const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

const departmentFields = {
  name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(80),
  code: z.string().trim().min(2, 'El codigo debe tener al menos 2 caracteres').max(20),
  description: z.string().trim().max(300).optional().default(''),
  status: z.enum(['active', 'inactive']).optional().default('active')
};

const createDepartmentSchema = z.object(departmentFields).strict();
const updateDepartmentSchema = z
  .object(departmentFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Debes enviar al menos un campo para actualizar'
  });

router.get('/stats', asyncHandler(async (_req, res) => {
  const [total, active, inactive] = await Promise.all([
    Department.countDocuments(),
    Department.countDocuments({ status: 'active' }),
    Department.countDocuments({ status: 'inactive' })
  ]);
  res.json({ total, active, inactive });
}));

router.get('/', asyncHandler(async (req, res) => {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
  const query = {};

  if (req.query.status === 'active' || req.query.status === 'inactive') {
    query.status = req.query.status;
  }
  if (typeof req.query.q === 'string' && req.query.q.trim()) {
    const search = req.query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { code: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } }
    ];
  }

  const [departments, total] = await Promise.all([
    Department.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Department.countDocuments(query)
  ]);

  res.json({ departments, total, page, pages: Math.ceil(total / limit), limit });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const department = await Department.findById(req.params.id).lean();
  if (!department) {
    return res.status(404).json({ message: 'No se encontro el departamento' });
  }
  return res.json(department);
}));

router.post('/', asyncHandler(async (req, res) => {
  const data = createDepartmentSchema.parse(req.body);
  const department = await Department.create(data);
  res.status(201).json(department);
}));

router.patch('/:id', asyncHandler(async (req, res) => {
  const data = updateDepartmentSchema.parse(req.body);
  const department = await Department.findByIdAndUpdate(req.params.id, data, {
    new: true,
    runValidators: true
  });
  if (!department) {
    return res.status(404).json({ message: 'No se encontro el departamento' });
  }
  return res.json(department);
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const employeeCount = await Employee.countDocuments({ department: req.params.id });
  if (employeeCount > 0) {
    return res.status(409).json({
      message: 'No se puede eliminar el departamento porque tiene empleados asignados'
    });
  }
  const department = await Department.findByIdAndDelete(req.params.id);
  if (!department) {
    return res.status(404).json({ message: 'No se encontro el departamento' });
  }
  return res.status(204).end();
}));

export default router;
