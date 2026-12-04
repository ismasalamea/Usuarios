# ILS Software — Gestión de empleados, departamentos y oficinas

Aplicación MERN para administrar empleados, departamentos y oficinas. Cada empleado tiene asignada una oficina y puede pertenecer a un departamento, con CRUD, búsqueda, filtro por estado y paginación.

## Requisitos

- Node.js 20 o superior
- MongoDB local o una instancia de MongoDB Atlas

## Configuración

Desde la carpeta del proyecto:

```bash
npm install
npm install --prefix server
npm install --prefix client
```

Copia las variables de ejemplo y configura la conexión a MongoDB:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

En `server/.env`, configura `MONGODB_URI` con la dirección de tu base de datos. `CLIENT_ORIGIN` y `VITE_API_URL` deben apuntar a las direcciones donde se ejecutan el frontend y el backend.

## Desarrollo

```bash
npm run dev
```

La aplicación queda disponible en `http://localhost:5173` y la API en `http://localhost:4000`. También puedes iniciar cada parte por separado con `npm run dev --prefix server` y `npm run dev --prefix client`.

## API

La API devuelve JSON y está disponible bajo `/api`:

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/health` | Estado del servicio |
| `GET` | `/api/employees` | Lista paginada de empleados; acepta `page`, `limit`, `q`, `status` y `department` |
| `GET` | `/api/employees/stats` | Totales de empleados activos e inactivos |
| `GET` | `/api/employees/:id` | Obtiene un empleado |
| `POST` | `/api/employees` | Crea un empleado |
| `PATCH` | `/api/employees/:id` | Actualiza los campos enviados |
| `DELETE` | `/api/employees/:id` | Elimina un empleado |
| `GET` | `/api/departments` | Lista departamentos paginados; acepta `page`, `limit`, `q` y `status` |
| `GET` | `/api/departments/stats` | Totales de departamentos activos e inactivos |
| `GET` | `/api/departments/:id` | Obtiene un departamento |
| `POST` | `/api/departments` | Crea un departamento |
| `PATCH` | `/api/departments/:id` | Actualiza los campos enviados |
| `DELETE` | `/api/departments/:id` | Elimina un departamento |
| `GET` | `/api/offices` | Lista oficinas paginadas; acepta `page`, `limit` y `q` |
| `GET` | `/api/offices/stats` | Totales de oficinas y empleados asignados o sin oficina |
| `GET` | `/api/offices/:id` | Obtiene una oficina |
| `POST` | `/api/offices` | Crea una oficina |
| `PATCH` | `/api/offices/:id` | Actualiza los campos enviados |
| `DELETE` | `/api/offices/:id` | Elimina una oficina sin empleados asignados |
| `GET` | `/api/settings` | Obtiene la configuración de identidad y contacto de la empresa |
| `PATCH` | `/api/settings` | Actualiza el nombre, teléfono, dirección, correo y eslogan de la empresa |

Cada empleado tiene nombre y correo obligatorios; correo único; teléfono y cargo opcionales; referencia obligatoria a una oficina y opcional a un departamento activo; y estado activo o inactivo. Las rutas mantienen compatibilidad con `/api/users`, pero el frontend utiliza `/api/employees`.