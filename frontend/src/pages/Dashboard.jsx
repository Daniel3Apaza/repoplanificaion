import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import api from "../services/api";

const StatCard = ({ title, value, hint, className }) => (
  <div className={`card ${className || ""} shadow-sm`}>
    <div className="card-body">
      <div className="d-flex justify-content-between align-items-start">
        <div>
          <div className="text-muted small">{title}</div>
          <div className="h4 mb-0">{value}</div>
        </div>
        <div className="text-end text-muted small">{hint}</div>
      </div>
    </div>
  </div>
);

const Dashboard = () => {
  const { usuario } = useContext(AuthContext);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [usuarios, setUsuarios] = useState([]);
  const [materias, setMaterias] = useState([]);
  const [pagos, setPagos] = useState([]);

  useEffect(() => {
    const cargarTodos = async () => {
      setLoading(true);
      try {
        const [uRes, mRes, pRes] = await Promise.all([
          api.get("/usuarios"),
          api.get("/materias"),
          api.get("/pagos"),
        ]);
        setUsuarios(Array.isArray(uRes.data) ? uRes.data : []);
        setMaterias(Array.isArray(mRes.data) ? mRes.data : []);
        setPagos(Array.isArray(pRes.data) ? pRes.data : []);
      } catch (error) {
        console.error("Error cargando datos del dashboard:", error);
      } finally {
        setLoading(false);
      }
    };

    if (usuario?.rol === "admin") cargarTodos();
  }, [usuario]);

  if (usuario?.rol !== "admin") {
    return (
      <div>
        <Navbar />
        <div className="container mt-4">
          <div className="card shadow-sm">
            <div className="card-body">
              <h4 className="h6 text-brand mb-2">Panel</h4>
              <p className="text-muted">Esta vista es para administradores.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div>
        <Navbar />
        <div className="container mt-4">
          <div className="d-flex justify-content-center py-5">
            <div className="spinner-border" role="status">
              <span className="visually-hidden">Cargando...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const totalUsuarios = usuarios.length;
  const totalMaterias = materias.length;
  const totalPagos = pagos.length;
  const sumaPagos = pagos
    .reduce((s, p) => s + (Number(p.monto) || 0), 0)
    .toFixed(2);
  const pendientes = pagos.filter(
    (p) =>
      (p.porcentaje !== undefined && Number(p.porcentaje) < 100) ||
      (p.estado && p.estado !== "pagado")
  ).length;

  const recientesUsuarios = usuarios.slice(0, 5);
  const recientesPagos = pagos.slice(0, 6);

  return (
    <div>
      <Navbar />
      <div className="container mt-4">
        <div className="mb-3 d-flex justify-content-between align-items-center">
          <div>
            <h3 className="mb-0 text-brand">Panel de Administración</h3>
            <small className="text-muted">
              Visión general rápida y accesos
            </small>
          </div>
          <div className="d-flex gap-2">
            <button
              className="btn btn-outline-primary btn-sm"
              onClick={() => {
                navigate("/usuarios");
              }}
            >
              Ver Usuarios
            </button>
            <button
              className="btn btn-outline-primary btn-sm"
              onClick={() => {
                navigate("/materias");
              }}
            >
              Ver Materias
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                navigate("/pagos");
              }}
            >
              Ver Pagos
            </button>
          </div>
        </div>

        <div className="row g-3">
          <div className="col-12 col-md-3">
            <StatCard
              title="Usuarios"
              value={totalUsuarios}
              hint="Totales"
              className="border-0"
            />
          </div>
          <div className="col-12 col-md-3">
            <StatCard
              title="Materias"
              value={totalMaterias}
              hint="Disponibles"
              className="border-0"
            />
          </div>
          <div className="col-12 col-md-3">
            <StatCard
              title="Pagos"
              value={totalPagos}
              hint={`${pendientes} pendientes`}
              className="border-0"
            />
          </div>
          <div className="col-12 col-md-3">
            <StatCard
              title="Total recaudado"
              value={`$ ${sumaPagos}`}
              hint="Acumulado"
              className="border-0"
            />
          </div>
        </div>

        <div className="row mt-3 g-3">
          <div className="col-12 col-lg-6">
            <div className="card shadow-sm h-100">
              <div className="card-header bg-transparent d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="mb-0 text-brand">Últimos usuarios</h6>
                  <small className="text-muted">
                    Recientemente registrados
                  </small>
                </div>
                <button
                  className="btn btn-sm btn-outline-primary"
                  onClick={() => navigate("/usuarios")}
                >
                  Ver todos
                </button>
              </div>
              <div className="card-body">
                {recientesUsuarios.length === 0 ? (
                  <p className="text-muted">No hay usuarios recientes</p>
                ) : (
                  <ul className="list-group list-group-flush">
                    {recientesUsuarios.map((u) => (
                      <li
                        key={u.id}
                        className="list-group-item d-flex justify-content-between align-items-center"
                      >
                        <div>
                          <div className="fw-semibold">{u.nombre}</div>
                          <div className="small text-muted">{u.email}</div>
                        </div>
                        <span
                          className={`badge ${
                            u.rol === "admin"
                              ? "bg-danger"
                              : u.rol === "docente"
                              ? "bg-primary"
                              : "bg-success"
                          }`}
                        >
                          {u.rol}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-6">
            <div className="card shadow-sm h-100">
              <div className="card-header bg-transparent d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="mb-0 text-brand">Últimos pagos</h6>
                  <small className="text-muted">Actividad reciente</small>
                </div>
                <button
                  className="btn btn-sm btn-outline-primary"
                  onClick={() => navigate("/pagos")}
                >
                  Ver todos
                </button>
              </div>
              <div className="card-body">
                {recientesPagos.length === 0 ? (
                  <p className="text-muted">No hay pagos registrados</p>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-sm mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>Tipo</th>
                          <th>Usuario</th>
                          <th>Monto</th>
                          <th>Fecha</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recientesPagos.map((p) => (
                          <tr key={p.id}>
                            <td>
                              <span
                                className={`badge ${
                                  p.tipo_pago === "administrativo"
                                    ? "bg-warning"
                                    : "bg-primary"
                                }`}
                              >
                                {p.tipo_pago === "administrativo"
                                  ? "Admin"
                                  : "Estudiante"}
                              </span>
                            </td>
                            <td>
                              {p.estudiante_nombre ||
                                p.docente_nombre ||
                                p.usuario_nombre ||
                                "-"}
                            </td>
                            <td>${Number(p.monto || 0).toFixed(2)}</td>
                            <td>
                              {p.fecha_pago
                                ? new Date(p.fecha_pago).toLocaleString()
                                : "-"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="card shadow-sm mt-3">
          <div className="card-body">
            <h6 className="text-brand mb-2">Acciones importantes</h6>
            <div className="d-flex flex-wrap gap-2">
              <button
                className="btn btn-outline-primary"
                onClick={() => navigate("/usuarios")}
              >
                Gestionar usuarios
              </button>
              <button
                className="btn btn-outline-primary"
                onClick={() => navigate("/materias")}
              >
                Gestionar materias
              </button>
              <button
                className="btn btn-outline-primary"
                onClick={() => navigate("/pagos")}
              >
                Revisar pagos
              </button>
              <button
                className="btn btn-outline-secondary"
                onClick={() => window.open("/admin/reportes", "_blank")}
              >
                Generar reporte
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
