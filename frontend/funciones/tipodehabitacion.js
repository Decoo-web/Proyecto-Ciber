const API = "http://localhost:3000";

function mostrarMensaje(texto, tipo = "success") {
    const div = document.getElementById("mensaje");

    div.innerHTML = `
        <div class="alert alert-${tipo}">
            ${texto}
        </div>
    `;

    setTimeout(() => {
        div.innerHTML = "";
    }, 3000);
}

async function cargarTiposHabitaciones() {
    try {
        const res = await fetch(`${API}/tipos_habitaciones`);
        const data = await res.json();
        console.log(data);

        const tabla = document.getElementById("tipos_habitaciones");

        if (!Array.isArray(data) || data.length === 0) {
            tabla.innerHTML = `
                <tr>
                    <td colspan="3" class="text-center">
                        No hay tipos de habitaciones disponibles
                    </td>
                </tr>
            `;
            return;
        }

        let html = "";

        data.forEach(c => {
            html += `
                <tr>
                    <td>${c.id}</td>
                    <td>${c.tipo}</td>
                    <td>
                        <button class="btn btn-danger btn-sm"
                            onclick="eliminarTipoHabitacion(${c.id})">
                            Eliminar
                        </button>
                    </td>
                </tr>
            `;
        });

        tabla.innerHTML = html;

    } catch (error) {
        console.log(error);
        mostrarMensaje("Error cargando los tipos de habitaciones", "danger");
    }
}

async function crearTipoHabitacion() {
    try {
        const tipo = document.getElementById("tipo").value.trim();

        if (!tipo) {
            mostrarMensaje("Completa todos los campos", "warning");
            return;
        }

        const token = localStorage.getItem("token");

        if (!token) {
            mostrarMensaje("No hay sesión activa", "danger");
            return;
        }

        const res = await fetch(`${API}/tipos_habitaciones`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ tipo })
        });

        const data = await res.json();

        if (!res.ok) {
            if (res.status === 401) {
                alert("Sesion expirada");
                logout();
            }
            throw new Error(data.mensaje || "Error creando tipo de habitación");
        }

        document.getElementById("tipo").value = "";

        mostrarMensaje("Tipo de habitación creado correctamente", "success");
        cargarTiposHabitaciones();

    } catch (error) {
        console.log(error);
        mostrarMensaje(error.message, "danger");
    }
}

async function eliminarTipoHabitacion(id) {
    try {
        if (!confirm("¿Seguro que quieres eliminar este tipo de habitación?")) return;

        const token = localStorage.getItem("token");

        if (!token) {
            mostrarMensaje("No hay sesión activa", "danger");
            return;
        }

        const res = await fetch(`${API}/tipos_habitaciones/${id}`, {
            method: "DELETE",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const data = await res.json();

        if (!res.ok) {
            if (res.status === 401) {
                alert("Sesion expirada");
                logout();
            }
            throw new Error(data.error || "Error eliminando tipo de habitación");
        }

        mostrarMensaje("Tipo de habitación eliminado", "success");
        cargarTiposHabitaciones();

    } catch (error) {
        console.log(error);
        mostrarMensaje(error.message, "danger");
    }
}

document.addEventListener("DOMContentLoaded", cargarTiposHabitaciones);