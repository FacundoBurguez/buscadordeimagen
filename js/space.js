// Elementos del DOM
const input = document.getElementById("inputBuscar");
const btn = document.getElementById("btnBuscar");
const contenedor = document.getElementById("contenedor");


// Utilidad para escapar HTML y evitar XSS en contenido textual
const escapeHtml = (str) =>
  String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");


// API base
const API = "https://images-api.nasa.gov/search";


// Render: estado vacío / mensajes
function renderMessage(type = "info", text = "") {
  contenedor.innerHTML = `
    <div class="alert alert-${type} mt-3" role="alert">
      ${escapeHtml(text)}
    </div>
  `;
}


// Render: spinner simple
function renderLoading() {
  contenedor.innerHTML = `
    <div class="text-center py-5">
      <div class="spinner-border" role="status" aria-hidden="true"></div>
      <p class="mt-3 mb-0">Cargando…</p>
    </div>
  `;
}


// Render: tarjeta Bootstrap
function renderCard({ imageUrl, title, description, dateDisplay, assetsUrl }) {
  const img = imageUrl
    ? `<img src="${imageUrl}" alt="${escapeHtml(title)}" class="card-img-top" loading="lazy">`
    : `<div class="card-img-top d-flex align-items-center justify-content-center bg-secondary-subtle text-secondary-emphasis" style="height:200px;">Sin imagen</div>`;


  const link = assetsUrl
    ? `<a class="stretched-link" href="${assetsUrl}" target="_blank" rel="noreferrer" aria-label="Ver recursos"></a>`
    : "";


  return `
    <div class="col">
      <div class="card h-100 shadow-sm">
        ${img}
        <div class="card-body">
          <h6 class="card-title mb-1">${escapeHtml(title)}</h6>
          <small class="text-muted">${dateDisplay}</small>
          <p class="card-text mt-2 line-clamp-6">${escapeHtml(description)}</p>
          ${link}
        </div>
      </div>
    </div>
  `;
}


// Normaliza cada item de la API (data/links anidados)
function normalizeItem(item) {
  const data = Array.isArray(item.data) ? item.data[0] : {};
  const links = Array.isArray(item.links) ? item.links : [];


  // Intentar tomar una miniatura/preview de imagen
  const imgLink =
    links.find((l) => l.render === "image" || l.rel === "preview") || links[0];


  const imageUrl = imgLink?.href ?? "";
  const title = data?.title ?? "Sin título";
  const description = data?.description ?? "Sin descripción";
  const dateCreated = data?.date_created ?? null;


  let dateDisplay = "Fecha no disponible";
  if (dateCreated) {
    const d = new Date(dateCreated);
    if (!Number.isNaN(d.getTime())) {
      dateDisplay = d.toLocaleDateString("es-UY", {
        year: "numeric",
        month: "short",
        day: "2-digit",
      });
    }
  }


  // En colecciones de NASA, a veces viene una URL 'href' con assets
  const assetsUrl = item?.href ?? null;


  return { imageUrl, title, description, dateDisplay, assetsUrl };
}


// Render: grilla responsiva de tarjetas
function renderGrid(items) {
  const cards = items.map(normalizeItem).map(renderCard).join("");
  contenedor.innerHTML = `
    <div class="row row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-lg-4 g-3 mt-3">
      ${cards}
    </div>
  `;
}


// Lógica principal de búsqueda
async function buscar(q) {
  const query = q.trim();
  if (!query) {
    renderMessage("warning", "Ingresá un término de búsqueda (por ejemplo: andromeda).");
    return;
  }


  // Mostrar loading
  renderLoading();


  const params = new URLSearchParams({
    q: query,
    media_type: "image", // filtramos a imágenes
    page: "1",
  });


  const url = `${API}?${params.toString()}`;


  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();


    const collection = json?.collection ?? {};
    const items = Array.isArray(collection.items) ? collection.items : [];


    if (items.length === 0) {
      renderMessage("warning", "No se encontraron resultados para esa búsqueda.");
      return;
    }


    renderGrid(items);
  } catch (err) {
    console.error(err);
    renderMessage(
      "danger",
      `Ocurrió un error al consultar la API de NASA: ${err.message}`
    );
  }
}


// Eventos
btn.addEventListener("click", () => buscar(input.value));
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    buscar(input.value);
  }
});


