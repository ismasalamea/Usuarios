import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BriefcaseBusiness,
  Building2,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Download,
  Ellipsis,
  LayoutDashboard,
  ListFilter,
  LoaderCircle,
  Mail,
  Menu,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  UserRound,
  UserRoundCheck,
  UsersRound,
  X
} from 'lucide-react';
import { departmentsApi, employeesApi, officesApi, settingsApi } from './api.js';

const DEFAULT_COMPANY_SETTINGS = {
  companyName: 'ILS Software',
  phone: '',
  address: '',
  email: '',
  tagline: ''
};

const EMPTY_FORM = {
  name: '',
  email: '',
  phone: '',
  position: '',
  department: '',
  office: '',
  status: 'active'
};

const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

const palettes = ['violet', 'blue', 'green', 'orange', 'pink', 'cyan'];

function App() {
  const [activeView, setActiveView] = useState('users');
  const [users, setUsers] = useState([]);
  const [departmentsList, setDepartmentsList] = useState([]);
  const [officesList, setOfficesList] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0, departments: 0, offices: 0 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [menuUserId, setMenuUserId] = useState(null);
  const [companySettings, setCompanySettings] = useState(DEFAULT_COMPANY_SETTINGS);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsLoadError, setSettingsLoadError] = useState('');

  const loadCompanySettings = useCallback(async () => {
    setSettingsLoading(true);
    setSettingsLoadError('');
    try {
      setCompanySettings(await settingsApi.get());
    } catch (requestError) {
      setSettingsLoadError(requestError.message);
    } finally {
      setSettingsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCompanySettings();
  }, [loadCompanySettings]);

  useEffect(() => {
    document.title = companySettings.companyName || 'ILS Software';
  }, [companySettings.companyName]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page: String(page), limit: '8' };
      if (search.trim()) params.q = search.trim();
      if (statusFilter !== 'all') params.status = statusFilter;
      const [result, summary, departmentsResult, officesResult] = await Promise.all([
        employeesApi.list(params),
        employeesApi.stats(),
        departmentsApi.list({ page: '1', limit: '100', status: 'active' }),
        officesApi.list({ page: '1', limit: '100' })
      ]);
      setUsers(result.employees);
      setTotal(result.total);
      setPages(Math.max(result.pages, 1));
      setStats(summary);
      setDepartmentsList(departmentsResult.departments);
      setOfficesList(officesResult.offices);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(loadData, 250);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  const range = useMemo(() => {
    if (!total) return '0';
    return `${(page - 1) * 8 + 1}–${Math.min(page * 8, total)}`;
  }, [page, total]);

  function openCreate() {
    setEditingUser(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(user) {
    setEditingUser(user);
    setForm({
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      position: user.position || '',
      department: user.department?._id || '',
      office: user.office?._id || '',
      status: user.status
    });
    setFormError('');
    setModalOpen(true);
    setMenuUserId(null);
  }

  async function submitForm(event) {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (editingUser) {
        await employeesApi.update(editingUser._id, form);
      } else {
        await employeesApi.create(form);
      }
      setModalOpen(false);
      await loadData();
    } catch (requestError) {
      setFormError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function saveCompanySettings(data) {
    const updatedSettings = await settingsApi.update(data);
    setCompanySettings(updatedSettings);
    return updatedSettings;
  }

  async function deleteUser(user) {
    setMenuUserId(null);
    if (!window.confirm(`¿Eliminar al empleado ${user.name}? Esta acción no se puede deshacer.`)) return;
    try {
      await employeesApi.remove(user._id);
      if (users.length === 1 && page > 1) setPage(page - 1);
      else await loadData();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function exportCsv() {
    const columns = ['Nombre', 'Correo', 'Teléfono', 'Cargo', 'Departamento', 'Oficina', 'Estado'];
    const rows = users.map((user) => [
      user.name,
      user.email,
      user.phone,
      user.position,
      user.department?.name || '',
      user.office?.name || '',
      user.status === 'active' ? 'Activo' : 'Inactivo'
    ]);
    const csv = [columns, ...rows]
      .map((row) =>
        row
          .map((value) => {
            const text = String(value || '');
            const safeText = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
            return `"${safeText.replaceAll('"', '""')}"`;
          })
          .join(',')
      )
      .join('\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'empleados.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenuOpen ? 'sidebar-open' : ''}`}>

        <div className="workspace-switcher">
          <a className="brand" href="#" aria-label={`${companySettings.companyName}, inicio`}>
            <span className="brand-mark" aria-hidden="true">ILS</span>
            <span className="brand-copy">
              <strong>{companySettings.companyName}</strong>
              {companySettings.tagline && <small>{companySettings.tagline}</small>}
            </span>
          </a>
        </div>
        <div className="nav-label">ESPACIO DE TRABAJO</div>
        <nav className="main-nav" aria-label="Navegación principal">
          <a className="nav-item" href="#dashboard"><LayoutDashboard size={18} />Resumen</a>
          <button type="button" className={`nav-item ${activeView === 'users' ? 'active' : ''}`} onClick={() => setActiveView('users')}><UsersRound size={18} />Empleados<span className="nav-count">{stats.total}</span></button>
          <button type="button" className={`nav-item ${activeView === 'departments' ? 'active' : ''}`} onClick={() => setActiveView('departments')}><BriefcaseBusiness size={18} />Departamentos</button>
          <button type="button" className={`nav-item ${activeView === 'offices' ? 'active' : ''}`} onClick={() => setActiveView('offices')}><Building2 size={18} />Oficinas</button>
          <a className="nav-item" href="#actividad"><Activity size={18} />Actividad</a>
        </nav>
        <div className="nav-label tools-label">PREFERENCIAS</div>
        <nav className="main-nav" aria-label="Preferencias">
          <button type="button" className={`nav-item ${activeView === 'settings' ? 'active' : ''}`} onClick={() => setActiveView('settings')}><Settings size={18} />Configuración</button>
          <a className="nav-item" href="#ayuda"><CircleHelp size={18} />Centro de ayuda</a>
        </nav>
        <div className="sidebar-bottom">
          <div className="plan-card">
            <div className="plan-icon"><ShieldCheck size={17} /></div>
            <strong>Tu espacio está protegido</strong>
            <p>Gestiona el acceso de tu equipo desde un solo lugar.</p>
            <a href="#seguridad">Ver seguridad <ChevronRight size={14} /></a>
          </div>
          <button className="profile-button" type="button">
            <span className="profile-avatar">JS</span>
            <span className="profile-copy"><strong>Jorge Salamea</strong><small>Administrador</small></span>
            <MoreHorizontal size={19} />
          </button>
        </div>
      </aside>

      {mobileMenuOpen && <button className="sidebar-backdrop" onClick={() => setMobileMenuOpen(false)} aria-label="Cerrar menú" />}

      <main className="main-content">
        <header className="topbar">
          <button className="mobile-menu-button icon-button" onClick={() => setMobileMenuOpen(true)} aria-label="Abrir menú"><Menu size={20} /></button>
          <div className="breadcrumbs"><span>Espacio de trabajo</span><ChevronRight size={15} /><strong>{activeView === 'users' ? 'Empleados' : activeView === 'offices' ? 'Oficinas' : activeView === 'settings' ? 'Configuración' : 'Departamentos'}</strong></div>
          <div className="topbar-right">
            <span className="secure-label"><span className="secure-dot" />Todos los sistemas operativos</span>
            <button className="help-button" aria-label="Ayuda"><CircleHelp size={19} /></button>
            <span className="top-avatar">JS</span>
          </div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-dot" />{activeView === 'users' ? 'ADMINISTRACIÓN DEL EQUIPO' : activeView === 'settings' ? 'IDENTIDAD DE LA EMPRESA' : 'ORGANIZACIÓN INTERNA'}</div>
              <h1>{activeView === 'users' ? 'Empleados' : activeView === 'offices' ? 'Oficinas' : activeView === 'settings' ? 'Configuración del sistema' : 'Departamentos'}</h1>
              <p className="page-subtitle">{activeView === 'users' ? 'Administra a las personas, su oficina y el departamento al que pertenecen.' : activeView === 'offices' ? 'Registra las oficinas y asigna cada empleado a una ubicación.' : activeView === 'settings' ? 'Actualiza los datos de contacto y la identidad de tu empresa.' : 'Organiza las áreas y equipos de tu empresa.'}</p>
            </div>
            {activeView === 'users' && <button className="primary-button" onClick={openCreate}><Plus size={18} />Añadir empleado</button>}
          </div>

          {activeView === 'users' ? (
          <>
          <section className="stats-grid" aria-label="Resumen de empleados">
            <StatCard label="Total de empleados" value={stats.total} icon={<UsersRound size={19} />} tone="purple" trend="Equipo completo" />
            <StatCard label="Empleados activos" value={stats.active} icon={<UserRoundCheck size={19} />} tone="green" trend="Con acceso habilitado" />
            <StatCard label="Empleados inactivos" value={stats.inactive} icon={<UserRound size={19} />} tone="amber" trend="Sin acceso al espacio" />
            <StatCard label="Oficinas" value={stats.offices} icon={<Building2 size={19} />} tone="blue" trend="En todo el espacio" />
          </section>

          <section className="users-panel" id="empleados">
            <div className="panel-heading">
              <div>
                <h2>Directorio de empleados</h2>
                <p>Consulta, edita y administra los miembros de tu equipo.</p>
              </div>
              <button className="export-button" onClick={exportCsv} disabled={!users.length}><Download size={16} />Exportar</button>
            </div>
            <div className="toolbar">
              <label className="search-box">
                <Search size={17} />
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nombre, correo, cargo u oficina..." />
                {search && <button type="button" className="clear-search" onClick={() => setSearch('')} aria-label="Limpiar búsqueda"><X size={15} /></button>}
              </label>
              <label className="filter-select">
                <ListFilter size={16} />
                <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filtrar por estado">
                  <option value="all">Todos los estados</option>
                  <option value="active">Activos</option>
                  <option value="inactive">Inactivos</option>
                </select>
                <ChevronDown size={14} />
              </label>
            </div>

            {error && <div className="error-banner" role="alert">{error}<button onClick={loadData}>Reintentar</button></div>}
            <div className="table-scroll">
              <table>
                <thead>
                  <tr><th>USUARIO</th><th>ROL / OFICINA</th><th>ESTADO</th><th>FECHA DE REGISTRO</th><th><span className="sr-only">Acciones</span></th></tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td className="table-message" colSpan="5"><LoaderCircle className="spinner" size={22} />Cargando empleados...</td></tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td colSpan="5">
                        <div className="empty-state">
                          <span className="empty-icon"><UsersRound size={23} /></span>
                          <strong>{search || statusFilter !== 'all' ? 'No encontramos empleados' : 'Aún no hay empleados'}</strong>
                          <p>{search || statusFilter !== 'all' ? 'Prueba con otros términos o cambia el filtro.' : 'Añade a tu primer empleado para empezar a organizar tu equipo.'}</p>
                          {!search && statusFilter === 'all' && <button className="primary-button small-button" onClick={openCreate}><Plus size={16} />Añadir empleado</button>}
                        </div>
                      </td>
                    </tr>
                  ) : users.map((user, index) => (
                    <tr key={user._id}>
                      <td>
                        <div className="user-cell">
                          <span className={`user-avatar ${palettes[index % palettes.length]}`}>{initials(user.name)}</span>
                          <span className="user-info"><strong>{user.name}</strong><span><Mail size={13} />{user.email}</span></span>
                        </div>
                      </td>
                      <td><div className="role-cell"><strong>{user.position || 'Sin cargo asignado'}</strong><span>{user.office?.name || 'Sin oficina asignada'}</span><small>{user.department?.name || 'Sin departamento'}</small></div></td>
                      <td><span className={`status-pill ${user.status}`}><span />{user.status === 'active' ? 'Activo' : 'Inactivo'}</span></td>
                      <td className="date-cell">{new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(user.createdAt))}</td>
                      <td className="actions-cell">
                        <div className="row-actions">
                          <button className="row-action-button" onClick={() => openEdit(user)} aria-label={`Editar ${user.name}`} title="Editar"><Pencil size={16} /></button>
                          <div className="more-wrap">
                            <button className="row-action-button" onClick={() => setMenuUserId(menuUserId === user._id ? null : user._id)} aria-label={`Más acciones para ${user.name}`} title="Más acciones"><Ellipsis size={18} /></button>
                            {menuUserId === user._id && <div className="row-menu"><button className="danger-menu-item" onClick={() => deleteUser(user)}><Trash2 size={15} />Eliminar empleado</button></div>}
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="table-footer">
              <span>Mostrando <strong>{range}</strong> de <strong>{total}</strong> empleados</span>
              <div className="pagination">
                <button className="page-button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1} aria-label="Página anterior"><ChevronLeft size={17} /></button>
                <span>Página <strong>{page}</strong> de <strong>{pages}</strong></span>
                <button className="page-button" onClick={() => setPage((current) => Math.min(pages, current + 1))} disabled={page >= pages} aria-label="Página siguiente"><ChevronRight size={17} /></button>
              </div>
            </div>
          </section>
          <footer className="page-footer"><span>© 2026 ILS Software</span><span><a href="#privacidad">Privacidad</a><a href="#terminos">Términos</a><span className="footer-status"><span />Todos los sistemas operativos</span></span></footer>
          </>
          ) : activeView === 'departments' ? (
          <DepartmentView />
          ) : activeView === 'offices' ? (
          <OfficeView />
          ) : (
          <CompanySettingsView
            settings={companySettings}
            loading={settingsLoading}
            error={settingsLoadError}
            onRetry={loadCompanySettings}
            onSave={saveCompanySettings}
          />
          )}
        </div>
      </main>

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModalOpen(false); }}>
          <section className="user-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="modal-heading">
              <div><span className="modal-icon"><UserRound size={19} /></span><div><h2 id="modal-title">{editingUser ? 'Editar empleado' : 'Añadir empleado'}</h2><p>{editingUser ? 'Actualiza la información del empleado.' : 'Completa los datos para registrar al empleado.'}</p></div></div>
              <button className="icon-button" onClick={() => setModalOpen(false)} aria-label="Cerrar"><X size={19} /></button>
            </div>
            <form onSubmit={submitForm}>
              <div className="form-grid">
                <label className="form-field full-field"><span>Nombre completo <i>*</i></span><input autoFocus required minLength="2" maxLength="80" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Ej. María García" /></label>
                <label className="form-field full-field"><span>Correo electrónico <i>*</i></span><input type="email" required maxLength="254" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="nombre@empresa.com" /></label>
                <label className="form-field"><span>Cargo</span><input maxLength="80" value={form.position} onChange={(event) => setForm({ ...form, position: event.target.value })} placeholder="Ej. Diseñadora" /></label>
                <label className="form-field"><span>Oficina <i>*</i></span><span className="select-field"><select required value={form.office} onChange={(event) => setForm({ ...form, office: event.target.value })}><option value="">Selecciona una oficina</option>{officesList.map((office) => <option key={office._id} value={office._id}>{office.name}</option>)}</select><ChevronDown size={15} /></span>{officesList.length === 0 && <small className="form-hint">Primero registra una oficina desde la sección Oficinas.</small>}</label>
                <label className="form-field"><span>Departamento</span><span className="select-field"><select value={form.department} onChange={(event) => setForm({ ...form, department: event.target.value })}><option value="">Sin departamento</option>{departmentsList.map((department) => <option key={department._id} value={department._id}>{department.name}</option>)}</select><ChevronDown size={15} /></span></label>
                <label className="form-field"><span>Teléfono</span><input type="tel" maxLength="30" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+593 99 123 4567" /></label>
                <label className="form-field"><span>Estado</span><span className="select-field"><select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="active">Activo</option><option value="inactive">Inactivo</option></select><ChevronDown size={15} /></span></label>
              </div>
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <div className="modal-footer"><span><i>*</i> Campos obligatorios</span><div><button type="button" className="cancel-button" onClick={() => setModalOpen(false)}>Cancelar</button><button type="submit" className="primary-button" disabled={saving}>{saving ? <LoaderCircle className="spinner" size={16} /> : <Check size={16} />}{saving ? 'Guardando...' : editingUser ? 'Guardar cambios' : 'Crear empleado'}</button></div></div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

const EMPTY_DEPARTMENT = {
  name: '',
  code: '',
  description: '',
  status: 'active'
};

function DepartmentView() {
  const [departments, setDepartments] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState(null);
  const [form, setForm] = useState(EMPTY_DEPARTMENT);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [menuDepartmentId, setMenuDepartmentId] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page: String(page), limit: '8' };
      if (search.trim()) params.q = search.trim();
      if (statusFilter !== 'all') params.status = statusFilter;
      const [result, summary] = await Promise.all([
        departmentsApi.list(params),
        departmentsApi.stats()
      ]);
      setDepartments(result.departments);
      setTotal(result.total);
      setPages(Math.max(result.pages, 1));
      setStats(summary);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(loadData, 250);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  useEffect(() => setPage(1), [search, statusFilter]);

  function openCreate() {
    setEditingDepartment(null);
    setForm(EMPTY_DEPARTMENT);
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(department) {
    setEditingDepartment(department);
    setForm({
      name: department.name,
      code: department.code,
      description: department.description || '',
      status: department.status
    });
    setFormError('');
    setModalOpen(true);
    setMenuDepartmentId(null);
  }

  async function submitDepartment(event) {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (editingDepartment) {
        await departmentsApi.update(editingDepartment._id, form);
      } else {
        await departmentsApi.create(form);
      }
      setModalOpen(false);
      await loadData();
    } catch (requestError) {
      setFormError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteDepartment(department) {
    setMenuDepartmentId(null);
    if (!window.confirm(`¿Eliminar el departamento ${department.name}? Esta acción no se puede deshacer.`)) return;
    try {
      await departmentsApi.remove(department._id);
      if (departments.length === 1 && page > 1) setPage(page - 1);
      else await loadData();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  const range = total
    ? `${(page - 1) * 8 + 1}–${Math.min(page * 8, total)}`
    : '0';

  return (
    <>
      <section className="stats-grid department-stats" aria-label="Resumen de departamentos">
        <StatCard label="Total de departamentos" value={stats.total} icon={<Building2 size={19} />} tone="purple" trend="Áreas registradas" />
        <StatCard label="Departamentos activos" value={stats.active} icon={<BriefcaseBusiness size={19} />} tone="green" trend="En operación" />
        <StatCard label="Departamentos inactivos" value={stats.inactive} icon={<Building2 size={19} />} tone="amber" trend="Fuera de operación" />
      </section>

      <section className="users-panel" id="departamentos">
        <div className="panel-heading">
          <div>
            <h2>Organización</h2>
            <p>Consulta, edita y administra los departamentos de tu empresa.</p>
          </div>
          <button className="primary-button small-button" onClick={openCreate}><Plus size={16} />Añadir departamento</button>
        </div>
        <div className="toolbar">
          <label className="search-box">
            <Search size={17} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nombre, codigo o descripción..." />
            {search && <button type="button" className="clear-search" onClick={() => setSearch('')} aria-label="Limpiar búsqueda"><X size={15} /></button>}
          </label>
          <label className="filter-select">
            <ListFilter size={16} />
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filtrar por estado">
              <option value="all">Todos los estados</option>
              <option value="active">Activos</option>
              <option value="inactive">Inactivos</option>
            </select>
            <ChevronDown size={14} />
          </label>
        </div>

        {error && <div className="error-banner" role="alert">{error}<button onClick={loadData}>Reintentar</button></div>}
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th>DEPARTAMENTO</th><th>CÓDIGO</th><th>DESCRIPCIÓN</th><th>ESTADO</th><th><span className="sr-only">Acciones</span></th></tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className="table-message" colSpan="5"><LoaderCircle className="spinner" size={22} />Cargando departamentos...</td></tr>
              ) : departments.length === 0 ? (
                <tr>
                  <td colSpan="5">
                    <div className="empty-state">
                      <span className="empty-icon"><Building2 size={23} /></span>
                      <strong>{search || statusFilter !== 'all' ? 'No encontramos departamentos' : 'Aún no hay departamentos'}</strong>
                      <p>{search || statusFilter !== 'all' ? 'Prueba con otros términos o cambia el filtro.' : 'Añade tu primer departamento para organizar el equipo.'}</p>
                      {!search && statusFilter === 'all' && <button className="primary-button small-button" onClick={openCreate}><Plus size={16} />Añadir departamento</button>}
                    </div>
                  </td>
                </tr>
              ) : departments.map((department, index) => (
                <tr key={department._id}>
                  <td>
                    <div className="department-cell">
                      <span className={`department-avatar ${palettes[index % palettes.length]}`}>{department.name.slice(0, 2).toUpperCase()}</span>
                      <strong>{department.name}</strong>
                    </div>
                  </td>
                  <td><span className="department-code">{department.code}</span></td>
                  <td className="department-description">{department.description || 'Sin descripción'}</td>
                  <td><span className={`status-pill ${department.status}`}><span />{department.status === 'active' ? 'Activo' : 'Inactivo'}</span></td>
                  <td className="actions-cell">
                    <div className="row-actions">
                      <button className="row-action-button" onClick={() => openEdit(department)} aria-label={`Editar ${department.name}`} title="Editar"><Pencil size={16} /></button>
                      <div className="more-wrap">
                        <button className="row-action-button" onClick={() => setMenuDepartmentId(menuDepartmentId === department._id ? null : department._id)} aria-label={`Más acciones para ${department.name}`} title="Más acciones"><Ellipsis size={18} /></button>
                        {menuDepartmentId === department._id && <div className="row-menu"><button className="danger-menu-item" onClick={() => deleteDepartment(department)}><Trash2 size={15} />Eliminar departamento</button></div>}
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>Mostrando <strong>{range}</strong> de <strong>{total}</strong> departamentos</span>
          <div className="pagination">
            <button className="page-button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1} aria-label="Página anterior"><ChevronLeft size={17} /></button>
            <span>Página <strong>{page}</strong> de <strong>{pages}</strong></span>
            <button className="page-button" onClick={() => setPage((current) => Math.min(pages, current + 1))} disabled={page >= pages} aria-label="Página siguiente"><ChevronRight size={17} /></button>
          </div>
        </div>
      </section>

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModalOpen(false); }}>
          <section className="user-modal" role="dialog" aria-modal="true" aria-labelledby="department-modal-title">
            <div className="modal-heading">
              <div><span className="modal-icon"><Building2 size={19} /></span><div><h2 id="department-modal-title">{editingDepartment ? 'Editar departamento' : 'Añadir departamento'}</h2><p>{editingDepartment ? 'Actualiza la información del área.' : 'Completa los datos del nuevo departamento.'}</p></div></div>
              <button className="icon-button" onClick={() => setModalOpen(false)} aria-label="Cerrar"><X size={19} /></button>
            </div>
            <form onSubmit={submitDepartment}>
              <div className="form-grid">
                <label className="form-field full-field"><span>Nombre <i>*</i></span><input autoFocus required minLength="2" maxLength="80" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Ej. Recursos Humanos" /></label>
                <label className="form-field"><span>Código <i>*</i></span><input required minLength="2" maxLength="20" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} placeholder="Ej. RRHH" /></label>
                <label className="form-field"><span>Estado</span><span className="select-field"><select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="active">Activo</option><option value="inactive">Inactivo</option></select><ChevronDown size={15} /></span></label>
                <label className="form-field full-field"><span>Descripción</span><textarea maxLength="300" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Describe las funciones del departamento" /></label>
              </div>
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <div className="modal-footer"><span><i>*</i> Campos obligatorios</span><div><button type="button" className="cancel-button" onClick={() => setModalOpen(false)}>Cancelar</button><button type="submit" className="primary-button" disabled={saving}>{saving ? <LoaderCircle className="spinner" size={16} /> : <Check size={16} />}{saving ? 'Guardando...' : editingDepartment ? 'Guardar cambios' : 'Crear departamento'}</button></div></div>
            </form>
          </section>
        </div>
      )}
      <footer className="page-footer"><span>© 2026 ILS Software</span><span><a href="#privacidad">Privacidad</a><a href="#terminos">Términos</a><span className="footer-status"><span />Todos los sistemas operativos</span></span></footer>
    </>
  );
}

const EMPTY_OFFICE = {
  name: '',
  address: '',
  phone: ''
};

function OfficeView() {
  const [offices, setOffices] = useState([]);
  const [stats, setStats] = useState({ total: 0, assignedEmployees: 0, unassignedEmployees: 0 });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOffice, setEditingOffice] = useState(null);
  const [form, setForm] = useState(EMPTY_OFFICE);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [menuOfficeId, setMenuOfficeId] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page: String(page), limit: '8' };
      if (search.trim()) params.q = search.trim();
      const [result, summary] = await Promise.all([
        officesApi.list(params),
        officesApi.stats()
      ]);
      setOffices(result.offices);
      setTotal(result.total);
      setPages(Math.max(result.pages, 1));
      setStats(summary);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const timer = window.setTimeout(loadData, 250);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  useEffect(() => setPage(1), [search]);

  function openCreate() {
    setEditingOffice(null);
    setForm(EMPTY_OFFICE);
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(office) {
    setEditingOffice(office);
    setForm({
      name: office.name,
      address: office.address,
      phone: office.phone
    });
    setFormError('');
    setModalOpen(true);
    setMenuOfficeId(null);
  }

  async function submitOffice(event) {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (editingOffice) {
        await officesApi.update(editingOffice._id, form);
      } else {
        await officesApi.create(form);
      }
      setModalOpen(false);
      await loadData();
    } catch (requestError) {
      setFormError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteOffice(office) {
    setMenuOfficeId(null);
    if (!window.confirm(`¿Eliminar la oficina ${office.name}? Esta acción no se puede deshacer.`)) return;
    try {
      await officesApi.remove(office._id);
      if (offices.length === 1 && page > 1) setPage(page - 1);
      else await loadData();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  const range = total
    ? `${(page - 1) * 8 + 1}–${Math.min(page * 8, total)}`
    : '0';

  return (
    <>
      <section className="stats-grid department-stats" aria-label="Resumen de oficinas">
        <StatCard label="Total de oficinas" value={stats.total} icon={<Building2 size={19} />} tone="purple" trend="Ubicaciones registradas" />
        <StatCard label="Empleados con oficina" value={stats.assignedEmployees} icon={<UsersRound size={19} />} tone="green" trend="Asignados a una ubicación" />
        <StatCard label="Empleados sin oficina" value={stats.unassignedEmployees} icon={<UserRound size={19} />} tone="amber" trend="Pendientes de asignación" />
      </section>

      <section className="users-panel" id="oficinas">
        <div className="panel-heading">
          <div>
            <h2>Oficinas</h2>
            <p>Consulta, edita y administra las ubicaciones de tu empresa.</p>
          </div>
          <button className="primary-button small-button" onClick={openCreate}><Plus size={16} />Añadir oficina</button>
        </div>
        <div className="toolbar">
          <label className="search-box">
            <Search size={17} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nombre, dirección o teléfono..." />
            {search && <button type="button" className="clear-search" onClick={() => setSearch('')} aria-label="Limpiar búsqueda"><X size={15} /></button>}
          </label>
        </div>

        {error && <div className="error-banner" role="alert">{error}<button onClick={loadData}>Reintentar</button></div>}
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th>OFICINA</th><th>DIRECCIÓN</th><th>TELÉFONO</th><th><span className="sr-only">Acciones</span></th></tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className="table-message" colSpan="4"><LoaderCircle className="spinner" size={22} />Cargando oficinas...</td></tr>
              ) : offices.length === 0 ? (
                <tr>
                  <td colSpan="4">
                    <div className="empty-state">
                      <span className="empty-icon"><Building2 size={23} /></span>
                      <strong>{search ? 'No encontramos oficinas' : 'Aún no hay oficinas'}</strong>
                      <p>{search ? 'Prueba con otros términos de búsqueda.' : 'Añade una oficina para poder asignarla a tus empleados.'}</p>
                      {!search && <button className="primary-button small-button" onClick={openCreate}><Plus size={16} />Añadir oficina</button>}
                    </div>
                  </td>
                </tr>
              ) : offices.map((office, index) => (
                <tr key={office._id}>
                  <td>
                    <div className="department-cell">
                      <span className={`department-avatar ${palettes[index % palettes.length]}`}>{office.name.slice(0, 2).toUpperCase()}</span>
                      <strong>{office.name}</strong>
                    </div>
                  </td>
                  <td className="office-address">{office.address}</td>
                  <td className="office-phone">{office.phone}</td>
                  <td className="actions-cell">
                    <div className="row-actions">
                      <button className="row-action-button" onClick={() => openEdit(office)} aria-label={`Editar ${office.name}`} title="Editar"><Pencil size={16} /></button>
                      <div className="more-wrap">
                        <button className="row-action-button" onClick={() => setMenuOfficeId(menuOfficeId === office._id ? null : office._id)} aria-label={`Más acciones para ${office.name}`} title="Más acciones"><Ellipsis size={18} /></button>
                        {menuOfficeId === office._id && <div className="row-menu"><button className="danger-menu-item" onClick={() => deleteOffice(office)}><Trash2 size={15} />Eliminar oficina</button></div>}
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>Mostrando <strong>{range}</strong> de <strong>{total}</strong> oficinas</span>
          <div className="pagination">
            <button className="page-button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1} aria-label="Página anterior"><ChevronLeft size={17} /></button>
            <span>Página <strong>{page}</strong> de <strong>{pages}</strong></span>
            <button className="page-button" onClick={() => setPage((current) => Math.min(pages, current + 1))} disabled={page >= pages} aria-label="Página siguiente"><ChevronRight size={17} /></button>
          </div>
        </div>
      </section>

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModalOpen(false); }}>
          <section className="user-modal" role="dialog" aria-modal="true" aria-labelledby="office-modal-title">
            <div className="modal-heading">
              <div><span className="modal-icon"><Building2 size={19} /></span><div><h2 id="office-modal-title">{editingOffice ? 'Editar oficina' : 'Añadir oficina'}</h2><p>{editingOffice ? 'Actualiza los datos de la oficina.' : 'Completa los datos de la nueva oficina.'}</p></div></div>
              <button className="icon-button" onClick={() => setModalOpen(false)} aria-label="Cerrar"><X size={19} /></button>
            </div>
            <form onSubmit={submitOffice}>
              <div className="form-grid">
                <label className="form-field full-field"><span>Nombre <i>*</i></span><input autoFocus required minLength="2" maxLength="80" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Ej. Oficina principal" /></label>
                <label className="form-field full-field"><span>Dirección <i>*</i></span><input required minLength="3" maxLength="250" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} placeholder="Calle, número, ciudad" /></label>
                <label className="form-field full-field"><span>Teléfono <i>*</i></span><input type="tel" required maxLength="30" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+593 2 123 4567" /></label>
              </div>
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <div className="modal-footer"><span><i>*</i> Campos obligatorios</span><div><button type="button" className="cancel-button" onClick={() => setModalOpen(false)}>Cancelar</button><button type="submit" className="primary-button" disabled={saving}>{saving ? <LoaderCircle className="spinner" size={16} /> : <Check size={16} />}{saving ? 'Guardando...' : editingOffice ? 'Guardar cambios' : 'Crear oficina'}</button></div></div>
            </form>
          </section>
        </div>
      )}
      <footer className="page-footer"><span>© 2026 ILS Software</span><span><a href="#privacidad">Privacidad</a><a href="#terminos">Términos</a><span className="footer-status"><span />Todos los sistemas operativos</span></span></footer>
    </>
  );
}

function CompanySettingsView({ settings, loading, error, onRetry, onSave }) {
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  async function submitSettings(event) {
    event.preventDefault();
    setSaving(true);
    setSaveError('');
    setSaved(false);
    try {
      await onSave(form);
      setSaved(true);
    } catch (requestError) {
      setSaveError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setSaved(false);
  }

  return (
    <>
      {error && <div className="error-banner settings-error" role="alert">{error}<button onClick={onRetry}>Reintentar</button></div>}
      <section className="users-panel settings-panel" aria-label="Datos de la empresa">
        <div className="panel-heading">
          <div>
            <h2>Datos de la empresa</h2>
            <p>El nombre y el eslogan se muestran en la aplicación.</p>
          </div>
        </div>
        <form className="settings-form" onSubmit={submitSettings}>
          <div className="form-grid">
            <label className="form-field full-field">
              <span>Nombre de la empresa <i>*</i></span>
              <input
                autoFocus
                required
                minLength="2"
                maxLength="100"
                value={form.companyName}
                onChange={(event) => updateField('companyName', event.target.value)}
                placeholder="Ej. ILS Software"
              />
            </label>
            <label className="form-field">
              <span>Correo electrónico</span>
              <input
                type="email"
                maxLength="254"
                value={form.email}
                onChange={(event) => updateField('email', event.target.value)}
                placeholder="contacto@empresa.com"
              />
            </label>
            <label className="form-field">
              <span>Teléfono</span>
              <input
                type="tel"
                maxLength="30"
                value={form.phone}
                onChange={(event) => updateField('phone', event.target.value)}
                placeholder="+593 2 123 4567"
              />
            </label>
            <label className="form-field full-field">
              <span>Dirección</span>
              <textarea
                maxLength="250"
                value={form.address}
                onChange={(event) => updateField('address', event.target.value)}
                placeholder="Calle, número, ciudad"
              />
            </label>
            <label className="form-field full-field">
              <span>Eslogan</span>
              <textarea
                maxLength="180"
                value={form.tagline}
                onChange={(event) => updateField('tagline', event.target.value)}
                placeholder="Una frase que represente a tu empresa"
              />
            </label>
          </div>
          {loading && <p className="settings-loading">Cargando configuración...</p>}
          {saveError && <p className="form-error" role="alert">{saveError}</p>}
          <div className="settings-actions">
            {saved && <span className="settings-saved" role="status">Cambios guardados correctamente.</span>}
            <button type="submit" className="primary-button" disabled={saving || loading}>
              {saving ? <LoaderCircle className="spinner" size={16} /> : <Check size={16} />}
              {saving ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </section>
      <footer className="page-footer"><span>© 2026 {settings.companyName}</span><span><a href="#privacidad">Privacidad</a><a href="#terminos">Términos</a><span className="footer-status"><span />Todos los sistemas operativos</span></span></footer>
    </>
  );
}

function StatCard({ label, value, icon, tone, trend }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`}>{icon}</div>
      <div className="stat-content"><span>{label}</span><div><strong>{value}</strong><span className="stat-trend"><span>{trend}</span></span></div><small>{trend}</small></div>
      <span className={`stat-decoration ${tone}`} />
    </article>
  );
}

export default App;
