async function initCalendarioModule() {
    const board = document.querySelector("#cal-board");
    const currentLabel = document.querySelector("#cal-current-label");
    const btnToday = document.querySelector("#cal-btn-today");
    const btnPrev = document.querySelector("#cal-btn-prev");
    const btnNext = document.querySelector("#cal-btn-next");
    const viewButtons = document.querySelectorAll("[data-cal-view]");
    const filterSelect = document.querySelector("#cal-filter-type");

    const miniLabel = document.querySelector("#cal-mini-label");
    const miniGrid = document.querySelector("#cal-mini-grid");
    const miniPrev = document.querySelector("#cal-mini-prev");
    const miniNext = document.querySelector("#cal-mini-next");

    const agendaBadge = document.querySelector("#cal-agenda-date-badge");
    const agendaList = document.querySelector("#cal-agenda-list");

    const modal = document.querySelector("#cal-detail-modal");
    const modalTitle = document.querySelector("#cal-modal-title");
    const modalBody = document.querySelector("#cal-modal-body");
    const modalClose = document.querySelector("#cal-modal-close");

    const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
    const MONTHS = [
        "enero", "febrero", "marzo", "abril", "mayo", "junio",
        "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
    ];
    const TYPE_LABELS = {
        evento: "Clase / Evento",
        entrega: "Entrega",
        bloque_estudio: "Bloque de estudio",
        recordatorio: "Recordatorio",
    };

    let allEvents = [];
    let currentView = "mes";
    let activeFilter = "todos";

    // Arrancamos en agosto 2026 para mostrar los datos de tus JSON de inmediato
    let selectedDate = new Date(2026, 7, 20);
    let cursorDate = new Date(2026, 7, 1);

    const toISO = (date) => {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, "0");
        const d = String(date.getDate()).padStart(2, "0");
        return `${y}-${m}-${d}`;
    };

    const formatShortTime = (timeStr) => (timeStr ? timeStr.slice(0, 5) : "Todo el día");

    function getFilteredEvents() {
        if (activeFilter === "todos") return allEvents;
        return allEvents.filter((ev) => ev.tipo === activeFilter);
    }

    function getEventsByDate(isoDate) {
        return getFilteredEvents()
            .filter((ev) => ev.fecha === isoDate)
            .sort((a, b) => (a.horaInicio || "23:59").localeCompare(b.horaInicio || "23:59"));
    }

    function openEventDetail(ev) {
        modalTitle.textContent = ev.titulo;
        modalBody.innerHTML = `
      <p><strong>Tipo:</strong> ${TYPE_LABELS[ev.tipo] || ev.tipo}</p>
      <p><strong>Materia:</strong> ${ev.materiaNombre || "General"}</p>
      <p><strong>Fecha:</strong> ${ev.fecha}</p>
      <p><strong>Horario:</strong> ${ev.horaInicio ? formatShortTime(ev.horaInicio) : "23:59"}${ev.horaFin ? ` - ${formatShortTime(ev.horaFin)}` : ""}</p>
      ${ev.detalle ? `<p><strong>Detalle:</strong> ${ev.detalle}</p>` : ""}
    `;
        modal.classList.remove("is-hidden");
    }

    function renderMonthView() {
        const year = cursorDate.getFullYear();
        const month = cursorDate.getMonth();
        currentLabel.textContent = `${MONTHS[month]} ${year}`;

        const firstDay = new Date(year, month, 1);
        const startOffset = (firstDay.getDay() + 6) % 7; // Lunes = 0
        const gridStart = new Date(year, month, 1 - startOffset);

        const headerHtml = `
      <div class="cal-weekdays-header">
        ${WEEKDAYS.map((d) => `<div>${d}</div>`).join("")}
      </div>
    `;

        const grid = document.createElement("div");
        grid.className = "cal-month-grid";

        for (let i = 0; i < 42; i++) {
            const cellDate = new Date(gridStart);
            cellDate.setDate(gridStart.getDate() + i);
            const iso = toISO(cellDate);
            const isOther = cellDate.getMonth() !== month;
            const isSelected = iso === toISO(selectedDate);
            const dayEvents = getEventsByDate(iso);

            const cell = document.createElement("div");
            cell.className = `cal-cell ${isOther ? "is-other-month" : ""} ${isSelected ? "is-selected" : ""}`;
            cell.innerHTML = `<span class="cal-day-num">${cellDate.getDate()}</span>`;

            dayEvents.forEach((ev) => {
                const chip = document.createElement("button");
                chip.type = "button";
                chip.className = `cal-event-chip type-${ev.tipo}`;
                chip.innerHTML = `
          <strong>${formatShortTime(ev.horaInicio)}</strong>
          ${ev.titulo}
        `;
                chip.addEventListener("click", (e) => {
                    e.stopPropagation();
                    selectedDate = new Date(cellDate);
                    renderAll();
                    openEventDetail(ev);
                });
                cell.append(chip);
            });

            cell.addEventListener("click", () => {
                selectedDate = new Date(cellDate);
                cursorDate = new Date(cellDate.getFullYear(), cellDate.getMonth(), 1);
                renderAll();
            });

            grid.append(cell);
        }

        board.innerHTML = headerHtml;
        board.append(grid);
    }

    function renderWeekView() {
        const startOfWeek = new Date(selectedDate);
        const offset = (startOfWeek.getDay() + 6) % 7;
        startOfWeek.setDate(selectedDate.getDate() - offset);

        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        currentLabel.textContent = `${startOfWeek.getDate()} - ${endOfWeek.getDate()} ${MONTHS[endOfWeek.getMonth()]} ${endOfWeek.getFullYear()}`;

        const weekGrid = document.createElement("div");
        weekGrid.className = "cal-week-grid";

        for (let i = 0; i < 7; i++) {
            const day = new Date(startOfWeek);
            day.setDate(startOfWeek.getDate() + i);
            const iso = toISO(day);
            const isSelected = iso === toISO(selectedDate);
            const dayEvents = getEventsByDate(iso);

            const col = document.createElement("div");
            col.className = `cal-week-col ${isSelected ? "is-selected" : ""}`;

            const head = document.createElement("div");
            head.className = "cal-week-head";
            head.textContent = `${WEEKDAYS[i]} ${day.getDate()}`;
            head.addEventListener("click", () => {
                selectedDate = new Date(day);
                renderAll();
            });
            col.append(head);

            dayEvents.forEach((ev) => {
                const chip = document.createElement("button");
                chip.type = "button";
                chip.className = `cal-event-chip type-${ev.tipo}`;
                chip.innerHTML = `<strong>${formatShortTime(ev.horaInicio)}</strong>${ev.titulo}`;
                chip.addEventListener("click", () => openEventDetail(ev));
                col.append(chip);
            });

            weekGrid.append(col);
        }

        board.replaceChildren(weekGrid);
    }

    function renderDayView() {
        const iso = toISO(selectedDate);
        currentLabel.textContent = `${selectedDate.getDate()} de ${MONTHS[selectedDate.getMonth()]} ${selectedDate.getFullYear()}`;

        const container = document.createElement("div");
        container.className = "cal-day-view";
        const dayEvents = getEventsByDate(iso);

        if (!dayEvents.length) {
            container.innerHTML = `<p class="cal-agenda-empty">No hay actividades programadas para este día.</p>`;
        } else {
            dayEvents.forEach((ev) => {
                const card = document.createElement("div");
                card.className = `cal-day-item cal-event-chip type-${ev.tipo}`;
                card.innerHTML = `
          <div>
            <strong>${ev.titulo}</strong>
            <div>${ev.materiaNombre || "General"} · ${TYPE_LABELS[ev.tipo]}</div>
          </div>
          <strong>${formatShortTime(ev.horaInicio)}${ev.horaFin ? ` - ${formatShortTime(ev.horaFin)}` : ""}</strong>
        `;
                card.addEventListener("click", () => openEventDetail(ev));
                container.append(card);
            });
        }

        board.replaceChildren(container);
    }

    function renderMiniCalendar() {
        const year = cursorDate.getFullYear();
        const month = cursorDate.getMonth();
        miniLabel.textContent = `${MONTHS[month]} ${year}`;

        const firstDay = new Date(year, month, 1);
        const startOffset = (firstDay.getDay() + 6) % 7;
        const gridStart = new Date(year, month, 1 - startOffset);

        miniGrid.replaceChildren();

        for (let i = 0; i < 42; i++) {
            const d = new Date(gridStart);
            d.setDate(gridStart.getDate() + i);
            const iso = toISO(d);

            const btn = document.createElement("button");
            btn.type = "button";
            btn.textContent = d.getDate();
            btn.className = "cal-mini-day";
            if (d.getMonth() !== month) btn.classList.add("is-other");
            if (iso === toISO(selectedDate)) btn.classList.add("is-selected");
            if (getEventsByDate(iso).length > 0) btn.classList.add("has-events");

            btn.addEventListener("click", () => {
                selectedDate = new Date(d);
                cursorDate = new Date(d.getFullYear(), d.getMonth(), 1);
                renderAll();
            });

            miniGrid.append(btn);
        }
    }

    function renderAgenda() {
        const weekdayName = selectedDate.toLocaleDateString("es-CO", { weekday: "long" });
        agendaBadge.textContent = `${weekdayName}, ${selectedDate.getDate()} de ${MONTHS[selectedDate.getMonth()]}`;

        const dayEvents = getEventsByDate(toISO(selectedDate));
        agendaList.replaceChildren();

        if (!dayEvents.length) {
            agendaList.innerHTML = `<li class="cal-agenda-empty">Sin actividades para este día.</li>`;
            return;
        }

        dayEvents.forEach((ev) => {
            const li = document.createElement("li");
            li.className = "cal-agenda-item";
            li.innerHTML = `
        <i class="cal-dot dot-${ev.tipo}" style="margin-top:5px;"></i>
        <span class="cal-agenda-time">${formatShortTime(ev.horaInicio)}</span>
        <div>
          <strong>${ev.titulo}</strong>
          <span class="cal-agenda-meta">${ev.materiaNombre || TYPE_LABELS[ev.tipo]}</span>
        </div>
      `;
            li.addEventListener("click", () => openEventDetail(ev));
            agendaList.append(li);
        });
    }

    function renderAll() {
        if (currentView === "mes") renderMonthView();
        else if (currentView === "semana") renderWeekView();
        else renderDayView();

        renderMiniCalendar();
        renderAgenda();
    }

    // Controles de navegación
    btnToday.addEventListener("click", () => {
        const now = new Date();
        selectedDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        cursorDate = new Date(now.getFullYear(), now.getMonth(), 1);
        renderAll();
    });

    function shiftDate(step) {
        if (currentView === "mes") {
            cursorDate.setMonth(cursorDate.getMonth() + step);
        } else if (currentView === "semana") {
            selectedDate.setDate(selectedDate.getDate() + step * 7);
            cursorDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
        } else {
            selectedDate.setDate(selectedDate.getDate() + step);
            cursorDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
        }
        renderAll();
    }

    btnPrev.addEventListener("click", () => shiftDate(-1));
    btnNext.addEventListener("click", () => shiftDate(1));
    miniPrev.addEventListener("click", () => {
        cursorDate.setMonth(cursorDate.getMonth() - 1);
        renderAll();
    });
    miniNext.addEventListener("click", () => {
        cursorDate.setMonth(cursorDate.getMonth() + 1);
        renderAll();
    });

    viewButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            currentView = btn.dataset.calView;
            viewButtons.forEach((b) => b.classList.toggle("is-active", b === btn));
            renderAll();
        });
    });

    filterSelect.addEventListener("change", () => {
        activeFilter = filterSelect.value;
        renderAll();
    });

    modalClose.addEventListener("click", () => modal.classList.add("is-hidden"));
    modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.classList.add("is-hidden");
    });

    // Cargar y unificar todos los JSON
    try {
        const [matRes, semRes, entRes, recRes] = await Promise.all([
            fetch("./BD/materias.json"),
            fetch("./BD/calendario-semanal.json"),
            fetch("./BD/proximas-entregas.json"),
            fetch("./BD/recordatorios.json"),
        ]);

        const materias = matRes.ok ? await matRes.json() : [];
        const semanal = semRes.ok ? await semRes.json() : { dias: [] };
        const entregas = entRes.ok ? await entRes.json() : [];
        const recordatorios = recRes.ok ? await recRes.json() : [];

        const getMateriaName = (id) =>
            materias.find((m) => Number(m.id) === Number(id))?.nombre || "General";

        const unified = [];

        // 1. Clases y bloques de estudio (calendario-semanal.json)
        (semanal.dias || []).forEach((dia) => {
            (dia.items || []).forEach((item) => {
                unified.push({
                    fecha: dia.fecha,
                    tipo: item.tipo,
                    titulo: item.titulo,
                    horaInicio: item.horaInicio,
                    horaFin: item.horaFin,
                    materiaNombre: getMateriaName(item.materiaId),
                    detalle: `Programado para ${dia.etiqueta}`,
                });
            });
        });

        // 2. Próximas entregas (proximas-entregas.json)
        entregas.forEach((ent) => {
            unified.push({
                fecha: ent.fechaEntrega,
                tipo: "entrega",
                titulo: `${ent.titulo} (Entrega)`,
                horaInicio: "23:59:00",
                horaFin: "",
                materiaNombre: `${ent.materia} (${ent.materiaCodigo})`,
                detalle: `Estado de tiempo: ${ent.etiquetaTiempo}`,
            });
        });

        // 3. Recordatorios (recordatorios.json)
        recordatorios.forEach((rec) => {
            const [fecha, hora] = String(rec.fechaHora || "").split(" ");
            if (!fecha) return;
            unified.push({
                fecha,
                tipo: "recordatorio",
                titulo: rec.mensaje,
                horaInicio: hora || "09:00:00",
                horaFin: "",
                materiaNombre: "Recordatorio",
                detalle: `Canal: ${rec.canal}`,
            });
        });

        allEvents = unified;
        renderAll();
    } catch (error) {
        console.error("Error cargando el calendario:", error);
        board.innerHTML = `<p style="padding:20px;">No fue posible cargar los datos del calendario.</p>`;
    }
}