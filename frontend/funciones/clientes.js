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

function setLoading(tabla, estado) {
    if (!tabla) return;
    tabla.innerHTML = estado
        ? `<tr><td colspan="4" class="text-center">Cargando...</td></tr>`
        : "";
}

async function cargarClientes() {
    const tabla = document.getElementById("tablaclientes");

    try {
        setLoading(tabla, true);

        const res = await fetch(`${API}/clientes`);
        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.error || "Error al cargar clientes");
        }

        tabla.innerHTML = "";

        if (!data.length) {
            tabla.innerHTML = `
                <tr>
                    <td colspan="4" class="text-center">
                        No hay clientes
                    </td>
                </tr>
            `;
            return;
        }

        data.forEach(c => {
            const tr = document.createElement("tr");

            tr.innerHTML = `
                <td>${c.id}</td>
                <td>${c.username}</td>
                <td>${c.email}</td>
                <td>
                    <button class="btn btn-danger btn-sm"
                        onclick="eliminarCliente(${c.id})">
                        Eliminar
                    </button>
                </td>
            `;

            tabla.appendChild(tr);
        });

    } catch (error) {
        console.error(error);
        mostrarMensaje("Error cargando clientes", "danger");
    }
}

async function crearCliente() {
    try {
        const username = document.getElementById("username").value.trim();
        const email = document.getElementById("email").value.trim();

        if (!username || !email) {
            mostrarMensaje("Completa todos los campos", "warning");
            return;
        }


        const res = await fetch(`${API}/clientes`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearear " + token
            },
            body: JSON.stringify({ username, email })
        });

        const data = await res.json();

        if (!res.ok) {
            if (res.status === 401) {
                alert("Sesion expirada");
                logout();
            }
            throw new Error(data.mensaje || "Error creando cliente");
        }

        document.getElementById("username").value = "";
        document.getElementById("email").value = "";

        mostrarMensaje("Cliente creado correctamente", "success");
        cargarClientes();

    } catch (error) {
        console.error(error);
        mostrarMensaje(error.message, "danger");
    }
}

async function eliminarCliente(id) {
    try {
        if (!confirm("¿Seguro que quieres eliminar este cliente?")) return;

        const token = localStorage.getItem("token");

        if (!token) {
            mostrarMensaje("No hay sesión activa", "danger");
            return;
        }

        const res = await fetch(`${API}/clientes/${id}`, {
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
            throw new Error(data.mensaje || "Error creando cliente");
        }

        mostrarMensaje("Cliente eliminado", "success");
        cargarClientes();

    } catch (error) {
        console.error(error);
        mostrarMensaje(error.message, "danger");
    }
}
document.addEventListener("DOMContentLoaded", () => {
    cargarClientes();
});
