const pantalla = document.querySelector("#pantalla");
const teclas = document.querySelector("#teclas");
const estado = document.querySelector("#estado");
const listaHistorial = document.querySelector("#lista-historial");
const historialVacio = document.querySelector("#historial-vacio");
const botonBorrarHistorial = document.querySelector("#borrar-historial");
const claveHistorial = "mi-calculadora-historial";
let ultimoCalculo = false;
let historial = cargarHistorial();

// recupera las operaciones guardadas y revisa sus datos
function cargarHistorial() {
    try {
        const guardado = JSON.parse(localStorage.getItem(claveHistorial) || "[]");
        if (!Array.isArray(guardado)) return [];
        return guardado
            .filter((operacion) => operacion && typeof operacion.expresion === "string" && typeof operacion.resultado === "string")
            .slice(0, 6);
    } catch {
        return [];
    }
}

// guarda el historial en el navegador
function guardarHistorial() {
    try {
        localStorage.setItem(claveHistorial, JSON.stringify(historial));
        return true;
    } catch {
        return false;
    }
}

// actualiza la lista visible de operaciones
function mostrarHistorial() {
    listaHistorial.replaceChildren();
    historialVacio.hidden = historial.length > 0;

    historial.forEach((operacion) => {
        const elemento = document.createElement("li");
        elemento.className = "operacion";

        const expresion = document.createElement("span");
        expresion.className = "expresion-guardada";
        expresion.textContent = operacion.expresion;

        const resultado = document.createElement("span");
        resultado.className = "resultado-guardado";
        resultado.textContent = `= ${operacion.resultado}`;

        elemento.append(expresion, resultado);
        listaHistorial.append(elemento);
    });
}

// deja la calculadora lista para empezar de nuevo
function limpiarPantalla() {
    pantalla.value = "0";
    estado.textContent = "Presiona un botón para comenzar";
    ultimoCalculo = false;
}

// quita el último carácter de la pantalla
function borrarUltimo() {
    if (ultimoCalculo || pantalla.value === "Error") {
        limpiarPantalla();
        return;
    }
    pantalla.value = pantalla.value.slice(0, -1) || "0";
    estado.textContent = "";
}

// añade números y signos sin romper la operación
function agregarCaracter(valor) {
    if (pantalla.value === "Error" || (ultimoCalculo && /[\d.]/.test(valor))) {
        pantalla.value = "0";
    }
    ultimoCalculo = false;
    estado.textContent = "";

    let entrada = pantalla.value;
    const esOperador = ["+", "-", "*", "/", "%"].includes(valor);

    if (valor === ".") {
        const numeroActual = entrada.split(/[+\-*/%]/).pop();
        if (numeroActual.includes(".")) return;
        pantalla.value = /[+\-*/%]$/.test(entrada) ? `${entrada}0.` : `${entrada}.`;
    } else if (esOperador) {
        if (entrada === "0" && valor !== "-") return;
        if (/[+\-*/%]$/.test(entrada)) {
            if (valor === "-" && /[+*/%]$/.test(entrada)) pantalla.value += valor;
            else pantalla.value = entrada.slice(0, -1) + valor;
        } else if (entrada === "0" && valor === "-") {
            pantalla.value = "-";
        } else {
            pantalla.value += valor;
        }
    } else if (entrada === "0") {
        pantalla.value = valor;
    } else {
        pantalla.value += valor;
    }
}

// valida la operación, calcula y guarda el resultado
function calcularResultado() {
    const expresion = pantalla.value;
    try {
        if (!/^[\d+\-*/%.]+$/.test(expresion)) {
            throw new Error("La operación contiene caracteres no válidos.");
        }
        if (/(?:\/|%)\s*-?0+(?:\.0+)?(?=$|[+\-*/%])/.test(expresion)) {
            throw new Error("No se puede dividir entre cero.");
        }

        const resultado = eval(expresion);
        if (!Number.isFinite(resultado)) throw new Error("El resultado no es válido.");
        const textoResultado = String(Number(resultado.toPrecision(12)));
        pantalla.value = textoResultado;
        estado.textContent = "Resultado calculado.";
        historial = [
            { expresion, resultado: textoResultado },
            ...historial.filter((operacion) => operacion.expresion !== expresion || operacion.resultado !== textoResultado),
        ].slice(0, 6);
        const seGuardo = guardarHistorial();
        mostrarHistorial();
        if (!seGuardo) estado.textContent = "El cálculo se hizo, pero no se pudo guardar el historial.";
        ultimoCalculo = true;
    } catch (error) {
        pantalla.value = "Error";
        estado.textContent = error instanceof SyntaxError
            ? "Revisa la operación e inténtalo otra vez."
            : error.message;
        ultimoCalculo = true;
    }
}

// conecta cada tecla con la acción que le corresponde
teclas.addEventListener("click", (evento) => {
    const boton = evento.target.closest("button");
    if (!boton) return;

    if (boton.dataset.accion === "limpiar") limpiarPantalla();
    else if (boton.dataset.accion === "borrar") borrarUltimo();
    else if (boton.dataset.accion === "calcular") calcularResultado();
    else agregarCaracter(boton.dataset.valor);
});

// permite borrar todas las operaciones guardadas
botonBorrarHistorial.addEventListener("click", () => {
    historial = [];
    const seGuardo = guardarHistorial();
    mostrarHistorial();
    estado.textContent = seGuardo ? "Historial borrado." : "No se pudo borrar el historial guardado.";
});

// muestra el historial al abrir la página
mostrarHistorial();
