import React, { useState, useEffect, useContext } from "react";
import Navbar from "../components/Navbar";
import { AuthContext } from "../context/AuthContext";
import api from "../services/api";

const Materias = () => {
  const { usuario } = useContext(AuthContext);
  const [materias, setMaterias] = useState([]);
  const [docentes, setDocentes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [selectedMap, setSelectedMap] = useState({});
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState(false);
  const [formData, setFormData] = useState({
    nombre: "",
    horario: "",
    docente_id: "",
    precio: "100",
  });

  const isAdmin = usuario?.rol === "admin";
  const isEstudiante = usuario?.rol === "estudiante";

  useEffect(() => {
    cargarMaterias();
  }, []);

  const cargarMaterias = async () => {
    try {
      setLoading(true);
      const response = await api.get("/materias");
      setMaterias(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const toggleSelect = (materiaId) => {
    setSelectedMap((prev) => {
      const copy = { ...prev };
      if (copy[materiaId]) delete copy[materiaId];
      else copy[materiaId] = { porcentaje: "50" };
      return copy;
    });
  };

  const changePorcentaje = (materiaId, porcentaje) =>
    setSelectedMap((prev) => ({ ...prev, [materiaId]: { porcentaje } }));

  const precioDe = (m) => Number(m.precio ?? m.costo ?? m.monto ?? 100);

  const invoiceSummary = () => {
    const items = Object.keys(selectedMap).map((id) => {
      const m = materias.find((x) => String(x.id) === String(id)) || {};
      const precio = precioDe(m);
      const porcentaje = Number(selectedMap[id].porcentaje || 100);
      const monto = (precio * porcentaje) / 100;
      return { id, nombre: m.nombre || "Materia", precio, porcentaje, monto };
    });
    const total = items.reduce((s, it) => s + it.monto, 0);
    return { items, total };
  };

  const handleOpenEnrollModal = (prefillId) => {
    if (prefillId) setSelectedMap({ [prefillId]: { porcentaje: "50" } });
    else setSelectedMap({});
    setError("");
    setShowEnrollModal(true);
  };

  const handlePayAndMatricular = async () => {
    const { items, total } = invoiceSummary();
    if (items.length === 0) {
      setError("Selecciona al menos una materia.");
      return;
    }

    if (
      !window.confirm(
        `Pagar $${total.toFixed(2)} y matricular materias seleccionadas?`
      )
    )
      return;

    setProcessing(true);
    setError("");

    try {
      const pagoPromises = items.map((it) =>
        api.post("/pagos", {
          materia_id: it.id,
          porcentaje: it.porcentaje,
          monto: it.monto,
        })
      );
      await Promise.all(pagoPromises);

      const matriculaPromises = items.map((it) =>
        api.post("/materias/matricular", { materia_id: it.id })
      );
      await Promise.allSettled(matriculaPromises);
      alert("Pago procesado. Se intentó la matriculación automática.");
      setShowEnrollModal(false);
      cargarMaterias();
    } catch (err) {
      setError(err.response?.data?.error || "Error procesando pagos.");
    } finally {
      setProcessing(false);
    }
  };

  if (loading)
    return (
      <div>
        <Navbar />
        <div className="container mt-4 d-flex justify-content-center py-5">
          <div className="spinner-border" />
        </div>
      </div>
    );

  return (
    <div>
      <Navbar />
      <div className="container mt-4">
        <div className="d-flex justify-content-between mb-3 align-items-center">
          <div>
            <h2 className="h5 mb-0 text-brand">Materias</h2>
            <small className="text-muted">Listado de materias ofertadas</small>
          </div>
          {usuario?.rol !== "docente" && (
            <div>
              <button
                className="btn btn-outline-primary me-2"
                onClick={() => handleOpenEnrollModal()}
              >
                Matricularme (selección)
              </button>
              <button
                className="btn btn-outline-secondary"
                onClick={() => (window.location.href = "/factura")}
              >
                Ver Factura
              </button>
            </div>
          )}
        </div>

        <div className="card shadow-sm">
          <div className="card-body">
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead className="table-light">
                  <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Horario</th>
                    <th>Docente</th>
                    <th>Precio</th>
                    <th>Estudiantes</th>
                    {usuario?.rol === "estudiante" && (
                      <th className="text-end">Acciones</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {materias.length === 0 ? (
                    <tr>
                      <td
                        colSpan={usuario?.rol === "estudiante" ? 7 : 6}
                        className="text-center text-muted py-4"
                      >
                        No hay materias
                      </td>
                    </tr>
                  ) : (
                    materias.map((m) => (
                      <tr key={m.id}>
                        <td className="text-muted">{m.id}</td>
                        <td>{m.nombre}</td>
                        <td>{m.horario}</td>
                        <td>{m.docente_nombre || "N/A"}</td>
                        <td>${precioDe(m).toFixed(2)}</td>
                        <td>
                          <span className="badge bg-info">
                            {m.cantidad_estudiantes || 0}
                          </span>
                        </td>
                        {usuario?.rol === "estudiante" && (
                          <td className="text-end">
                            <button
                              className="btn btn-sm btn-outline-primary me-2"
                              onClick={() => handleOpenEnrollModal(m.id)}
                            >
                              Matricularme
                            </button>
                            <button className="btn btn-sm btn-outline-secondary">
                              Ver
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {showEnrollModal && (
          <div
            className="modal show d-block"
            tabIndex="-1"
            style={{ backgroundColor: "rgba(0,0,0,0.45)" }}
          >
            <div className="modal-dialog modal-lg modal-dialog-centered">
              <div className="modal-content shadow">
                <div className="modal-header">
                  <h5 className="modal-title">
                    Seleccionar materias para matricular
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setShowEnrollModal(false)}
                  ></button>
                </div>
                <div className="modal-body">
                  {error && <div className="alert alert-danger">{error}</div>}
                  <div className="small text-muted mb-3">
                    Marca las materias y elige 50% o 100% por cada una.
                  </div>
                  <div className="list-group mb-3">
                    {materias.map((m) => {
                      const selected = !!selectedMap[m.id];
                      return (
                        <label
                          key={m.id}
                          className="list-group-item d-flex align-items-center"
                        >
                          <input
                            type="checkbox"
                            className="form-check-input me-3"
                            checked={selected}
                            onChange={() => toggleSelect(m.id)}
                          />
                          <div style={{ flex: 1 }}>
                            <div className="fw-semibold">
                              {m.nombre}{" "}
                              <small className="text-muted">
                                ({m.horario})
                              </small>
                            </div>
                            <div className="small text-muted">
                              {m.docente_nombre || "N/A"}
                            </div>
                          </div>
                          <div
                            style={{
                              minWidth: 160,
                              display: "flex",
                              gap: 8,
                              alignItems: "center",
                            }}
                          >
                            <div className="text-end me-2">
                              ${precioDe(m).toFixed(2)}
                            </div>
                            <select
                              className="form-select form-select-sm"
                              style={{ width: 90 }}
                              disabled={!selected}
                              value={selectedMap[m.id]?.porcentaje || "50"}
                              onChange={(e) =>
                                changePorcentaje(m.id, e.target.value)
                              }
                            >
                              <option value="50">50%</option>
                              <option value="100">100%</option>
                            </select>
                          </div>
                        </label>
                      );
                    })}
                  </div>

                  <div className="border p-3 rounded">
                    <h6 className="mb-2">Resumen</h6>
                    {invoiceSummary().items.length === 0 ? (
                      <div className="text-muted">
                        No hay materias seleccionadas.
                      </div>
                    ) : (
                      <>
                        <ul className="list-group mb-2">
                          {invoiceSummary().items.map((it) => (
                            <li
                              key={it.id}
                              className="list-group-item d-flex justify-content-between align-items-center"
                            >
                              <div>
                                <div className="fw-semibold">{it.nombre}</div>
                                <div className="small text-muted">
                                  Precio: ${it.precio.toFixed(2)} —{" "}
                                  {it.porcentaje}%
                                </div>
                              </div>
                              <div className="fw-semibold">
                                ${it.monto.toFixed(2)}
                              </div>
                            </li>
                          ))}
                        </ul>
                        <div className="d-flex justify-content-between">
                          <div className="text-muted">Total a pagar</div>
                          <div className="fw-semibold">
                            ${invoiceSummary().total.toFixed(2)}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    className="btn btn-secondary"
                    onClick={() => setShowEnrollModal(false)}
                    disabled={processing}
                  >
                    Cancelar
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={handlePayAndMatricular}
                    disabled={processing || invoiceSummary().items.length === 0}
                  >
                    {processing ? "Procesando..." : "Pagar y Matricular"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Materias;
