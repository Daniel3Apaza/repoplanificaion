import React, { useContext, useEffect, useMemo, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import api from "../services/api";

const Factura = () => {
  const { usuario } = useContext(AuthContext);
  const [loading, setLoading] = useState(true);
  const [estudiantes, setEstudiantes] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(usuario?.id || null);
  const [materias, setMaterias] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        if (usuario?.rol === "admin") {
          const res = await api.get("/usuarios/rol/estudiante");
          setEstudiantes(Array.isArray(res.data) ? res.data : []);
        }
        await cargarDatos(selectedStudent);
      } catch (e) {
        setError("Error al cargar datos");
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  useEffect(() => {
    if (selectedStudent) cargarDatos(selectedStudent);
  }, [selectedStudent]);

  const cargarDatos = async (studentId) => {
    setLoading(true);
    setError("");
    try {
      if (usuario?.rol === "admin") {
        const [mRes, pRes] = await Promise.all([
          api.get(`/materias/estudiante/${studentId}`),
          api.get(`/pagos/estudiante/${studentId}`),
        ]);
        setMaterias(Array.isArray(mRes.data) ? mRes.data : []);
        setPagos(Array.isArray(pRes.data) ? pRes.data : []);
      } else {
        const [mRes, pRes] = await Promise.all([
          api.get("/materias/estudiante/mis-materias"),
          api.get("/pagos/mis-pagos"),
        ]);
        setMaterias(Array.isArray(mRes.data) ? mRes.data : []);
        setPagos(Array.isArray(pRes.data) ? pRes.data : []);
      }
    } catch (e) {
      setError("No se pudieron obtener materias/pagos.");
      setMaterias([]);
      setPagos([]);
    } finally {
      setLoading(false);
    }
  };

  const invoice = useMemo(() => {
    const fallbackPrice = 100;
    const items = materias.map((m) => {
      const price =
        Number(m.precio ?? m.costo ?? m.monto ?? fallbackPrice) ||
        fallbackPrice;
      const pagosRelacionados = pagos.filter(
        (p) => String(p.materia_id) === String(m.id)
      );
      const paid = pagosRelacionados.reduce(
        (s, p) => s + (Number(p.monto) || 0),
        0
      );
      return {
        id: m.id,
        nombre: m.nombre,
        price,
        paid,
        due: Math.max(0, price - paid),
      };
    });
    const pagosGenerales = pagos.filter((p) => !p.materia_id);
    const subtotal = items.reduce((s, it) => s + it.price, 0);
    const paidTotal =
      items.reduce((s, it) => s + it.paid, 0) +
      pagosGenerales.reduce((s, p) => s + (Number(p.monto) || 0), 0);
    const totalDue = Math.max(0, subtotal - paidTotal);
    return { items, pagosGenerales, subtotal, paidTotal, totalDue };
  }, [materias, pagos]);

  const handlePrint = () => window.print();

  if (loading) {
    return (
      <div>
        <Navbar />
        <div className="container mt-4 d-flex justify-content-center py-5">
          <div className="spinner-border" role="status" />
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      <div className="container mt-4">
        <div className="card shadow-sm">
          <div className="card-header d-flex justify-content-between align-items-center bg-transparent">
            <div>
              <h4 className="h6 text-brand mb-0">Factura</h4>
              <small className="text-muted">
                Resumen de montos por estudiante
              </small>
            </div>
            <div className="d-flex gap-2 align-items-center">
              {usuario?.rol === "admin" && (
                <select
                  className="form-select form-select-sm"
                  value={selectedStudent || ""}
                  onChange={(e) => setSelectedStudent(e.target.value)}
                >
                  <option value="">— Seleccione estudiante —</option>
                  {estudiantes.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nombre} — {s.email}
                    </option>
                  ))}
                </select>
              )}
              <button
                className="btn btn-outline-primary btn-sm"
                onClick={() => cargarDatos(selectedStudent || usuario?.id)}
              >
                Actualizar
              </button>
              <button className="btn btn-primary btn-sm" onClick={handlePrint}>
                Imprimir
              </button>
            </div>
          </div>

          <div className="card-body">
            {error && <div className="alert alert-warning">{error}</div>}

            <div className="mb-3 row">
              <div className="col-md-6">
                <strong>Estudiante:</strong>
                <div>
                  {usuario?.rol === "admin"
                    ? estudiantes.find(
                        (s) => String(s.id) === String(selectedStudent)
                      )?.nombre || "-"
                    : usuario?.nombre}
                </div>
                <div className="small text-muted">
                  {usuario?.rol === "admin"
                    ? estudiantes.find(
                        (s) => String(s.id) === String(selectedStudent)
                      )?.email || "-"
                    : usuario?.email}
                </div>
              </div>
              <div className="col-md-6 text-md-end">
                <strong>Fecha:</strong>
                <div>{new Date().toLocaleDateString()}</div>
                <div className="small text-muted">
                  Factura generada automáticamente
                </div>
              </div>
            </div>

            {invoice.items.length === 0 ? (
              <p className="text-muted">
                El estudiante no tiene materias inscritas.
              </p>
            ) : (
              <div className="table-responsive">
                <table className="table align-middle">
                  <thead className="table-light">
                    <tr>
                      <th>Materia</th>
                      <th className="text-end">Precio</th>
                      <th className="text-end">Pagado</th>
                      <th className="text-end">Pendiente</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.items.map((it) => (
                      <tr key={it.id}>
                        <td>{it.nombre}</td>
                        <td className="text-end">${it.price.toFixed(2)}</td>
                        <td className="text-end">${it.paid.toFixed(2)}</td>
                        <td className="text-end">${it.due.toFixed(2)}</td>
                      </tr>
                    ))}
                    <tr>
                      <td>
                        <strong>Subtotal</strong>
                      </td>
                      <td className="text-end">
                        <strong>${invoice.subtotal.toFixed(2)}</strong>
                      </td>
                      <td className="text-end">
                        <strong>${invoice.paidTotal.toFixed(2)}</strong>
                      </td>
                      <td className="text-end">
                        <strong>${invoice.totalDue.toFixed(2)}</strong>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {invoice.pagosGenerales.length > 0 && (
              <>
                <hr />
                <h6 className="mb-2">Pagos generales aplicados</h6>
                <ul className="list-group mb-3">
                  {invoice.pagosGenerales.map((p) => (
                    <li
                      key={p.id}
                      className="list-group-item d-flex justify-content-between align-items-center"
                    >
                      <div>
                        <div>{p.descripcion || "Pago sin materia"}</div>
                        <div className="small text-muted">
                          {p.fecha_pago
                            ? new Date(p.fecha_pago).toLocaleString()
                            : ""}
                        </div>
                      </div>
                      <div className="fw-semibold">
                        ${Number(p.monto || 0).toFixed(2)}
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}

            <div className="d-flex justify-content-end">
              <button
                className="btn btn-outline-secondary me-2"
                onClick={() => window.print()}
              >
                Vista de impresión
              </button>
              <button
                className="btn btn-primary"
                onClick={() =>
                  alert(
                    "Exportar PDF: requiere implementación (backend o client-side)"
                  )
                }
              >
                Exportar PDF
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Factura;
