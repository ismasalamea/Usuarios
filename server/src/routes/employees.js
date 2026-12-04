import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import Employee from '../models/Employee.js';
import Department from '../models/Department.js';
import Office from '../models/Office.js';

const router = Router();
const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

const departmentIdSchema = z
  .string()
  .trim()
  .refine((value) => !value || mongoose.isValidObjectId(value), 'Departamento no valido')
  .optional()
  .nullable();
const officeIdSchema = z
  .string()
  .trim()
  .refine((value) => mongoose.isValidObjectId(value), 'Oficina no valida');

const employeeFields = {
  name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(80),
  email: z.string().trim().email('Ingresa un correo valido').max(254),
  phone: z.string().trim().max(30).optional().default(''),
  position: z.string().trim().max(80).optional().default(''),
  department: departmentIdSchema,
  office: officeIdSchema,
  status: z.enum(['active', 'inactive']).optional().default('active')
};

const createEmployeeSchema = z.object(employeeFields).strict();
const updateEmployeeSchema = z
  .object(employeeFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Debes enviar al menos un campo para actualizar'
  });

async function validateDepartment(departmentId) {
  if (!departmentId) return null;
  const department = await Department.findOne({ _id: departmentId, status: 'active' }).lean();
  if (!department) throw Object.assign(new Error('Departamento no encontrado'), { status: 400 });
  return department._id;
}

async function validateOffice(officeId) {
  const office = await Office.findById(officeId).select('_id').lean();
  if (!office) throw Object.assign(new Error('Oficina no encontrada'), { status: 400 });
  return office._id;
}

router.get('/stats', asyncHandler(async (_req, res) => {
  const [total, active, inactive, departments, offices] = await Promise.all([
    Employee.countDocuments(),
    Employee.countDocuments({ status: 'active' }),
    Employee.countDocuments({ status: 'inactive' }),
    Employee.distinct('department', { department: { $ne: null } }),
    Employee.distinct('office', { office: { $ne: null } })
  ]);
  res.json({ total, active, inactive, departments: departments.length, offices: offices.length });
}));

router.get('/', asyncHandler(async (req, res) => {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
  const query = {};

  if (req.query.status === 'active' || req.query.status === 'inactive') {
    query.status = req.query.status;
  }
  if (typeof req.query.department === 'string' && mongoose.isValidObjectId(req.query.department)) {
    query.department = req.query.department;
  }
  if (typeof req.query.office === 'string' && mongoose.isValidObjectId(req.query.office)) {
    query.office = req.query.office;
  }
  if (typeof req.query.q === 'string' && req.query.q.trim()) {
    const search = req.query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matchingDepartments = await Department.find({
      name: { $regex: search, $options: 'i' }
    }).select('_id').lean();
    const matchingOffices = await Office.find({
      name: { $regex: search, $options: 'i' }
    }).select('_id').lean();
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { position: { $regex: search, $options: 'i' } },
      ...(matchingDepartments.length
        ? [{ department: { $in: matchingDepartments.map(({ _id }) => _id) } }]
        : []),
      ...(matchingOffices.length
        ? [{ office: { $in: matchingOffices.map(({ _id }) => _id) } }]
        : [])
    ];
  }

  const [employees, total] = await Promise.all([
    Employee.find(query)
      .populate('department', 'name code status')
      .populate('office', 'name address phone')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Employee.countDocuments(query)
  ]);

  res.json({ employees, total, page, pages: Math.ceil(total / limit), limit });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const employee = await Employee.findById(req.params.id)
    .populate('department', 'name code status')
    .populate('office', 'name address phone')
    .lean();
  if (!employee) return res.status(404).json({ message: 'No se encontro el empleado' });
  return res.json(employee);
}));

router.post('/', asyncHandler(async (req, res) => {
  const data = createEmployeeSchema.parse(req.body);
  data.department = await validateDepartment(data.department);
  data.office = await validateOffice(data.office);
  const employee = await Employee.create(data);
  await employee.populate('department', 'name code status');
  await employee.populate('office', 'name address phone');
  res.status(201).json(employee);
}));

router.patch('/:id', asyncHandler(async (req, res) => {
  const data = updateEmployeeSchema.parse(req.body);
  if (Object.prototype.hasOwnProperty.call(data, 'department')) {
    data.department = await validateDepartment(data.department);
  }
  if (Object.prototype.hasOwnProperty.call(data, 'office')) {
    data.office = await validateOffice(data.office);
  }
  const employee = await Employee.findByIdAndUpdate(req.params.id, data, {
    new: true,
    runValidators: true
  })
    .populate('department', 'name code status')
    .populate('office', 'name address phone');
  if (!employee) return res.status(404).json({ message: 'No se encontro el empleado' });
  return res.json(employee);
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const employee = await Employee.findByIdAndDelete(req.params.id);
  if (!employee) return res.status(404).json({ message: 'No se encontro el empleado' });
  return res.status(204).end();
}));

export default router;
