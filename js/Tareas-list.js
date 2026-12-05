let tareasData = [];
let materiasRef = [];
let subtareasData = [];
let recordatoriosData = [];

async function initTareasModule() {
    const form = document.querySelector("#tarea-form");
    const formTitle = document.querySelector("#tarea-form-title");
    const inputId = document.querySelector("#tarea-id");
    const inputTitulo = document.querySelector("#tarea-titulo");
    const selectMateria = document.querySelector("#tarea-materia");
    const inputFecha = document.querySelector("#tarea-fecha");
    const selectPrioridad = document.querySelector("#tarea-prioridad");
    const inputHoras = document.querySelector("#tarea-horas");
    const selectEstado = document.querySelector("#tarea-estado");
    const btnLimpiar = document.querySelector("#btn-limpiar-tarea");
    const btnGuardar = document.querySelector("#btn-guardar-tarea");

    const searchInput = document.querySelector("#tareas-search");
    const filterPrioridad = document.querySelector("#tareas-filter-prioridad");
    const pageSizeSelect = document.querySelector("#tareas-page-size");
    const pendientesBody = document.querySelector("#tareas-table-body");
    const pendientesCount = document.querySelector("#pendientes-count");
    const paginationNav = document.querySelector("#tareas-pagination");

    const proximasBody = document.querySelector("#proximas-table-body");
    const proximasCount = document.querySelector("#proximas-count");
    const btnVerTodas = document.querySelector("#btn-ver-todas");

    let currentPage = 1;
    let pageSize = Number(pageSizeSelect.value);
    let showAllUpcoming = false;

    const normalize = (val) =>
        String(val ?? "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase();

    function formatDate(isoDate) {
        if (!isoDate) return "-";
        const [year, month, day] = isoDate.split("-");
        return `${day}/${month}/${year}`;
    }

    function getDaysDiff(isoDate) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const target = new Date(`${isoDate}T00:00:00`);
        return Math.round((target - today) / (1000 * 60 * 60 * 24));
    }

    function getMateria(materiaId) {
        return (
            materiasRef.find((m) => Number(m.id) === Number(materiaId)) || {
                nombre: "Sin materia",
                color: "#94a3b8",
            }
        );
    }

    function getSubtareasSummary(tareaId) {
        const list = subtareasData.filter((s) => Number(s.tareaId) === Number(tareaId));
        if (!list.length) return "";
        const hechas = list.filter((s) => s.estado === "hecha").length;
        return `${hechas}/${list.length} subtareas`;
    }

    function hasUnreadReminder(tareaId) {
        return recordatoriosData.some(
            (r) => Number(r.tareaId) === Number(tareaId) && !r.leido,
        );
    }

    function populateMateriasSelect() {
        selectMateria.innerHTML = `<option value="">Selecciona materia</option>`;
        materiasRef.forEach((m) => {
            const opt = document.createElement("option");
            opt.value = m.id;
            opt.textContent = m.nombre;
            selectMateria.append(opt);
        });
    }

    function renderPendientes() {
        const query = normalize(searchInput.value).trim();
        const prioFilter = filterPrioridad.value;

        const filtered = tareasData.filter((t) => {
            const mat = getMateria(t.materiaId);
            const matchesText =
                !query ||
                normalize(`${t.titulo} ${t.descripcion} ${mat.nombre}`).includes(query);
            const matchesPrio = !prioFilter || t.prioridad === prioFilter;
            return matchesText && matchesPrio;
        });

        const activasCount = tareasData.filter((t) => t.estado !== "entregada").length;
        pendientesCount.textContent = activasCount;

        const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
        if (currentPage > totalPages) currentPage = totalPages;

        const start = (currentPage - 1) * pageSize;
        const visible = filtered.slice(start, start + pageSize);

        pendientesBody.replaceChildren();

        if (!visible.length) {
            pendientesBody.innerHTML = `<tr><td colspan="6" class="empty">No se encontraron tareas.</td></tr>`;
        } else {
            visible.forEach((t) => {
                const mat = getMateria(t.materiaId);
                const isDone = t.estado === "entregada";
                const subInfo = getSubtareasSummary(t.id);
                const reminderIcon = hasUnreadReminder(t.id) ? " 🔔" : "";
                const prioLabel =
                    t.prioridad.charAt(0).toUpperCase() + t.prioridad.slice(1);

                const tr = document.createElement("tr");
                if (isDone) tr.classList.add("tarea-done-row");

                tr.innerHTML = `
          <td>
            <input type="checkbox" class="tarea-check" data-id="${t.id}" ${isDone ? "checked" : ""}>
          </td>
          <td>
            <span class="tarea-title-text"><strong>${t.titulo}</strong>${reminderIcon}</span>
            ${subInfo ? `<span class="tarea-submeta">${subInfo}</span>` : ""}
          </td>
          <td>
            <span class="tarea-materia-pill" style="background:${mat.color}22; color:#1e293b; border:1px solid ${mat.color}66;">
              ${mat.nombre}
            </span>
          </td>
          <td>${formatDate(t.fechaEntrega)}</td>
          <td><span class="prio-pill prio-${t.prioridad}">${prioLabel}</span></td>
          <td>
            <div class="tareas-row-actions">
              <button type="button" class="tareas-icon-btn edit" data-action="edit" data-id="${t.id}" title="Editar">✏️</button>
              <button type="button" class="tareas-icon-btn delete" data-action="delete" data-id="${t.id}" title="Eliminar">🗑️</button>
            </div>
          </td>
        `;
                pendientesBody.append(tr);
            });
        }

        renderPagination(totalPages);
    }

    function renderPagination(totalPages) {
        paginationNav.replaceChildren();

        const makeBtn = (label, page, disabled = false, active = false) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.textContent = label;
            btn.disabled = disabled;
            if (active) btn.setAttribute("aria-current", "page");
            btn.addEventListener("click", () => {
                currentPage = page;
                renderPendientes();
            });
            return btn;
        };

        paginationNav.append(makeBtn("<", currentPage - 1, currentPage <= 1));
        for (let i = 1; i <= totalPages; i++) {
            paginationNav.append(makeBtn(String(i), i, false, i === currentPage));
        }
        paginationNav.append(makeBtn(">", currentPage + 1, currentPage >= totalPages));
    }

    function renderProximas() {
        const active = tareasData
            .filter((t) => t.estado !== "entregada")
            .sort((a, b) => a.fechaEntrega.localeCompare(b.fechaEntrega));

        proximasCount.textContent = active.length;
        const list = showAllUpcoming ? active : active.slice(0, 4);

        proximasBody.replaceChildren();

        if (!list.length) {
            proximasBody.innerHTML = `<tr><td colspan="4" class="empty">¡No tienes entregas pendientes!</td></tr>`;
            return;
        }

        list.forEach((t) => {
            const mat = getMateria(t.materiaId);
            const diff = getDaysDiff(t.fechaEntrega);
            const isOverdue = diff < 0;
            const dayLabel = Math.abs(diff) === 1 ? "día" : "días";

            const tr = document.createElement("tr");
            tr.innerHTML = `
        <td>
          <div class="upcoming-title-wrap">
            <span class="prio-dot ${t.prioridad}"></span>
            <div>
              <strong>${t.titulo}</strong>
              <span class="tarea-submeta">${t.descripcion || `${Math.round(t.cargaEstimadaMinutos / 60)} h estimadas`}</span>
            </div>
          </div>
        </td>
        <td>
          <span class="tarea-materia-pill" style="background:${mat.color}22; color:#1e293b; border:1px solid ${mat.color}66;">
            ${mat.nombre}
          </span>
        </td>
        <td>${formatDate(t.fechaEntrega)}</td>
        <td>
          <div class="days-box ${isOverdue ? "overdue" : ""}">
            ${diff}
            <span>${dayLabel}</span>
          </div>
        </td>
      `;
            proximasBody.append(tr);
        });

        btnVerTodas.textContent = showAllUpcoming
            ? "Ver menos entregas <"
            : "Ver todas las entregas >";
    }

    function renderAll() {
        renderPendientes();
        renderProximas();
    }

    function resetForm() {
        form.reset();
        inputId.value = "";
        inputHoras.value = "2";
        formTitle.textContent = "📋 Nueva tarea";
        btnGuardar.textContent = "Agregar tarea";
    }

    // Eventos del formulario
    btnLimpiar.addEventListener("click", resetForm);

    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const id = Number(inputId.value);
        const titulo = inputTitulo.value.trim();
        const materiaId = Number(selectMateria.value);
        const fechaEntrega = inputFecha.value;
        const prioridad = selectPrioridad.value;
        const cargaEstimadaMinutos = Math.round(Number(inputHoras.value || 1) * 60);
        const estado = selectEstado.value;

        if (!titulo || !materiaId || !fechaEntrega) return;

        if (id) {
            tareasData = tareasData.map((t) =>
                t.id === id
                    ? { ...t, titulo, materiaId, fechaEntrega, prioridad, cargaEstimadaMinutos, estado }
                    : t,
            );
        } else {
            const nextId = tareasData.length
                ? Math.max(...tareasData.map((t) => Number(t.id))) + 1
                : 1;
            tareasData.push({
                id: nextId,
                materiaId,
                titulo,
                descripcion: "",
                fechaEntrega,
                horaEntrega: "23:59:00",
                prioridad,
                estado,
                cargaEstimadaMinutos,
                porcentajeAvance: estado === "entregada" ? 100 : 0,
            });
        }

        resetForm();
        renderAll();
    });

    // Eventos de la tabla (completar, editar, borrar)
    pendientesBody.addEventListener("click", (e) => {
        const checkbox = e.target.closest(".tarea-check");
        if (checkbox) {
            const id = Number(checkbox.dataset.id);
            tareasData = tareasData.map((t) =>
                t.id === id
                    ? { ...t, estado: checkbox.checked ? "entregada" : "pendiente" }
                    : t,
            );
            renderAll();
            return;
        }

        const btn = e.target.closest("button[data-action]");
        if (!btn) return;

        const id = Number(btn.dataset.id);
        const tarea = tareasData.find((t) => t.id === id);
        if (!tarea) return;

        if (btn.dataset.action === "edit") {
            formTitle.textContent = "✏️ Editar tarea";
            btnGuardar.textContent = "Guardar cambios";
            inputId.value = tarea.id;
            inputTitulo.value = tarea.titulo;
            selectMateria.value = tarea.materiaId;
            inputFecha.value = tarea.fechaEntrega;
            selectPrioridad.value = tarea.prioridad;
            inputHoras.value = (tarea.cargaEstimadaMinutos / 60).toFixed(1).replace(".0", "");
            selectEstado.value = tarea.estado;
            inputTitulo.focus();
            return;
        }

        if (btn.dataset.action === "delete") {
            if (confirm(`¿Deseas eliminar la tarea "${tarea.titulo}"?`)) {
                tareasData = tareasData.filter((t) => t.id !== id);
                renderAll();
            }
        }
    });

    searchInput.addEventListener("input", () => {
        currentPage = 1;
        renderPendientes();
    });

    filterPrioridad.addEventListener("change", () => {
        currentPage = 1;
        renderPendientes();
    });

    pageSizeSelect.addEventListener("change", () => {
        pageSize = Number(pageSizeSelect.value);
        currentPage = 1;
        renderPendientes();
    });

    btnVerTodas.addEventListener("click", () => {
        showAllUpcoming = !showAllUpcoming;
        renderProximas();
    });

    // Cargar todos los JSON al iniciar
    try {
        const [matRes, tarRes, subRes, recRes] = await Promise.all([
            fetch("./BD/materias.json"),
            fetch("./BD/tareas.json"),
            fetch("./BD/subtareas.json"),
            fetch("./BD/recordatorios.json"),
        ]);

        materiasRef = matRes.ok ? await matRes.json() : [];
        tareasData = tarRes.ok ? await tarRes.json() : [];
        subtareasData = subRes.ok ? await subRes.json() : [];
        recordatoriosData = recRes.ok ? await recRes.json() : [];

        populateMateriasSelect();
        renderAll();
    } catch (error) {
        console.error("Error cargando datos de tareas:", error);
        pendientesBody.innerHTML = `<tr><td colspan="6" class="empty">No fue posible cargar las tareas.</td></tr>`;
    }
}