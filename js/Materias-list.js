const MATERIAS_ENDPOINT = "./BD/materias.json";

let allMaterias = [];
let currentMaterias = [];
let pageSize = 5;
let currentPage = 1;
let sortKey = "nombre";
let sortOrder = "asc";
let searchQuery = "";

function normalize(value) {
    return String(value ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
}

async function initMateriasModule() {
    const body = document.querySelector("#table-body");
    const addMateriaButton = document.querySelector("#add-materia-button");
    const cancelMateriaButton = document.querySelector("#cancel-materia-button");
    const formCard = document.querySelector("#materia-form-card");
    const formTitle = document.querySelector("#form-title");
    const materiaForm = document.querySelector("#materia-form");
    const inputId = document.querySelector("#materia-id");
    const inputNombre = document.querySelector("#nombre");
    const inputCodigo = document.querySelector("#codigo");
    const inputColor = document.querySelector("#color");
    const inputColorTexto = document.querySelector("#color-texto");

    const tableInfo = document.querySelector("#table-info");
    const pagination = document.querySelector("#pagination");
    const pageSizeSelect = document.querySelector("#page-size");
    const searchInput = document.querySelector("#search-input");
    const sortButtons = document.querySelectorAll("button[data-sort]");

    pageSize = Number(pageSizeSelect.value);

    function showMessage(message) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.className = "empty";
        cell.colSpan = 5;
        cell.textContent = message;
        row.append(cell);
        body.replaceChildren(row);
    }

    function createActionButton(label, action, materiaId, className) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `action-button ${className}`;
        button.dataset.action = action;
        button.dataset.materiaId = materiaId;
        button.textContent = label;
        button.setAttribute("aria-label", `${label} materia ${materiaId}`);
        return button;
    }

    function createPaginationButton(label, page, options = {}) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.dataset.page = page;
        button.disabled = options.disabled ?? false;

        if (options.current) {
            button.setAttribute("aria-current", "page");
        }

        return button;
    }

    function renderMaterias(materias) {
        currentMaterias = materias;
        body.replaceChildren();

        if (materias.length === 0) {
            showMessage("No se encontraron materias.");
            return;
        }

        materias.forEach((materia) => {
            const row = document.createElement("tr");

            // ID
            const idCell = document.createElement("td");
            idCell.textContent = materia.id;
            row.append(idCell);

            // Materia (cuadro de color + nombre)
            const nameCell = document.createElement("td");
            nameCell.innerHTML = `
        <div class="materia-name-cell">
          <span class="materia-color-square" style="background-color: ${materia.color};"></span>
          <strong>${materia.nombre}</strong>
        </div>
      `;
            row.append(nameCell);

            // Código
            const codeCell = document.createElement("td");
            codeCell.textContent = materia.codigo;
            row.append(codeCell);

            // Color (círculo)
            const colorCell = document.createElement("td");
            colorCell.innerHTML = `
        <span class="materia-color-dot" style="background-color: ${materia.color};" title="${materia.color}"></span>
      `;
            row.append(colorCell);

            // Acciones (patrón clase13)
            const actionsCell = document.createElement("td");
            actionsCell.className = "row-actions";
            actionsCell.append(
                createActionButton("Modificar", "edit", materia.id, "edit-button"),
                createActionButton("Borrar", "delete", materia.id, "delete-button"),
            );
            row.append(actionsCell);

            body.append(row);
        });
    }

    function renderPagination(meta) {
        const { page, limit, total, pages } = meta;
        const firstRecord = total === 0 ? 0 : (page - 1) * limit + 1;
        const lastRecord = Math.min(page * limit, total);

        tableInfo.textContent = `Mostrando ${firstRecord} a ${lastRecord} de ${total} registros`;
        pagination.replaceChildren();
        pagination.append(
            createPaginationButton("Anterior", page - 1, { disabled: page <= 1 }),
        );

        for (let pageNumber = 1; pageNumber <= pages; pageNumber += 1) {
            pagination.append(
                createPaginationButton(String(pageNumber), pageNumber, {
                    current: pageNumber === page,
                }),
            );
        }

        pagination.append(
            createPaginationButton("Siguiente", page + 1, {
                disabled: page >= pages || pages === 0,
            }),
        );
    }

    function getProcessedData(page = currentPage) {
        const terms = normalize(searchQuery).trim().split(/\s+/).filter(Boolean);

        const filtered = allMaterias.filter((materia) => {
            const text = normalize([materia.id, materia.nombre, materia.codigo, materia.color].join(" "));
            return terms.every((term) => text.includes(term));
        });

        const sorted = [...filtered].sort((a, b) => {
            const comparison =
                sortKey === "id"
                    ? Number(a.id) - Number(b.id)
                    : String(a[sortKey]).localeCompare(String(b[sortKey]), "es", { sensitivity: "base" });
            return sortOrder === "asc" ? comparison : -comparison;
        });

        const total = sorted.length;
        const pages = Math.ceil(total / pageSize);
        const safePage = total === 0 ? 1 : Math.min(Math.max(1, page), pages);
        const start = (safePage - 1) * pageSize;

        return {
            data: sorted.slice(start, start + pageSize),
            meta: { page: safePage, limit: pageSize, total, pages },
        };
    }

    function refreshTable(page = currentPage) {
        const { data, meta } = getProcessedData(page);
        currentPage = meta.page;
        renderMaterias(data);
        renderPagination(meta);
    }

    async function loadMaterias() {
        try {
            const response = await fetch(MATERIAS_ENDPOINT);
            if (!response.ok) {
                throw new Error("No fue posible consultar las materias.");
            }

            const data = await response.json();
            if (!Array.isArray(data)) {
                throw new Error("Formato de materias.json inválido.");
            }

            allMaterias = data;
            refreshTable(1);
        } catch (error) {
            console.error("Error al cargar las materias:", error);
            showMessage("No fue posible cargar las materias.");
            tableInfo.textContent = "";
            pagination.replaceChildren();
        }
    }

    function openForm(materia = null) {
        if (materia) {
            formTitle.textContent = "Modificar materia";
            inputId.value = materia.id;
            inputNombre.value = materia.nombre;
            inputCodigo.value = materia.codigo;
            inputColor.value = materia.color;
            inputColorTexto.value = materia.color.toUpperCase();
        } else {
            materiaForm.reset();
            inputId.value = "";
            inputColor.value = "#7c3aed";
            inputColorTexto.value = "#7C3AED";
            formTitle.textContent = "Nueva materia";
        }

        formCard.classList.remove("is-hidden");
        inputNombre.focus();
    }

    function deleteMateria(materia) {
        const confirmed = window.confirm(`¿Desea borrar la materia "${materia.nombre}"?`);
        if (!confirmed) return;

        allMaterias = allMaterias.filter((item) => item.id !== materia.id);
        refreshTable(currentPage);
    }

    function updateSortIndicators() {
        sortButtons.forEach((button) => {
            const header = button.closest("th");
            const isActive = button.dataset.sort === sortKey;
            header.setAttribute(
                "aria-sort",
                isActive ? (sortOrder === "asc" ? "ascending" : "descending") : "none",
            );
        });
    }

    function listenFormEvents() {
        addMateriaButton.addEventListener("click", () => openForm());
        cancelMateriaButton.addEventListener("click", () => {
            materiaForm.reset();
            inputId.value = "";
            formCard.classList.add("is-hidden");
        });

        inputColor.addEventListener("input", () => {
            inputColorTexto.value = inputColor.value.toUpperCase();
        });

        inputColorTexto.addEventListener("input", () => {
            const hex = inputColorTexto.value.trim();
            if (/^#[0-9A-Fa-f]{6}$/.test(hex)) {
                inputColor.value = hex;
            }
        });

        materiaForm.addEventListener("submit", (event) => {
            event.preventDefault();
            const id = Number(inputId.value);
            const nombre = inputNombre.value.trim();
            const codigo = inputCodigo.value.trim().toUpperCase();
            const color = inputColor.value.toUpperCase();

            if (!nombre || !codigo) return;

            if (id) {
                allMaterias = allMaterias.map((item) =>
                    item.id === id ? { ...item, nombre, codigo, color } : item,
                );
            } else {
                const nextId = allMaterias.length
                    ? Math.max(...allMaterias.map((item) => Number(item.id))) + 1
                    : 1;

                allMaterias.push({
                    id: nextId,
                    usuarioId: 1,
                    nombre,
                    codigo,
                    color,
                    creditos: 3,
                    activa: true,
                });
            }

            openForm();
            refreshTable(currentPage);
        });
    }

    function listenTableActions() {
        body.addEventListener("click", (event) => {
            const button = event.target.closest("button[data-action]");
            if (!button) return;

            const materiaId = Number(button.dataset.materiaId);
            const materia = currentMaterias.find((item) => item.id === materiaId);
            if (!materia) return;

            if (button.dataset.action === "edit") {
                openForm(materia);
                return;
            }

            if (button.dataset.action === "delete") {
                deleteMateria(materia);
            }
        });
    }

    function listenPagination() {
        pagination.addEventListener("click", (event) => {
            const button = event.target.closest("button[data-page]");
            if (!button || button.disabled) return;

            const selectedPage = Number(button.dataset.page);
            if (!Number.isInteger(selectedPage) || selectedPage < 1 || selectedPage === currentPage) {
                return;
            }

            currentPage = selectedPage;
            refreshTable(currentPage);
        });
    }

    function listenPageSizeSelector() {
        pageSizeSelect.addEventListener("change", () => {
            const selectedSize = Number(pageSizeSelect.value);
            if (!Number.isInteger(selectedSize) || selectedSize < 1 || selectedSize > 100) return;

            pageSize = selectedSize;
            currentPage = 1;
            refreshTable(currentPage);
        });
    }

    function listenSearchInput() {
        searchInput.addEventListener("input", () => {
            searchQuery = searchInput.value;
            currentPage = 1;
            refreshTable(currentPage);
        });
    }

    function listenColumnSorting() {
        sortButtons.forEach((button) => {
            button.addEventListener("click", () => {
                const selectedKey = button.dataset.sort;

                if (selectedKey === sortKey) {
                    sortOrder = sortOrder === "asc" ? "desc" : "asc";
                } else {
                    sortKey = selectedKey;
                    sortOrder = "asc";
                }

                currentPage = 1;
                updateSortIndicators();
                refreshTable(currentPage);
            });
        });
    }

    listenFormEvents();
    listenTableActions();
    listenPagination();
    listenPageSizeSelector();
    listenSearchInput();
    listenColumnSorting();
    updateSortIndicators();
    await loadMaterias();
}