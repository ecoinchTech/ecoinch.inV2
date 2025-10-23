const z = require('zod');

// Create task validation schema
const createTaskSchema = z.object({
  body: z.object({
    title: z.string().min(3, 'Task title must be at least 3 characters'),
    description: z.string().optional(),
    projectId: z.string().min(1, 'Project ID is required'),
    assignedTo: z.string().min(1, 'Assigned to ID is required'),
    startDate: z.preprocess((val) => val instanceof Date ? val : new Date(val), z.date()),
    dueDate: z.preprocess((val) => val instanceof Date ? val : new Date(val), z.date()), status: z.enum(['not_started', 'in_progress', 'completed', 'on_hold', 'cancelled']).optional(),
    priority: z.enum(['low', 'medium', 'high', 'critical']).optional(),
    estimatedHours: z.number().positive('Estimated hours must be positive').optional(),
    dependencies: z.array(z.string()).optional(),
    tags: z.array(z.string()).optional(),
  }).refine((data) => {
    if (data.startDate && data.dueDate) {
      return data.dueDate >= data.startDate;
    }
    return true;
  }, {
    message: 'Due date must be after or equal to start date',
    path: ['dueDate'],
  }),
});

// Update task validation schema
const updateTaskSchema = z.object({
  body: z.object({
    title: z.string().min(3, 'Task title must be at least 3 characters').optional(),
    description: z.string().optional(),
    assignedTo: z.string().min(1, 'Assigned to ID is required').optional(),
    startDate: z.preprocess((val) => val instanceof Date ? val : new Date(val), z.date()),
    dueDate: z.preprocess((val) => val instanceof Date ? val : new Date(val), z.date()), status: z.enum(['not_started', 'in_progress', 'completed', 'on_hold', 'cancelled']).optional(),
    completedDate: z.date().optional(),
    status: z.enum(['not_started', 'in_progress', 'completed', 'on_hold', 'cancelled']).optional(),
    priority: z.enum(['low', 'medium', 'high', 'critical']).optional(),
    estimatedHours: z.number().positive('Estimated hours must be positive').optional(),
    actualHours: z.number().positive('Actual hours must be positive').optional(),
    dependencies: z.array(z.string()).optional(),
    tags: z.array(z.string()).optional(),
    isActive: z.boolean().optional(),
  }).refine((data) => {
    if (data.startDate && data.dueDate) {
      return data.dueDate >= data.startDate;
    }
    return true;
  }, {
    message: 'Due date must be after or equal to start date',
    path: ['dueDate'],
  }),
});

module.exports = {
  createTaskSchema,
  updateTaskSchema,
};