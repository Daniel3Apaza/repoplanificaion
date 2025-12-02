import React, { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import api from "../services/api";
import { AuthContext } from "../context/AuthContext";

const Salarios = () => {
  const { usuario } = useContext(AuthContext);
  const isAdmin = usuario?.rol === "admin";
  const isDocente = usuario?.rol === "docente";

  const [docentes, setDocentes] = useState([]);
  const [selectedDocente, setSelectedDocente] = useState(
    isDocente ? usuario?.id : null
  );
  const [selectedDocenteName, setSelectedDocenteName] = useState(
    isDocente ? usuario?.nombre || usuario?.name || "" : ""
  );

  const [pagos, setPagos] = useState([]);
  const [total, setTotal] = useState(0);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formData, setFormData] = useState({
    nombre: "",
    horario: "",
    docente_id: "",
    precio: "100",
  });
  const [processing, setProcessing] = useState(false);

  const fmt = (v) => Number(v || 0).toLocaleString("es-ES");

  useEffect(() => {
    const cargarDocentes = async () => {
      if (!isAdmin) return;
      try {
        const res = await api.get("/usuarios/rol/docente");
        const lista = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.usuarios)
          ? res.data.usuarios
          : [];
        setDocentes(lista);
        if (!selectedDocente && lista.length) {
          setSelectedDocente(lista[0].id);
          setSelectedDocenteName(lista[0].nombre || lista[0].name || "");
        }
      } catch (e) {
        console.warn("No se pudo cargar lista de docentes:", e);
        setDocentes([]);
      }
    };

    cargarDocentes();
    if (isDocente) {
      setSelectedDocente(usuario?.id);
      setSelectedDocenteName(usuario?.nombre || usuario?.name || "");
    }
  }, [isAdmin, isDocente, usuario]);

  useEffect(() => {
    const cargar = async () => {
      if (!selectedDocente) {
        setPagos([]);
        setTotal(0);
        setCount(0);
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const [pagosRes, totRes] = await Promise.all([
          api.get("/pagos/docente/mis-pagos", {
            params: { docente_id: selectedDocente },
          }),
          api.get("/pagos/docente/salario", {
            params: { docente_id: selectedDocente },
          }),
        ]);
        setPagos(Array.isArray(pagosRes.data) ? pagosRes.data : []);
        setTotal(Number(totRes.data?.total_pagado || 0));
        setCount(
          Number(
            totRes.data?.pagos_count ||
              (pagosRes.data ? pagosRes.data.length : 0)
          )
        );
        if (isAdmin && !selectedDocenteName) {
          const d = docentes.find((x) => x.id == selectedDocente);
          if (d) setSelectedDocenteName(d.nombre || d.name || "");
        }
      } catch (e) {
        console.error("Error cargando datos de salarios:", e);
        setError("Error al cargar datos. Revisa los logs del servidor.");
        setPagos([]);
        setTotal(0);
        setCount(0);
      } finally {
        setLoading(false);
      }
    };
    cargar();
  }, [selectedDocente]);

  const handleSelectChange = (e) => {
    const id = e.target.value || null;
    setSelectedDocente(id);
    const d = docentes.find((x) => x.id == id);
    setSelectedDocenteName(d ? d.nombre || d.name || "" : "");
  };

  const handleCreateMateria = async (e) => {
    e.preventDefault();
    setProcessing(true);
    setError("");
    try {
      await api.post("/materias", {
        nombre: formData.nombre,
        horario: formData.horario,
        docente_id: formData.docente_id,
        precio: formData.precio,
      });
      setShowCreateModal(false);
      setFormData({ nombre: "", horario: "", docente_id: "", precio: "100" });
      if (isAdmin) {
        const res = await api.get("/usuarios/rol/docente");
        setDocentes(Array.isArray(res.data) ? res.data : []);
      }
      if (formData.docente_id) setSelectedDocente(formData.docente_id);
      alert("Materia creada exitosamente.");
    } catch (err) {
      setError(err.response?.data?.error || "Error al crear materia");
    } finally {
      setProcessing(false);
    }
  };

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

  return (
    <div>
      <Navbar />
      <div className="container mt-4">
        <div className="card shadow-sm">
          <div className="card-header bg-transparent d-flex justify-content-between align-items-center">
            <div>
              <h2 className="h5 mb-0 text-brand">
                Salarios {selectedDocenteName ? `— ${selectedDocenteName}` : ""}
              </h2>
              <small className="text-muted">
                Resumen de pagos y total a pagar por docente.
              </small>
            </div>

            <div>
              {isAdmin && (
                <button
                  className="btn btn-primary me-2"
                  onClick={() => setShowCreateModal(true)}
                >
                  Crear Materia
                </button>
              )}
            </div>
          </div>

          <div className="card-body">
            {isAdmin && (
              <div className="mb-3">
                <label className="form-label me-2">Seleccionar docente:</label>
                <select
                  className="form-select d-inline-block w-auto"
                  value={selectedDocente || ""}
                  onChange={handleSelectChange}
                >
                  <option value="">-- seleccionar --</option>
                  {docentes.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nombre || d.name || `Docente ${d.id}`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {error ? (
              <div className="alert alert-danger">{error}</div>
            ) : (
              <>
                <div className="mb-3">
                  <strong>Total a pagar:</strong> {fmt(total)} &nbsp;
                  <span className="text-muted">({count} pagos)</span>
                </div>

                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead className="table-light">
                      <tr>
                        <th>Fecha</th>
                        <th>Estudiante</th>
                        <th>Materia</th>
                        <th className="text-end">Monto</th>
                        <th>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagos.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="text-muted">
                            No hay pagos registrados para este docente.
                          </td>
                        </tr>
                      ) : (
                        pagos.map((p) => (
                          <tr key={p.id}>
                            <td>
                              {p.fecha_pago
                                ? new Date(p.fecha_pago).toLocaleString()
                                : "-"}
                            </td>
                            <td>
                              {p.estudiante_nombre ||
                                p.estudiante_id ||
                                p.descripcion ||
                                "Pago administrativo"}
                            </td>
                            <td>
                              {p.materia_id ? (
                                <Link to={`/materias/${p.materia_id}`}>
                                  {p.materia_nombre ||
                                    `Materia ${p.materia_id}`}
                                </Link>
                              ) : (
                                p.materia_nombre || "-"
                              )}
                            </td>
                            <td className="text-end">{fmt(p.monto)}</td>
                            <td>{p.estado || "-"}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {showCreateModal && isAdmin && (
        <div
          className="modal show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.45)" }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content shadow">
              <div className="modal-header">
                <h5 className="modal-title">Crear Nueva Materia</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowCreateModal(false)}
                ></button>
              </div>
              <form onSubmit={handleCreateMateria}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Nombre de la Materia</label>
                    <input
                      type="text"
                      className="form-control"
                      value={formData.nombre}
                      onChange={(e) =>
                        setFormData({ ...formData, nombre: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Horario</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Ej: Lunes y Miércoles 8:00-10:00"
                      value={formData.horario}
                      onChange={(e) =>
                        setFormData({ ...formData, horario: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Docente</label>
                    <select
                      className="form-select"
                      value={formData.docente_id}
                      onChange={(e) =>
                        setFormData({ ...formData, docente_id: e.target.value })
                      }
                      required
                    >
                      <option value="">Seleccione un docente</option>
                      {docentes.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.nombre} {d.email ? `- ${d.email}` : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Precio</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="form-control"
                      value={formData.precio}
                      onChange={(e) =>
                        setFormData({ ...formData, precio: e.target.value })
                      }
                      required
                    />
                  </div>

                  {error && <div className="alert alert-danger">{error}</div>}
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowCreateModal(false)}
                    disabled={processing}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={processing}
                  >
                    {processing ? "Creando..." : "Crear Materia"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Salarios;
